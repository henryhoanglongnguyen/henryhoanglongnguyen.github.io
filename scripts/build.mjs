import {
  readFileSync,
  writeFileSync,
  existsSync,
  mkdirSync,
  rmSync,
} from "node:fs";
import { Buffer } from "node:buffer";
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

export function renderRelease(payload, includeCV = false) {
  if (!payload) throw Error("Missing reviewed portfolio content");
  // Never pass input or parser errors containing profile fields to the CI log.
  try {
    const site = JSON.parse(payload);
    if (
      /file:\/\/|\.sqlite\b|\.pdf\b|data:application\/pdf|[A-Z]:\\\\/i.test(
        JSON.stringify(site),
      )
    ) {
      throw Error();
    }
    return render(site, includeCV ? "/CV.pdf" : "");
  } catch {
    throw Error("Release validation failed. Check the reviewed input locally.");
  }
}

// Only a separately approved, complete PDF can enable public CV links.
export function releaseCV(env) {
  if (env.INCLUDE_CV !== "true") return null;
  const parts = [env.PORTFOLIO_CV_1, env.PORTFOLIO_CV_2, env.PORTFOLIO_CV_3];
  const combined = parts.join("");
  const encoded = combined.slice(65);
  const bytes = Buffer.from(encoded, "base64");
  if (
    parts.some((part) => !part || part.length > 48000) ||
    bytes.toString("base64") !== encoded ||
    bytes.subarray(0, 5).toString() !== "%PDF-" ||
    !bytes.subarray(-1024).includes("%%EOF") ||
    createHash("sha256").update(bytes).digest("hex") + ":" !==
      combined.slice(0, 65)
  ) {
    throw Error("Missing or invalid reviewed CV.");
  }
  return bytes;
}

export function build(mode) {
  const cvPath = "dist/CV.pdf";
  if (mode === "release") {
    const cv = releaseCV(process.env);
    const html = renderRelease(process.env.PORTFOLIO_RELEASE_JSON, !!cv);
    mkdirSync("dist", { recursive: true });
    if (cv) writeFileSync(cvPath, cv);
    else rmSync(cvPath, { force: true });
    writeFileSync("dist/index.html", html);
    console.log("Built reviewed static portfolio.");
    return;
  }
  const preview = mode === "preview";
  if (!preview) rmSync(cvPath, { force: true });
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
