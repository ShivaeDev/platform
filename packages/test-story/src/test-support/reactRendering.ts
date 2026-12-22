import { useAtomValue } from "@effect/atom-react";
import { Effect } from "effect";
import * as Atom from "effect/reactivity/Atom";
import { createElement } from "react";
import { act, type Rendered, render } from "@shivaedev/test-story/client/adapters/react.ts";
import { storyKit } from "@shivaedev/test-story/server/storyKit.ts";

interface State {
	acquired: number;
	first?: Rendered;
	released: number;
	second?: Rendered;
	value?: Atom.Atom<number>;
}
function first(state: State) {
	if (!state.first) {
		throw new Error("No first screen");
	}
	return state.first;
}
function second(state: State) {
	if (!state.second) {
		throw new Error("No second screen");
	}
	return state.second;
}
function Probe({ label, value }: { readonly label: string; readonly value: Atom.Atom<number> }) {
	return createElement("output", null, label, useAtomValue(value));
}

export const testing = storyKit({
	clock: "test",
	create: (): State => ({ acquired: 0, released: 0 }),
	inspect: (state) => ({ screens: [state.first, state.second].map((view) => view?.container.innerHTML) }),
	name: "React render helper",
	stages: ["screen"],
	verbs: (state, story) => {
		function run<E>(line: string, action: Effect.Effect<void, E>) {
			return Effect.sync(() => story.tell(line)).pipe(Effect.andThen(act(action)));
		}
		return {
			attachment: (mount: "first" | "second") =>
				Effect.sync(() => ((mount === "first" ? first(state) : second(state)).container.isConnected ? "attached" : "detached")),
			closeFirst: () =>
				run(
					"unmount the first screen",
					Effect.suspend(() => first(state).unmount),
				),
			closeSecond: () =>
				run(
					"unmount the second screen",
					Effect.suspend(() => second(state).unmount),
				),
			registrySharing: () => Effect.sync(() => (first(state).registry === second(state).registry ? "shared" : "isolated")),
			relabel: (label: string) =>
				run(
					"rerender the first mount",
					Effect.suspend(() => {
						if (!state.value) {
							return Effect.die(new Error("No tracked atom"));
						}
						return first(state).render(createElement(Probe, { label, value: state.value }));
					}),
				),
			resources: () => Effect.sync(() => ({ acquired: state.acquired, released: state.released })),
			shown: (mount: "first" | "second") => Effect.sync(() => (mount === "first" ? first(state) : second(state)).container.textContent),
		};
	},
});
export function isolatedMounts() {
	return testing.trait("screen", "two isolated roots reading the same tracked atom", function* (state) {
		const value = Atom.keepAlive(
			Atom.make((get) => {
				state.acquired += 1;
				get.addFinalizer(() => {
					state.released += 1;
				});
				return state.acquired;
			}),
		);
		state.value = value;
		state.first = yield* render(createElement(Probe, { label: "first:", value }));
		state.second = yield* render(createElement(Probe, { label: "second:", value }));
	});
}
