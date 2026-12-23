import { effectBoundary } from "#rules/effect/boundary.ts";
import { effectResolves } from "#test/effectPolicyFiles.ts";
import { repositoryShows, ruleStory } from "#test/ruleStory.ts";
import { assertThat } from "#testing/assertThat.ts";

const SHOP = {
	"node_modules/runner/index.d.ts": `export declare function register(name: string, run: (context: { readonly id: string }) => Promise<string>): void;
`,
	"node_modules/runner/package.json": '{ "name": "runner", "types": "index.d.ts" }',
	"src/adapters/again.ts": `import { load } from "./remote.ts";

export const again = (id: string) => load(id);
`,
	"src/adapters/remote.ts": `import { Effect } from "effect";

export async function load(id: string): Promise<string> {
	return id;
}
export const peek = (id: string): Promise<string> | undefined => (id === "" ? undefined : Promise.resolve(id));
export type Act = (action: () => Promise<void>) => Promise<void>;
export function bridge<A>(run: () => Promise<A>) {
	return Effect.promise(run);
}
export function view(id: string): string | Promise<string> {
	return id;
}
export function fetcher(): (url: string) => Promise<string> {
	return async (url) => url;
}
export const read = (id: string) => Effect.promise(() => load(id));
`,
	"src/test-support/kit.ts": `import { load } from "../adapters/remote.ts";

export const kit = (id: string) => load(id);
`,
	"src/work.ts": `import { Effect } from "effect";
import { register } from "runner";
import { type Act, bridge, fetcher, load, peek, read, view } from "./adapters/remote.ts";

export const first = (id: string) => load(id); // reported: Uses load(...), which src/adapters/remote.ts declares returning a Promise. Return an Effect from the adapter (Effect.tryPromise with a typed failure, or Effect.promise for a defect) so callers yield* it.
export function start(id: string) {
	void load(id); // reported: Uses load(...), which src/adapters/remote.ts declares returning a Promise. Return an Effect from the adapter
}
export const bridged = (id: string) => Effect.promise(() => load(id)); // reported: Uses load(...), which src/adapters/remote.ts declares returning a Promise. Return an Effect from the adapter
export const maybe = (id: string) => peek(id); // reported: Uses peek(...), which src/adapters/remote.ts declares returning a Promise. Return an Effect from the adapter
export const acted = (act: Act) => act(() => Promise.resolve()); // reported: Uses Promise-typed parameter (act) // reported: Uses act(...), which src/adapters/remote.ts declares returning a Promise. Return an Effect from the adapter

register("first", (context) => load(context.id));
register("second", function (context) {
	return load(context.id);
});
export const handed = (id: string) => bridge(() => load(id));
export const shown = (id: string) => view(id);
export const fetches = fetcher();
export const passed = { load };
export const effect = (id: string) => read(id);
`,
};

ruleStory.it(
	"effect/boundary reports a call in core code to an adapters/ function that returns a Promise, and accepts one that a library or an adapter asked for, a value that is not only a Promise and calls from adapters/ and test-support/",
	[effectResolves(), repositoryShows(SHOP)],
	function* ({ check, marked }) {
		yield* check(effectBoundary);

		yield* assertThat(yield* marked(), (actual) => actual.toEqual(SHOP));
	},
);
