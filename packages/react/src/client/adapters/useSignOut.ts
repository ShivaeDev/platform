import { RegistryContext, useAtomMount } from "@effect/atom-react";
import { useRouter } from "@tanstack/react-router";
import { Cause, Effect } from "effect";
import * as Atom from "effect/reactivity/Atom";
import * as AtomRegistry from "effect/reactivity/AtomRegistry";
import { useCallback, useContext, useEffect, useMemo } from "react";
import { landingNotice } from "#client/landingNotice.ts";
import type { RegisteredAuth } from "#client/module.ts";
import type { FailureNotice } from "#client/notices.ts";
import { type ActionState, useAction } from "#client/resultState.ts";
import { SignOutRegistryContext } from "#client/SignOutRegistryContext.ts";
import { useAuth } from "#client/useAuth.ts";

declare module "@tanstack/react-router" {
	interface HistoryState {
		readonly __platformSignOut?: boolean;
	}
}

export type Leaving = <A, E, R>(effect: Effect.Effect<A, E, R>, options?: { readonly notice?: FailureNotice | undefined }) => Effect.Effect<A, E, R>;

// The session can end while the request that ends it is still answering, so the entry is marked first and the signed-out app that
// mounts on it lands on / with nothing to return to. Only a failed request clears the mark: the interruption expected here is that
// signed-out app unmounting the tree whose registry runs the request.
export function useLeaveSession(): Leaving {
	const router = useRouter({ warn: false });
	const local = useContext(RegistryContext);
	const registry = useContext(SignOutRegistryContext) ?? local;
	return useCallback(
		<A, E, R>(effect: Effect.Effect<A, E, R>, options?: { readonly notice?: FailureNotice | undefined }) => {
			const history = router?.history;
			function mark(leaving: boolean) {
				return Effect.sync(() => {
					registry.set(landingNotice, leaving ? options?.notice : undefined);
					history?.replace(history.location.href, { ...history.location.state, __platformSignOut: leaving });
				});
			}
			return mark(true).pipe(
				Effect.andThen(effect),
				Effect.onError((cause) => (Cause.hasInterruptsOnly(cause) ? Effect.void : mark(false))),
			);
		},
		[router, registry],
	);
}

// Written out, so that an app reads the failures of its own sign-out and not those this package was compiled with.
type SignOutState = RegisteredAuth["signOut"] extends Atom.AtomResultFn<void, infer A, infer E> ? ActionState<void, A, E> : never;

export function useSignOut(): SignOutState {
	const action = useAuth().signOut;
	const router = useRouter();
	const leaving = useLeaveSession();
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
	// The request runs in the auth owner's registry, so the signed-in tree that a successful sign-out unmounts does not cancel it.
	const request = useMemo(
		() =>
			Atom.fn<void>()(() =>
				leaving(
					Effect.suspend(() => {
						registry.set(action, undefined);
						return AtomRegistry.getResult(registry, action, { suspendOnWaiting: true });
					}),
				),
			),
		[registry, action, leaving],
	);
	const followUp = useMemo(
		() =>
			Atom.fn<void>()(() =>
				AtomRegistry.getResult(registry, request, { suspendOnWaiting: true }).pipe(
					Effect.match({
						onFailure: () => undefined,
						onSuccess: () => {
							void router.navigate({ replace: true, state: { __platformSignOut: true }, to: "/" });
						},
					}),
				),
			),
		[registry, request, router],
	);
	useAtomMount(followUp);
	useEffect(() => () => local.set(followUp, Atom.Interrupt), [local, followUp]);
	const state = useAction(source);
	return {
		...state,
		dispatch: () => {
			if (registry.get(action).waiting || registry.get(request).waiting) {
				return;
			}
			const release = registry.mount(request);
			registry.set(request, undefined);
			const settled = registry.subscribe(request, (result) => {
				if (!result.waiting) {
					settled();
					release();
				}
			});
			local.set(followUp, undefined);
		},
	};
}
