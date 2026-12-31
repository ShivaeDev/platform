import { RegistryContext, useAtomMount } from "@effect/atom-react";
import { type AnyRouter, useRouter } from "@tanstack/react-router";
import { Cause, Effect } from "effect";
import * as AsyncResult from "effect/reactivity/AsyncResult";
import * as Atom from "effect/reactivity/Atom";
import * as AtomRegistry from "effect/reactivity/AtomRegistry";
import { useCallback, useContext, useEffect, useMemo } from "react";
import { landingNotice } from "#client/landingNotice.ts";
import type { ModuleParts, RegisteredAuth } from "#client/module.ts";
import type { FailureNotice } from "#client/notices.ts";
import { type ResultState, useAction } from "#client/resultState.ts";
import { useAuth } from "#client/useAuth.ts";
import { useOwnerRegistry } from "#client/useOwnerRegistry.ts";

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
	const registry = useOwnerRegistry();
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

function endModules(registry: AtomRegistry.AtomRegistry, modules: readonly ModuleParts[] = []) {
	return Effect.forEach(
		modules.flatMap(({ beforeSignOut }) => beforeSignOut ?? []),
		(ending) => {
			registry.set(ending, undefined);
			return Effect.ignore(Effect.timeout(AtomRegistry.getResult(registry, ending, { suspendOnWaiting: true }), "5 seconds"));
		},
		{ concurrency: "unbounded", discard: true },
	);
}

function startModulesAgain(registry: AtomRegistry.AtomRegistry, modules: readonly ModuleParts[] = []) {
	return Effect.sync(() => {
		for (const query of modules.flatMap(({ warm }) => warm ?? [])) {
			registry.refresh(query);
		}
	});
}

type SignOutState =
	RegisteredAuth["signOut"] extends Atom.AtomResultFn<void, infer A, infer E> ? ResultState<A, E> & { readonly dispatch: () => void } : never;

export function useSignOut(): SignOutState {
	const action = useAuth().signOut;
	const router = useRouter<AnyRouter>();
	const leaving = useLeaveSession();
	const local = useContext(RegistryContext);
	const registry = useOwnerRegistry();
	// It runs in the auth owner's registry, so the signed-in tree that a successful sign-out unmounts does not cancel it.
	const request = useMemo(
		() =>
			Atom.fn<void>()(() =>
				leaving(
					Effect.andThen(
						Effect.suspend(() => endModules(local, router.options.context?.modules)),
						Effect.suspend(() => {
							registry.set(action, undefined);
							return AtomRegistry.getResult(registry, action, { suspendOnWaiting: true });
						}).pipe(Effect.tapError(() => startModulesAgain(local, router.options.context?.modules))),
					),
				),
			),
		[registry, local, action, leaving, router],
	);
	const source = useMemo(
		() =>
			Atom.writable(
				(get) => {
					function current() {
						const result = registry.get(action);
						return registry.get(request).waiting ? AsyncResult.waiting(result) : result;
					}
					for (const atom of [action, request]) {
						get.addFinalizer(registry.subscribe(atom, () => get.setSelf(current())));
					}
					return current();
				},
				(_, input: undefined | Atom.Reset | Atom.Interrupt) => registry.set(action, input),
			),
		[registry, action, request],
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
