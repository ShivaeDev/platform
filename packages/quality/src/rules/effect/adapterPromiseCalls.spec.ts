import { effectBoundary } from "#rules/effect/boundary.ts";
import { adapterPromiseAt, effectResolves, usesAt } from "#test/effectPolicyFiles.ts";
import { repositoryHas, ruleStory } from "#test/ruleStory.ts";
import { CLI_TIMEOUT } from "#testing/adapters/cli.ts";
import { assertThat } from "#testing/assertThat.ts";

const ADAPTER = {
	content: [
		'import { Effect } from "effect";',
		"export async function load(id: string): Promise<string> { return id; }",
		"export const peek = (id: string): Promise<string> | undefined => (id === '' ? undefined : Promise.resolve(id));",
		"export type Act = (action: () => Promise<void>) => Promise<void>;",
		"export function bridge<A>(run: () => Promise<A>) { return Effect.promise(run); }",
		"export function view(id: string): string | Promise<string> { return id; }",
		"export function fetcher(): (url: string) => Promise<string> { return async (url) => url; }",
		"export const read = (id: string) => Effect.promise(() => load(id));",
	].join("\n"),
	path: "src/adapters/remote.ts",
};

const LIBRARY = [
	{ content: '{"name":"runner","types":"index.d.ts"}', path: "node_modules/runner/package.json" },
	{
		content: "export declare function register(name: string, run: (context: { readonly id: string }) => Promise<string>): void;",
		path: "node_modules/runner/index.d.ts",
	},
];

ruleStory.it(
	"effect/boundary reports a call in core code to an adapters/ function that returns a Promise: returned, started and forgotten, bridged in core, a Promise or nothing, and through a callback type the adapter declares",
	[
		effectResolves(),
		repositoryHas(ADAPTER, {
			content: [
				'import { Effect } from "effect";',
				'import { type Act, load, peek } from "./adapters/remote.ts";',
				"export const first = (id: string) => load(id);",
				"export function start(id: string) { void load(id); }",
				"export const bridged = (id: string) => Effect.promise(() => load(id));",
				"export const maybe = (id: string) => peek(id);",
				"export const acted = (act: Act) => act(() => Promise.resolve());",
			].join("\n"),
			path: "src/work.ts",
		}),
	],
	function* ({ check }) {
		yield* assertThat(yield* check(effectBoundary), (actual) =>
			actual.toEqual([
				adapterPromiseAt("src/work.ts", 3, "load", "src/adapters/remote.ts"),
				adapterPromiseAt("src/work.ts", 4, "load", "src/adapters/remote.ts"),
				adapterPromiseAt("src/work.ts", 5, "load", "src/adapters/remote.ts"),
				adapterPromiseAt("src/work.ts", 6, "peek", "src/adapters/remote.ts"),
				usesAt("src/work.ts", 7, "Promise-typed parameter (act)"),
				adapterPromiseAt("src/work.ts", 7, "act", "src/adapters/remote.ts"),
			]),
		);
	},
	CLI_TIMEOUT,
);

ruleStory.it(
	"effect/boundary accepts adapters/ Promises returned to a library or adapter callback that asks for one, a union that is not only a Promise, a factory, a function passed along, an Effect and calls from adapters/ and test-support/",
	[
		effectResolves(),
		repositoryHas(
			...LIBRARY,
			ADAPTER,
			{
				content: [
					'import { register } from "runner";',
					'import { bridge, fetcher, load, read, view } from "./adapters/remote.ts";',
					'register("first", (context) => load(context.id));',
					'register("second", function (context) { return load(context.id); });',
					"export const bridged = (id: string) => bridge(() => load(id));",
					"export const shown = (id: string) => view(id);",
					"export const fetches = fetcher();",
					"export const passed = { load };",
					"export const effect = (id: string) => read(id);",
				].join("\n"),
				path: "src/work.ts",
			},
			{ content: 'import { load } from "./remote.ts";\nexport const again = (id: string) => load(id);', path: "src/adapters/again.ts" },
			{ content: 'import { load } from "../adapters/remote.ts";\nexport const kit = (id: string) => load(id);', path: "src/test-support/kit.ts" },
		),
	],
	function* ({ check }) {
		yield* assertThat(yield* check(effectBoundary), (actual) => actual.toEqual([]));
	},
	CLI_TIMEOUT,
);
