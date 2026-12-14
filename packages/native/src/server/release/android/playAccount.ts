import { Effect, FileSystem, Redacted, Schema } from "effect";
import { keyFile } from "#server/release/keyFile.ts";
import { refuse } from "#server/release/Refused.ts";
import { requiredSetting } from "#server/release/setting.ts";

const ServiceAccount = Schema.fromJsonString(
	Schema.Struct({ email: Schema.String, key: Schema.String, type: Schema.Literal("service_account") }).pipe(
		Schema.encodeKeys({ email: "client_email", key: "private_key" }),
	),
);

export interface PlayAccount {
	readonly email: string;
	readonly key: Redacted.Redacted;
}

export const playAccount = Effect.fn("Native.playAccount")(function* (root: string) {
	const fs = yield* FileSystem.FileSystem;
	const named = yield* requiredSetting("PLAY_SERVICE_ACCOUNT_FILE", "the path of the JSON key of a Google Cloud service account");
	const file = yield* keyFile(root, named, "service account key");
	const account = yield* Schema.decodeEffect(ServiceAccount)(yield* fs.readFileString(file)).pipe(
		Effect.mapError(() => refuse(`Download the service account's key again as JSON; ${file} is not one`)),
	);
	return { email: account.email, key: Redacted.make(account.key) } satisfies PlayAccount;
});
