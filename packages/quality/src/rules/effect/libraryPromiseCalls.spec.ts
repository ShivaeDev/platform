import { effectBoundary } from "#rules/effect/boundary.ts";
import { effectResolves, usesAt } from "#test/effectPolicyFiles.ts";
import { ruleCases } from "#test/ruleCases.ts";
import { repositoryHas, ruleStory } from "#test/ruleStory.ts";
import { assertThat } from "#testing/assertThat.ts";

const repository = ruleCases.repository();

const LIBRARY = [
	{ content: '{"name":"remote","types":"index.d.ts"}', path: "node_modules/remote/package.json" },
	{
		content: [
			"export declare function get(id: string): Promise<string>;",
			"export declare function label(id: string): string;",
			"export declare const cache: { peek(id: string): PromiseLike<string> | undefined };",
			"export interface Client { load(id: string): Promise<string> }",
		].join("\n"),
		path: "node_modules/remote/index.d.ts",
	},
];

const CALLS = [
	'import { Effect } from "effect";',
	'import { cache, type Client, get } from "remote";',
	"export const load = (id: string) => get(id);",
	"export const peek = (id: string) => Effect.sync(() => cache.peek(id));",
	"export const lookup = (client: Client, id: string) => Effect.tryPromise(() => client.load(id));",
].join("\n");

ruleCases.it(
	"effect/boundary reports a returned library Promise, a PromiseLike union and a received client's method inside Effect.tryPromise in core code",
	[repository.has(...LIBRARY, { content: CALLS, path: "src/work.ts" })],
	function* ({ check }) {
		yield* assertThat(yield* check(effectBoundary), (actual) =>
			actual.toEqual([
				usesAt("src/work.ts", 3, "get(...), a library call that returns a Promise"),
				usesAt("src/work.ts", 4, "cache.peek(...), a library call that returns a Promise"),
				usesAt("src/work.ts", 5, "client.load(...), a library call that returns a Promise"),
			]),
		);
	},
);

const SDK = [
	{ content: '{"name":"sdk","types":"index.d.ts"}', path: "node_modules/sdk/package.json" },
	{
		content: [
			"export declare class APIPromise<T> extends Promise<T> { withResponse(): Promise<{ data: T }> }",
			"export declare const api: {",
			"\tlist(): APIPromise<string[]>;",
			"\tfind(id: string): { readonly id: string } & Promise<string>;",
			"};",
		].join("\n"),
		path: "node_modules/sdk/index.d.ts",
	},
	{
		content: 'import { api } from "sdk";\nexport const list = () => api.list();\nexport const find = (id: string) => api.find(id);',
		path: "src/work.ts",
	},
];

ruleCases.it(
	"effect/boundary reports a library call that returns a Promise subclass or an intersection with a Promise in core code",
	[repository.has(...SDK)],
	function* ({ check }) {
		yield* assertThat(yield* check(effectBoundary), (actual) =>
			actual.toEqual([
				usesAt("src/work.ts", 2, "api.list(...), a library call that returns a Promise"),
				usesAt("src/work.ts", 3, "api.find(...), a library call that returns a Promise"),
			]),
		);
	},
);

ruleCases.it(
	"effect/boundary gives one finding for a library Promise that a bridge or an await already shows",
	[
		repository.has(...LIBRARY, {
			content: [
				'import { Effect } from "effect";',
				'import { get } from "remote";',
				"export const load = (id: string) => Effect.tryPromise(() => get(id));",
				"export async function read(id: string) {",
				"\treturn await get(id);",
				"}",
			].join("\n"),
			path: "src/work.ts",
		}),
	],
	function* ({ check }) {
		yield* assertThat(yield* check(effectBoundary), (actual) =>
			actual.toEqual([
				usesAt("src/work.ts", 3, "Promise bridge to the library remote"),
				usesAt("src/work.ts", 4, "async function"),
				usesAt("src/work.ts", 5, "await"),
			]),
		);
	},
);

ruleCases.it(
	"effect/boundary accepts library calls that return a Promise under adapters/",
	[repository.has(...LIBRARY, { content: CALLS, path: "src/adapters/work.ts" })],
	function* ({ check }) {
		yield* assertThat(yield* check(effectBoundary), (actual) => actual.toEqual([]));
	},
);

ruleCases.it(
	"effect/boundary accepts a library call that returns a plain value in core code",
	[
		repository.has(...LIBRARY, {
			content: 'import { Effect } from "effect";\nimport { label } from "remote";\nexport const title = (id: string) => Effect.succeed(label(id));',
			path: "src/work.ts",
		}),
	],
	function* ({ check }) {
		yield* assertThat(yield* check(effectBoundary), (actual) => actual.toEqual([]));
	},
);

ruleCases.it(
	"effect/boundary accepts Promises from host globals, TypeScript's default library, installed @shivaedev packages and test files in core code",
	[
		repository.has(
			...LIBRARY,
			{ content: "export {};\ndeclare global {\n\tfunction ping(): Promise<void>;\n}", path: "node_modules/remote/global.d.ts" },
			{ content: '{"name":"@shivaedev/test-story","types":"visit.d.ts"}', path: "node_modules/@shivaedev/test-story/package.json" },
			{ content: "export declare function visit(url: string): Promise<string>;", path: "node_modules/@shivaedev/test-story/visit.d.ts" },
			{
				content: [
					'import "remote/global.d.ts";',
					'import { visit } from "@shivaedev/test-story/visit.ts";',
					"export const signal = () => ping();",
					"export const later = (id: string) => Promise.resolve(id);",
					'export const page = () => visit("/");',
				].join("\n"),
				path: "src/work.ts",
			},
			{ content: 'import { get } from "remote";\nexport const load = (id: string) => get(id);', path: "src/work.test.ts" },
		),
	],
	function* ({ check }) {
		yield* assertThat(yield* check(effectBoundary), (actual) => actual.toEqual([]));
	},
);

ruleCases.it(
	"effect/boundary accepts Effect.runPromise at an entry point when Effect's declarations resolve",
	[
		repository.case(
			effectResolves(),
			repositoryHas({ content: 'import { Effect } from "effect";\nexport const result = Effect.runPromise(Effect.void);', path: "src/main.ts" }),
		),
	],
	function* ({ check }) {
		yield* assertThat(yield* check(effectBoundary), (actual) => actual.toEqual([]));
	},
);

ruleCases.it(
	"effect/boundary reports a parameter typed as the host's fetch and accepts one typed as a library's node, whole, optional or with members taken out",
	[
		repository.has(
			{ content: '{"name":"view","types":"index.d.ts"}', path: "node_modules/view/package.json" },
			{
				content: [
					"type AwaitedNode = string | number | undefined;",
					"export type ViewNode = string | number | undefined | Promise<AwaitedNode>;",
					"export declare function toArray(node: ViewNode): Exclude<ViewNode, undefined>[];",
					"declare global {",
					"\tfunction fetch(address: string): Promise<Response>;",
					"}",
				].join("\n"),
				path: "node_modules/view/index.d.ts",
			},
			{
				content: [
					'import { toArray, type ViewNode } from "view";',
					"export const client = (fetch: typeof globalThis.fetch) => fetch;",
					"export const shown = (node: ViewNode) => node !== undefined;",
					"export const titled = (node: ViewNode | null) => node !== null;",
					'export const filled = (node: ViewNode) => toArray(node).filter((item) => item !== "");',
				].join("\n"),
				path: "src/view.ts",
			},
		),
	],
	function* ({ check }) {
		yield* assertThat(yield* check(effectBoundary), (actual) => actual.toEqual([usesAt("src/view.ts", 2, "Promise-typed parameter (fetch)")]));
	},
);

ruleCases.it(
	"effect/boundary reports a callback parameter whose Promise type comes through a library's generic function",
	[
		repository.has(
			{ content: '{"name":"wrap","types":"index.d.ts"}', path: "node_modules/wrap/package.json" },
			{
				content: "export declare function traced<TArgs extends unknown[], TResult>(body: (...args: TArgs) => TResult): (...args: TArgs) => TResult;",
				path: "node_modules/wrap/index.d.ts",
			},
			{ content: "export type Act = (action: () => Promise<void>) => PromiseLike<void>;", path: "src/adapters/act.ts" },
			{
				content: [
					'import { traced } from "wrap";',
					'import type { Act } from "./adapters/act.ts";',
					"export const wait = traced((options: { readonly act: Act }) => options);",
				].join("\n"),
				path: "src/wait.ts",
			},
			{ content: 'import { wait } from "./wait.ts";\nexport const start = () => wait({ act: (action) => action() });', path: "src/start.ts" },
		),
	],
	function* ({ check }) {
		yield* assertThat(yield* check(effectBoundary), (actual) => actual.toEqual([usesAt("src/start.ts", 2, "Promise-typed parameter (action)")]));
	},
);

ruleStory.it(
	"effect/boundary reports a Promise from a module that only the types named in the package's tsconfig.json declare",
	[
		repositoryHas(
			{ content: '{"name":"@demo/workspace","workspaces":["packages/*"]}', path: "package.json" },
			{ content: '{"name":"@demo/tool"}', path: "packages/tool/package.json" },
			{ content: '{"compilerOptions":{"module":"esnext","moduleResolution":"bundler","types":["device"]}}', path: "packages/tool/tsconfig.json" },
			{ content: '{"name":"@types/device","types":"index.d.ts"}', path: "packages/tool/node_modules/@types/device/package.json" },
			{
				content: 'declare module "device:files" {\n\texport function rm(path: string): Promise<void>;\n}',
				path: "packages/tool/node_modules/@types/device/index.d.ts",
			},
			{ content: 'import { rm } from "device:files";\nexport const clean = (path: string) => rm(path);', path: "packages/tool/script/clean.ts" },
		),
	],
	function* ({ check }) {
		yield* assertThat(yield* check(effectBoundary), (actual) =>
			actual.toEqual([usesAt("packages/tool/script/clean.ts", 2, "rm(...), a library call that returns a Promise")]),
		);
	},
);
