import { Option } from "effect";
import type { Plugin, Rollup } from "vite";
import { loadsTailwind, uncoloredNames, withFrameworkStyles } from "#frameworkStyles.ts";

const ADMIN_STYLES = "@shivaedev/admin/tailwind.css";
const FEEDBACK_STYLES = "@shivaedev/feedback/tailwind.css";
const CSS_FILE = /\.css(?:$|\?)/u;

export function stylesPlugin(): Plugin {
	let styles = Option.none<string>();
	return {
		enforce: "pre",
		generateBundle: {
			async handler(this: Rollup.PluginContext, _options, bundle) {
				if (Option.isNone(styles)) {
					return;
				}
				const assets = Object.values(bundle).flatMap((file) =>
					file.type === "asset" && file.fileName.endsWith(".css") ? [String(file.source)] : [],
				);
				const missing = uncoloredNames(assets.join("\n"), await this.fs.readFile(styles.value, { encoding: "utf8" }));
				if (missing.length > 0) {
					this.error(
						`The stylesheet gives no color to ${missing.join(", ")}, so what uses it shows none. Give each a value in :root, beside the application's other colors.`,
					);
				}
			},
			order: "post",
		},
		name: "shivaedev:build-styles",
		async transform(this: Rollup.PluginContext, code, id) {
			const resolved = CSS_FILE.test(id) && loadsTailwind(code) ? await this.resolve(ADMIN_STYLES, id) : null;
			if (resolved === null) {
				return null;
			}
			styles = Option.some(resolved.id);
			// An application may lack this package.
			const feedback = (await this.resolve(FEEDBACK_STYLES, id)) === null ? [] : [FEEDBACK_STYLES];
			return { code: withFrameworkStyles(code, [ADMIN_STYLES, ...feedback]), map: null };
		},
	};
}
