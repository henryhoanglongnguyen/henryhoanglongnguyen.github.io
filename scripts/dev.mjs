import { watch } from "node:fs";
import { execFileSync } from "node:child_process";
import { resolve } from "node:path";

let timer;
function refresh() {
  try {
    execFileSync(process.execPath, ["node_modules/typescript/bin/tsc"], {
      stdio: "inherit",
    });
    execFileSync(process.execPath, ["scripts/build.mjs", "preview"], {
      stdio: "inherit",
    });
  } catch {
    console.error("Build failed. Fix the error and save to retry.");
  }
}
refresh();
console.log(
  "Open " +
    resolve("private/Portfolio.html") +
    ". Reload after edits. Ctrl+C to stop.",
);
for (const dir of [".", "src", "src/assets", "scripts", "content", "private"]) {
  watch(dir, (_, name) => {
    if (
      !name ||
      (dir === "." && name !== "index.html") ||
      (dir === "private" && !["portfolio.json", "cv.local"].includes(name))
    )
      return;
    clearTimeout(timer);
    timer = setTimeout(refresh, 180);
  });
}
