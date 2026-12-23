import { effectBoundary } from "#rules/effect/boundary.ts";
import { effectResolves } from "#test/effectPolicyFiles.ts";
import { repositoryShows, ruleStory } from "#test/ruleStory.ts";
import { assertThat } from "#testing/assertThat.ts";

const SHOP = {
	"node_modules/@shivaedev/test-story/package.json": '{ "name": "@shivaedev/test-story", "types": "visit.d.ts" }',
	"node_modules/@shivaedev/test-story/visit.d.ts": `export declare function visit(url: string): Promise<string>;
`,
	"node_modules/remote/global.d.ts": `export {};
declare global {
	function ping(): Promise<void>;
}
`,
	"node_modules/remote/index.d.ts": `export declare function get(id: string): Promise<string>;
export declare function label(id: string): string;
export declare const cache: { peek(id: string): PromiseLike<string> | undefined };
export interface Client { load(id: string): Promise<string> }
export declare class APIPromise<T> extends Promise<T> { withResponse(): Promise<{ data: T }> }
export declare const api: {
	list(): APIPromise<string[]>;
	find(id: string): { readonly id: string } & Promise<string>;
};
`,
	"node_modules/remote/package.json": '{ "name": "remote", "types": "index.d.ts" }',
	"node_modules/view/index.d.ts": `type AwaitedNode = string | number | undefined;
export type ViewNode = string | number | undefined | Promise<AwaitedNode>;
export declare function toArray(node: ViewNode): Exclude<ViewNode, undefined>[];
declare global {
	function fetch(address: string): Promise<Response>;
}
`,
	"node_modules/view/package.json": '{ "name": "view", "types": "index.d.ts" }',
	"node_modules/wrap/index.d.ts": `export declare function traced<TArgs extends unknown[], TResult>(body: (...args: TArgs) => TResult): (...args: TArgs) => TResult;
`,
	"node_modules/wrap/package.json": '{ "name": "wrap", "types": "index.d.ts" }',
	"package.json": '{ "workspaces": ["packages/*"] }',
	"packages/tool/node_modules/@types/device/index.d.ts": `declare module "device:files" {
	export function rm(path: string): Promise<void>;
}
`,
	"packages/tool/node_modules/@types/device/package.json": '{ "name": "@types/device", "types": "index.d.ts" }',
	"packages/tool/package.json": '{ "name": "@demo/tool" }',
	"packages/tool/script/clean.ts": `import { rm } from "device:files";

export const clean = (path: string) => rm(path); // reported: Uses rm(...), a library call that returns a Promise
`,
	"packages/tool/tsconfig.json": '{ "compilerOptions": { "module": "esnext", "moduleResolution": "bundler", "types": ["device"] } }',
	"src/adapters/act.ts": `export type Act = (action: () => Promise<void>) => PromiseLike<void>;
`,
	"src/adapters/calls.ts": `import { Effect } from "effect";
import { cache, type Client, get } from "remote";

export const load = (id: string) => get(id);
export const peek = (id: string) => Effect.sync(() => cache.peek(id));
export const lookup = (client: Client, id: string) => Effect.tryPromise(() => client.load(id));
`,
	"src/calls.ts": `import { Effect } from "effect";
import { cache, type Client, get } from "remote";

export const load = (id: string) => get(id); // reported: Uses get(...), a library call that returns a Promise
export const peek = (id: string) => Effect.sync(() => cache.peek(id)); // reported: Uses cache.peek(...), a library call that returns a Promise
export const lookup = (client: Client, id: string) => Effect.tryPromise(() => client.load(id)); // reported: Uses client.load(...), a library call that returns a Promise
`,
	"src/main.ts": `import { Effect } from "effect";

export const result = Effect.runPromise(Effect.void);
`,
	"src/shop.ts": `import { Effect } from "effect";
import { api, get, label } from "remote";
import "remote/global.d.ts";
import { visit } from "@shivaedev/test-story/visit.ts";

export const list = () => api.list(); // reported: Uses api.list(...), a library call that returns a Promise
export const find = (id: string) => api.find(id); // reported: Uses api.find(...), a library call that returns a Promise
export const bridged = (id: string) => Effect.tryPromise(() => get(id)); // reported: Uses Promise bridge to the library remote.
export async function read(id: string) { // reported: Uses async function
	return await get(id); // reported: Uses await.
}

export const title = (id: string) => Effect.succeed(label(id));
export const signal = () => ping();
export const later = (id: string) => Promise.resolve(id);
export const page = () => visit("/");
`,
	"src/start.ts": `import { wait } from "./wait.ts";

export const start = () => wait({ act: (action) => action() }); // reported: Uses Promise-typed parameter (action)
`,
	"src/view.ts": `import { toArray, type ViewNode } from "view";

export const client = (fetch: typeof globalThis.fetch) => fetch; // reported: Uses Promise-typed parameter (fetch)
export const shown = (node: ViewNode) => node !== undefined;
export const titled = (node: ViewNode | null) => node !== null;
export const filled = (node: ViewNode) => toArray(node).filter((item) => item !== "");
`,
	"src/wait.ts": `import { traced } from "wrap";
import type { Act } from "./adapters/act.ts";

export const wait = traced((options: { readonly act: Act }) => options);
`,
	"src/work.test.ts": `import { get } from "remote";

export const load = (id: string) => get(id);
`,
};

ruleStory.it(
	"effect/boundary reports a library call or a parameter that gives core code a Promise, once where a bridge or an await already shows it, and accepts host globals, @shivaedev packages, plain values, a library's node type, adapters/, tests and an entry point",
	[effectResolves(), repositoryShows(SHOP)],
	function* ({ check, marked }) {
		yield* check(effectBoundary);

		yield* assertThat(yield* marked(), (actual) => actual.toEqual(SHOP));
	},
);
