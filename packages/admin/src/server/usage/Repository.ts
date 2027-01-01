import { Schema } from "effect";
import { Model } from "effect/schema";
import { defineRepository } from "@shivaedev/sql/defineRepository.ts";
import { owner } from "@shivaedev/sql/owner.ts";
import { UsageKind } from "#usage/Kind.ts";

class PersonUsage extends Model.Class<PersonUsage>("PersonUsage")({
	amount: Schema.Finite,
	day: Schema.String,
	kind: UsageKind,
	lastAt: Schema.Date,
	name: Schema.String,
	personId: owner(Schema.String),
}) {}

// The repository makes the rows part of the person's account: they leave with it, and are in the copy of their data that a person may ask for.
export const UsageRepository = defineRepository(PersonUsage, { idColumn: ["personId", "day", "kind", "name"], table: "app_usage" });
