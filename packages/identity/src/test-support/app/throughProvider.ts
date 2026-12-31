import { type Duration, Effect, Option, Schema } from "effect";
import * as TestClock from "effect/testing/TestClock";
import { answerWords } from "#test/app/answerWords.ts";

export const PERSON_HEADER = "x-story-person";

const Started = Schema.fromJsonString(Schema.Struct({ url: Schema.String }));

interface Visit {
	readonly cookie?: string;
	readonly password?: string;
	readonly path: "link-social" | "sign-in/social";
	readonly person: string;
	readonly provider: string;
	readonly waits?: Duration.Input;
}

function cookiesOf(response: Response) {
	return response.headers
		.getSetCookie()
		.map((value) => value.split(";")[0] ?? "")
		.filter((pair) => !pair.endsWith("="))
		.join("; ");
}

// The provider's page once the person has agreed there: where it sends the browser.
export function agreesAtProvider(url: string, person: string) {
	return Effect.map(
		Effect.promise(() => fetch(url, { headers: { [PERSON_HEADER]: person }, redirect: "manual" })),
		(consent) => consent.headers.get("location") ?? "",
	);
}

// The browser's way to a provider and back, with the redirects followed by hand so a story sees where the app sends it.
export const throughProvider = Effect.fnUntraced(function* (baseUrl: string, { cookie = "", password, path, person, provider, waits = 0 }: Visit) {
	const start = yield* Effect.promise((signal) =>
		fetch(`${baseUrl}/api/auth/${path}`, {
			body: JSON.stringify({ "callbackURL": `${baseUrl}/arrived`, "errorCallbackURL": `${baseUrl}/refused`, password, provider }),
			headers: { "content-type": "application/json", cookie, origin: baseUrl },
			method: "POST",
			signal,
		}),
	);
	const body = yield* Effect.promise(() => start.text());
	const started = Schema.decodeUnknownOption(Started)(body);
	if (Option.isNone(started)) {
		return { refusal: answerWords(start.status, body, "sent nowhere") };
	}
	const back = yield* agreesAtProvider(started.value.url, person);
	yield* TestClock.adjust(waits);
	const callback = yield* Effect.promise((signal) =>
		fetch(back, {
			headers: { cookie: [cookie, cookiesOf(start)].filter((part) => part !== "").join("; ") },
			redirect: "manual",
			signal,
		}),
	);
	const page = new URL(callback.headers.get("location") ?? "", baseUrl);
	return page.pathname === "/arrived" ? { cookie: cookiesOf(callback) } : { refusal: page.searchParams.get("error") ?? `sent to ${page.pathname}` };
});
