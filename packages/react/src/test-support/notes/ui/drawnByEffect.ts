import { Effect } from "effect";
import * as Atom from "effect/reactivity/Atom";
import type { AtomRegistry } from "effect/reactivity/AtomRegistry";
import { connect } from "@shivaedev/client/ui/connect.ts";
import { openNotices } from "@shivaedev/client/ui/Notices.ts";
import { mountedApp } from "@shivaedev/test-kits/ui/mountedApp.ts";
import { type Drawing, type Drawn, NOTICE } from "#test/notes/drawing.ts";
import { Notes } from "#test/notes/Notes.ts";
import { notesApp } from "#test/notes/ui/app.ts";

export const drawnByEffectUi = Effect.fnUntraced(function* ({ auth, device, parts, path, socket, work }: Drawing) {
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
			persons = made;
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
	const { announced, container, history, unmount } = yield* mountedApp(app, path);
	if (registry === undefined) {
		return yield* Effect.die(new Error("The app never asked who is signed in"));
	}
	const page = registry;
	function noticesIn() {
		return container.querySelector("[aria-label=Notifications]");
	}
	const drawn: Drawn = {
		announced,
		history,
		isCornerBehind: () => Object.keys((persons ?? page).get(openNotices)).length !== (noticesIn()?.querySelectorAll(NOTICE).length ?? 0),
		noticesIn,
		sent: undefined,
		view: {
			container,
			registry,
			unmount,
		},
	};
	return drawn;
});
