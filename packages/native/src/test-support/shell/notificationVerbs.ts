import { Effect } from "effect";
import { phoneOf } from "@shivaedev/test-kits/native/adapters/phoneOf.ts";
import { hostOf, type Shell } from "#test/shell/app.ts";

export function notificationVerbs(shell: Shell, tell: (line: string) => void) {
	return {
		// What the settings show for each kind: the chosen words of a list, or whether a switch is on.
		choices: () =>
			Effect.sync(() => ({
				...Object.fromEntries(
					[...document.querySelectorAll("select")].map((shown) => [shown.getAttribute("aria-label"), shown.selectedOptions[0]?.textContent]),
				),
				...Object.fromEntries(
					[...document.querySelectorAll("[role=switch]")].map((shown) => [shown.getAttribute("aria-label"), shown.getAttribute("aria-checked")]),
				),
			})),
		chooses: (kind: string, option: string) => {
			const screen = phoneOf(shell).driver(tell);
			return screen.select({ label: kind }, option).pipe(Effect.andThen(screen.settle()));
		},
		kindsInSettings: () => Effect.sync(() => shell.push?.kindsInSettings()),
		notifiedPhones: (name: string) => hostOf(shell).notifiedPhones(name),
		offered: () => Effect.sync(() => document.querySelector("aside") !== null),
		personAnswers: (answer: "allows" | "refuses") => {
			tell(`the person ${answer} notifications`);
			return phoneOf(shell).happens(shell.push?.personAnswers(answer) ?? Effect.die(new Error("No phone is installed")));
		},
		settingsOpened: () => Effect.sync(() => shell.push?.settingsOpened()),
		turns: (kind: string) => {
			const screen = phoneOf(shell).driver(tell);
			return screen.click({ name: kind, role: "switch" }).pipe(Effect.andThen(screen.settle()));
		},
	};
}
