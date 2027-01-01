import { Schema } from "effect";
import { Model } from "effect/schema";
import { defineRepository } from "@shivaedev/sql/defineRepository.ts";
import { owner } from "@shivaedev/sql/owner.ts";

class CalendarSignIn extends Model.Class<CalendarSignIn>("CalendarSignIn")({
	expiresAt: Schema.Date,
	owner: owner(Schema.String),
	returnTo: Schema.String,
	state: Schema.String,
}) {}

export const CalendarSignIns = defineRepository(CalendarSignIn, { idColumn: "state", table: "calendar_sign_ins" });
