import { Effect } from "effect";
import { painted } from "@shivaedev/test-kits/ui/adapters/painted.ts";
import type { Uses } from "#test/uses/open.ts";

export function keyVerbs({ work }: Uses, root: () => HTMLElement) {
	return {
		focus: () =>
			Effect.sync(() => {
				const { activeElement } = document;
				if (activeElement instanceof HTMLInputElement) {
					return activeElement.labels?.[0]?.textContent;
				}
				return activeElement === document.body ? undefined : (activeElement?.getAttribute("aria-label") ?? activeElement?.textContent);
			}),
		// As with the Enter key, which presses what has the focus.
		pressesByKey: (name: string) =>
			Effect.andThen(
				Effect.promise(async () => {
					const button = [...root().querySelectorAll<HTMLElement>("button")].find(
						(each) => (each.getAttribute("aria-label") ?? each.textContent) === name,
					);
					button?.focus();
					button?.dispatchEvent(new KeyboardEvent("keydown", { bubbles: true, key: "Enter" }));
					await work.act(async () => button?.click());
					button?.dispatchEvent(new KeyboardEvent("keyup", { bubbles: true, key: "Enter" }));
				}),
				painted,
			),
	};
}
