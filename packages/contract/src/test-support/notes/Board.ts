import { Effect, Option, Schema } from "effect";
import { MaybeAuthenticated } from "@shivaedev/identity/middleware.ts";
import { contract } from "#contract.ts";
import { query } from "#operation.ts";
import { permissionReadPolicy } from "#permissionReadPolicy.ts";
import { everyNote } from "#test/notes/queries.ts";
import { notes } from "#test/notes/tables.ts";

export const board = query("read", {
	readPolicy: permissionReadPolicy({ name: "board.read" }, (_permission, viewer) => Effect.succeed(Option.isSome(viewer))),
	reads: () => [],
	readsCollections: [notes],
	success: Schema.String,
});

// Written without a module, so nothing but the request itself asks the read policy.
export const Board = contract("board", { queries: [board] }).middleware(MaybeAuthenticated);

export const boardHandlers = Board.application.toLayer({ "board.read": () => Effect.orDie(everyNote) });
