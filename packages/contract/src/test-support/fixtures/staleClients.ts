import { Effect, Schema } from "effect";
import { MaybeAuthenticated } from "@shivaedev/identity/middleware.ts";
import { clientContract } from "#clientContract.ts";
import type { ClientMatchesModule } from "#clientMatchesModule.ts";
import { defineModule } from "#defineModule.ts";
import { command, query } from "#operation.ts";

const middleware = MaybeAuthenticated;
const title = { title: Schema.String };
const wire = {
	create: { rejections: {}, success: Schema.String },
	list: { rejections: {}, success: Schema.String },
} as const;
const definition = { middleware, name: "notes", wire } as const;

const Notes = defineModule({
	...definition,
	operations: [
		command("create", {
			payload: title,
			*run(created) {
				return yield* Effect.succeed(created.title);
			},
		}),
		query("list", {
			reads: () => [],
			*run() {
				return yield* Effect.succeed("");
			},
		}),
	],
});

const Current = clientContract({ ...definition, commands: ["create"], payloads: { create: title }, queries: ["list"] });
const OtherPayload = clientContract({
	...definition,
	commands: ["create"],
	payloads: { create: { body: Schema.String, ...title } },
	queries: ["list"],
});
const OtherKind = clientContract({ ...definition, payloads: { create: title }, queries: ["create", "list"] });
const WithoutCommand = clientContract({ ...definition, queries: ["list"] });

export const current: ClientMatchesModule<typeof Current, typeof Notes> = true;
export const staleClients = {
	otherKind: (): ClientMatchesModule<typeof OtherKind, typeof Notes> => true,
	otherPayload: (): ClientMatchesModule<typeof OtherPayload, typeof Notes> => true,
	withoutCommand: (): ClientMatchesModule<typeof WithoutCommand, typeof Notes> => true,
};
