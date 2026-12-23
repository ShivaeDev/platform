import { serviceParameters } from "#rules/effect/serviceParameters.ts";
import { effectResolves } from "#test/effectPolicyFiles.ts";
import { repositoryLinks, repositoryShows, ruleStory } from "#test/ruleStory.ts";
import { assertThat } from "#testing/assertThat.ts";

const CONSUMER = {
	"node_modules/@antumbra/installed/dist/Mail.d.ts": `import type { Context, Effect } from "effect";

export interface MailShape { readonly send: () => Effect.Effect<string> }
export declare const Mail: Context.Service<"@antumbra/installed/Mail", MailShape>;
`,
	"node_modules/@antumbra/installed/package.json":
		'{ "name": "@antumbra/installed", "exports": { "./*.ts": { "types": "./dist/*.d.ts", "default": "./dist/*.js" } } }',
	"package.json": '{ "private": true, "workspaces": ["packages/*", "packages/group/*"] }',
	"packages/app/package.json": '{ "name": "@antumbra/app" }',
	"packages/app/src/read.ts": `import type { StoreShape } from "@antumbra/domain/Store.ts";
import type { Options } from "@antumbra/group/Options.ts";
import type { MailShape } from "@antumbra/installed/Mail.ts";

export function read(store: StoreShape) { // reported: Parameter store carries a service.
	return store.read();
}
export function send(mail: MailShape) { // reported: Parameter mail carries a service.
	return mail.send();
}
export function run(options: Options) {
	return options.read();
}
`,
	"packages/group/domain/package.json":
		'{ "name": "@antumbra/domain", "exports": { "./*.ts": { "@shivaedev/source": "./src/*.ts", "types": "./dist/*.d.ts" } } }',
	"packages/group/domain/src/Store.ts": `import { Context, type Effect } from "effect";
import type { Options } from "@antumbra/group/Options.ts";

export interface StoreShape { readonly read: () => Effect.Effect<string> }
export class Store extends Context.Service<Store, StoreShape>()("@antumbra/domain/Store") {}
export class Reader extends Context.Service<Reader, Options>()("@antumbra/domain/Reader") {}
`,
	"packages/group/package.json":
		'{ "name": "@antumbra/group", "exports": { "./*.ts": { "@shivaedev/source": "./src/*.ts", "types": "./dist/*.d.ts" } } }',
	"packages/group/src/Options.ts": `import type { Effect } from "effect";

export interface Options { readonly read: () => Effect.Effect<string> }
`,
};

ruleStory.it(
	"effect/service-parameters knows a service from another workspace package's source or an installed package's declarations, and accepts options that another package made a service of",
	[
		effectResolves(),
		repositoryLinks("node_modules/@antumbra/domain", "../../packages/group/domain"),
		repositoryLinks("node_modules/@antumbra/group", "../../packages/group"),
		repositoryShows(CONSUMER),
	],
	function* ({ check, marked }) {
		yield* check(serviceParameters);

		yield* assertThat(yield* marked(), (actual) => actual.toEqual(CONSUMER));
	},
);
