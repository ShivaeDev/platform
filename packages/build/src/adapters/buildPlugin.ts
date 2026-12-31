import { Option } from "effect";
import type { EnvironmentModuleNode, HookHandler, Plugin, ResolvedConfig, Rollup, ViteDevServer } from "vite";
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
	readonly settled: () => Promise<SettledRounds | undefined>;
}

export async function settledRounds({ config }: ViteDevServer): Promise<SettledRounds | undefined> {
	const generator: Plugin<GeneratorApi> | undefined = config.plugins.find(({ name }) => name === GENERATOR);
	return await generator?.api?.settled();
}

interface SharedRound {
	readonly round: Promise<Option.Option<GenerateRound>>;
	seenBy: number;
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
	let started: Promise<GenerateRound> | undefined;
	let outputs = new Set<string>();
	let refusalShown = false;
	const sharedByEnvironments = new Map<string, SharedRound>();
	function remember(round: GenerateRound) {
		outputs = new Set([...outputs, ...round.outputs]);
		if (server !== undefined) {
			const root = server.config.root;
			server.watcher.add(round.inputs.filter((file) => !file.startsWith(root)));
		}
		return round;
	}
	function sharedRound(changed: WatchedGeneration["changed"], file: string, timestamp: number, environments: number) {
		const key = `${timestamp}\u0000${file}`;
		const entry = sharedByEnvironments.get(key) ?? { round: generator.run(changed(file)), seenBy: 0 };
		entry.seenBy += 1;
		sharedByEnvironments.set(key, entry);
		if (entry.seenBy === environments) {
			sharedByEnvironments.delete(key);
		}
		return entry.round;
	}
	async function firstRound({ run }: WatchedGeneration) {
		started ??= generator.run(run);
		return await started;
	}
	const api: GeneratorApi = {
		async settled() {
			const watched = await generation;
			if (watched === undefined) {
				return;
			}
			await firstRound(watched);
			return await generator.run(watched.settled);
		},
	};
	return {
		api,
		async buildStart(this: Rollup.PluginContext) {
			generation ??= generator.run(watchedGeneration(config?.root ?? "."));
			const round = remember(await firstRound(await generation));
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
			generation ??= generator.run(watchedGeneration(devServer.config.root));
			const { sources } = await generation;
			if (!sources.startsWith(devServer.config.root)) {
				devServer.watcher.add(sources);
			}
		},
		enforce: "pre",
		async hotUpdate(this: HotUpdateContext, { file, modules, server: devServer, timestamp }) {
			// A run hands Vite the modules of each file it rewrites and reloads the page when it creates one, since a page may have failed
			// to resolve it, so the watcher's own event for that write would reload twice.
			if (outputs.has(file)) {
				return [];
			}
			if (generation === undefined) {
				return;
			}
			const known = outputs;
			const { changed } = await generation;
			const round = Option.map(await sharedRound(changed, file, timestamp, Object.keys(devServer.environments).length), remember);
			if (Option.isNone(round)) {
				return;
			}
			const { changed: rewritten, refusal } = round.value;
			const affected: EnvironmentModuleNode[] = [...modules, ...modulesOf(this.environment, rewritten)];
			// A repair that restores the last generated files affects no module, and only a message from Vite takes the refusal off the page.
			const repaired = refusalShown && affected.length === 0;
			const told = Option.isSome(refusal) || repaired || rewritten.some((output) => !known.has(output));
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
