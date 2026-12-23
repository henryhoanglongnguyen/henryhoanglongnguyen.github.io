import assert from "node:assert/strict";
import test from "node:test";
import { readFileSync } from "node:fs";
import { render, renderRelease } from "../scripts/build.mjs";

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
test("production requires explicit input, rejects local paths, and keeps errors generic", () => {
  assert.throws(() => renderRelease(""), /Missing reviewed/);
  const data = example();
  assert.equal(renderRelease(JSON.stringify(data)), render(data));
  data.sections[0].vi.text = "file:///private/document.pdf";
  assert.throws(() => renderRelease(JSON.stringify(data)), /validation failed/);
  assert.throws(() => renderRelease("invalid JSON"), /validation failed/);
});
