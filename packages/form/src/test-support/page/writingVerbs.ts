import { computeAccessibleName } from "dom-accessibility-api";
import { Effect } from "effect";

// happy-dom has no `execCommand`, with which a page writes as if the person had typed it.
function typesForPages() {
	Object.assign(document, {
		execCommand: (_: string, __: boolean, text: string) => {
			const box = document.activeElement;
			if (box instanceof HTMLInputElement || box instanceof HTMLTextAreaElement) {
				box.setRangeText(text, box.selectionStart ?? 0, box.selectionEnd ?? 0, "end");
				box.dispatchEvent(new InputEvent("input", { bubbles: true, data: text, inputType: "insertText" }));
			}
		},
	});
}

type Act = <A extends Effect.Effect<unknown>>(line: string, effect: A) => Effect.Effect<unknown>;

// Writing a longer text key by key, and the list that comes up while somebody does.
export function writingVerbs(root: () => Element, act: Act) {
	function textIn(label: string) {
		const box = [...root().querySelectorAll("textarea")].find((each) => computeAccessibleName(each) === label);
		if (box === undefined) {
			throw new Error(`No text is labelled ${label}`);
		}
		return box;
	}
	return {
		movesCaret: (label: string, to: number) =>
			act(
				`walk to letter ${to} of ${label}`,
				Effect.sync(() => {
					const box = textIn(label);
					box.setSelectionRange(to, to);
					box.dispatchEvent(new Event("selectionchange", { bubbles: true }));
				}),
			),
		pressesKeyIn: (label: string, key: string) =>
			act(
				`press ${key} in ${label}`,
				Effect.sync(() => {
					const box = textIn(label);
					box.focus();
					box.dispatchEvent(new KeyboardEvent("keydown", { bubbles: true, cancelable: true, key }));
				}),
			),
		pressesSaveKeys: (key = "s") =>
			act(
				`press Ctrl and the key of S, which writes ${key}`,
				Effect.sync(() => {
					const event = new KeyboardEvent("keydown", { bubbles: true, cancelable: true, code: "KeyS", ctrlKey: true, key });
					(document.activeElement ?? document.body).dispatchEvent(event);
				}),
			),
		suggested: () =>
			[...root().querySelectorAll("[role=option]")].map((each) => `${each.getAttribute("aria-selected") === "true" ? "> " : ""}${each.textContent}`),
		suggestionsSaid: () => root().querySelector(".kit-suggests [role=status]")?.textContent ?? "",
		takesAndWrites: (words: string) =>
			act(
				`press Enter and write ${words} before the page has answered`,
				Effect.sync(() => {
					const box = document.activeElement;
					if (box instanceof HTMLTextAreaElement) {
						box.dispatchEvent(new KeyboardEvent("keydown", { bubbles: true, cancelable: true, key: "Enter" }));
						box.setRangeText(words, box.selectionStart, box.selectionEnd, "end");
						box.dispatchEvent(new InputEvent("input", { bubbles: true }));
					}
				}),
			),
		writesAtCaret: (label: string, words: string, caret = words.length) =>
			act(
				`write ${words} into ${label}`,
				Effect.sync(() => {
					typesForPages();
					const box = textIn(label);
					box.focus();
					box.value = words;
					box.setSelectionRange(caret, caret);
					box.dispatchEvent(new InputEvent("input", { bubbles: true }));
				}),
			),
	};
}
