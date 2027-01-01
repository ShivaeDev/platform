import type { ResourceNames } from "#resource/names.ts";

export function resourceKit({ camel, name, pascal }: ResourceNames) {
	return `import { Effect } from "effect";
import { makeClient } from "@shivaedev/contract/makeClient.ts";
import { storyKit } from "@shivaedev/test-story/server/storyKit.ts";
import { ${pascal} } from "#generated/modules/${name}/${pascal}.ts";
import type { Fields } from "#modules/${name}/model.ts";
import { postgres } from "#test-support/postgres.ts";
import { startHost } from "#test-support/startHost.ts";

export const app = storyKit({
	...postgres,
	*create() {
		return { host: yield* startHost() };
	},
	inspect: ({ host }) => ({ baseUrl: host.baseUrl }),
	name: "${name}",
	stages: [],
	verbs: ({ host }, story) => {
		const clientOf = Effect.fn("${pascal}Story.clientOf")(function* (name: string) {
			const { protocol } = yield* name === "a visitor" ? host.visitor() : host.signedIn(name);
			return yield* makeClient({ ${camel}: ${pascal} }, { protocol }).client;
		});
		return {
			adds: Effect.fn("${pascal}Story.adds")(function* (name: string, item: typeof Fields.Type) {
				story.tell(\`\${name} adds \${JSON.stringify(item)}\`);
				return yield* (yield* clientOf(name))["${name}.create"](item);
			}),
			lists: Effect.fn("${pascal}Story.lists")(function* (name: string) {
				story.tell(\`\${name} lists ${name}\`);
				return yield* (yield* clientOf(name))["${name}.list"]();
			}),
		};
	},
});
`;
}
