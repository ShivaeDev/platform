import { computeAccessibleDescription, computeAccessibleName } from "dom-accessibility-api";
import { Effect, Function } from "effect";
import { closeDialog } from "@shivaedev/contract/closeDialog.ts";
import { painted } from "@shivaedev/test-kits/ui/adapters/painted.ts";
import { screenDriver } from "@shivaedev/test-story/server/screenDriver.ts";
import { findingVerbs } from "#test/findingVerbs.ts";
import { press, strike } from "#test/hands.ts";

const CONTROLS = "button, a, input, select, summary, [role^=menuitem]";
const CLOSED = "details:not([open]) > :not(summary)";
const OPEN = "[role=dialog]:not([data-closed]), [role=alertdialog]:not([data-closed]), [role=menu]:not([data-closed])";

// What a person sees and does on a page of the kit. `place` tells controls of one name apart, in the order in which they stand.
export function personVerbs(root: HTMLElement, tell: (line: string) => void) {
	const screen = screenDriver({ pending: Function.constFalse, root, tell });
	function named(name: string) {
		return [...root.querySelectorAll<HTMLElement>(CONTROLS)].filter((each) => each.closest(CLOSED) === null && computeAccessibleName(each) === name);
	}
	function acts(line: string, act: () => void) {
		return Effect.gen(function* () {
			tell(line);
			yield* Effect.sync(act);
			yield* painted;
		});
	}
	return {
		...screen,
		...findingVerbs(root, acts),
		acts,
		alerts: () => [...root.querySelectorAll("[role=alert]")].map(({ textContent }) => textContent),
		// Read off its label, because what an open dialog covers has no name for a screen reader.
		checked: (name: string) =>
			[...root.querySelectorAll("input")]
				.filter(({ labels }) => [...(labels ?? [])].some(({ textContent }) => textContent === name))
				.map(({ checked }) => checked),
		closes: () => acts("the person goes back", closeDialog),
		controls: named,
		described: (name: string) => named(name).map((each) => computeAccessibleDescription(each)),
		element: (selector: string) => root.querySelector(selector),
		exists: (selector: string) => root.querySelector(selector) !== null,
		facts: () => [...root.querySelectorAll("dt")].map((name) => [name.textContent, name.nextElementSibling?.textContent]),
		focused: () => {
			const at = document.activeElement;
			return at === null || at === document.body ? "nothing" : computeAccessibleName(at);
		},
		focusedPlace: (name: string) =>
			named(name)
				.map((each) => each === document.activeElement)
				.indexOf(true),
		goesTo: (path: string) => acts(`the page at ${path} opens`, () => history.pushState(null, "", path)),
		open: () => [...root.querySelectorAll(OPEN)].map((each) => computeAccessibleName(each)),
		openWith: () =>
			[...root.querySelectorAll(OPEN)].map((each) => [each.getAttribute("role"), computeAccessibleName(each), computeAccessibleDescription(each)]),
		picksIn: (label: string, words: string, place = 0) =>
			acts(`the person picks ${words} in ${label} ${place}`, () => {
				const select = named(label)[place];
				if (select instanceof HTMLSelectElement) {
					select.focus();
					select.selectedIndex = [...select.options].findIndex(({ textContent }) => textContent === words);
					select.dispatchEvent(new Event("change", { bubbles: true }));
				}
			}),
		presses: (name: string, place = 0, times = 1) =>
			acts(`the person presses ${name} ${place}`, () => {
				const pressed = named(name)[place];
				if (pressed === undefined) {
					throw new Error(`No control number ${place} is called ${name}`);
				}
				for (let count = 0; count < times; count += 1) {
					press(pressed);
				}
			}),
		pressesAll: (...controls: readonly HTMLElement[]) =>
			acts(`the person presses ${controls.map(({ textContent }) => textContent).join(" and ")}`, () => {
				for (const control of controls) {
					control.click();
				}
			}),
		pressesInSafari: (name: string) =>
			acts(`the person presses ${name} in Safari`, () => {
				const pressed = named(name)[0];
				pressed?.dispatchEvent(new PointerEvent("pointerdown", { bubbles: true, clientX: 100 * root.querySelectorAll(CONTROLS).length }));
				(document.activeElement instanceof HTMLElement ? document.activeElement : undefined)?.blur();
				pressed?.parentElement?.closest<HTMLElement>("[tabindex]")?.focus();
				pressed?.click();
			}),
		pressesOutside: () =>
			acts("the person presses beside what is open", () => {
				for (const type of ["pointerdown", "mousedown", "pointerup", "mouseup", "click"]) {
					root.querySelector(".kit-viewport")?.dispatchEvent(new PointerEvent(type, { bubbles: true, cancelable: true }));
				}
			}),
		rows: (list: string) =>
			[...root.querySelectorAll("section")]
				.filter((each) => computeAccessibleName(each) === list)
				.flatMap((each) => [...each.querySelectorAll("li > button:last-of-type")].map((grip) => computeAccessibleName(grip).slice("Move ".length))),
		rowsWith: (name: string) => named(name).map((each) => computeAccessibleName(each.closest("[role=group]") ?? each)),
		scrolls: () => document.body.style.overflow === "",
		statuses: () => [...root.querySelectorAll("[role=status]")].map(({ textContent }) => textContent).filter((words) => words !== ""),
		taps: (name: string) =>
			acts(`the person taps ${name}`, () => {
				const [tapped] = named(name);
				tapped?.focus();
				tapped?.dispatchEvent(new PointerEvent("click", { bubbles: true, detail: 1, pointerType: "touch" }));
			}),
		told: () => root.querySelector("output")?.textContent ?? "",
		types: (label: string, text: string) => Effect.andThen(screen.enter({ label }, text), painted),
		typesKey: (key: string) => acts(`the person presses the key ${key}`, () => strike(key)),
	};
}
