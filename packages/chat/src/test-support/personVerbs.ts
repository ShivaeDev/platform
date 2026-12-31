import { Effect } from "effect";
import { TestClock } from "effect/testing";
import { painted } from "@shivaedev/test-kits/ui/adapters/painted.ts";
import { screenDriver } from "@shivaedev/test-story/server/screenDriver.ts";

const HEARD = "[role=status], [aria-live=polite]";

function wordsOf(elements: Iterable<Element>) {
	return [...elements].map(({ textContent }) => textContent).filter((words) => words !== "");
}

function nameOf(element: Element | null) {
	return element?.getAttribute("aria-label") ?? element?.textContent ?? "";
}

// What a person sees and does in a conversation. `root` is asked each time, because a reload makes another page.
export function personVerbs(root: () => HTMLElement, tell: (line: string) => void, pending = () => false) {
	const screen = screenDriver({ pending, root, tell });
	// What an open dialog covers cannot be written in.
	function field() {
		const fields = [...root().querySelectorAll("textarea")];
		return fields.find((each) => each.closest("dialog, [role=dialog]") !== null) ?? fields[0];
	}
	function acts(line: string, act: () => void) {
		return Effect.gen(function* () {
			tell(line);
			yield* Effect.sync(act);
			yield* painted;
		});
	}
	function strikes(key: KeyboardEventInit) {
		field()?.dispatchEvent(new KeyboardEvent("keydown", { bubbles: true, cancelable: true, ...key }));
	}
	function presses(name: string) {
		return Effect.andThen(screen.click({ name, role: "button" }), painted);
	}
	function types(text: string) {
		return acts(`the person has written "${text}"`, () => {
			const box = field();
			if (box === undefined) {
				throw new Error("There is no field to write in");
			}
			box.value = text;
			box.dispatchEvent(new InputEvent("input", { bubbles: true }));
		});
	}
	function entersKey(key: KeyboardEventInit = {}) {
		return acts("the person presses Enter", () => strikes({ key: "Enter", ...key }));
	}
	return {
		alerts: () => wordsOf(root().querySelectorAll("[role=alert]")),
		entersKey,
		entersTwiceAtOnce: () =>
			acts("the person presses Enter twice", () => {
				strikes({ key: "Enter" });
				strikes({ key: "Enter" });
			}),
		field: () => field()?.value,
		focused: () => nameOf(document.activeElement),
		hears: () =>
			TestClock.adjust("300 millis").pipe(
				Effect.andThen(painted),
				Effect.map(() => wordsOf(root().querySelectorAll(HEARD))),
			),
		messages: () => wordsOf(root().querySelectorAll(".chat-messages > li > .chat-said")),
		presses,
		pressesByKey: (name: string) =>
			Effect.gen(function* () {
				document.body.dispatchEvent(new KeyboardEvent("keydown", { bubbles: true, key: "Tab" }));
				[...root().querySelectorAll("button")].find((each) => nameOf(each) === name)?.focus();
				yield* presses(name);
			}),
		says: (text: string) => Effect.andThen(types(text), entersKey()),
		screen,
		types,
	};
}
