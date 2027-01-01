import { Schema } from "effect";
import { Model } from "effect/schema";
import { defineRepository } from "@shivaedev/sql/defineRepository.ts";
import { owner } from "@shivaedev/sql/owner.ts";
import { AccountPreferenceValues } from "#accountPreferenceValues.ts";

class StoredPreferences extends Model.Class<StoredPreferences>("AccountPreferences")({
	id: owner(Schema.String),
	...AccountPreferenceValues.fields,
}) {}

export const AccountPreferenceRows = defineRepository(StoredPreferences, { table: "identity_account_preferences" });
