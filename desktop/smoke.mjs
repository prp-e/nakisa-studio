import { _electron } from "playwright-core";
import { mkdtemp, readFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import assert from "node:assert/strict";

const root = await mkdtemp(path.join(tmpdir(), "nakisa-check-"));
const executablePath = process.argv[2];
const studio = await _electron.launch({
  executablePath,
  args: [...(executablePath ? [] : ["."]), "--user-data-dir=" + root],
  timeout: 45000,
});
try {
  const page = await studio.firstWindow();
  const errors = [];
  page.on("pageerror", (err) => errors.push(err.message));
  page.setDefaultTimeout(20000);
  const click = (act) =>
    page
      .locator('[data-act="' + act + '"]')
      .first()
      .click();
  await page.waitForFunction(() =>
    document.querySelector("#title")?.value.includes("Silk Road"),
  );
  assert.equal(await page.evaluate(() => typeof window.require), "undefined");
  const barCell = (i, b) =>
    page.locator('[data-act="clip:' + i + ":" + b + '"]');
  const menu = async (i, b) => barCell(i, b).click({ button: "right" });
  const original = await barCell(2, 1).innerHTML();
  await menu(2, 0);
  assert.ok(await page.locator("#paste-bar").isDisabled());
  await page.locator("#copy-bar").click();
  await menu(0, 1);
  assert.ok(await page.locator("#paste-bar").isDisabled());
  await page.keyboard.press("Escape");
  await menu(2, 1);
  await page.locator("#paste-bar").click();
  const pasted = await barCell(2, 1).innerHTML();
  assert.notEqual(pasted, original);
  await click("undo");
  assert.equal(await barCell(2, 1).innerHTML(), original);
  await click("redo");
  assert.equal(await barCell(2, 1).innerHTML(), pasted);
  await click("live");
  await click("launch:0");
  await page.waitForFunction(
    () => document.querySelector("#play").textContent === "Ⅱ",
  );
  await click("stop");
  await click("arrange");
  await click("file");
  await click("new");
  await studio.evaluate(({ session }, dir) => {
    session.defaultSession.on("will-download", (_, item) => {
      item.setSavePath(dir + "/" + item.getFilename());
    });
  }, root);
  for (const [format, magic] of [
    ["nakisa", "{"],
    ["wav", "RIFF"],
    ["ogg", "OggS"],
    ["mp3", null],
  ]) {
    const project = format === "nakisa";
    await click(project ? "file" : "export");

    await click(project ? "save" : "bounce:" + format);
    const dest = path.join(root, "Untitled." + format);
    const bytes = await new Promise((resolve, reject) => {
      const deadline = Date.now() + 90000;
      async function check() {
        try {
          resolve(await readFile(dest));
        } catch (error) {
          if (error.code !== "ENOENT" || Date.now() > deadline) reject(error);
          else setTimeout(check, 200);
        }
      }
      check();
    });
    assert.ok(bytes.length > 100);
    if (magic) assert.equal(bytes.subarray(0, magic.length).toString(), magic);
    else
      assert.ok(bytes[0] === 255 || bytes.subarray(0, 3).toString() === "ID3");
    console.log(format, bytes.length);
  }
  assert.deepEqual(errors, []);
} finally {
  await studio.close();
  await rm(root, { recursive: true, force: true });
}
