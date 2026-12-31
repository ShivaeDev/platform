import { Effect, Exit, Layer, Scope } from "effect";
import * as Atom from "effect/reactivity/Atom";
import type { AtomRegistry } from "effect/reactivity/AtomRegistry";
import { browserErrors } from "@shivaedev/client/adapters/browserErrors.ts";
import { connect } from "@shivaedev/client/ui/connect.ts";
import { openNotices } from "@shivaedev/client/ui/Notices.ts";
import { type Drawing, type Drawn, NOTICE } from "#test/notes/drawing.ts";
import { Notes } from "#test/notes/Notes.ts";
import { notesApp } from "#test/notes/ui/app.ts";
import { openRouter } from "#test/notes/ui/openRouter.ts";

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
	const container = document.body.appendChild(document.createElement("div"));
	const scope = yield* Effect.acquireRelease(Scope.make(), (made) => Scope.close(made, Exit.void));
	const { announced, history, services } = yield* Scope.provide(openRouter(path, container), scope);
	yield* Scope.provide(Layer.build(Layer.merge(browserErrors, Layer.provide(app.mountIn(container), Layer.succeedContext(services)))), scope);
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
			unmount: Effect.andThen(
				Scope.close(scope, Exit.void),
				Effect.sync(() => container.remove()),
			),
		},
	};
	return drawn;
});
