import type { Plugin } from "vite";
import { scriptGroups } from "#scriptGroups.ts";

const LIBRARIES = new Set<string | undefined>([scriptGroups[0]?.name, "rolldown-runtime"]);

// The host reads the maps to name the source line of an error in the browser, and never sends them. A frame inside a library says little, and its map is the largest.
export function sourceMapPlugin(): Plugin {
	return {
		apply: "build",
		applyToEnvironment: ({ config }) => config.consumer === "client" && config.mode !== "native",
		configEnvironment: (name, _config, { mode }) =>
			name === "client" && mode !== "native"
				? { build: { rolldownOptions: { output: { sourcemapExcludeSources: true } }, sourcemap: "hidden" } }
				: undefined,
		generateBundle(_options, bundle) {
			for (const chunk of Object.values(bundle)) {
				if (chunk.type === "chunk" && LIBRARIES.has(chunk.name)) {
					delete bundle[`${chunk.fileName}.map`];
				}
			}
		},
		name: "shivaedev:build-source-maps",
	};
}
