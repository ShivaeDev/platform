import { Schema } from "effect";
import { Model } from "effect/schema";
import { defineRepository } from "@shivaedev/sql/defineRepository.ts";
import { encrypted } from "@shivaedev/sql/encrypted.ts";
import { owner } from "@shivaedev/sql/owner.ts";

export class CalendarConnection extends Model.Class<CalendarConnection>("CalendarConnection")({
	accessLostAt: Schema.NullOr(Schema.Date),
	calendarId: Schema.String,
	owner: owner(Schema.String),
	refreshToken: encrypted(Schema.String),
}) {}

export const CalendarConnections = defineRepository(CalendarConnection, { idColumn: "owner", table: "calendar_connections" });
