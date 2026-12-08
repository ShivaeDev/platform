import type { AnyRouter, RouterHistory } from "@tanstack/react-router";
import { Effect } from "effect";
import type * as AtomRegistry from "effect/reactivity/AtomRegistry";
import type { ClientActivityState } from "@shivaedev/contract/clientActivity.ts";
import type { ClientModule } from "@shivaedev/react/client/module.ts";
import { connectionActivity } from "@shivaedev/test-kits/contract/adapters/connectionActivity.ts";
import type { Rendered } from "@shivaedev/test-story/client/adapters/react.ts";
import type { ScreenSignal } from "@shivaedev/test-story/server/screenSignal.ts";
import type { Credentials } from "#client/Credentials.ts";
import { notesClient } from "#modules/notes/test-support/client.ts";
import { fakeHostApp, type NotesBinding } from "#modules/notes/test-support/fakeHostApp.ts";
import type { appAuth } from "#test-support/appAuth.ts";
import type { ScreenSurface } from "#test-support/screenState.ts";

interface ScreenConnections {
	readonly activity: (settled?: (state: ClientActivityState) => boolean) => ScreenSignal;
	readonly sync: Effect.Effect<void, unknown>;
}

export interface Screen extends ScreenSurface {
	auth: ReturnType<typeof appAuth> | undefined;
	client: Effect.Success<ReturnType<typeof notesClient>>;
	connections: ScreenConnections | undefined;
	history: RouterHistory | undefined;
	login: {
		authenticated: (string | undefined)[];
		calls: { credentials: Credentials; mode: string }[];
		outcome: string | undefined;
		unavailable: boolean;
	};
	notes: NotesBinding | undefined;
	router: AnyRouter | undefined;
	signOutCalls: undefined[];
	switchSession: ((id: string) => Effect.Effect<void>) | undefined;
	view: Rendered | undefined;
}

export const createScreen = Effect.fn("ScreenStory.createScreen")(function* () {
	Object.assign(globalThis, { "IS_REACT_ACT_ENVIRONMENT": true });
	const engine: Screen = {
		auth: undefined,
		client: yield* notesClient(),
		connections: undefined,
		history: undefined,
		login: { authenticated: [], calls: [], outcome: undefined, unavailable: false },
		notes: undefined,
		router: undefined,
		signOutCalls: [],
		switchSession: undefined,
		view: undefined,
	};
	return engine;
});

// The app the screens open against the fake notes host; the screen settles and syncs on whichever connection it made last.
export const screenApp = Effect.fnUntraced(function* (engine: Screen, modules: readonly ClientModule[] = []) {
	const watched = yield* connectionActivity(
		fakeHostApp(
			engine.client.options,
			(notes) => {
				engine.notes = notes;
			},
			modules,
		),
	);
	engine.connections = watched;
	return watched.app;
});

export function connections(engine: Screen) {
	if (engine.connections === undefined) {
		throw new Error("The app is not open; open a screen first");
	}
	return engine.connections;
}

export function boundNotes(engine: Screen) {
	if (engine.notes === undefined) {
		throw new Error("The app has not connected; open a screen first");
	}
	return engine.notes;
}

// A screen rendered without the session boundary connects the app itself, in the registry it renders with.
export const connectedIn = Effect.fnUntraced(function* (engine: Screen, registry: AtomRegistry.AtomRegistry) {
	const app = yield* screenApp(engine);
	const connection = app.connect({ id: "alice" }, registry);
	return { connection, notes: boundNotes(engine) };
});
