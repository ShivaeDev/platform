import { rpcHandlers } from "#rules/effect/rpcHandlers.ts";
import { effectResolves } from "#test/effectPolicyFiles.ts";
import { repositoryHas, ruleStory } from "#test/ruleStory.ts";
import { assertThat } from "#testing/assertThat.ts";

const HOST = {
	content:
		"export interface HostedGroup { readonly group: unknown; readonly handlers: unknown }\nexport function appHost(options: { readonly modules: readonly HostedGroup[] }) {\n\treturn options;\n}\nexport function register(module: HostedGroup | { readonly admin: unknown }) {\n\treturn module;\n}",
	path: "packages/server/src/appHost.ts",
};
const GROUP =
	'import { Effect } from "effect";\nimport { Rpc, RpcGroup } from "effect/rpc";\nimport { appHost, register } from "../packages/server/src/appHost.ts";\nconst Api = RpcGroup.make(Rpc.make("greet"));';

for (const [shape, content] of [
	[
		"a group the application host serves",
		`${GROUP}\nexport const handlers = Api.toLayer({ greet: () => Effect.void });\nexport const host = appHost({ modules: [{ group: Api, handlers }] });`,
	],
	[
		"a group the host serves through a property and a combinator",
		`${GROUP}\nconst Notes = { application: Api };\nexport const handlers = Notes.application.toLayer({ greet: () => Effect.void });\nexport const host = appHost({ modules: [{ group: Notes.application.prefix("notes."), handlers }] });`,
	],
	[
		"a group whose Layer reaches the host as another group's handlers",
		`${GROUP}\nconst Fake = RpcGroup.make(Rpc.make("greet"));\nexport const fake = Fake.toLayer({ greet: () => Effect.void });\nappHost({ modules: [{ group: Api, handlers: fake }] });`,
	],
	[
		"a group whose Layer reaches the host merged and piped",
		`${GROUP}\nimport { Layer } from "effect";\nconst Fake = RpcGroup.make(Rpc.make("greet"));\nconst built = Fake.toLayer({ greet: () => Effect.void });\nconst merged = Layer.merge(built, Layer.empty).pipe(Layer.provide(Layer.empty));\nappHost({ modules: [{ group: Api, handlers: merged }] });`,
	],
	[
		"a parenthesized group registered where the server takes a union",
		`${GROUP}\nexport const handlers = Api.toLayer({ greet: () => Effect.void });\nexport const registered = register({ group: (Api), handlers });`,
	],
] as const) {
	ruleStory.it(
		`effect/rpc-handlers reports the native toLayer of ${shape}`,
		[effectResolves(), repositoryHas(HOST, { content, path: "src/app.ts" })],
		function* ({ check, locations }) {
			yield* check(rpcHandlers);

			yield* assertThat(yield* locations(), (actual) =>
				actual.toEqual([`src/app.ts:${content.split("\n").findIndex((line) => line.includes("toLayer")) + 1}`]),
			);
		},
	);
}

ruleStory.it(
	"effect/rpc-handlers reports a host-served group's native toLayer in another module",
	[
		effectResolves(),
		repositoryHas(
			HOST,
			{ content: 'import { Rpc, RpcGroup } from "effect/rpc";\nexport const Api = RpcGroup.make(Rpc.make("greet"));', path: "src/Api.ts" },
			{
				content:
					'import { Effect } from "effect";\nimport { Api } from "./Api.ts";\nexport const handlers = Api.toLayer({ greet: () => Effect.void });',
				path: "src/handlers.ts",
			},
			{
				content:
					'import { appHost } from "../packages/server/src/appHost.ts";\nimport { Api } from "./Api.ts";\nimport { handlers } from "./handlers.ts";\nexport const host = appHost({ modules: [{ group: Api, handlers }] });',
				path: "src/host.ts",
			},
		),
	],
	function* ({ check, locations }) {
		yield* check(rpcHandlers);

		yield* assertThat(yield* locations(), (actual) => actual.toEqual(["src/handlers.ts:3"]));
	},
);

ruleStory.it(
	"effect/rpc-handlers points a host-served group's native Layer to rpcHandlers",
	[
		effectResolves(),
		repositoryHas(HOST, {
			content: `${GROUP}\nconst handlers = Api.toLayer({ greet: () => Effect.void });\nappHost({ modules: [{ group: Api, handlers }] });`,
			path: "src/app.ts",
		}),
	],
	function* ({ check, messages }) {
		yield* check(rpcHandlers);

		yield* assertThat(yield* messages(), (actual) =>
			actual.toEqual([
				"Builds the handlers of a group the application host serves through its native toLayer, which admits only the declared failures, so an undeclared one such as a SqlError for a lost connection gets ended with Effect.orDie or mapped by hand instead of reaching the host's boundary, which answers it with ServiceUnavailable or InternalServerError. Use rpcHandlers(group, handlers) from @shivaedev/server/rpcHandlers.ts, and return a plain object instead of group.of(...).",
			]),
		);
	},
);

for (const [shape, content] of [
	[
		"a group a native RpcServer serves",
		'import { Effect, Layer } from "effect";\nimport { Rpc, RpcGroup, RpcServer } from "effect/rpc";\nconst Api = RpcGroup.make(Rpc.make("greet"));\nexport const served = RpcServer.layer(Api).pipe(Layer.provide(Api.toLayer({ greet: () => Effect.void })));',
	],
] as const) {
	ruleStory.it(
		`effect/rpc-handlers accepts the toLayer of ${shape}`,
		[effectResolves(), repositoryHas(HOST, { content, path: "src/app.ts" })],
		function* ({ check, findings }) {
			yield* check(rpcHandlers);

			yield* assertThat(yield* findings(), (actual) => actual.toEqual([]));
		},
	);
}
