import { join, posix } from "node:path";
import { Effect } from "effect";
import type { initializeCompiler } from "#compiler/initialize.ts";
import { nearestHolding } from "#compiler/nearestHolding.ts";
import { resolutionOptions } from "#compiler/resolutionOptions.ts";

export interface ModuleRequest {
	readonly from: string;
	readonly specifier: string;
}

const RELATIVE = /^\.\.?(?:\/|$)/u;

// Files of one package that name the same module get the same answer, and each request waits for the compiler's process, so every distinct question is asked once and all of them together.
export function resolveModules({ api }: Effect.Success<typeof initializeCompiler>) {
	return Effect.fn("Compiler.resolveModules")(function* (root: string, requests: readonly ModuleRequest[]) {
		const directories = requests.map(({ from }) => posix.dirname(from));
		const configured = yield* nearestHolding(root, "tsconfig.json", directories);
		const packaged = yield* nearestHolding(root, "package.json", directories);
		const resolvers = yield* Effect.acquireRelease(
			Effect.sync(
				() =>
					new Map(
						[...new Set(directories.map(configured))].map((folder) => [folder, api.createModuleResolver(resolutionOptions(api, root, folder))]),
					),
			),
			(created) => Effect.sync(() => api.batch(...[...created.values()].map((resolver) => resolver.dispose.gen()))),
		);
		const questions = requests.map(({ from, specifier }) => {
			const directory = posix.dirname(from);
			const asking = RELATIVE.test(specifier) ? directory : (packaged(directory) ?? directory);
			return { asking, config: configured(directory), key: JSON.stringify([configured(directory), asking, specifier]), specifier };
		});
		const distinct = [...new Map(questions.map((question) => [question.key, question])).values()];
		const answers = api.batch(
			...distinct.flatMap(({ asking, config, specifier }) => resolvers.get(config)?.resolveModuleName.gen(specifier, join(root, asking)) ?? []),
		);
		const found = new Map(distinct.map(({ key }, index) => [key, answers[index]?.resolvedModule?.resolvedFileName]));
		return questions.map(({ key }) => found.get(key));
	}, Effect.scoped);
}
