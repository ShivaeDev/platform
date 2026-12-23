import { effectBoundary } from "#rules/effect/boundary.ts";
import { repositoryShows, ruleStory } from "#test/ruleStory.ts";
import { assertThat } from "#testing/assertThat.ts";

const SHOP = {
	"node_modules/@shivaedev/test-story/package.json": '{ "name": "@shivaedev/test-story", "types": "visit.d.ts" }',
	"node_modules/@shivaedev/test-story/visit.d.ts": "export declare function visit(url: string): Promise<string>;\n",
	"package.json": '{ "dependencies": { "@shivaedev/test-story": "*" } }',
	"src/later.ts": "export const later = (id: string) => Promise.resolve(id);\n",
	"src/work.ts": `import { Effect } from "effect";
import * as Remote from "@remote/sdk/http";
import { visit } from "@shivaedev/test-story/visit.ts";
import { client, get, label } from "remote-client";
import { sql } from "remote-sql";
import { later } from "./later.ts";

export const load = (id: string) => Effect.tryPromise({ try: () => get(id), catch: (cause) => cause }); // reported: Promise bridge to the library remote-client
export const lookup = (id: string) => Effect.promise(() => client.load(id)); // reported: Promise bridge to the library remote-client
export const send = Effect.tryPromise(Remote.send); // reported: Promise bridge to the library @remote/sdk/http
export const rows = Effect.tryPromise(() => sql\`select 1\`); // reported: Promise bridge to the library remote-sql

interface Queue { create(name: string): Promise<void> }
export const title = (id: string) => Effect.succeed(label(id));
export const create = (queue: Queue) => Effect.tryPromise(() => queue.create("jobs"));
export const wait = (id: string) => Effect.promise(() => later(id));
export const loaded = Effect.promise(() => import("remote-client"));
export const own = Effect.promise(() => import("./later.ts"));
export const page = Effect.tryPromise(() => visit("/"));
`,
};

ruleStory.it(
	"effect/boundary reports a Promise bridge to an imported outside library, and accepts one to the repository's own code or interface, to a dynamic import or to an installed @shivaedev package",
	[repositoryShows(SHOP)],
	function* ({ check, marked }) {
		yield* check(effectBoundary);

		yield* assertThat(yield* marked(), (actual) => actual.toEqual(SHOP));
	},
);
