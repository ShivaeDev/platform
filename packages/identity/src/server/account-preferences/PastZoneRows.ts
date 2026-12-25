import { Schema } from "effect";
import { Model } from "effect/schema";
import { bucket } from "@shivaedev/changes/buckets.ts";
import { collection } from "@shivaedev/changes/keys.ts";
import { defineRepository } from "@shivaedev/sql/defineRepository.ts";
import { owner } from "@shivaedev/sql/owner.ts";
import { makeRepository } from "@shivaedev/sql/repository.ts";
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

const initialize = makeRepository(StoredPastZone, {
	collection: pastZones,
	conflictColumns: ["account", "until"],
	idColumn: ["account", "until"],
	spanPrefix: "AccountPastZones",
});

export const PastZoneRows = defineRepository({
	id: "@shivaedev/identity/PastZoneRows",
	initialize,
});
