import { View } from "effect/ui";
import type { Html } from "effect/ui/html";
import { contents } from "#contents.ts";
import type { Name } from "#naming/Name.ts";

// Puts a box that nobody sees around a component that keeps something. Both have the name as their key, so both keep their place when
// something appears before them. The name is known once the whole page is drawn, so the key is read late.
export function standsAs<M, R>(h: Html.H<M>, child: View.Child<M, R>, name: Name): View.Element<M, R> {
	const key = { configurable: true, get: () => name.text };
	const called = Object.defineProperty(child, "key", { ...key, enumerable: true });
	// Hidden, because Effect copies an element that the app gives a key.
	return Object.defineProperty(View.build(contents(h), [called]), "elementKey", { ...key, enumerable: false });
}
