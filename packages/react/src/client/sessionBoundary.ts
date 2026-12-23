import { RegistryContext, useAtomValue } from "@effect/atom-react";
import { Effect } from "effect";
import type * as AsyncResult from "effect/reactivity/AsyncResult";
import * as Atom from "effect/reactivity/Atom";
import * as AtomRegistry from "effect/reactivity/AtomRegistry";
import { createElement, type ReactNode, useCallback, useContext, useMemo, useState } from "react";
import { DraftSessionContext } from "@shivaedev/form/react.ts";
import { SessionGeneration } from "#client/adapters/SessionGeneration.ts";
import { useDraftOwner } from "#client/adapters/useDraftOwner.ts";
import { useDeviceWipe, useStoredQueryWipes } from "#client/adapters/useStoredQueries.ts";
import type { AppConnection, ClientApp } from "#client/app.ts";
import { deviceStorage } from "#client/deviceStorage.ts";
import type { RegisteredSession } from "#client/module.ts";
import { RecheckContext } from "#client/RecheckContext.ts";
import { SessionHandoff } from "#client/SessionHandoff.ts";
import { SessionSignOut } from "#client/SessionSignOut.ts";
import { SignOutRegistryContext } from "#client/SignOutRegistryContext.ts";
import { useLatestCallback } from "#useLatestCallback.ts";

type Recheck = Effect.Effect<unknown, unknown, AtomRegistry.AtomRegistry>;
export interface SessionBoundaryProps extends ClientApp {
	readonly children: (client: AppConnection) => ReactNode;
	readonly keepSignedOut: boolean;
	readonly navigate: ((href: string) => void) | undefined;
	readonly pending: boolean;
	readonly recheck: Recheck;
	readonly redirectTo: string | undefined;
	readonly session: RegisteredSession | undefined;
	readonly signedOut: ReactNode;
	readonly signOut: Atom.Atom<AsyncResult.AsyncResult<unknown, unknown>>;
}
interface SharedRecheck {
	readonly answer: Effect.Effect<unknown, unknown>;
	readonly ask: () => void;
}
// Every caller shares a check already in flight, so a burst of refused queries asks the auth owner once.
function useSharedRecheck(recheck: Recheck): SharedRecheck {
	const registry = useContext(RegistryContext);
	const latest = useLatestCallback(() => recheck);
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
export function SessionBoundary({
	session,
	keepSignedOut,
	connect,
	recheck,
	signedOut,
	signOut,
	redirectTo,
	navigate,
	pending,
	warm,
	children,
}: SessionBoundaryProps): ReactNode {
	const registry = useContext(RegistryContext);
	const id = session?.user.id;
	const device = useAtomValue(deviceStorage);
	const drafts = useDraftOwner(device, id, pending);
	const { answer, ask } = useSharedRecheck(recheck);
	useStoredQueryWipes(device, id, pending);
	const wipeDevice = useDeviceWipe(device);
	const { drop } = drafts;
	const wipe = useCallback(() => {
		drop();
		wipeDevice();
	}, [drop, wipeDevice]);
	// The signed-out subtree keeps its place beside the session's, so a page kept on screen while the session's first screen loads is the same page.
	const shownSignedOut = session === undefined || keepSignedOut ? signedOut : null;
	if (session === undefined) {
		return createElement(RecheckContext.Provider, { value: ask }, null, shownSignedOut);
	}
	const generation = createElement(SessionGeneration, {
		children,
		connect,
		device,
		identity: id,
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
				createElement(SessionSignOut, { action: signOut, recheck: ask, wipe }, generation),
			),
		),
	);
	return createElement(RecheckContext.Provider, { value: ask }, signedIn, shownSignedOut);
}
