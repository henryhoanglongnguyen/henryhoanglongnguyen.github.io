import assert from "node:assert/strict";
import test from "node:test";
import { readFileSync } from "node:fs";
import { Buffer } from "node:buffer";
import { createHash } from "node:crypto";
import { render, renderRelease, releaseCV } from "../scripts/build.mjs";

function example() {
  return JSON.parse(readFileSync("content/example.json", "utf8"));
}

test("one standalone HTML with English first and Vietnamese available offline", () => {
  const html = render(example());
  assert.match(html, /<html lang="en">/);
  assert.match(html, /<h2>About Me<\/h2>/);
  assert.match(html, /<template id="translation">[\s\S]*<h2>Giới thiệu<\/h2>/);
  assert.doesNotMatch(
    html,
    /file:\/\/|\/api\/|fetch\(|<script[^>]* src=|contenteditable|localStorage|\.sqlite/i,
  );
});

test("the renderer excludes unrelated data and escapes text", () => {
  const site = example();
  site.notes = "DO_NOT_RENDER";
  site.sections[0].en.title = "</title><script>alert(0)</script>";
  const html = render(site);
  assert.doesNotMatch(html, /DO_NOT_RENDER|<script>alert/);
  assert.match(html, /&lt;script&gt;/);
});
test("reject old records, duplicate anchors and incomplete translations", () => {
  for (const patch of [{ state: "hidden" }, { id: "home" }, { vi: null }]) {
    const site = example();
    Object.assign(site.sections[1], patch);
    assert.throws(() => render(site));
  }
});
test("reject unsafe URLs and local file references in content", () => {
  for (const url of [
    "javascript:alert(1)",
    "file:///private/cv.pdf",
    "https://user:pass@example.org/",
  ]) {
    const site = example();
    site.sections[1].vi.url = url;
    assert.throws(() => render(site));
  }
});
test("CV links appear only when supplied separately", () => {
  const html = render(example(), "file:///sample.pdf");
  assert.match(html, /download="CV.pdf"/);
  assert.match(html, /View CV/);
  assert.doesNotMatch(render(example()), /download="CV.pdf"/);
});
test("public CV requires explicit approval and all three matching parts", () => {
  const pdf = Buffer.from("%PDF-1.7\nsample\n%%EOF");
  const digest = createHash("sha256").update(pdf).digest("hex");
  const data = digest + ":" + pdf.toString("base64");
  const env = {
    PORTFOLIO_CV_1: data.slice(0, 30),
    PORTFOLIO_CV_2: data.slice(30, 60),
    PORTFOLIO_CV_3: data.slice(60),
  };
  assert.equal(releaseCV(env), null);
  env.INCLUDE_CV = "true";
  assert.deepEqual(releaseCV(env), pdf);
  assert.throws(() => releaseCV({ ...env, PORTFOLIO_CV_3: "" }));
  assert.throws(() => releaseCV({ ...env, PORTFOLIO_CV_2: "x" }));
  const payload = JSON.stringify(example());
  assert.doesNotMatch(renderRelease(payload), /CV\.pdf/);
  const html = renderRelease(payload, true);
  assert.equal(html.match(/href="\/CV\.pdf"/g)?.length, 6);
  assert.equal(html.match(/download="CV\.pdf"/g)?.length, 2);
  assert.match(html, /Xem CV/);
  assert.match(html, /Tải CV/);
  assert.doesNotMatch(html, /file:\/\/|data:application\/pdf/);
});
test("production requires explicit input, rejects local paths, and keeps errors generic", () => {
  assert.throws(() => renderRelease(""), /Missing reviewed/);
  const data = example();
  assert.equal(renderRelease(JSON.stringify(data)), render(data));
  data.sections[0].vi.text = "file:///private/document.pdf";
  assert.throws(() => renderRelease(JSON.stringify(data)), /validation failed/);
  assert.throws(() => renderRelease("invalid JSON"), /validation failed/);
});
