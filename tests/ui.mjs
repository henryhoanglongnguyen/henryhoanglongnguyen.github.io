import { chromium } from "playwright";
import { mkdirSync, writeFileSync, readFileSync } from "node:fs";
import { pathToFileURL } from "node:url";
import assert from "node:assert/strict";
import { render } from "../scripts/build.mjs";
const site = JSON.parse(readFileSync("content/example.json", "utf8"));
mkdirSync("screens", { recursive: true });
writeFileSync("screens/Portfolio.html", render(site));
const b = await chromium.launch();
try {
  const url = pathToFileURL("screens/Portfolio.html").href;
  const p = await b.newPage({
    locale: "vi-VN",
    colorScheme: "light",
    reducedMotion: "reduce",
    deviceScaleFactor: 0.6,
  });
  p.setDefaultTimeout(3000);
  p.on("pageerror", (e) => console.error(e.message));
  await p.addInitScript(() => {
    globalThis.localStorage.lang = "vi";
    globalThis.localStorage.theme = "dark";
  });
  await p.goto(url);
  const background = (page) =>
    page
      .locator(".site")
      .evaluate((el) => globalThis.getComputedStyle(el).backgroundColor);
  assert.equal(await p.locator("html").getAttribute("lang"), "en");
  assert.match(
    await p.locator("footer").innerText(),
    /© \d{4} Example Test Name\. All rights reserved\./,
  );
  assert.equal(await background(p), "rgb(255, 255, 255)");
  await p.emulateMedia({ colorScheme: "dark" });
  await p.locator(".site.dark").waitFor();
  assert.equal(await background(p), "rgb(16, 19, 23)");
  await p.getByLabel("Change theme").click();
  assert.equal(await background(p), "rgb(255, 255, 255)");
  await p.getByLabel("Tiếng Việt").click();
  await p.reload();
  assert.equal(await p.locator("html").getAttribute("lang"), "en");
  assert.equal(await background(p), "rgb(16, 19, 23)");
  await p.emulateMedia({ colorScheme: "light" });
  await p.locator(".site.light").waitFor();
  await p.getByLabel("Tiếng Việt").click();
  await p.evaluate(() => document.fonts.ready);
  assert.match(
    await p.locator("footer").innerText(),
    /Mẫu Tiếng Việt\. Bảo lưu mọi quyền\./,
  );
  assert.ok(
    await p.evaluate(
      () =>
        document.fonts.check('16px "Inter Variable"', "Chữ tiếng Việt") &&
        document.fonts.check(
          '600 24px "Source Serif 4 Variable"',
          "Dự án thử nghiệm",
        ),
    ),
  );
  const study = p.locator("#study details");
  const summary = study.locator("summary");
  assert.ok(await p.locator("#study p").isVisible());
  assert.equal(await study.locator("dl").isVisible(), false);
  await summary.press("Enter");
  assert.ok(await study.locator("dl").isVisible());
  assert.equal(await study.locator("ol").count(), 2);
  assert.equal(await study.locator("li").count(), 5);
  await p.evaluate(() => globalThis.scrollTo({ top: 0, behavior: "instant" }));
  for (const width of [
    320, 360, 375, 390, 430, 768, 820, 1024, 1280, 1440, 1920,
  ]) {
    await p.setViewportSize({ width, height: 850 });
    assert.equal(await p.locator("header nav").isVisible(), width > 960);
    if (width <= 960) {
      await p.locator(".menu").click();
      assert.ok(await p.locator("header nav").isVisible());
      assert.ok(await p.locator("header nav a:focus").count());
      await p.keyboard.press("Escape");
      assert.ok(await p.locator(".menu:focus").count());
      assert.equal(await p.locator("header nav").isVisible(), false);
      await p.locator(".menu").click();
      await p.locator(".home-link").click();
      assert.equal(await p.locator("header nav").isVisible(), false);
      await p.locator(".menu").click();
      await p.locator(".menu").click();
    }
    assert.ok(await p.locator(".home-link").isVisible());
    for (let i = 0; i < 4; i++) {
      const el = p.locator("header button:not(.menu)");
      await el.nth(i % 2 ? 0 : 1).click();
      const heading = i === 1 || i === 2 ? "About Me" : "Giới thiệu";
      assert.equal(await p.locator("#about h2").innerText(), heading);
      assert.equal(
        await p.locator('nav a[href="#about"]').textContent(),
        heading,
      );
      assert.doesNotMatch(
        await p.locator("header").textContent(),
        /NHL|Example Test Name|Mẫu Tiếng Việt/,
      );
      assert.ok(
        await p
          .locator(width <= 960 ? ".menu span" : "header nav")
          .evaluate((el) => el.scrollWidth <= el.clientWidth),
      );
      assert.equal(await p.locator(".dark").count(), i < 2 ? 1 : 0);
      assert.equal(
        await p.locator("html").getAttribute("lang"),
        i === 1 || i === 2 ? "en" : "vi",
      );
      assert.equal(
        await study.locator("li").first().innerText(),
        i === 1 || i === 2 ? "Input" : "Đầu vào",
      );
      assert.ok(await study.locator("dl").isVisible());
      assert.ok(
        await p.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth,
        ),
      );
      if ([375, 1440].includes(width) && [0, 3].includes(i))
        await p
          .waitForTimeout(700)
          .then(() =>
            p.screenshot({ path: "screens/" + width + "-" + i + ".png" }),
          );
    }
  }
  await p.locator('nav a[href="#project"]').click();
  assert.equal(new URL(p.url()).hash, "#project");
  assert.ok(await p.locator("#project p").last().isVisible());
  assert.equal(await p.locator("#project > .entry details").count(), 0);
  await summary.press("Space");
  assert.equal(await study.locator("dl").isVisible(), false);
  const staticPage = await b.newPage({
    javaScriptEnabled: false,
    colorScheme: "dark",
  });
  await staticPage.goto(url);
  assert.equal(await staticPage.locator("h1").innerText(), "Example Test Name");
  assert.equal(await staticPage.locator("html").getAttribute("lang"), "en");
  assert.equal(
    await staticPage
      .locator('meta[name="description"]')
      .getAttribute("content"),
    "Test description",
  );
  assert.equal(await background(staticPage), "rgb(16, 19, 23)");
  await staticPage.locator("#study summary").click();
  assert.ok(await staticPage.locator("#study dl").isVisible());
  console.log("44 layouts and JS-off passed");
} finally {
  await b.close();
}
