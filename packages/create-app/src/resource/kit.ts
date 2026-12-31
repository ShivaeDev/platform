import type { ResourceNames } from "#resource/names.ts";

export function resourceKit({ camel, name, pascal }: ResourceNames) {
	return `import { Effect, Queue, Schema, Stream } from "effect";
import { makeClient } from "@shivaedev/contract/makeClient.ts";
import type { QueryUpdate } from "@shivaedev/contract/queryUpdate.ts";
import type { httpVisitor } from "@shivaedev/test-story/server/httpVisitor.ts";
import { storyKit } from "@shivaedev/test-story/server/storyKit.ts";
import { ${pascal} as Browser${pascal} } from "#generated/modules/${name}/${pascal}.ts";
import { type Fields, Item } from "#modules/${name}/model.ts";
import { startHost } from "#test-support/host.ts";
import { postgres } from "#test-support/postgres.ts";

function connect({ protocol }: Effect.Success<ReturnType<typeof httpVisitor>>) {
	return makeClient({ ${camel}: Browser${pascal} }, { protocol }).client;
}

type Client = Effect.Success<ReturnType<typeof connect>>;

// An item with other fields is described here once, for every story.
export function itemOf(title: string): typeof Fields.Type {
	return { title };
}

function titleOf(item: typeof Item.json.Type) {
	return item.title;
}

const decodeItems = Schema.decodeUnknownSync(Schema.toType(Schema.Array(Item.json)));

function describeUpdate(update: QueryUpdate) {
	if (update._tag === "Result") {
		return decodeItems(update.value).map(titleOf);
	}
	return update._tag === "Unchanged" ? "unchanged" : "read denied";
}

export const app = storyKit({
	...postgres,
	*create() {
		const host = yield* startHost();
		return { accounts: new Map<string, Client>(), host };
	},
	inspect: (engine) => ({ accounts: [...engine.accounts.keys()], baseUrl: engine.host.baseUrl }),
	name: "${name}",
	stages: ["accounts", "items"],
	verbs: (engine, story) => {
		function accountClient(name: string) {
			const client = engine.accounts.get(name);
			if (client === undefined) {
				throw new Error(\`Give the story signedIn("\${name}")\`);
			}
			return client;
		}
		return {
			itemsOf: (name: string) => {
				const client = accountClient(name);
				return {
					create: (title: string) => {
						story.tell(\`\${name} creates \${JSON.stringify(title)}\`);
						return client["${name}.create"](itemOf(title));
					},
					list: () => {
						story.tell(\`\${name} lists ${name}\`);
						return client["${name}.list"]();
					},
				};
			},
			visitorClient: () => Effect.flatMap(engine.host.visitor(), connect),
			watchesList: (name: string) =>
				Effect.gen(function* () {
					story.tell(\`\${name} keeps the ${name} list open\`);
					const updates = yield* Queue.unbounded<QueryUpdate>();
					const client = accountClient(name);
					yield* client["${name}.$changes"]({ queries: [{ payload: undefined, query: "list" }] }).pipe(
						Stream.runForEach((update) => Queue.offer(updates, update)),
						Effect.forkScoped,
					);
					return { nextUpdate: () => Effect.map(Queue.take(updates), describeUpdate) };
				}),
		};
	},
});

export function signedIn(name: string) {
	return app.trait("accounts", \`\${name} is signed in\`, function* (engine) {
		engine.accounts.set(name, yield* connect(yield* engine.host.signedIn(name)));
	});
}
`;
}
