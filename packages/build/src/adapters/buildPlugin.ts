import { Effect, Option } from "effect";
import type { EnvironmentModuleNode, HookHandler, HotUpdateOptions, Plugin, ResolvedConfig, Rollup, ViteDevServer } from "vite";
import { brotliPlugin } from "#adapters/brotliPlugin.ts";
import { bundleCheck } from "#adapters/bundleCheck.ts";
import { developmentCheck } from "#adapters/developmentCheck.ts";
import { phoneBarsPlugin } from "#adapters/phoneBarsPlugin.ts";
import { prerenderPlugin } from "#adapters/prerenderPlugin.ts";
import { generatorRuntime } from "#adapters/runNode.ts";
import { themePlugin } from "#adapters/themePlugin.ts";
import { type GenerateRound, type SettledRounds, type WatchedGeneration, watchedGeneration } from "#generateRound.ts";
import { sourceMapPlugin } from "#sourceMapPlugin.ts";

type HotUpdateContext = ThisParameterType<HookHandler<NonNullable<Plugin["hotUpdate"]>>>;

const GENERATOR = "shivaedev:build-generate";

interface GeneratorApi {
	readonly settled: () => Promise<SettledRounds>;
}

export async function settledRounds({ config }: ViteDevServer): Promise<SettledRounds | undefined> {
	const generator: Plugin<GeneratorApi> | undefined = config.plugins.find(({ name }) => name === GENERATOR);
	return await generator?.api?.settled();
}

function tellTheBrowser(environment: HotUpdateContext["environment"], devServer: ViteDevServer, refusal: Option.Option<string>, file: string) {
	if (Option.isSome(refusal)) {
		devServer.config.logger.error(refusal.value, { timestamp: true });
		environment.hot.send({ err: { message: refusal.value, plugin: "shivaedev:build", stack: "" }, type: "error" });
		return;
	}
	environment.hot.send({ path: "*", triggeredBy: file, type: "full-reload" });
}

function modulesOf(environment: HotUpdateContext["environment"], files: readonly string[]): readonly EnvironmentModuleNode[] {
	return files.flatMap((file) => [...(environment.moduleGraph.getModulesByFile(file) ?? [])]);
}

function generateFiles(): Plugin {
	const generator = generatorRuntime();
	let config: ResolvedConfig | undefined;
	let server: ViteDevServer | undefined;
	let generation: Promise<WatchedGeneration> | undefined;
	let outputs = new Set<string>();
	let refusalShown = false;
	// Vite asks each environment about one change with the same `read`, and one round answers them all.
	const rounds = new WeakMap<HotUpdateOptions["read"], Promise<Option.Option<GenerateRound>>>();
	async function watched() {
		generation ??= generator.run(watchedGeneration(config?.root ?? "."));
		return await generation;
	}
	function remember(round: GenerateRound) {
		outputs = new Set([...outputs, ...round.outputs]);
		if (server !== undefined) {
			const root = server.config.root;
			server.watcher.add(round.inputs.filter((file) => !file.startsWith(root)));
		}
		return round;
	}
	const api: GeneratorApi = {
		async settled() {
			const { first, settled } = await watched();
			return await generator.run(Effect.andThen(first, settled));
		},
	};
	return {
		api,
		async buildStart(this: Rollup.PluginContext) {
			const { first } = await watched();
			const round = remember(await generator.run(first));
			if (Option.isSome(round.refusal)) {
				this.error(round.refusal.value);
			}
		},
		closeBundle: generator.close,
		configResolved(resolved) {
			config = resolved;
		},
		async configureServer(devServer) {
			server = devServer;
			const { sources } = await watched();
			if (!sources.startsWith(devServer.config.root)) {
				devServer.watcher.add(sources);
			}
		},
		enforce: "pre",
		async hotUpdate(this: HotUpdateContext, { file, modules, read, server: devServer }) {
			// A run hands Vite the modules of each file it rewrites and reloads the page when it creates one, since a page may have failed
			// to resolve it, so the watcher's own event for that write would reload twice.
			if (outputs.has(file)) {
				return [];
			}
			const known = outputs;
			const { changed } = await watched();
			const running = rounds.get(read) ?? generator.run(changed(file));
			rounds.set(read, running);
			const round = Option.map(await running, remember);
			if (Option.isNone(round)) {
				return;
			}
			const { changed: rewritten, refusal } = round.value;
			const affected: EnvironmentModuleNode[] = [...modules, ...modulesOf(this.environment, rewritten)];
			const takesRefusalOff = refusalShown && affected.length === 0;
			const told = Option.isSome(refusal) || takesRefusalOff || rewritten.some((output) => !known.has(output));
			if (this.environment.config.consumer === "client") {
				refusalShown = Option.isSome(refusal);
				if (told) {
					tellTheBrowser(this.environment, devServer, refusal, file);
				}
			}
			return told ? [] : affected;
		},
		name: GENERATOR,
	};
}

export function buildPlugin(): Plugin[] {
	return [generateFiles(), bundleCheck(), developmentCheck(), phoneBarsPlugin(), prerenderPlugin(), sourceMapPlugin(), themePlugin(), brotliPlugin()];
}
