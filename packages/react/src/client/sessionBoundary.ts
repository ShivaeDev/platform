import { RegistryContext, useAtomValue } from "@effect/atom-react";
import { Effect, type Layer } from "effect";
import type * as AsyncResult from "effect/reactivity/AsyncResult";
import * as Atom from "effect/reactivity/Atom";
import * as AtomRegistry from "effect/reactivity/AtomRegistry";
import { createElement, type ReactNode, useCallback, useContext, useMemo, useState } from "react";
import type { QueryStorageProvider } from "@shivaedev/contract/QueryStorage.ts";
import { DraftSessionContext } from "@shivaedev/form/react.ts";
import { SessionGeneration } from "#client/adapters/SessionGeneration.ts";
import { useDraftOwner } from "#client/adapters/useDraftOwner.ts";
import { useDeviceWipe, useStoredQueryWipes } from "#client/adapters/useStoredQueries.ts";
import { RecheckContext } from "#client/RecheckContext.ts";
import { SessionHandoff } from "#client/SessionHandoff.ts";
import { SessionSignOut } from "#client/SessionSignOut.ts";
import { SignOutRegistryContext } from "#client/SignOutRegistryContext.ts";
import { useLatestCallback } from "#useLatestCallback.ts";
export interface SessionBoundaryProps<TSession, TClient> {
	readonly children: (client: TClient) => ReactNode;
	readonly connect: (session: TSession, registry: AtomRegistry.AtomRegistry) => TClient;
	readonly identify: (session: TSession) => string;
	readonly keepSignedOut?: boolean | undefined;
	readonly navigate?: ((href: string) => void) | undefined;
	readonly pending?: boolean | undefined;
	readonly persist?: Layer.Layer<QueryStorageProvider> | undefined;
	readonly recheck: (() => void) | Effect.Effect<unknown, unknown, AtomRegistry.AtomRegistry>;
	readonly redirectTo?: string | undefined;
	readonly session: TSession | undefined;
	readonly signedOut?: ReactNode;
	readonly signOut?: Atom.Atom<AsyncResult.AsyncResult<unknown, unknown>> | undefined;
	readonly warm?: ((client: TClient) => readonly Atom.Atom<unknown>[]) | undefined;
}
interface SharedRecheck {
	readonly answer: Effect.Effect<unknown, unknown>;
	readonly ask: () => void;
}
// Every caller shares a check already in flight, so a burst of refused queries asks the auth owner once.
function useSharedRecheck(recheck: SessionBoundaryProps<unknown, unknown>["recheck"]): SharedRecheck {
	const registry = useContext(RegistryContext);
	const latest = useLatestCallback(() => (Effect.isEffect(recheck) ? recheck : Effect.sync(recheck)));
	const [task] = useState(() => Atom.fn(() => Effect.suspend(latest)));
	useAtomValue(task);
	return useMemo(() => {
		function ask() {
			if (!registry.get(task).waiting) {
				registry.set(task, undefined);
			}
		}
		return { answer: Effect.andThen(Effect.sync(ask), AtomRegistry.getResult(registry, task, { suspendOnWaiting: true })), ask };
	}, [registry, task]);
}
export function useSessionRecheck(): () => void {
	return useContext(RecheckContext);
}
export function SessionBoundary<TSession, TClient>({
	session,
	identify,
	keepSignedOut = false,
	connect,
	recheck,
	signedOut,
	signOut,
	redirectTo,
	navigate,
	pending = false,
	persist,
	warm,
	children,
}: SessionBoundaryProps<TSession, TClient>): ReactNode {
	const registry = useContext(RegistryContext);
	const id = session === undefined ? undefined : identify(session);
	const drafts = useDraftOwner(persist, id, pending);
	const { answer, ask } = useSharedRecheck(recheck);
	useStoredQueryWipes(persist, id, pending);
	const wipeDevice = useDeviceWipe(persist);
	const { drop } = drafts;
	const wipe = useCallback(() => {
		drop();
		wipeDevice();
	}, [drop, wipeDevice]);
	// The signed-out subtree keeps its place beside the session's, so a page kept on screen while the session's first screen loads is the same page.
	const shownSignedOut = session === undefined || keepSignedOut ? (signedOut ?? null) : null;
	if (session === undefined) {
		return createElement(RecheckContext.Provider, { value: ask }, null, shownSignedOut);
	}
	const generation = createElement(SessionGeneration<TSession, TClient>, {
		children,
		connect,
		identity: id,
		persist,
		recheck: answer,
		session,
		warm,
	});
	const signedIn = createElement(
		SignOutRegistryContext.Provider,
		{ value: registry },
		createElement(
			DraftSessionContext.Provider,
			{ value: drafts.current },
			createElement(
				SessionHandoff,
				{ key: id, navigate, redirectTo },
				signOut === undefined ? generation : createElement(SessionSignOut, { action: signOut, recheck: ask, wipe }, generation),
			),
		),
	);
	return createElement(RecheckContext.Provider, { value: ask }, signedIn, shownSignedOut);
}
