import { Effect, Redacted } from "effect";
import { SqlClient } from "effect/sql";
import { anyone } from "@shivaedev/sql/anyone.ts";
import { PushDevices } from "#server/PushDevices.ts";
import type { PushRegistration } from "#wire.ts";

// A token names one installed app, so registering it again, for this owner or another, replaces what was stored for it. A device key
// names one install too, so a row that holds it under an older token is that install's old token.
export const registerDevice = Effect.fn("Push.registerDevice")(function* (owner: string, registration: PushRegistration, session: string | null) {
	const sql = yield* SqlClient.SqlClient;
	yield* sql`delete from push_devices where ${anyone} and key = ${registration.key} and token <> ${registration.token}`;
	const starts = registration.platform === "ios" ? registration.starts : null;
	yield* (yield* PushDevices).upsert(
		{
			apns: registration.platform === "ios" ? registration.apns : null,
			key: Redacted.make(registration.key),
			owner,
			platform: registration.platform,
			session,
			starts: starts ?? null,
			token: registration.token,
		},
		{
			updateColumns: ["apns", "key", "owner", "platform", "session", ...(starts === undefined ? [] : (["starts"] as const))],
			updateWhere: { owner: anyone },
		},
	);
});
