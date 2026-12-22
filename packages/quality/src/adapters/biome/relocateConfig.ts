import { createRequire } from "node:module";
import { basename, dirname, resolve } from "node:path";
import { type Context, Effect, FileSystem, type PlatformError, Schema } from "effect";
import { cacheConfig } from "#biome/cacheConfig.ts";
import { LIFTED_PLUGINS, liftedPlugin } from "#biome/liftedPlugin.ts";
import { nonEffectPlugins } from "#biome/nonEffectPlugins.ts";
import { Compiler } from "#compiler/service.ts";

const ObjectConfig = Schema.Record(Schema.String, Schema.Unknown);

export const parseConfig = Effect.fn("Biome.parseConfig")(function* (path: string, text: string) {
	const compiler = yield* Compiler;
	const parsed = yield* compiler.readJson(text);
	return parsed._tag === "Parsed"
		? yield* Schema.decodeUnknownEffect(ObjectConfig)(parsed.value)
		: yield* Effect.die(new Error(`Cannot load ${path}: ${parsed.reason}.`));
});

function pluginPath(root: string, plugin: string, liftAdapters: boolean) {
	const path = resolve(root, plugin);
	return liftAdapters && LIFTED_PLUGINS.has(basename(path)) ? liftedPlugin(root, path) : Effect.succeed(path);
}

const writeConfig = Effect.fn("Biome.writeConfig")(function* (
	root: string,
	original: string,
	config: Readonly<Record<string, unknown>>,
	paths: Map<string, string>,
	nonEffectFolders: readonly string[],
	liftAdapters: boolean,
): Effect.fn.Return<string, PlatformError.PlatformError | Schema.SchemaError, Context.Service.Identifier<typeof Compiler> | FileSystem.FileSystem> {
	const existing = paths.get(original);
	if (existing !== undefined) {
		return existing;
	}
	const fs = yield* FileSystem.FileSystem;
	const require = createRequire(original);
	const extended: string[] = [];
	for (const specifier of Array.isArray(config.extends) ? config.extends : []) {
		const source = specifier.startsWith(".") ? resolve(dirname(original), specifier) : require.resolve(specifier);
		const inherited = yield* parseConfig(source, yield* fs.readFileString(source));
		extended.push(yield* writeConfig(root, source, inherited, paths, nonEffectFolders, liftAdapters));
	}
	const vcs = config.vcs ?? {};
	const generated = {
		...config,
		...(Array.isArray(config.extends) ? { extends: extended } : {}),
		...(Array.isArray(config.plugins)
			? {
					plugins: yield* Effect.forEach(nonEffectPlugins(config.plugins, nonEffectFolders), (plugin) =>
						Effect.map(pluginPath(root, typeof plugin === "string" ? plugin : plugin.path, liftAdapters), (located) =>
							typeof plugin === "string" ? located : { ...plugin, path: located },
						),
					),
				}
			: {}),
		vcs: Schema.is(ObjectConfig)(vcs)
			? {
					...vcs,
					root: typeof vcs.root === "string" ? resolve(root, vcs.root) : (vcs.root ?? root),
				}
			: vcs,
	};
	const path = yield* cacheConfig(root, JSON.stringify(generated), "json");
	paths.set(original, path);
	return path;
});

export function relocateConfig(
	root: string,
	original: string,
	config: Readonly<Record<string, unknown>>,
	nonEffectFolders: readonly string[] = [],
	liftAdapters = false,
) {
	return writeConfig(root, original, config, new Map(), nonEffectFolders, liftAdapters);
}
