import { Buffer } from "node:buffer";
import { existsSync, readFileSync, statSync } from "node:fs";
export function localCV() {
  if (!existsSync("private/cv.local")) return "";
  const file = readFileSync("private/cv.local", "utf8").trim();
  if (
    !file.toLowerCase().endsWith(".pdf") ||
    !existsSync(file) ||
    statSync(file).size > 5242880
  )
    return "";
  const bytes = readFileSync(file);
  if (
    !bytes.subarray(0, 5).equals(Buffer.from("%PDF-")) ||
    !bytes.subarray(-1024).includes("%%EOF")
  )
    return "";
  return file;
}
