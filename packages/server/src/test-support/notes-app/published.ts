import { Effect, Option, Schema } from "effect";
import type { RpcGroup } from "effect/rpc";
import { defineModule } from "@shivaedev/contract/defineModule.ts";
import { query } from "@shivaedev/contract/operation.ts";
import type { Viewer } from "@shivaedev/contract/readPolicy.ts";
import { MaybeAuthenticated } from "@shivaedev/identity/middleware.ts";
import type { AppModule } from "#AppModule.ts";
import { rpcHandlers } from "#rpcHandlers.ts";
import { Ledger } from "#test/notes-app/Ledger.ts";
import { readOwn } from "#test/notes-app/readOwn.ts";
import { notes } from "#test/notes-app/tables.ts";
import { replacedModuleHandlers } from "#test/replacedModuleHandlers.ts";

const witnessedOwnNotes = Effect.fnUntraced(function* ({ owner }: { readonly owner: string }, viewer: Option.Option<Viewer>) {
	const asking = Option.match(viewer, { onNone: () => "nobody", onSome: ({ id }) => id });
	(yield* Ledger).push(`the policy decided on ${owner}'s notes for ${asking}`);
	return asking === owner;
});

const Own = query("own", {
	payload: { owner: Schema.String },
	readPolicy: witnessedOwnNotes,
	reads: () => [notes.list],
	*run(payload) {
		return yield* readOwn(payload);
	},
});

export const Published = defineModule({
	middleware: MaybeAuthenticated,
	name: "published",
	operations: [Own],
	wire: { own: { rejections: {}, success: Schema.String } },
});

const fake = rpcHandlers(Published.application, { "published.own": () => Effect.succeed("a fake note") });

// Only a group widened to its RPCs compiles here: the type of a defined module already refuses handlers beside it.
const widened: RpcGroup.RpcGroup<RpcGroup.Rpcs<typeof Published>> = Published;

export const publishedModule = { module: Published } satisfies AppModule;
export const publishedByHand = { group: widened, handlers: fake, name: "published" } satisfies AppModule;
export const publishedByFake = { ...replacedModuleHandlers(Published, fake), name: "published" } satisfies AppModule;
