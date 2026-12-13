const { app, BrowserWindow, session, dialog } = require("electron");
const path = require("node:path");
const { pathToFileURL } = require("node:url");
const page = pathToFileURL(path.join(__dirname, "../dist/index.html")).href;
let studio;
async function openStudio() {
  studio = new BrowserWindow({
    width: 1480,
    height: 940,
    minWidth: 1024,
    minHeight: 680,
    backgroundColor: "#090919",
    autoHideMenuBar: true,
    webPreferences: {
      sandbox: true,
      contextIsolation: true,
      nodeIntegration: false,
      backgroundThrottling: false,
    },
  });
  studio.webContents.setWindowOpenHandler(() => ({ action: "deny" }));
  studio.webContents.on("will-navigate", (event) => event.preventDefault());
  studio.on("closed", () => {
    studio = null;
  });
  await studio.loadURL(page);
}
app
  .whenReady()
  .then(async () => {
    const local = (contents) =>
      contents &&
      contents === studio?.webContents &&
      contents.getURL() === page;
    const ses = session.defaultSession;
    ses.setPermissionCheckHandler(
      (contents, permission, origin, details) =>
        local(contents) &&
        permission === "media" &&
        details.mediaType === "audio",
    );
    ses.setPermissionRequestHandler((contents, permission, reply, details) => {
      reply(
        Boolean(
          local(contents) &&
          permission === "media" &&
          details.mediaTypes?.length === 1 &&
          details.mediaTypes[0] === "audio",
        ),
      );
    });
    ses.on("will-download", (event, item, contents) => {
      if (
        !local(contents) ||
        !item.getURL().startsWith("blob:") ||
        !/[.](nakisa|wav|mp3|ogg)$/i.test(item.getFilename())
      ) {
        event.preventDefault();
        return;
      }
      item.setSaveDialogOptions({
        title: "Save from Nakisa Studio",
        defaultPath: path.join(
          app.getPath("downloads"),
          path.basename(item.getFilename()),
        ),
      });
      item.once("done", (_, state) => {
        if (state === "interrupted")
          dialog.showErrorBox(
            "Save interrupted",
            "Check the destination and try saving again.",
          );
      });
    });
    await openStudio();
    app.on("activate", () => {
      if (!studio) openStudio();
    });
  })
  .catch((error) => {
    console.error(error);
    app.exit(1);
  });
app.on("window-all-closed", () => {
  if (process.platform !== "darwin") app.quit();
});
