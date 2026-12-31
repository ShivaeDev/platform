import { fileURLToPath } from "node:url";
import tailwindcss from "@tailwindcss/vite";
import { appViteConfig } from "@shivaedev/build/appViteConfig.ts";

const here = fileURLToPath(new URL(".", import.meta.url));
const base = appViteConfig([tailwindcss()]) as { readonly plugins: { readonly flat: (depth: number) => { readonly name?: string }[] } };
export default {
	...base,
	base: "./",
	build: { emptyOutDir: true, minify: false, outDir: process.env["OUT"], rolldownOptions: { input: `${here}index.html` } },
	plugins: base.plugins.flat(9).filter((plugin) => plugin?.name !== "shivaedev:build-prerender"),
};
