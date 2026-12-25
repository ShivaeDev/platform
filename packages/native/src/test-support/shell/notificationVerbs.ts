import { Effect } from "effect";
import { phoneOf } from "@shivaedev/test-kits/native/adapters/phoneOf.ts";
import { hostOf, type Shell } from "#test/shell/app.ts";

export function notificationVerbs(shell: Shell, tell: (line: string) => void) {
	return {
		notifiedPhones: (name: string) => hostOf(shell).notifiedPhones(name),
		offered: () => Effect.sync(() => document.querySelector("aside") !== null),
		personAnswers: (answer: "allows" | "refuses") => {
			tell(`the person ${answer} notifications`);
			return phoneOf(shell).happens(shell.push?.personAnswers(answer) ?? Effect.die(new Error("No phone is installed")));
		},
		switches: () =>
			Effect.sync(() =>
				Object.fromEntries(
					[...document.querySelectorAll("[role=switch]")].map((shown) => [shown.getAttribute("aria-label"), shown.getAttribute("aria-checked")]),
				),
			),
		turns: (kind: string) => {
			const screen = phoneOf(shell).driver(tell);
			return screen.click({ name: kind, role: "switch" }).pipe(Effect.andThen(screen.settle()));
		},
	};
}
