import { createHash } from "node:crypto";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { parseArgs } from "node:util";

// Stands in for Vite in stories that are not about the page: one module under a name made from its content, and the page that loads it.
const { outDir } = parseArgs({
	allowPositionals: true,
	options: { emptyOutDir: { type: "boolean" }, mode: { type: "string" }, outDir: { default: "dist", type: "string" } },
}).values;
const code = readFileSync("src/main.ts", "utf8");
const module = `assets/index-${createHash("sha256").update(code).digest("hex").slice(0, 8)}.js`;
mkdirSync(join(outDir, "assets"), { recursive: true });
writeFileSync(join(outDir, module), code);
writeFileSync(join(outDir, "index.html"), readFileSync("index.html", "utf8").replace("/src/main.ts", `/${module}`));
