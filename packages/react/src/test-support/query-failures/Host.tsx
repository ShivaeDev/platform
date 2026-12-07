import { type AnyRouter, type RouterHistory, useRouter } from "@tanstack/react-router";
import * as AsyncResult from "effect/reactivity/AsyncResult";
import * as Atom from "effect/reactivity/Atom";
import { createContext, type ReactElement, type ReactNode, useContext, useEffect } from "react";
import type { ClientApp } from "#client/app.ts";
import { NoticeHost } from "#client/notices.ts";
import type { FailureLayout } from "#client/QueryView.ts";
import { SessionApp } from "#client/SessionApp.ts";
import type { UnexpectedFailure } from "#client/unexpectedFailure.ts";

const auth = { signOut: Atom.make(AsyncResult.initial<unknown, unknown>()) };
const alice = { user: { id: "alice", permissions: [] } };

export interface Wording {
	readonly failure?: ((failure: UnexpectedFailure) => { readonly message: string }) | undefined;
	readonly loadFailure?: ((props: FailureLayout) => ReactElement) | undefined;
}

interface HostOptions {
	readonly routed: (router: AnyRouter) => void;
	readonly wording: Wording;
}

const HostContext = createContext<HostOptions>({ routed: () => undefined, wording: {} });

// The shell renders inside the router, so it hands the router to the kit, which waits for a route that loads again on its own.
function Shell({ children }: { readonly children: ReactNode }) {
	const { routed, wording } = useContext(HostContext);
	const router = useRouter<AnyRouter>();
	useEffect(() => routed(router), [routed, router]);
	return <NoticeHost failure={wording.failure}>{children}</NoticeHost>;
}

// The application's one place for failures: the notice host in its shell, and optionally its own screen for a route that could not load.
export function Host({
	app,
	history,
	routed,
	wording,
}: {
	readonly app: ClientApp;
	readonly history: RouterHistory;
	readonly routed: (router: AnyRouter) => void;
	readonly wording: Wording;
}) {
	return (
		<HostContext.Provider value={{ routed, wording }}>
			<SessionApp
				app={app}
				auth={auth}
				history={history}
				{...(wording.loadFailure === undefined ? {} : { loadFailure: wording.loadFailure })}
				recheck={() => undefined}
				session={alice}
				shell={Shell}
			/>
		</HostContext.Provider>
	);
}
