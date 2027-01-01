import { Schema } from "effect";
import { Day } from "@shivaedev/identity/day.ts";
import { EventId } from "#eventId.ts";

export const LINK_PATH = "/api/calendar-file";

const Words = Schema.NullishOr(Schema.String).pipe(Schema.optionalKey);

// Installed apps send what their version wrote, for months. So a field is only ever added, and as optional.
export const LinkedEvent = Schema.StringFromBase64Url.pipe(
	Schema.decodeTo(
		Schema.fromJsonString(
			Schema.toCodecJson(
				Schema.Struct({
					description: Words,
					id: EventId,
					place: Words,
					title: Schema.String,
					when: Schema.Union([Schema.Struct({ from: Day, to: Day }), Schema.Struct({ end: Schema.Date, start: Schema.Date })]),
				}),
			),
		),
	),
);
