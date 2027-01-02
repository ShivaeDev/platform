import { Effect, Schema } from "effect";
import { collection } from "@shivaedev/changes/keys.ts";
import { contract } from "@shivaedev/contract/contract.ts";
import { command, query } from "@shivaedev/contract/operation.ts";

const tally = collection("client-app-tally", Schema.Number);

export const Counter = contract("counter", {
	commands: [command("bump", { invalidates: () => [tally.item(0)] })],
	queries: [query("count", { readPolicy: () => Effect.succeed(true), reads: () => [tally.item(0)], success: Schema.Number })],
});

export const Profile = contract("profile", {
	queries: [query("viewer", { readPolicy: () => Effect.succeed(true), reads: () => [], success: Schema.String })],
});
