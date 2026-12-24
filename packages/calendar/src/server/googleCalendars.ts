import { Effect, Option, type Redacted, Schema } from "effect";
import * as Hex from "effect/encoding/Hex";
import { HttpClientRequest } from "effect/http";
import { type ApiClientFailure, makeApiClient } from "@shivaedev/http/apiClient.ts";
import { calendarUnavailable } from "#server/calendarUnavailable.ts";
import { CalendarUnavailable } from "#server/failures.ts";
import type { CalendarEvent, TimeRange } from "#server/GoogleCalendar.ts";

const API = "https://www.googleapis.com/calendar/v3";
const CONFLICT = 409;
const ABSENT: ReadonlySet<number | undefined> = new Set([404, 410]);

const FreeBusy = Schema.Struct({
	calendars: Schema.Record(
		Schema.String,
		Schema.Struct({
			busy: Schema.Array(Schema.Struct({ end: Schema.DateFromString, start: Schema.DateFromString })),
			errors: Schema.optionalKey(Schema.Array(Schema.Struct({ reason: Schema.String }))),
		}),
	),
});
const Made = Schema.Struct({ id: Schema.String });
const ApiError = Schema.Struct({ error: Schema.Struct({ errors: Schema.Array(Schema.Struct({ reason: Schema.String })) }) });

function refused(failure: ApiClientFailure<typeof ApiError.Type>) {
	return calendarUnavailable(failure, failure.errorBody?.error.errors[0]?.reason);
}

function calendarUrl(calendarId: string) {
	return `${API}/calendars/${encodeURIComponent(calendarId)}`;
}

// Google takes an event's id from the app when it has only digits and the letters a to v, so any id of the app travels as hex.
function eventUrl(calendarId: string, eventId: string) {
	return `${calendarUrl(calendarId)}/events/${Hex.encode(eventId)}`;
}

function withBody(request: HttpClientRequest.HttpClientRequest, body: unknown) {
	return HttpClientRequest.bodyJson(request, body).pipe(Effect.orDie);
}

export const googleCalendars = Effect.gen(function* () {
	const freeBusy = yield* makeApiClient({ bodyLimit: 1024 * 1024, errorSchema: ApiError, schema: FreeBusy, source: "google-calendar" });
	const calendars = yield* makeApiClient({ bodyLimit: 64 * 1024, errorSchema: ApiError, schema: Made, source: "google-calendar" });

	return {
		busy: Effect.fnUntraced(function* (accessToken: Redacted.Redacted<string>, { end, start }: TimeRange) {
			const request = HttpClientRequest.post(`${API}/freeBusy`).pipe(HttpClientRequest.bearerToken(accessToken));
			const asked = { items: [{ id: "primary" }], timeMax: end.toISOString(), timeMin: start.toISOString() };
			const answer = yield* freeBusy.write(yield* withBody(request, asked)).pipe(Effect.mapError(refused));
			const [primary] = Object.values(answer.calendars);
			const [error] = primary?.errors ?? [];
			if (primary === undefined || error !== undefined) {
				return yield* new CalendarUnavailable({ reason: error?.reason ?? "the answer names no calendar" });
			}
			return primary.busy;
		}),
		find: Effect.fnUntraced(function* (accessToken: Redacted.Redacted<string>, calendarId: string) {
			const request = HttpClientRequest.get(calendarUrl(calendarId)).pipe(HttpClientRequest.bearerToken(accessToken));
			return Option.map(yield* calendars.read(request).pipe(Effect.mapError(refused)), ({ id }) => id);
		}),
		make: Effect.fnUntraced(function* (accessToken: Redacted.Redacted<string>, name: string) {
			const request = HttpClientRequest.post(`${API}/calendars`).pipe(HttpClientRequest.bearerToken(accessToken));
			const { id } = yield* calendars.write(yield* withBody(request, { summary: name })).pipe(Effect.mapError(refused));
			return id;
		}),
		// "no calendar" when the person deleted the calendar at Google.
		put: Effect.fnUntraced(function* (
			accessToken: Redacted.Redacted<string>,
			calendarId: string,
			{ description, end, id, start, title }: CalendarEvent,
		) {
			const event = {
				description,
				end: { dateTime: end.toISOString() },
				start: { dateTime: start.toISOString() },
				status: "confirmed",
				summary: title,
			};
			const insert = HttpClientRequest.post(`${calendarUrl(calendarId)}/events`).pipe(HttpClientRequest.bearerToken(accessToken));
			const update = HttpClientRequest.put(eventUrl(calendarId, id)).pipe(HttpClientRequest.bearerToken(accessToken));
			return yield* calendars.send(yield* withBody(insert, { ...event, id: Hex.encode(id) })).pipe(
				Effect.catchIf(
					({ status }) => status === CONFLICT,
					() => Effect.flatMap(withBody(update, event), calendars.send),
				),
				Effect.as("put" as const),
				Effect.catch((failure) => (ABSENT.has(failure.status) ? Effect.succeed("no calendar" as const) : Effect.fail(refused(failure)))),
			);
		}),
		remove: Effect.fnUntraced(function* (accessToken: Redacted.Redacted<string>, calendarId: string, eventId: string) {
			const request = HttpClientRequest.delete(eventUrl(calendarId, eventId)).pipe(HttpClientRequest.bearerToken(accessToken));
			yield* calendars.send(request).pipe(Effect.catch((failure) => (ABSENT.has(failure.status) ? Effect.void : Effect.fail(refused(failure)))));
		}),
	};
});
