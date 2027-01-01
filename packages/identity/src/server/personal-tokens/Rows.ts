import { Schema } from "effect";
import { Model } from "effect/schema";
import { bucket } from "@shivaedev/changes/buckets.ts";
import { collection } from "@shivaedev/changes/keys.ts";
import { defineRepository } from "@shivaedev/sql/defineRepository.ts";
import { owner } from "@shivaedev/sql/owner.ts";
import { serverOnly } from "@shivaedev/sql/serverOnly.ts";

export class StoredToken extends Model.Class<StoredToken>("PersonalToken")({
	createdAt: Model.DateTimeInsertFromDate,
	digest: serverOnly(Schema.String),
	id: Schema.String,
	name: Schema.String,
	// A new password ends a person's tokens as it ends the programs they connected.
	owner: owner(bucket(Schema.String), { device: true }),
	usedAt: Schema.NullOr(Schema.DateTimeUtcFromDate),
}) {}

const personalTokens = collection("identity_personal_tokens", Schema.String, { owner: Schema.String });

export const PersonalTokenRows = defineRepository(StoredToken, { table: personalTokens });
