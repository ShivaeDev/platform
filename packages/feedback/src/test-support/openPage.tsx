import { createMemoryHistory } from "@tanstack/react-router";
import { Effect, type Layer } from "effect";
import * as AsyncResult from "effect/reactivity/AsyncResult";
import * as Atom from "effect/reactivity/Atom";
import type { RpcClient } from "effect/rpc";
import type { AdminShellProps } from "@shivaedev/admin/client/adminApp.ts";
import { adminApp } from "@shivaedev/admin/client/adminApp.ts";
import { clientApp } from "@shivaedev/react/client/app.ts";
import type { RegisteredSession } from "@shivaedev/react/client/module.ts";
import { NoticeHost } from "@shivaedev/react/client/notices.ts";
import { SessionApp } from "@shivaedev/react/client/SessionApp.ts";
import { connectionActivity } from "@shivaedev/test-kits/contract/adapters/connectionActivity.ts";
import { render } from "@shivaedev/test-story/client/adapters/react.ts";
import { reactAct } from "@shivaedev/test-story/client/reactAct.ts";
import { screenDriver } from "@shivaedev/test-story/server/screenDriver.ts";
import { feedbackScreen } from "#client/admin/feedbackScreen.ts";
import { feedbackModule } from "#client/feedbackModule.ts";
import { notesModule } from "#test/notesModule.tsx";
import { Shell } from "#test/Shell.tsx";

export interface Browser {
	readonly onCaughtError: (error: unknown) => void;
	readonly protocol: Layer.Layer<RpcClient.Protocol>;
	readonly session: RegisteredSession;
	readonly tell: (line: string) => void;
}

function AdminShell({ children }: AdminShellProps) {
	return children;
}

export const openPage = Effect.fnUntraced(function* ({ onCaughtError, protocol, session, tell }: Browser, path: string) {
	const tracked = yield* connectionActivity(
		clientApp([notesModule, feedbackModule, adminApp({ screens: [feedbackScreen], shell: AdminShell })], { protocol, url: "http://localhost/rpc" }),
	);
	const history = createMemoryHistory({ initialEntries: [path] });
	const view = yield* render(
		<SessionApp
			app={tracked.app}
			auth={{ signOut: Atom.fn<void>()(() => Effect.void) }}
			history={history}
			notFound={() => <h1>Page not found</h1>}
			notices={NoticeHost}
			session={{ atom: Atom.make(AsyncResult.success(session)), refresh: Effect.succeed(session) }}
			shell={Shell}
		/>,
		{ onCaughtError },
	);
	const driver = screenDriver({ act: reactAct, activity: tracked.activity, root: () => document.body, sync: tracked.sync, tell });
	yield* driver.settle();
	return {
		close: view.unmount,
		driver,
		goTo: (address: string) => Effect.promise(() => reactAct(async () => history.push(address))).pipe(Effect.andThen(driver.settle())),
	};
});

export type OpenPage = Effect.Success<ReturnType<typeof openPage>>;
