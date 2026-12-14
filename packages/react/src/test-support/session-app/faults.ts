import { isNotFound } from "@tanstack/react-router";
import { Effect, Predicate } from "effect";
import type { Screen } from "#test/Screen.ts";
import type { SessionBackend } from "#test/session-app/backend.ts";
import type { PageFault } from "#test/session-app/PageFaultContext.ts";

export const CAUGHT = {
	"a broken screen": (error: unknown) => error instanceof Error && error.message === "Broken screen",
	"the almanac's failed read": (error: unknown) => Predicate.isTagged(error, "InternalServerError"),
	"the loader's refusal as not found": isNotFound,
	"the page's refusal as not found": isNotFound,
	"the shell's failed read": (error: unknown) => Predicate.isTagged(error, "InternalServerError"),
};

export function faultVerbs(state: { readonly backend: SessionBackend; readonly fault: PageFault }, screen: Screen) {
	return {
		almanacIsFixed: () =>
			Effect.sync(() => {
				screen.tell("the server's almanac answers again");
				state.backend.almanacFails = false;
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
