import { Effect, Schema } from "effect";
import * as HttpStatus from "effect/http/HttpStatus";
import { PermissionSession } from "@shivaedev/identity/PermissionSession.ts";
import type { Access } from "#test/Access.ts";
import type { JobsEngine } from "#test/jobsEngine.ts";
import { openAdminPage } from "#test/openAdminPage.tsx";

type Browser = Effect.Success<JobsEngine["freshBrowser"]>;

const ServerSession = Schema.fromJsonString(
	Schema.NullOr(Schema.Struct({ user: Schema.Struct({ id: Schema.String, permissions: PermissionSession.fields.user.fields.permissions }) })),
);

const posts = Effect.fnUntraced(function* (browser: Browser, path: string, body: object) {
	const response = yield* browser.request(`/api/auth/${path}`, {
		body: JSON.stringify(body),
		headers: { "content-type": "application/json" },
		method: "POST",
	});
	if (!response.ok) {
		return yield* Effect.die(`${path} answered HTTP ${response.status}`);
	}
});

const sessionIn = Effect.fnUntraced(function* (browser: Browser) {
	const response = yield* browser.request("/api/auth/get-session");
	const body = yield* Effect.promise(() => response.text());
	return yield* Effect.orDie(Schema.decodeUnknownEffect(ServerSession)(body));
});

function credentials(name: string) {
	return { email: `${name.toLowerCase()}@app.test`, password: `${name}-sign-in-password` };
}

export const joins = Effect.fnUntraced(function* (engine: JobsEngine, name: string, role: typeof Access.Role.Type) {
	const browser = yield* engine.freshBrowser;
	yield* posts(browser, "sign-up/email", { ...credentials(name), name });
	const session = yield* sessionIn(browser);
	if (session === null) {
		return yield* Effect.die(`${name} signed up and has no session`);
	}
	yield* Effect.promise(() => engine.accounts.updateUser(session.user.id, { role }));
	engine.browsers.set(name, browser);
	return session.user.id;
});

export function browserOf(engine: JobsEngine, name: string): Browser {
	const browser = engine.browsers.get(name);
	if (browser === undefined) {
		throw new Error(`${name} has no account`);
	}
	return browser;
}

// As in a browser, the address is asked from the host first, and the page's code runs only when the app's page came back.
export const opensAddress = Effect.fnUntraced(function* (engine: JobsEngine, name: string, path: string) {
	const browser = browserOf(engine, name);
	const { status } = yield* browser.request(path);
	if (status !== HttpStatus.fromLiteral("OK")) {
		return yield* Effect.die(`${path} answered ${name} with HTTP ${status} instead of the app's page`);
	}
	engine.open.page = yield* openAdminPage(
		{
			protocol: browser.protocol,
			roleNames: {},
			session: yield* sessionIn(browser),
			sessionId: "",
			signOut: Effect.void,
			tell: () => undefined,
		},
		path,
	);
});

export const signsIn = Effect.fnUntraced(function* (engine: JobsEngine, name: string) {
	const browser = browserOf(engine, name);
	yield* posts(browser, "sign-in/email", credentials(name));
	yield* engine.open.page?.learnsSession(yield* sessionIn(browser)) ?? Effect.void;
});
