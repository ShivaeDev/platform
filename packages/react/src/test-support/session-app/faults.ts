import { isNotFound } from "@tanstack/react-router";
import { Effect, Predicate } from "effect";
import type { Screen } from "#test/Screen.ts";
import type { SessionBackend } from "#test/session-app/backend.ts";
import type { PageFault } from "#test/session-app/PageFaultContext.ts";

function broken(...parts: readonly string[]) {
	return (error: unknown) => error instanceof Error && parts.some((part) => error.message === `Broken ${part}`);
}

export const CAUGHT = {
	"a broken notice host": broken("notices"),
	"a broken screen": broken("screen"),
	"a broken screen and a broken failure screen": broken("screen", "failure screen"),
	"a broken shell": broken("shell"),
	"a broken shell and a broken failure screen": broken("shell", "failure screen"),
	"the almanac's failed read": (error: unknown) => Predicate.isTagged(error, "InternalServerError"),
	"the loader's refusal as not found": isNotFound,
	"the page's refusal as not found": isNotFound,
	"the second notice host": (error: unknown) => error instanceof Error && error.message.startsWith("A NoticeHost is mounted inside another"),
	"the shell's failed read": (error: unknown) => Predicate.isTagged(error, "InternalServerError"),
};

export function faultVerbs(state: { readonly backend: SessionBackend; readonly fault: PageFault }, screen: Screen) {
	return {
		almanacIsFixed: () =>
			Effect.sync(() => {
				screen.tell("the server's almanac answers again");
				state.backend.almanacFails = false;
			}),
		appIsFixed: () =>
			Effect.sync(() => {
				screen.tell("whatever made the app's own part throw is fixed");
				state.fault.broken = false;
			}),
		pageBreaksAgain: () =>
			Effect.sync(() => {
				screen.tell("the fragile page will throw the same error on its next render");
				state.fault.broken = true;
			}),
		pageIsFixed: () =>
			Effect.sync(() => {
				screen.tell("whatever made the fragile page throw is fixed");
				state.fault.broken = false;
			}),
	};
}
