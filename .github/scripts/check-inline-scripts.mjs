import { readFileSync, mkdtempSync, writeFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { spawnSync } from "node:child_process";

const htmlPath = resolve("ai/codex_workspace_settings (2).html");
const html = readFileSync(htmlPath, "utf8");
const matches = [...html.matchAll(/(?:^|\\r?\\n)[ \\t]*<script\\b([^>]*)>([\\s\\S]*?)<\\/script\\s*>/gi)];
const scripts = matches.filter((match) => {
  const attrs = match[1] || "";
  if (/\bsrc\s*=/i.test(attrs)) return false;
  const type = attrs.match(/\btype\s*=\s*["']([^"']+)["']/i)?.[1]?.toLowerCase() || "text/javascript";
  return type === "module" || type === "text/javascript" || type === "application/javascript";
});

if (!scripts.length) throw new Error("No inline JavaScript blocks were found.");
const temp = mkdtempSync(join(tmpdir(), "replik-inline-js-"));
let failed = false;
try {
  scripts.forEach((match, index) => {
    const attrs = match[1] || "";
    const type = attrs.match(/\btype\s*=\s*["']([^"']+)["']/i)?.[1]?.toLowerCase() || "text/javascript";
    const file = join(temp, "inline-" + (index + 1) + (type === "module" ? ".mjs" : ".cjs"));
    writeFileSync(file, match[2], "utf8");
    const result = spawnSync(process.execPath, ["--check", file], { encoding: "utf8" });
    if (result.status !== 0) {
      failed = true;
      process.stderr.write("\nInline script " + (index + 1) + " failed syntax validation:\n");
      process.stderr.write(result.stderr || result.stdout || "Unknown syntax error\n");
    }
  });
} finally {
  rmSync(temp, { recursive: true, force: true });
}
if (failed) process.exit(1);
process.stdout.write("Validated " + scripts.length + " inline JavaScript block(s).\n");
