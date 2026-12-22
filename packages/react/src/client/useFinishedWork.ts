import { RegistryContext } from "@effect/atom-react";
import type * as AsyncResult from "effect/reactivity/AsyncResult";
import type * as Atom from "effect/reactivity/Atom";
import { useContext, useEffect } from "react";

// The registry interrupts work that no screen reads any more, so what a person started before they left the screen is read until its answer.
export function useFinishedWork<A, E>(
	work: Atom.Atom<AsyncResult.AsyncResult<A, E>> | undefined,
	answered?: (result: AsyncResult.AsyncResult<A, E>) => void,
): void {
	const registry = useContext(RegistryContext);
	useEffect(
		() => () => {
			// Reading a registry that was disposed in the task that unmounted the screen would throw.
			if (work === undefined || !registry.getNodes().has(work) || !registry.get(work).waiting) {
				return;
			}
			const stop = registry.subscribe(work, (result) => {
				if (!result.waiting) {
					stop();
					answered?.(result);
				}
			});
		},
		[work, registry, answered],
	);
}
