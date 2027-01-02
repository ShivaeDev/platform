import { Effect } from "effect";
import * as Atom from "effect/reactivity/Atom";
import type { AtomRegistry } from "effect/reactivity/AtomRegistry";
import { connect } from "@shivaedev/client/ui/connect.ts";
import { openNotices } from "@shivaedev/client/ui/Notices.ts";
import { prerenderApp } from "@shivaedev/client/ui/prerenderApp.ts";
import { componentWork } from "@shivaedev/test-kits/ui/adapters/componentWork.ts";
import { mountedApp } from "@shivaedev/test-kits/ui/mountedApp.ts";
import { type Drawing, type Drawn, NOTICE } from "#test/notes/drawing.ts";
import { Notes } from "#test/notes/Notes.ts";
import { sentDocument } from "#test/notes/sentDocument.ts";
import { notesApp } from "#test/notes/ui/app.ts";

export const drawnByEffectUi = Effect.fnUntraced(function* ({ auth, device, early, parts, path, socket, work }: Drawing) {
	let registry: AtomRegistry | undefined;
	let persons: AtomRegistry | undefined;
	// The page's own registry shows itself to whoever reads the session.
	const atom = Atom.transform(auth.session.atom, (get) => {
		registry = get.registry;
		return get(auth.session.atom);
	});
	const { api, client } = connect({ notes: Notes }, socket);
	const app = notesApp({
		api,
		auth: { ...auth, session: { ...auth.session, atom } },
		client,
		device,
		onConnect: (made) => {
			work.connected(client, made);
			made.mount(
				Atom.make((get) =>
					get.addFinalizer(() => {
						persons = undefined;
						work.disconnected(made);
					}),
				),
			);
		},
		parts,
	});
	const sent = parts.own.has("marketing pages") ? yield* sentDocument(prerenderApp(app), path, early) : undefined;
	sent?.arrives();
	const components = yield* componentWork;
	const { announced, container, history, unmount } = yield* Effect.provide(
		mountedApp(app, path, {
			onConnect: (made) => {
				persons = made;
			},
			...(sent !== undefined && { root: sent.container }),
		}),
		components.services,
	);
	if (registry === undefined) {
		return yield* Effect.die(new Error("The app never asked who is signed in"));
	}
	const page = registry;
	function noticesIn() {
		return container.querySelector("[aria-label=Notices]");
	}
	const drawn: Drawn = {
		act: components.act,
		announced,
		history,
		isCornerBehind: () => Object.keys((persons ?? page).get(openNotices)).length !== (noticesIn()?.querySelectorAll(NOTICE).length ?? 0),
		noticesIn,
		sent,
		view: {
			container,
			registry,
			unmount: Effect.andThen(
				Effect.sync(() => sent?.leaves()),
				unmount,
			),
		},
	};
	return drawn;
});
