import { Effect } from "effect";
import { painted } from "@shivaedev/test-kits/ui/adapters/painted.ts";
import { storyKit } from "@shivaedev/test-story/server/storyKit.ts";
import { focusStays } from "#adapters/focusStays.ts";

const PAGE = "<main><p>Text</p><div><input><button>One</button><button>Two</button><button>Three</button></div></main>";

function control(words: string) {
	const found = [...document.querySelectorAll<HTMLElement>("button, input, p")].find((each) => (each.textContent || "field") === words);
	if (found === undefined) {
		throw new Error(`The page has no ${words}`);
	}
	return found;
}

function focused() {
	const now = document.activeElement;
	if (now === null || now === document.body) {
		return "nothing";
	}
	return now.localName === "button" ? now.textContent : now.localName;
}

// A page whose controls go away under the person who uses them.
export const removalsStory = storyKit({
	create: () =>
		Effect.acquireRelease(
			Effect.sync(() => {
				document.body.innerHTML = PAGE;
				return { stops: focusStays() };
			}),
			({ stops }) => Effect.sync(stops),
		),
	inspect: () => document.body.innerHTML,
	name: "a page whose controls go",
	stages: [],
	verbs: (_, story) => ({
		clicksOn: (words: string) => {
			story.tell(`somebody clicks on ${words}`);
			if (document.activeElement instanceof HTMLElement) {
				document.activeElement.blur();
			}
			control(words).dispatchEvent(new PointerEvent("pointerup", { bubbles: true }));
			return painted;
		},
		focused,
		goes: (words: string) => {
			story.tell(`${words} goes`);
			control(words).remove();
			return painted;
		},
		holdsEnter: () => {
			const held = new KeyboardEvent("keydown", { bubbles: true, cancelable: true, key: "Enter", repeat: true });
			return document.activeElement?.dispatchEvent(held) === true ? "it presses" : "it does nothing";
		},
		opensPage: () => {
			story.tell("another page opens, and the router puts the focus on its start");
			history.pushState(null, "", "/another");
			document.body.tabIndex = -1;
			document.body.focus();
		},
		uses: (words: string) => {
			story.tell(`somebody uses ${words}`);
			control(words).focus();
		},
	}),
});
