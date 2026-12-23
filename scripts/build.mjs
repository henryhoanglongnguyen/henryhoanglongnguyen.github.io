import { readFileSync, writeFileSync, existsSync, mkdirSync } from "node:fs";
import { pathToFileURL } from "node:url";
import { createHash } from "node:crypto";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { Page } from "../.build/Page.js";
import { validate } from "../.build/model.js";
import { localCV } from "./local-cv.mjs";

const text = (file) => readFileSync(file, "utf8").replaceAll("\r\n", "\n");
const dataURL = (file, type) =>
  "data:" + type + ";base64," + readFileSync(file).toString("base64");

function fonts(family) {
  const root = "node_modules/@fontsource-variable/" + family + "/";
  const faces = text(root + "index.css").match(/@font-face\s*\{[^}]+\}/g);
  return (
    "/* " +
    text(root + "LICENSE") +
    " */\n" +
    faces
      .filter((face) => /-(latin|latin-ext|vietnamese)-wght-/.test(face))
      .map((face) =>
        face.replace(
          /url\(([^)]+)\)/,
          (_, path) => "url(" + dataURL(root + path, "font/woff2") + ")",
        ),
      )
      .join("\n")
  );
}

export function render(site, cv = "") {
  validate(site);
  const logo = dataURL("src/assets/NHL.svg", "image/svg+xml");
  const view = (lang) =>
    renderToStaticMarkup(createElement(Page, { site, lang, cv, logo }));
  const hero = site.sections.find((b) => b.kind === "hero").en;
  const title = [hero.title, hero.subtitle].filter(Boolean).join(" — ");
  const meta = renderToStaticMarkup([
    createElement("title", { key: "title" }, title),
    createElement("meta", {
      key: "description",
      name: "description",
      content: hero.text || "",
    }),
    createElement("meta", {
      key: "ogtitle",
      property: "og:title",
      content: title,
    }),
    createElement("meta", {
      key: "ogdesc",
      property: "og:description",
      content: hero.text || "",
    }),
  ]);
  const script = text("src/site.js");
  const values = {
    scriptHash: createHash("sha256").update(script).digest("base64"),
    meta,
    styles: fonts("inter") + fonts("source-serif-4") + text("src/style.css"),
    english: view("en"),
    vietnamese: view("vi"),
    script,
  };
  return text("index.html").replace(/\{\{(\w+)\}\}/g, (_, key) => values[key]);
}

export function renderRelease(payload) {
  if (!payload) throw Error("Missing reviewed portfolio content");
  // Never pass input or parser errors containing profile fields to the CI log.
  try {
    const html = render(JSON.parse(payload));
    if (
      /file:\/\/|\.sqlite\b|\.pdf\b|data:application\/pdf|[A-Z]:\\/i.test(html)
    ) {
      throw Error();
    }
    return html;
  } catch {
    throw Error("Release validation failed. Check the reviewed input locally.");
  }
}

export function build(mode) {
  if (mode === "release") {
    const html = renderRelease(process.env.PORTFOLIO_RELEASE_JSON);
    mkdirSync("dist", { recursive: true });
    writeFileSync("dist/index.html", html);
    console.log("Built reviewed static portfolio.");
    return;
  }
  const preview = mode === "preview";
  const personal = preview && existsSync("private/portfolio.json");
  const source = personal ? "private/portfolio.json" : "content/example.json";
  const file = personal ? localCV() : "";
  const html = render(
    JSON.parse(text(source)),
    file ? pathToFileURL(file).href : "",
  );
  const dir = preview ? "private" : "dist";
  const output = dir + (preview ? "/Portfolio.html" : "/index.html");
  mkdirSync(dir, { recursive: true });
  writeFileSync(output, html);
  console.log(source + " -> " + output);
}

if (import.meta.main) build(process.argv[2] || "build");
