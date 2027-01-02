import { Effect, Exit, type Layer, Scope, type Stream } from "effect";
import * as AsyncResult from "effect/reactivity/AsyncResult";
import * as Atom from "effect/reactivity/Atom";
import type { AtomRegistry } from "effect/reactivity/AtomRegistry";
import type { RpcClient } from "effect/rpc";
import { isLoadingPages } from "@shivaedev/client/ui/loadCode.ts";
import type { RememberedSession } from "@shivaedev/identity/client/SessionMemory.ts";
import { connectionActivity } from "@shivaedev/test-kits/contract/adapters/connectionActivity.ts";
import { componentWork } from "@shivaedev/test-kits/ui/adapters/componentWork.ts";
import { mountedApp } from "@shivaedev/test-kits/ui/mountedApp.ts";
import { storyRuntime } from "@shivaedev/test-story/client/storyRuntime.ts";
import { screenDriver } from "@shivaedev/test-story/server/screenDriver.ts";
import { site } from "#test/ui/site.ts";

interface Browser {
	readonly protocol: Layer.Layer<RpcClient.Protocol>;
	readonly tell: (line: string) => void;
	readonly transport: Stream.Stream<boolean>;
	readonly user: Pick<RememberedSession["user"], "id" | "permissions">;
}

const opened = Effect.fnUntraced(function* ({ protocol, tell, transport, user }: Browser, path: string) {
	const session = {
		session: { expiresAt: new Date("2100-01-01"), id: user.id },
		user: { ...user, email: `${user.id}@app.test`, emailVerified: true, name: user.id },
	};
	const pages: { registry?: AtomRegistry } = {};
	const now = Atom.keepAlive(Atom.make<typeof session | null>(session));
	const atom = Atom.make((get) => {
		pages.registry = get.registry;
		return AsyncResult.success(get(now));
	});
	const signOut = Atom.fn<void>()(() => Effect.void);
	const runtime = yield* storyRuntime;
	const { app, client } = site(
		{ actions: { signOut }, session: { atom, end: Effect.succeed(null), refresh: Effect.succeed(session) } },
		{ protocol, runtime, url: "http://localhost/rpc" },
		(registry) => tracked.app.connect(undefined, registry),
	);
	const tracked = yield* connectionActivity({ connect: (_: undefined) => client });
	const work = yield* componentWork;
	yield* Effect.provide(mountedApp(app, path), work.services);
	const driver = screenDriver({
		act: work.act,
		activity: tracked.activity,
		pending: work.busyOr(() => pages.registry === undefined || isLoadingPages() || document.querySelector("[aria-busy=true]") !== null),
		root: () => document.body,
		sync: tracked.sync,
		tell,
		transport,
	});
	yield* driver.settle();
	function becomes(person: typeof user | null) {
		return Effect.sync(() =>
			pages.registry?.set(
				now,
				person === null
					? null
					: { session: { ...session.session, id: person.id }, user: { ...session.user, ...person, email: `${person.id}@app.test`, name: person.id } },
			),
		);
	}
	return { ...driver, becomes };
});

// Closing it frees the address bar for the next page of the story.
export const openPage = Effect.fnUntraced(function* (browser: Browser, path = "/") {
	const scope = yield* Effect.acquireRelease(Scope.make(), (made) => Scope.close(made, Exit.void));
	const page = yield* Scope.provide(opened(browser, path), scope);
	return { ...page, closes: Scope.close(scope, Exit.void) };
});

export type Page = Effect.Success<ReturnType<typeof openPage>>;
