import { PassThrough } from "node:stream";
import { fileURLToPath } from "node:url";
import { stripVTControlCharacters } from "node:util";
import * as VitestNode from "vitest/node";
import { loadedByNode } from "@shivaedev/quality/loadedByNode.ts";
import { importViolations } from "#test/importViolations.ts";

const packageRoot = fileURLToPath(new URL("../..", import.meta.url));

export interface StoriesRun {
	readonly allowOnly?: boolean;
	readonly env?: Readonly<Record<string, string>>;
	readonly environment?: string;
	readonly guardImports?: boolean;
	readonly include: string;
	readonly root?: string;
	readonly testNamePattern?: string;
}

export interface StoryResult {
	readonly causes: readonly (string | undefined)[];
	readonly diffs: readonly (string | undefined)[];
	readonly errors: readonly string[];
	readonly name: string;
	readonly stacks: readonly string[];
	readonly state: string;
}

export interface StoriesOutcome {
	readonly moduleErrors: readonly string[];
	readonly stories: readonly StoryResult[];
	readonly warnings: readonly string[];
}

export async function runStories({
	allowOnly = false,
	env = {},
	environment,
	include,
	root = packageRoot,
	guardImports = false,
	testNamePattern,
}: StoriesRun): Promise<StoriesOutcome> {
	const stderr = new PassThrough();
	const warnings: string[] = [];
	stderr.on("data", (chunk: Buffer) => warnings.push(chunk.toString()));
	const vitest = await VitestNode.createVitest(
		{
			allowOnly,
			config: false,
			env: { ...env },
			...(environment === undefined ? {} : { environment }),
			...(environment === undefined && !guardImports ? loadedByNode : { experimental: { importDurations: { limit: guardImports ? 10_000 : 0 } } }),
			include: [include],
			reporters: [],
			root,
			watch: false,
			...(testNamePattern === undefined ? {} : { testNamePattern }),
		},
		{ resolve: { conditions: ["@shivaedev/source"] }, ssr: { resolve: { conditions: ["@shivaedev/source"] } } },
		{ stderr, stdout: new PassThrough() },
	);
	try {
		const { testModules } = await vitest.start();
		return {
			moduleErrors: [
				...(guardImports ? importViolations(testModules) : []),
				...testModules.flatMap((module) => module.errors().map((error) => error.message)),
				...vitest.state.getUnhandledErrors().map((error) => (error instanceof Error ? error.message : String(error))),
			],
			stories: testModules.flatMap((module) =>
				[...module.children.allTests()].map((test) => {
					const errors = test.result().errors ?? [];
					return {
						causes: errors.map(({ cause }) => cause?.message),
						diffs: errors.map(({ diff }) => (diff === undefined ? undefined : stripVTControlCharacters(diff))),
						errors: errors.map((error) => error.message),
						name: test.name,
						stacks: errors.map(({ stack }) => stack ?? ""),
						state: test.result().state,
					};
				}),
			),
			warnings,
		};
	} finally {
		await vitest.close();
	}
}
