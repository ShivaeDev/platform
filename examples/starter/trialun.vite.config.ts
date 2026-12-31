import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import { appViteConfig } from "@shivaedev/build/appViteConfig.ts";
const which = process.env.WHICH ?? "effectui";
const base = appViteConfig([tailwindcss(), react()]);
const byPackage = {
	name: "by-package",
	generateBundle(_o, bundle) {
		const sum = {};
		for (const chunk of Object.values(bundle)) for (const [id, m] of Object.entries(chunk.modules ?? {})) {
			const found = [...id.matchAll(/node_modules\/((?:@[^/]+\/)?[^/]+)/g)].pop()?.[1];
			const key = found === undefined ? (id.match(/packages\/([^/]+)/)?.[1] ? `platform:${id.match(/packages\/([^/]+)/)[1]}` : "app") : found === "effect" ? (id.includes("/ui/") ? "effect/ui" : "effect") : found;
			sum[key] = (sum[key] ?? 0) + m.renderedLength;
		}
		this.emitFile({ type: "asset", fileName: "by-package.json", source: JSON.stringify(Object.fromEntries(Object.entries(sum).sort((a, b) => b[1] - a[1])), null, 1) });
	},
};
export default {
	...base,
	plugins: [...base.plugins.flat(9).filter((p) => p?.name !== "shivaedev:build-prerender"), byPackage],
	build: { minify: false, manifest: true, outDir: `${process.env.OUT}/un-${which}`, emptyOutDir: true, rolldownOptions: { input: `${which}.html` } },
	preview: { host: "127.0.0.1", port: 5173, strictPort: true, proxy: base.server.proxy },
};
