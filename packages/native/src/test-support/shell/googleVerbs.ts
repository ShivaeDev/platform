import { Effect } from "effect";
import { phoneOf } from "@shivaedev/test-kits/native/adapters/phoneOf.ts";
import { hostOf, type Shell } from "#test/shell/app.ts";

export function googleVerbs(shell: Shell, tell: (line: string) => void) {
	const goesToGoogle = Effect.suspend(() => {
		const screen = phoneOf(shell).driver(tell);
		return screen.click({ name: "Continue with Google", role: "button" }).pipe(Effect.andThen(screen.settle()));
	});
	return {
		closesGooglesPage: Effect.fnUntraced(function* () {
			yield* goesToGoogle;
			tell("the person closes Google's page");
			yield* phoneOf(shell).happens(phoneOf(shell).leavesSignInPage());
		}),
		signsInWithGoogle: Effect.fnUntraced(function* (name: string, app: "ended" | "open" = "open") {
			yield* goesToGoogle;
			tell(`${name} agrees at Google, which leads back to an app that is ${app}`);
			const phone = phoneOf(shell);
			const link = yield* hostOf(shell).signsInAtGoogle(phone.signInPage() ?? "", name);
			yield* app === "ended" ? phone.closesAndReopens(link) : phone.happens(phone.leavesSignInPage(link));
			yield* phone.reloadsPage();
		}),
	};
}
