import { Effect } from "effect";
import { finishSignIn } from "#client/adapters/finishSignIn.ts";
import type { PhoneSignIn } from "#signInOnPhone.ts";
import type { Callers } from "#test/app/callers.ts";
import { NATIVE_ORIGIN } from "#test/app/settings.ts";
import type { NativeShell } from "#test/app/shell.ts";
import { agreesAtProvider } from "#test/app/throughProvider.ts";
import { CURRENT_PASSWORD } from "#test/passwords.ts";

const PAGES = { "callbackURL": "/arrived", "errorCallbackURL": "/refused", provider: "google" };

export function phoneGoogleVerbs({ host }: Callers, { auth, credential, fetch: shellFetch }: NativeShell) {
	const { login, stored } = credential;
	function pageFetch(input: string | URL | Request, init?: RequestInit) {
		const headers = new Headers(init?.headers);
		headers.set("origin", NATIVE_ORIGIN);
		return shellFetch(input, { ...init, headers });
	}
	let caught = "";
	const begins = Effect.fnUntraced(function* (start: () => Promise<{ readonly error: { readonly code?: string | undefined } | null }>) {
		stored.provider = undefined;
		const { error } = yield* Effect.promise(start);
		return stored.provider ?? error?.code ?? "nothing opened";
	});
	// The phone's browser has nothing of the app's, and the last redirect it follows is a link that opens an app.
	const inBrowser = Effect.fnUntraced(function* ({ url }: PhoneSignIn, person: string) {
		const back = yield* agreesAtProvider(url, person);
		const answer = yield* Effect.promise(() => fetch(back, { redirect: "manual" }));
		return answer.headers.get("location") ?? `HTTP ${answer.status}`;
	});
	function finishes(started: Pick<PhoneSignIn, "proof" | "scheme">, link: string) {
		return finishSignIn({ ...started, fetch: pageFetch, link, login, origin: host.baseUrl }).pipe(Effect.orDie);
	}
	const throughBrowser = Effect.fnUntraced(function* (started: PhoneSignIn | string, person: string) {
		return typeof started === "string" ? started : yield* finishes(started, yield* inBrowser(started, person));
	});
	const starts = begins(() => auth.signIn.social(PAGES));
	const waits: Effect.Effect<PhoneSignIn> = Effect.flatMap(starts, (started) =>
		typeof started === "string" ? Effect.die(new Error(`The phone opened no page of Google's: ${started}`)) : Effect.succeed(started),
	);
	return {
		// Another app on the phone takes the link before the app sees it, and has no proof.
		otherAppCatchesGoogle: Effect.fnUntraced(function* (person: string) {
			const started = yield* waits;
			caught = yield* inBrowser(started, person);
			return yield* finishes({ ...started, proof: "guessed" }, caught);
		}),
		shellAddsGoogle: (person: string, password = CURRENT_PASSWORD) => {
			const input = { ...PAGES, password };
			return Effect.flatMap(
				begins(() => auth.linkSocial(input)),
				(started) => throughBrowser(started, person),
			);
		},
		shellGetsCaughtLink: Effect.fnUntraced(function* () {
			return yield* finishes(yield* waits, caught);
		}),
		shellUsesGoogle: (person: string) => Effect.flatMap(starts, (started) => throughBrowser(started, person)),
	};
}
