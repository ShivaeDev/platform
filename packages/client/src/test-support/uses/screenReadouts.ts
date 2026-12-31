import { Effect } from "effect";
import { screenTextWithout } from "@shivaedev/test-story/server/screenText.ts";

export function screenReadouts(root: () => HTMLElement) {
	return {
		// Each of these words as often as it stands on the screen, without what only a screen reader is told.
		finds: (...words: readonly string[]) =>
			Effect.sync(() => {
				const screen = screenTextWithout(root(), "[aria-live=assertive]");
				return words.flatMap((each) =>
					screen
						.split(each)
						.slice(1)
						.map(() => each),
				);
			}),
		isTicked: (label: string) =>
			Effect.sync(
				() =>
					[...root().querySelectorAll("label")]
						.find((each) => each.textContent.replaceAll(" ", "") === label.replaceAll(" ", ""))
						?.querySelector("input")?.checked,
			),
		valueOf: (label: string) =>
			Effect.sync(() => {
				const field = [...root().querySelectorAll("label")].find((each) => each.textContent.trim() === label)?.control;
				return field instanceof HTMLInputElement || field instanceof HTMLTextAreaElement ? field.value : undefined;
			}),
	};
}
