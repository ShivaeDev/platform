import { Effect, Redacted, Schema } from "effect";
import { Model } from "effect/schema";
import { SqlClient } from "effect/sql";
import { anyone } from "@shivaedev/sql/anyone.ts";
import { defineRepository } from "@shivaedev/sql/defineRepository.ts";
import { owner } from "@shivaedev/sql/owner.ts";
import { makeRepository } from "@shivaedev/sql/repository.ts";
import { serverOnly } from "@shivaedev/sql/serverOnly.ts";
import { DeviceKey, type PushRegistration } from "#wire.ts";

export class PushDevice extends Model.Class<PushDevice>("PushDevice")({
	apns: Schema.NullOr(Schema.Literals(["development", "production"])),
	key: serverOnly(DeviceKey),
	owner: owner(Schema.String, { device: true }),
	platform: Schema.Literals(["ios", "android"]),
	session: Schema.NullOr(Schema.String),
	starts: Schema.NullOr(Schema.String),
	token: Schema.String,
}) {}

const initialize = Effect.gen(function* () {
	const sql = yield* SqlClient.SqlClient;
	const rows = yield* makeRepository(PushDevice, {
		conflictColumns: ["token"],
		idColumn: "token",
		tableName: "push_devices",
	});
	// A token names one installed app, so registering it again, for this owner or another, replaces what was stored for it. A device key
	// names one install too, so a row that holds it under an older token is that install's old token.
	const register = Effect.fn("PushDevices.register")(function* (deviceOwner: string, registration: PushRegistration, session: string | null) {
		yield* sql`delete from push_devices where ${anyone} and key = ${registration.key} and token <> ${registration.token}`;
		const starts = registration.platform === "ios" ? registration.starts : null;
		yield* rows.upsert(
			{
				apns: registration.platform === "ios" ? registration.apns : null,
				key: Redacted.make(registration.key),
				owner: deviceOwner,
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
	const forget = Effect.fn("PushDevices.forget")(function* (token: string) {
		yield* rows.delete({ owner: anyone, token });
	});
	const startsNone = Effect.fn("PushDevices.startsNone")(function* (token: string) {
		yield* sql`update push_devices set starts = null where ${anyone} and token = ${token}`;
	});
	const ofOwner = Effect.fn("PushDevices.ofOwner")(function* (deviceOwner: string) {
		return yield* rows.findMany({ orderBy: { direction: "asc", field: "token" }, where: { owner: deviceOwner } });
	});
	const find = Effect.fn("PushDevices.find")(function* (token: string) {
		return yield* rows.findOne({ where: { owner: anyone, token } });
	});
	return { find, forget, ofOwner, register, startsNone };
});

export const PushDevices = defineRepository({ id: "@shivaedev/push/PushDevices", initialize });
