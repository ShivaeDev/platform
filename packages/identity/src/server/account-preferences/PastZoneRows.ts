import { Schema } from "effect";
import { Model } from "effect/schema";
import { defineRepository } from "@shivaedev/sql/defineRepository.ts";
import { owner } from "@shivaedev/sql/owner.ts";
import { makeRepository } from "@shivaedev/sql/repository.ts";
import { AccountTimezone } from "#accountPreferenceValues.ts";

class StoredPastZone extends Model.Class<StoredPastZone>("AccountPastZone")({
	account: owner(Schema.String),
	until: Model.Field({
		insert: Schema.DateTimeUtcFromDate,
		json: Schema.DateTimeUtcFromString,
		select: Schema.DateTimeUtcFromDate,
		update: Schema.DateTimeUtcFromDate,
	}),
	zone: AccountTimezone,
}) {}

const initialize = makeRepository(StoredPastZone, {
	conflictColumns: ["account", "until"],
	idColumn: ["account", "until"],
	spanPrefix: "AccountPastZones",
	tableName: "identity_past_zones",
});

export const PastZoneRows = defineRepository({
	id: "@shivaedev/identity/PastZoneRows",
	initialize,
});
