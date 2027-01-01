import { Schema } from "effect";
import { Model } from "effect/schema";
import { defineRepository } from "@shivaedev/sql/defineRepository.ts";
import { owner } from "@shivaedev/sql/owner.ts";
import { serverOnly } from "@shivaedev/sql/serverOnly.ts";
import { DeviceKey } from "#wire.ts";

export class PushDevice extends Model.Class<PushDevice>("PushDevice")({
	apns: Schema.NullOr(Schema.Literals(["development", "production"])),
	key: serverOnly(DeviceKey),
	owner: owner(Schema.String, { device: true }),
	platform: Schema.Literals(["ios", "android"]),
	session: Schema.NullOr(Schema.String),
	starts: Schema.NullOr(Schema.String),
	token: Schema.String,
}) {}

export const PushDevices = defineRepository(PushDevice, { idColumn: "token", table: "push_devices" });
