import { Effect } from "effect";
import { phoneOf } from "@shivaedev/test-kits/native/adapters/phoneOf.ts";
import { painted } from "@shivaedev/test-kits/ui/adapters/painted.ts";
import { hostOf, type Shell } from "#test/shell/app.ts";
import { drawnBy } from "#test/shell/drawnBy.ts";

function valuesOf(selector: string, read: (shown: HTMLElement) => readonly [name: string | null | undefined, value: string | null | undefined]) {
	return [...document.querySelectorAll<HTMLElement>(selector)].map(read);
}

// What the settings show for each kind: the chosen words of a list, or whether a switch is on.
function shownChoices() {
	return Object.fromEntries([
		...[...document.querySelectorAll("select")].map((shown) => [
			shown.getAttribute("aria-label") ?? shown.labels[0]?.textContent,
			shown.selectedOptions[0]?.textContent,
		]),
		...valuesOf("button[role=switch]", (shown) => [shown.getAttribute("aria-label"), shown.getAttribute("aria-checked")]),
		...valuesOf("label:has(input[role=switch])", (shown) => [shown.textContent, `${shown.querySelector("input")?.checked}`]),
	]);
}

function pushOf({ push }: Shell) {
	if (push === undefined) {
		throw new Error("No phone is installed; give the story an installed trait");
	}
	return push;
}

function wordsOf(shown: Element | null) {
	const label = shown instanceof HTMLSelectElement ? shown.labels[0] : shown?.closest("label");
	return shown?.getAttribute("aria-label") ?? label?.textContent ?? shown?.textContent;
}

export function notificationVerbs(shell: Shell, tell: (line: string) => void) {
	return {
		choices: () => Effect.sync(shownChoices),
		chooses: (kind: string, option: string) => {
			const screen = phoneOf(shell).driver(tell);
			return screen.select({ label: kind }, option).pipe(Effect.andThen(screen.settle()));
		},
		focused: () => Effect.map(painted, () => (document.activeElement === document.body ? "nothing" : wordsOf(document.activeElement))),
		getsNoAddress: (reason: string) => {
			tell(reason === "" ? "the phone gets an address again" : `the phone gets no address: ${reason}`);
			return pushOf(shell).givesNoToken(reason);
		},
		groups: () =>
			Effect.sync(() => [...document.querySelectorAll("[role=group]")].map((shown) => [shown.getAttribute("aria-label"), shown.textContent])),
		kindsInSettings: () => Effect.sync(() => pushOf(shell).kindsInSettings()),
		notices: () => Effect.sync(() => document.querySelector("[role=region]")?.textContent),
		notifiedPhones: (name: string) => hostOf(shell).notifiedPhones(name),
		offered: () => Effect.sync(() => [...document.querySelectorAll("button")].some(({ textContent }) => textContent === "No thanks")),
		opensPhoneSettings: () => {
			const screen = phoneOf(shell).driver(tell);
			const name = `${drawnBy === "react" ? "More" : "Choose"} in the phone’s settings`;
			return screen.click({ name, role: "button" }).pipe(Effect.andThen(screen.settle()));
		},
		personAnswers: (answer: "allows" | "refuses") => {
			tell(`the person ${answer} notifications`);
			return phoneOf(shell).happens(pushOf(shell).personAnswers(answer));
		},
		// The person leaves for the phone's settings, or takes a new phone that never asked, and comes back to the app.
		phoneNow: (permission: "denied" | "granted" | "unasked") => {
			tell(`notifications are ${permission} when the person comes back to the app`);
			return Effect.andThen(pushOf(shell).personSets(permission), phoneOf(shell).happens(phoneOf(shell).resumes()));
		},
		questions: () => Effect.sync(() => pushOf(shell).questions()),
		settingsOpened: () => Effect.sync(() => pushOf(shell).settingsOpened()),
		signOutFails: () => {
			tell("the connection is lost for a sign-out");
			return Effect.acquireRelease(
				Effect.sync(() => {
					const working = globalThis.fetch;
					globalThis.fetch = (input, init) =>
						new Request(input, init).url.includes("/sign-out") ? Promise.reject(new TypeError("Failed to fetch")) : working(input, init);
					return working;
				}),
				(working) =>
					Effect.sync(() => {
						globalThis.fetch = working;
					}),
			);
		},
		turns: (kind: string) => {
			const screen = phoneOf(shell).driver(tell);
			return screen.click(drawnBy === "react" ? { name: kind, role: "switch" } : { label: kind }).pipe(Effect.andThen(screen.settle()));
		},
	};
}
