import { Effect, Layer, Schema, Stream } from "effect";
import * as AsyncResult from "effect/reactivity/AsyncResult";
import * as Atom from "effect/reactivity/Atom";
import type { AtomRegistry } from "effect/reactivity/AtomRegistry";
import { Route, type View } from "effect/ui";
import type { Html } from "effect/ui/html";
import { type AppClient, connect } from "@shivaedev/client/ui/connect.ts";
import { page } from "@shivaedev/client/ui/page.ts";
import type { SendCommand } from "@shivaedev/client/ui/SendCommand.ts";
import { sessionApp } from "@shivaedev/client/ui/sessionApp.ts";
import type { VisitorAuth } from "@shivaedev/client/ui/visitor.ts";
import { contract } from "@shivaedev/contract/contract.ts";
import { HostVersion } from "@shivaedev/contract/HostVersion.ts";
import { command } from "@shivaedev/contract/operation.ts";
import { heldReplies } from "@shivaedev/test-kits/contract/heldReplies.ts";
import { layerLiveMemoryProtocol } from "@shivaedev/test-kits/contract/liveMemoryProtocol.ts";
import { componentWork } from "@shivaedev/test-kits/ui/adapters/componentWork.ts";
import { mountedApp } from "@shivaedev/test-kits/ui/mountedApp.ts";
import { screenDriver } from "@shivaedev/test-story/server/screenDriver.ts";

const Notes = contract("notes", {
	commands: [command("remove", { invalidates: () => [], payload: { id: Schema.Number }, success: Schema.Void })],
	queries: [],
});

// The client of the notes app and the host that removes its notes, whose answers a story can hold back or break.
export const notesHost = Effect.gen(function* () {
	let broken = false;
	const remove = Effect.suspend(() => (broken ? Effect.die(new Error("The notes are gone")) : Effect.void));
	const served = Notes.application.merge(HostVersion.application);
	const host = layerLiveMemoryProtocol(served, served.toLayer({ "notes.remove": () => remove, "platform.hostVersion.watch": () => Stream.never }));
	const network = yield* heldReplies(Layer.succeedContext(yield* Layer.build(host)));
	const breaks = Effect.sync(() => {
		broken = true;
	});
	return { breaks, holdsAnswer: network.holds("notes.remove"), ...connect({ notes: Notes }, { protocol: network.protocol, url: "memory://notes" }) };
});

export type NotesHost = Effect.Success<typeof notesHost>;

const NotesRoute = Route.union({ Home: Route.make("/"), Missing: Route.make("/*") });

const ada = {
	session: { expiresAt: new Date("2100-01-01"), id: "ada" },
	user: { email: "ada@app.test", emailVerified: true, id: "ada", name: "Ada", permissions: [] },
};

export const adaStays: VisitorAuth = {
	actions: { signOut: Atom.fn<void>()(() => Effect.void) },
	session: { atom: Atom.make(AsyncResult.success(ada)), end: Effect.succeed(null), refresh: Effect.succeed(ada) },
};

export function oneScreen(client: AppClient, view: <M>(h: Html.H<M>) => View.Content<M, AtomRegistry | SendCommand>) {
	return sessionApp(NotesRoute, {
		auth: adaStays,
		client,
		pages: {
			Home: page("/", { title: "Notes", view: (h) => h.main(view(h)), who: "anybody" }),
			Missing: page("/*", { title: "Notes", view: (h) => h.main(view(h)), who: "anybody" }),
		},
	});
}

// Shows the app in a browser, where no phone has work to wait for.
export const inBrowser = Effect.fnUntraced(function* (app: Parameters<typeof mountedApp>[0], path = "/") {
	const work = yield* componentWork;
	yield* Effect.provide(mountedApp(app, path), work.services);
	function driver(tell: (line: string) => void) {
		return screenDriver({ act: work.act, pending: work.busyOr(() => false), root: document.body, tell });
	}
	yield* driver(() => undefined).settle();
	return driver;
});
