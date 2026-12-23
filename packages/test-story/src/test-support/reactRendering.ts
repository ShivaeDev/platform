import { useAtomValue } from "@effect/atom-react";
import * as Atom from "effect/reactivity/Atom";
import { createElement } from "react";
import { act, render } from "@shivaedev/test-story/client/adapters/react.ts";
import { storyKit } from "@shivaedev/test-story/server/storyKit.ts";

function Probe({ label, value }: { readonly label: string; readonly value: Atom.Atom<number> }) {
	return createElement("output", null, label, useAtomValue(value));
}

export const reactRendering = storyKit({
	clock: "test",
	*create() {
		const resources = { acquired: 0, released: 0 };
		const value = Atom.keepAlive(
			Atom.make((get) => {
				resources.acquired += 1;
				get.addFinalizer(() => {
					resources.released += 1;
				});
				return resources.acquired;
			}),
		);
		const first = yield* render(createElement(Probe, { label: "first:", value }));
		yield* render(createElement(Probe, { label: "second:", value }));
		return { first, resources };
	},
	inspect: ({ resources }) => ({ page: document.body.innerHTML, resources }),
	name: "React render helper",
	stages: [],
	verbs: ({ first, resources }, story) => ({
		closesFirst: () => {
			story.tell("the first of two screens that read the same atom closes");
			return act(first.unmount);
		},
		page: () => Array.from(document.body.children, (screen) => screen.textContent),
		resources: () => resources,
	}),
});
