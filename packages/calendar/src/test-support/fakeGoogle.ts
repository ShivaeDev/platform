import { Effect, Schema } from "effect";
import { type FakeHttpReply, type FakeHttpRequest, fakeHttpService } from "@shivaedev/test-story/server/fakeHttpService.ts";
import { routeOutbound } from "@shivaedev/test-story/server/routeOutbound.ts";

const FREE_BUSY = "https://www.googleapis.com/auth/calendar.freebusy";
const APP_CREATED = "https://www.googleapis.com/auth/calendar.app.created";
const NOT_FOUND = { body: { error: { code: 404, errors: [{ domain: "global", reason: "notFound" }] } }, status: 404 };
const NOT_SIGNED_IN = { body: { error: { code: 401, errors: [{ domain: "global", reason: "authError" }] } }, status: 401 };

const When = Schema.Union([Schema.Struct({ date: Schema.String }), Schema.Struct({ dateTime: Schema.String })]);
function said(when: typeof When.Type) {
	return "date" in when ? when.date : when.dateTime;
}

const EventBody = Schema.Struct({
	description: Schema.optionalKey(Schema.String),
	end: When,
	id: Schema.optionalKey(Schema.String),
	location: Schema.optionalKey(Schema.String),
	start: When,
	status: Schema.String,
	summary: Schema.String,
});
type EventBody = typeof EventBody.Type;
const FreeBusyBody = Schema.Struct({ items: Schema.Array(Schema.Struct({ id: Schema.String })), timeMax: Schema.String, timeMin: Schema.String });

const decodeEvent = Schema.decodeUnknownSync(Schema.fromJsonString(EventBody));
const decodeFreeBusy = Schema.decodeUnknownSync(Schema.fromJsonString(FreeBusyBody));
const decodeCalendar = Schema.decodeUnknownSync(Schema.fromJsonString(Schema.Struct({ summary: Schema.String })));

interface Calendar {
	readonly events: Map<string, EventBody>;
	readonly name: string;
}

interface Account {
	busy: { readonly end: string; readonly start: string }[];
	readonly calendars: Map<string, Calendar>;
	readonly tokens: Set<string>;
}

// Google's token endpoint and Calendar API v3 for two scopes, written from Google's documentation and never compared with the real one.
export const fakeGoogle = Effect.fnUntraced(function* () {
	const accounts = new Map<string, Account>();
	const codes = new Map<string, { readonly account: string; readonly scope: string }>();
	let made = 0;

	function numbered(kind: string) {
		made += 1;
		return `${kind}-${made}`;
	}

	function account(name: string) {
		const found = accounts.get(name) ?? { busy: [], calendars: new Map(), tokens: new Set<string>() };
		accounts.set(name, found);
		return found;
	}

	function holder(token: string | null) {
		return [...accounts.values()].find(({ tokens }) => token !== null && tokens.has(token));
	}

	function signedIn(answer: (person: Account, request: FakeHttpRequest) => FakeHttpReply) {
		return (request: FakeHttpRequest) => {
			const person = holder(request.headers.authorization?.replace("Bearer access-for-", "") ?? null);
			return person === undefined ? NOT_SIGNED_IN : answer(person, request);
		};
	}

	function inCalendar(answer: (calendar: Calendar, request: FakeHttpRequest) => FakeHttpReply) {
		return signedIn((person, request) => {
			const calendar = person.calendars.get(request.params.calendar ?? "");
			return calendar === undefined ? NOT_FOUND : answer(calendar, request);
		});
	}

	function granted(form: URLSearchParams): FakeHttpReply {
		if (form.get("client_secret") !== "client-secret") {
			return { body: { error: "invalid_client" }, status: 401 };
		}
		const refreshToken = form.get("refresh_token");
		if (refreshToken !== null) {
			return holder(refreshToken) === undefined
				? { body: { error: "invalid_grant" }, status: 400 }
				: { body: { "access_token": `access-for-${refreshToken}`, "expires_in": 3599, "scope": `${APP_CREATED} ${FREE_BUSY}` } };
		}
		const code = codes.get(form.get("code") ?? "");
		if (code === undefined) {
			return { body: { error: "invalid_grant" }, status: 400 };
		}
		const fresh = numbered("refresh-token");
		account(code.account).tokens.add(fresh);
		return { body: { "access_token": `access-for-${fresh}`, "expires_in": 3599, "refresh_token": fresh, "scope": code.scope } };
	}

	const service = yield* fakeHttpService({
		routes: {
			busy: {
				method: "POST",
				path: "/calendar/v3/freeBusy",
				reply: signedIn(({ busy }, { body }) => {
					const { items, timeMax, timeMin } = decodeFreeBusy(body.toString());
					const within = busy.filter(({ end, start }) => new Date(start) < new Date(timeMax) && new Date(end) > new Date(timeMin));
					return { body: { calendars: Object.fromEntries(items.map(({ id }) => [id, { busy: within }])) } };
				}),
			},
			calendar: {
				method: "GET",
				path: "/calendar/v3/calendars/:calendar",
				reply: inCalendar((_, { params }) => ({ body: { id: params.calendar } })),
			},
			change: {
				method: "PUT",
				path: "/calendar/v3/calendars/:calendar/events/:event",
				reply: inCalendar(({ events }, { body, params }) => {
					const id = params.event ?? "";
					if (!events.has(id)) {
						return NOT_FOUND;
					}
					events.set(id, decodeEvent(body.toString()));
					return { body: { id } };
				}),
			},
			insert: {
				method: "POST",
				path: "/calendar/v3/calendars/:calendar/events",
				reply: inCalendar(({ events }, { body }) => {
					const { id = "", ...event } = decodeEvent(body.toString());
					if (!/^[a-v0-9]{5,1024}$/u.test(id)) {
						return { body: { error: { code: 400, errors: [{ domain: "global", reason: "invalid" }] } }, status: 400 };
					}
					if (events.has(id)) {
						return { body: { error: { code: 409, errors: [{ domain: "global", reason: "duplicate" }] } }, status: 409 };
					}
					events.set(id, event);
					return { body: { id } };
				}),
			},
			make: {
				method: "POST",
				path: "/calendar/v3/calendars",
				reply: signedIn(({ calendars }, { body }) => {
					const id = `${numbered("calendar")}@group.calendar.google.com`;
					calendars.set(id, { events: new Map(), name: decodeCalendar(body.toString()).summary });
					return { body: { id } };
				}),
			},
			remove: {
				method: "DELETE",
				path: "/calendar/v3/calendars/:calendar/events/:event",
				// Google keeps a deleted event as cancelled, so its id stays taken.
				reply: inCalendar(({ events }, { params }) => {
					const id = params.event ?? "";
					const event = events.get(id);
					if (event === undefined) {
						return NOT_FOUND;
					}
					if (event.status === "cancelled") {
						return { body: { error: { code: 410, errors: [{ domain: "global", reason: "deleted" }] } }, status: 410 };
					}
					events.set(id, { ...event, status: "cancelled" });
					return { status: 204 };
				}),
			},
			revoke: {
				method: "POST",
				path: "/revoke",
				reply: ({ body }) => {
					const token = new URLSearchParams(body.toString()).get("token");
					holder(token)?.tokens.clear();
					return { body: {} };
				},
			},
			token: { method: "POST", path: "/token", reply: ({ body }) => granted(new URLSearchParams(body.toString())) },
		},
	});
	yield* routeOutbound({ "oauth2.googleapis.com": service.url, "www.googleapis.com": service.url });

	return {
		account,
		agree: (name: string, url: string, { without }: { readonly without?: "busy times" | "own calendar" } = {}) => {
			const asked = new URL(url).searchParams.get("scope")?.split(" ") ?? [];
			const refused = without === undefined ? undefined : { "busy times": FREE_BUSY, "own calendar": APP_CREATED }[without];
			const code = numbered("code");
			codes.set(code, { account: name, scope: asked.filter((scope) => scope !== refused).join(" ") });
			return code;
		},
		calendars: (name: string) =>
			[...account(name).calendars.values()].map((calendar) => ({
				events: [...calendar.events.values()]
					.filter(({ status }) => status !== "cancelled")
					.map(({ description, end, location, start, summary }) => ({
						...(description === undefined ? {} : { description }),
						...(location === undefined ? {} : { location }),
						end: said(end),
						start: said(start),
						title: summary,
					})),
				name: calendar.name,
			})),
		isDown: (route: "revoke" | "token") =>
			service.scriptFault(route, { kind: "status", reply: { body: { error: "internal_failure" }, status: 503 } }),
		requests: () => service.requests.map(({ method, path }) => `${method} ${path}`),
	};
});
