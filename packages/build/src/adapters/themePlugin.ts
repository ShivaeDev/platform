import { build, type Plugin, type ResolvedConfig } from "vite";
import { virtualEntry } from "#virtualEntry.ts";

const ENTRY = "virtual:shivaedev-theme";
const SHOW_THEME = 'import { showTheme } from "@shivaedev/react/client/showTheme.ts";\nshowTheme();\n';
const NAMES_A_THEME = /<html\b[^>]*\sdata-theme=["']?(?:dark|light|system)\b/iu;

// Bundled from the application's own @shivaedev/react, so @shivaedev/build never depends on it.
async function themeScript(config: ResolvedConfig): Promise<string> {
	const built = await build({
		build: { copyPublicDir: false, modulePreload: false, rollupOptions: { input: ENTRY, output: { format: "iife" } }, write: false },
		configFile: false,
		logLevel: "warn",
		mode: config.mode,
		plugins: [virtualEntry(ENTRY, SHOW_THEME)],
		resolve: { conditions: config.resolve.conditions },
		root: config.root,
	});
	const outputs = [built].flat().flatMap((each) => ("output" in each ? each.output : []));
	return outputs.map((each) => (each.type === "chunk" ? each.code : "")).join("");
}

export function themePlugin(): Plugin {
	let config: ResolvedConfig | undefined;
	let script: Promise<string> | undefined;
	return {
		configResolved(resolved) {
			config = resolved;
		},
		name: "shivaedev:build-theme",
		async transformIndexHtml(html) {
			if (config === undefined || !NAMES_A_THEME.test(html)) {
				return;
			}
			script ??= themeScript(config);
			return [{ children: (await script).trim(), injectTo: "head", tag: "script" }];
		},
	};
}
