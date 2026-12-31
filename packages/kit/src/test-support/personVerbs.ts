import { computeAccessibleDescription, computeAccessibleName } from "dom-accessibility-api";
import { Effect, Function } from "effect";
import { closeDialog } from "@shivaedev/contract/closeDialog.ts";
import { painted } from "@shivaedev/test-kits/ui/adapters/painted.ts";
import { screenDriver } from "@shivaedev/test-story/server/screenDriver.ts";

const CONTROLS = "button, a, input, select, [role^=menuitem]";
const OPEN = "[role=dialog]:not([data-closed]), [role=alertdialog]:not([data-closed]), [role=menu]:not([data-closed])";

// What a person sees and does on a page of the kit. `place` tells controls of one name apart, in the order in which they stand.
export function personVerbs(root: HTMLElement, tell: (line: string) => void) {
	const screen = screenDriver({ pending: Function.constFalse, root, tell });
	function named(name: string) {
		return [...root.querySelectorAll<HTMLElement>(CONTROLS)].filter((each) => computeAccessibleName(each) === name);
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
		open: () => [...root.querySelectorAll(OPEN)].map((each) => computeAccessibleName(each)),
		openWith: () =>
			[...root.querySelectorAll(OPEN)].map((each) => [each.getAttribute("role"), computeAccessibleName(each), computeAccessibleDescription(each)]),
		presses: (name: string, place = 0, times = 1) =>
			acts(`the person presses ${name} ${place}`, () => {
				const pressed = named(name)[place];
				if (pressed === undefined) {
					throw new Error(`No control number ${place} is called ${name}`);
				}
				for (let count = 0; count < times; count += 1) {
					pressed.focus();
					pressed.click();
				}
			}),
		pressesAll: (...controls: readonly HTMLElement[]) =>
			acts(`the person presses ${controls.map(({ textContent }) => textContent).join(" and ")}`, () => {
				for (const control of controls) {
					control.click();
				}
			}),
		rowsWith: (name: string) => named(name).map((each) => computeAccessibleName(each.closest("[role=group]") ?? each)),
		scrolls: () => document.body.style.overflow === "",
		statuses: () => [...root.querySelectorAll("[role=status]")].map(({ textContent }) => textContent).filter((words) => words !== ""),
		told: () => root.querySelector("output")?.textContent ?? "",
		types: (label: string, text: string) => Effect.andThen(screen.enter({ label }, text), painted),
		typesKey: (key: string) =>
			acts(`the person presses the key ${key}`, () => {
				document.activeElement?.dispatchEvent(new KeyboardEvent("keydown", { bubbles: true, cancelable: true, key }));
			}),
	};
}
