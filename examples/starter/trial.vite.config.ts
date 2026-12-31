import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import { appViteConfig } from "@shivaedev/build/appViteConfig.ts";
const which = process.env.WHICH ?? "effectui";
const base = appViteConfig([tailwindcss(), react()]);
const byPackage = {
	name: "by-package",
	enforce: 'pre',
	load(id) { if (process.env.NOADMIN && id.split('?')[0].endsWith('/admin/src/client/adminApp.ts')) return 'export const adminApp = () => ({ routes: () => [] }); export const useAdminNavigation = () => []; export const adminScreen = () => ({}); export const adminHref = () => undefined; export const AdminLink = () => null;'; },
	buildEnd() { if (process.env.WHO) for (const id of this.getModuleIds()) if (/packages\/admin\/src/.test(id)) for (const i of this.getModuleInfo(id).importers) if (!/packages\/admin\/src/.test(i)) console.log('WHO', id.split('/packages/')[1], '<-', i.split('/effect-ui-trial/')[1]); },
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
	build: { manifest: true, outDir: `${process.env.OUT}/${which}`, emptyOutDir: true, rolldownOptions: { input: `${which}.html` } },
	preview: { host: "127.0.0.1", port: 5173, strictPort: true, proxy: base.server.proxy },
};
