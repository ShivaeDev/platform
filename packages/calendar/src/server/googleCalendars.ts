import { Effect, Option, type Redacted, Schema } from "effect";
import * as Hex from "effect/encoding/Hex";
import { HttpClientRequest } from "effect/http";
import { type ApiClientFailure, makeApiClient } from "@shivaedev/http/apiClient.ts";
import type { CalendarEvent } from "#CalendarEvent.ts";
import { CalendarUnavailable } from "#failures.ts";
import { calendarUnavailable } from "#server/calendarUnavailable.ts";
import type { TimeRange } from "#server/GoogleCalendar.ts";
import { dayAfter, spanOf } from "#spanOf.ts";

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

function eventBody({ description, place, title, when }: CalendarEvent) {
	const span = spanOf(when);
	return {
		description: description ?? undefined,
		location: place ?? undefined,
		status: "confirmed",
		summary: title,
		...("from" in span
			? { end: { date: dayAfter(span.to) }, start: { date: span.from } }
			: { end: { dateTime: span.end.toISOString() }, start: { dateTime: span.start.toISOString() } }),
	};
}

export const googleCalendars = Effect.gen(function* () {
	const google = yield* makeApiClient({ bodyLimit: 1024 * 1024, errorSchema: ApiError, source: "google-calendar" });

	return {
		busy: Effect.fnUntraced(function* (accessToken: Redacted.Redacted<string>, { end, start }: TimeRange) {
			const request = HttpClientRequest.post(`${API}/freeBusy`).pipe(HttpClientRequest.bearerToken(accessToken));
			const asked = { items: [{ id: "primary" }], timeMax: end.toISOString(), timeMin: start.toISOString() };
			const answer = yield* google.write(yield* withBody(request, asked), FreeBusy).pipe(Effect.mapError(refused));
			const [primary] = Object.values(answer.calendars);
			const [error] = primary?.errors ?? [];
			if (primary === undefined || error !== undefined) {
				return yield* new CalendarUnavailable({ reason: error?.reason ?? "the answer names no calendar" });
			}
			return primary.busy;
		}),
		find: Effect.fnUntraced(function* (accessToken: Redacted.Redacted<string>, calendarId: string) {
			const request = HttpClientRequest.get(calendarUrl(calendarId)).pipe(HttpClientRequest.bearerToken(accessToken));
			return Option.map(yield* google.read(request, Made).pipe(Effect.mapError(refused)), ({ id }) => id);
		}),
		make: Effect.fnUntraced(function* (accessToken: Redacted.Redacted<string>, name: string) {
			const request = HttpClientRequest.post(`${API}/calendars`).pipe(HttpClientRequest.bearerToken(accessToken));
			const { id } = yield* google.write(yield* withBody(request, { summary: name }), Made).pipe(Effect.mapError(refused));
			return id;
		}),
		// "no calendar" when the person deleted the calendar at Google.
		put: Effect.fnUntraced(function* (accessToken: Redacted.Redacted<string>, calendarId: string, event: CalendarEvent) {
			const { id } = event;
			const body = eventBody(event);
			const insert = HttpClientRequest.post(`${calendarUrl(calendarId)}/events`).pipe(HttpClientRequest.bearerToken(accessToken));
			const update = HttpClientRequest.put(eventUrl(calendarId, id)).pipe(HttpClientRequest.bearerToken(accessToken));
			return yield* google.send(yield* withBody(insert, { ...body, id: Hex.encode(id) })).pipe(
				Effect.catchIf(
					({ status }) => status === CONFLICT,
					() => Effect.flatMap(withBody(update, body), google.send),
				),
				Effect.as("put" as const),
				Effect.catch((failure) => (ABSENT.has(failure.status) ? Effect.succeed("no calendar" as const) : Effect.fail(refused(failure)))),
			);
		}),
		remove: Effect.fnUntraced(function* (accessToken: Redacted.Redacted<string>, calendarId: string, eventId: string) {
			const request = HttpClientRequest.delete(eventUrl(calendarId, eventId)).pipe(HttpClientRequest.bearerToken(accessToken));
			yield* google.send(request).pipe(Effect.catch((failure) => (ABSENT.has(failure.status) ? Effect.void : Effect.fail(refused(failure)))));
		}),
	};
});
