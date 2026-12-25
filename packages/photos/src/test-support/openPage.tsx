import { createMemoryHistory } from "@tanstack/react-router";
import { Effect, type Layer, type Stream } from "effect";
import * as AsyncResult from "effect/reactivity/AsyncResult";
import * as Atom from "effect/reactivity/Atom";
import type { RpcClient } from "effect/rpc";
import { clientApp } from "@shivaedev/react/client/app.ts";
import type { RegisteredSession } from "@shivaedev/react/client/module.ts";
import { NoticeHost } from "@shivaedev/react/client/notices.ts";
import { SessionApp } from "@shivaedev/react/client/SessionApp.ts";
import { connectionActivity } from "@shivaedev/test-kits/contract/adapters/connectionActivity.ts";
import { render } from "@shivaedev/test-story/client/adapters/react.ts";
import { reactAct } from "@shivaedev/test-story/client/reactAct.ts";
import { screenDriver } from "@shivaedev/test-story/server/screenDriver.ts";
import { diaryModule } from "#test/diaryModule.tsx";

export interface Browser {
	readonly protocol: Layer.Layer<RpcClient.Protocol>;
	readonly session: RegisteredSession;
	readonly tell: (line: string) => void;
	readonly transport: Stream.Stream<boolean>;
}

export const openPage = Effect.fnUntraced(function* ({ protocol, session, tell, transport }: Browser) {
	const tracked = yield* connectionActivity(clientApp([diaryModule], { protocol, url: "http://localhost/rpc" }));
	yield* render(
		<SessionApp
			app={tracked.app}
			auth={{ signOut: Atom.fn<void>()(() => Effect.void) }}
			history={createMemoryHistory({ initialEntries: ["/"] })}
			notFound={() => <h1>Page not found</h1>}
			notices={NoticeHost}
			session={{ atom: Atom.make(AsyncResult.success(session)), end: Effect.succeed(null), refresh: Effect.succeed(session) }}
			shell={({ children }) => children}
		/>,
	);
	const driver = screenDriver({ act: reactAct, activity: tracked.activity, root: () => document.body, sync: tracked.sync, tell, transport });
	yield* driver.settle();
	return driver;
});

export type Page = Effect.Success<ReturnType<typeof openPage>>;
