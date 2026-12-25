import type { Plugin, ResolvedConfig } from "vite";
import { headScript } from "#adapters/headScript.ts";

const SHOW_THEME = 'import { showTheme } from "@shivaedev/react/client/showTheme.ts";\nshowTheme();\n';
const NAMES_A_THEME = /<html\b[^>]*\sdata-theme=["']?(?:dark|light|system)\b/iu;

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
			script ??= headScript(config, "virtual:shivaedev-theme", SHOW_THEME);
			return [{ children: await script, injectTo: "head", tag: "script" }];
		},
	};
}
