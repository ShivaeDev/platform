import { join, resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { Option } from "effect";
import { build, type Plugin, type ResolvedConfig } from "vite";
import { runNode } from "#adapters/runNode.ts";
import { prerenderEntry } from "#prerenderEntry.ts";
import { virtualEntry } from "#virtualEntry.ts";

const ENTRY = "virtual:shivaedev-prerender";
const RENDER_FILE = "render.mjs";
let renders = 0;

function renderEntry(entry: string): Plugin {
	return virtualEntry(
		ENTRY,
		`import { Effect } from "effect";\nimport { prerender } from ${JSON.stringify(entry)};\nexport const render = () => Effect.runPromise(prerender);\n`,
	);
}

// The server bundle bundles the application and the @shivaedev packages and leaves every other package to Node, so the pages render
// with the effect, react and react-dom the application itself installed, and @shivaedev/build never depends on @shivaedev/react.
async function renderedPages(config: ResolvedConfig, entry: string): Promise<unknown> {
	const outDir = join(config.root, "node_modules", ".shivaedev", "prerender");
	await build({
		build: { copyPublicDir: false, emptyOutDir: true, outDir, rollupOptions: { input: ENTRY, output: { entryFileNames: RENDER_FILE } }, ssr: true },
		configFile: config.configFile ?? false,
		logLevel: "warn",
		mode: config.mode,
		plugins: [renderEntry(entry)],
		root: config.root,
		ssr: {
			noExternal: [/^@shivaedev\//u],
			resolve: { conditions: [...new Set([...config.resolve.conditions.filter((condition) => condition !== "browser"), "node"])] },
		},
	});
	renders += 1;
	const rendered: { readonly render: () => Promise<unknown> } = await import(`${pathToFileURL(join(outDir, RENDER_FILE)).href}?build=${renders}`);
	return rendered.render();
}

export function prerenderPlugin(): Plugin {
	let config: ResolvedConfig | undefined;
	return {
		apply: "build",
		applyToEnvironment: (environment) => environment.config.consumer === "client",
		async closeBundle() {
			if (config === undefined || config.build.ssr !== false || !config.build.write || config.mode === "native") {
				return;
			}
			const entry = await runNode(prerenderEntry(config.root));
			if (Option.isNone(entry)) {
				return;
			}
			const pages = await renderedPages(config, entry.value);
			// Only a build draws pictures, so the dev server never loads what draws them.
			const { writePrerendered } = await import("#writePrerendered.ts");
			await runNode(writePrerendered(resolve(config.root, config.build.outDir), pages));
		},
		configResolved(resolved) {
			config = resolved;
		},
		name: "shivaedev:build-prerender",
	};
}
