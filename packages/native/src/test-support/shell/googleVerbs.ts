import { Effect, Schedule } from "effect";
import { phoneOf } from "@shivaedev/test-kits/native/adapters/phoneOf.ts";
import { withLive } from "@shivaedev/test-story/server/withLive.ts";
import { hostOf, type Shell } from "#test/shell/app.ts";

export function googleVerbs(shell: Shell, tell: (line: string) => void) {
	// The app's own page stays busy for as long as the person is at Google.
	const atGoogle = withLive(
		Effect.suspend(() => Effect.fromNullishOr(phoneOf(shell).signInPage())).pipe(
			Effect.retry(Schedule.spaced("10 millis")),
			Effect.timeout("3 seconds"),
		),
	);
	const goesToGoogle = Effect.andThen(
		Effect.suspend(() => phoneOf(shell).driver(tell).click({ name: "Continue with Google", role: "button" })),
		atGoogle,
	);
	return {
		closesGooglesPage: Effect.fnUntraced(function* () {
			yield* goesToGoogle;
			tell("the person closes Google's page");
			yield* phoneOf(shell).happens(phoneOf(shell).leavesSignInPage());
		}),
		signsInWithGoogle: Effect.fnUntraced(function* (name: string, app: "ended" | "open" = "open") {
			const page = yield* goesToGoogle;
			tell(`${name} agrees at Google, which leads back to an app that is ${app}`);
			const phone = phoneOf(shell);
			const link = yield* hostOf(shell).signsInAtGoogle(page, name);
			yield* app === "ended" ? phone.closesAndReopens(link) : phone.happens(phone.leavesSignInPage(link));
			yield* phone.reloadsPage();
		}),
	};
}
