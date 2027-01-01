import { createRequire } from "node:module";
import { join } from "node:path";

const root = join(import.meta.dirname, "../..");
const app = createRequire(join(root, "examples/starter/package.json"));
const { default: tailwindcss } = await import(app.resolve("@tailwindcss/vite"));

export default {
	base: "./",
	build: { emptyOutDir: true, outDir: join(root, ".ci/look/pages"), rollupOptions: { input: join(import.meta.dirname, "page.html") } },
	plugins: [tailwindcss()],
	resolve: {
		alias: [{ find: /^tailwindcss$/u, replacement: join(app.resolve("tailwindcss/package.json"), "../index.css") }],
		conditions: ["@shivaedev/source", "module", "browser", "production"],
	},
	root: import.meta.dirname,
};
