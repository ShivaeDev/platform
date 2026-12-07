import { RegistryContext, useAtomMount } from "@effect/atom-react";
import { useRouter } from "@tanstack/react-router";
import { Effect, Option } from "effect";
import * as Atom from "effect/reactivity/Atom";
import * as AtomRegistry from "effect/reactivity/AtomRegistry";
import { useCallback, useContext, useEffect, useMemo } from "react";
import { useAction } from "#client/resultState.ts";
import { SignOutRegistryContext } from "#client/SignOutRegistryContext.ts";

declare module "@tanstack/react-router" {
	interface HistoryState {
		readonly __platformSignOut?: boolean;
	}
}

// A session that ends another way, such as an account deletion, marks its location as a sign-out does, so the signed-out app lands it on / with nothing to return to.
export function useLeaveSession(): () => void {
	const router = useRouter({ warn: false });
	return useCallback(() => {
		if (router) {
			router.history.replace(router.history.location.href, { ...router.history.location.state, __platformSignOut: true });
		}
	}, [router]);
}

export function useSignOut<A, E>(action: Atom.AtomResultFn<void, A, E>) {
	const router = useRouter({ warn: false });
	const leave = useLeaveSession();
	const local = useContext(RegistryContext);
	const registry = useContext(SignOutRegistryContext) ?? local;
	const source = useMemo(
		() =>
			Atom.writable(
				(get) => {
					get.addFinalizer(registry.subscribe(action, (result) => get.setSelf(result)));
					return registry.get(action);
				},
				(_, input: undefined | Atom.Reset | Atom.Interrupt) => registry.set(action, input),
			),
		[registry, action],
	);
	const followUp = useMemo(() => {
		function failed() {
			if (router) {
				router.history.replace(router.history.location.href, { ...router.history.location.state, __platformSignOut: false });
			}
		}
		function completed() {
			if (router) {
				void router.navigate({ replace: true, state: { __platformSignOut: true }, to: "/" });
			}
		}
		return Atom.fn<void>()(() =>
			AtomRegistry.getResult(registry, action, { suspendOnWaiting: true }).pipe(Effect.match({ onFailure: failed, onSuccess: completed })),
		);
	}, [registry, action, router]);
	useAtomMount(followUp);
	useEffect(() => () => local.set(followUp, Atom.Interrupt), [local, followUp]);
	const state = useAction(source);
	useEffect(() => {
		if (router && Option.isSome(state.cause) && !state.pending && router.history.location.state.__platformSignOut) {
			router.history.replace(router.history.location.href, { ...router.history.location.state, __platformSignOut: false });
		}
	}, [router, state.cause, state.pending]);
	return {
		...state,
		dispatch: () => {
			if (registry.get(action).waiting || local.get(followUp).waiting) {
				return;
			}
			leave();
			state.dispatch(undefined);
			local.set(followUp, undefined);
		},
	};
}
