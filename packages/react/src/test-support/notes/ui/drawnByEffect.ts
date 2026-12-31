import { Context, Effect, Exit, Layer, Scope } from "effect";
import * as Atom from "effect/reactivity/Atom";
import type { AtomRegistry } from "effect/reactivity/AtomRegistry";
import { Router } from "effect/ui";
import { browserErrors } from "@shivaedev/client/adapters/browserErrors.ts";
import { connect } from "@shivaedev/client/ui/connect.ts";
import { openNotices } from "@shivaedev/client/ui/Notices.ts";
import { type Drawing, type Drawn, NOTICE } from "#test/notes/drawing.ts";
import { Notes } from "#test/notes/Notes.ts";
import { notesApp } from "#test/notes/ui/app.ts";
import { NotesRoute } from "#test/notes/ui/Route.ts";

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
	// A document has one browser's router, and the browsers of a story share theirs, so the kit follows the links itself.
	const history = Router.memoryHistory(path);
	const services = yield* Scope.provide(Layer.build(Router.memory({ history, routes: NotesRoute })), scope);
	const router = Context.get(services, Router.Router);
	container.addEventListener("click", (event) => {
		const link = event.target instanceof Element ? event.target.closest("a") : null;
		if (link !== null && !event.defaultPrevented) {
			event.preventDefault();
			Effect.runFork(router.navigate(link.getAttribute("href") ?? "/"));
		}
	});
	yield* Scope.provide(Layer.build(Layer.merge(browserErrors, Layer.provide(app.mountIn(container), Layer.succeedContext(services)))), scope);
	if (registry === undefined) {
		return yield* Effect.die(new Error("The app never asked who is signed in"));
	}
	function noticesIn() {
		return container.querySelector("[aria-label=Notifications]");
	}
	const drawn: Drawn = {
		history: {
			go: history.go,
			get location() {
				const { url } = history.current();
				return { href: url, pathname: new URL(url, "http://notes.example").pathname };
			},
		},
		isCornerBehind: () => Object.keys(persons?.get(openNotices) ?? {}).length !== (noticesIn()?.querySelectorAll(NOTICE).length ?? 0),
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
