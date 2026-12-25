import { build, type ResolvedConfig } from "vite";
import { virtualEntry } from "#virtualEntry.ts";

// Bundled from the application's own packages, so @shivaedev/build never depends on them.
export async function headScript(config: ResolvedConfig, entry: string, code: string): Promise<string> {
	const built = await build({
		build: { copyPublicDir: false, modulePreload: false, rollupOptions: { input: entry, output: { format: "iife" } }, write: false },
		configFile: false,
		logLevel: "warn",
		mode: config.mode,
		plugins: [virtualEntry(entry, code)],
		resolve: { conditions: config.resolve.conditions },
		root: config.root,
	});
	const outputs = [built].flat().flatMap((each) => ("output" in each ? each.output : []));
	return outputs
		.map((each) => (each.type === "chunk" ? each.code : ""))
		.join("")
		.trim();
}
