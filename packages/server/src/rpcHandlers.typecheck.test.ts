import { Effect, Schema } from "effect";
import { ConnectionError, SqlError } from "effect/sql/SqlError";
import { contract } from "@shivaedev/contract/contract.ts";
import { command } from "@shivaedev/contract/operation.ts";
import { rpcHandlers } from "#rpcHandlers.ts";

const lost = new SqlError({ reason: new ConnectionError({ cause: new Error("reset"), message: "Connection lost" }) });
const Notes = contract("notes", {
	commands: [command("save", { invalidates: () => [], payload: { title: Schema.String }, success: Schema.String })],
});
rpcHandlers(Notes.application, { "notes.save": () => Effect.fail(lost) });
// @ts-expect-error A served handler still answers its declared success.
rpcHandlers(Notes.application, { "notes.save": () => Effect.succeed(1) });
