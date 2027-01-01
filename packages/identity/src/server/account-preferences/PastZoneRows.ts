import { Schema } from "effect";
import { Model } from "effect/schema";
import { bucket } from "@shivaedev/changes/buckets.ts";
import { collection } from "@shivaedev/changes/keys.ts";
import { defineRepository } from "@shivaedev/sql/defineRepository.ts";
import { owner } from "@shivaedev/sql/owner.ts";
import { AccountTimezone } from "#accountPreferenceValues.ts";

class StoredPastZone extends Model.Class<StoredPastZone>("AccountPastZone")({
	account: owner(bucket(Schema.String)),
	until: Model.Field({
		insert: Schema.DateTimeUtcFromDate,
		json: Schema.DateTimeUtcFromString,
		select: Schema.DateTimeUtcFromDate,
		update: Schema.DateTimeUtcFromDate,
	}),
	zone: AccountTimezone,
}) {}

const pastZones = collection("identity_past_zones", Schema.String, { account: Schema.String });

export const PastZoneRows = defineRepository(StoredPastZone, { idColumn: ["account", "until"], table: pastZones });
