import { Effect, Layer, Option, Redacted } from "effect";
import type { CalendarEvent } from "#CalendarEvent.ts";
import { CalendarAccessLost } from "#failures.ts";
import { Calendar } from "#server/calendar/service.ts";
import { CALLBACK_PATH } from "#server/calendarCallback.ts";
import { GoogleCalendar, type TimeRange } from "#server/GoogleCalendar.ts";

const CONSENT_PAGE = "https://accounts.google.com/o/oauth2/v2/auth";

interface Account {
	access: boolean;
	busy: readonly TimeRange[];
	readonly events: Map<string, CalendarEvent>;
}

function callback(url: string, answer: Readonly<Record<string, string>>) {
	return `${CALLBACK_PATH}?${new URLSearchParams({ ...answer, state: new URL(url).searchParams.get("state") ?? "" })}`;
}

// Google for an app's stories. People have an account by name, and agree and decline return the address on the app that Google sends their
// browser to.
export function fakeGoogleCalendar() {
	const accounts = new Map<string, Account>();

	function account(name: string) {
		const found = accounts.get(name) ?? { access: false, busy: [], events: new Map<string, CalendarEvent>() };
		accounts.set(name, found);
		return found;
	}

	function opened(refreshToken: Redacted.Redacted<string>) {
		return Effect.suspend(() => {
			const found = account(Redacted.value(refreshToken));
			return found.access ? Effect.succeed(found) : Effect.fail(new CalendarAccessLost());
		});
	}

	function takeAccessAway(name: string) {
		return Effect.sync(() => {
			account(name).access = false;
		});
	}

	function agree(url: string, name: string) {
		return Effect.sync(() => {
			account(name).access = true;
			return callback(url, { code: name });
		});
	}

	return {
		agree,
		// The person is connected without a visit to Google's page.
		connected: Effect.fnUntraced(function* (owner: string, name: string) {
			const calendar = yield* Calendar;
			const back = new URL(yield* agree(yield* calendar.connect(owner, "/"), name), CONSENT_PAGE).searchParams;
			yield* calendar.finish(owner, { code: name, state: back.get("state") ?? "" });
		}),
		decline: (url: string) => callback(url, { error: "access_denied" }),
		events: (name: string) => Effect.sync(() => [...account(name).events.values()]),
		isBusy: (name: string, busy: readonly TimeRange[]) =>
			Effect.sync(() => {
				account(name).busy = busy;
			}),
		layer: Layer.succeed(GoogleCalendar, {
			authorizeUrl: (state) => Effect.succeed(`${CONSENT_PAGE}?${new URLSearchParams({ state })}`),
			busy: (refreshToken, { end, start }) =>
				Effect.map(opened(refreshToken), ({ busy }) => busy.filter((time) => time.start < end && time.end > start)),
			connect: (code) => Effect.succeed(Option.some({ calendarId: code, refreshToken: Redacted.make(code) })),
			offered: true,
			put: ({ calendarId, refreshToken }, event) =>
				Effect.map(opened(refreshToken), ({ events }) => {
					events.set(event.id, event);
					return calendarId;
				}),
			remove: ({ refreshToken }, eventId) =>
				Effect.map(opened(refreshToken), ({ events }) => {
					events.delete(eventId);
				}),
			revoke: (refreshToken) => takeAccessAway(Redacted.value(refreshToken)),
		}),
		takeAccessAway,
	};
}
