import { computeAccessibleName } from "dom-accessibility-api";
import type { Effect } from "effect";
import { send } from "#test/hands.ts";

type Acts = (line: string, act: () => void) => Effect.Effect<void>;

function types(field: Element | null | undefined, text: string, inputType: string, isComposing = false) {
	if (field instanceof HTMLInputElement) {
		field.value = text;
		field.dispatchEvent(new InputEvent("input", { bubbles: true, inputType, isComposing }));
	}
}

// What somebody does and sees in a field that finds by typing.
export function findingVerbs(root: HTMLElement, acts: Acts) {
	function fieldOf(label: string) {
		return [...root.querySelectorAll("input")].find((each) => computeAccessibleName(each) === label);
	}
	return {
		chips: () => [...root.querySelectorAll(".kit-search-remove")].map((each) => computeAccessibleName(each).slice("Remove ".length)),
		// A phone's keyboard and an input method hold a word open until it is done.
		composes: (word: string) =>
			acts(`the person is typing ${word}`, () => {
				document.activeElement?.dispatchEvent(new CompositionEvent("compositionstart", { bubbles: true }));
				types(document.activeElement, word, "insertCompositionText", true);
			}),
		*holdsBackspace(label: string, times: number) {
			for (let count = 0; count < times; count += 1) {
				yield* acts(`Backspace is held in ${label}`, () => send("keydown", "Backspace"));
				const typed = fieldOf(label)?.value ?? "";
				if (typed !== "") {
					yield* acts(`a letter goes from ${label}`, () => types(fieldOf(label), typed.slice(0, -1), "deleteContentBackward"));
				}
			}
			yield* acts("the person lets go", () => send("keyup", "Backspace"));
		},
		options: () =>
			[...root.querySelectorAll("[role=option]")].map(
				(each) =>
					`${[...each.querySelectorAll("span:not(:has(*))")]
						.map(({ textContent }) => textContent)
						.filter((words) => words !== "")
						.join(", ")}${each.querySelector("svg") === null ? "" : " ✓"}`,
			),
		tapsOption: (words: string) =>
			acts(`the person taps ${words}`, () => {
				const option = [...root.querySelectorAll("[role=option]")].find(({ textContent }) => textContent === words);
				option?.dispatchEvent(new PointerEvent("click", { bubbles: true, detail: 1, pointerType: "touch" }));
			}),
	};
}
