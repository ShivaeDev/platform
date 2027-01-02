import { Effect, type Layer } from "effect";
import * as Atom from "effect/reactivity/Atom";
import type { AtomRegistry } from "effect/reactivity/AtomRegistry";
import type { ClientOptions } from "@shivaedev/contract/ClientOptions.ts";
import { componentWork } from "@shivaedev/test-kits/ui/adapters/componentWork.ts";
import { mountedApp } from "@shivaedev/test-kits/ui/mountedApp.ts";
import type { AppParts } from "#test/notes/appParts.ts";
import type { BrowserAuth } from "#test/notes/browserAuth.ts";
import { Diary, Me } from "#test/notes/Diary.ts";
import { Notes } from "#test/notes/Notes.ts";
import { NOTICE } from "#test/notes/notice.ts";
import type { ScreenWork } from "#test/notes/screenWork.ts";
import { sentDocument } from "#test/notes/sentDocument.ts";
import { notesApp } from "#test/notes/ui/app.ts";
import { connect } from "#ui/connect.ts";
import { openNotices } from "#ui/Notices.ts";
import { prerenderApp } from "#ui/prerenderApp.ts";

// What a tab needs to show the app.
export interface Drawing {
	readonly auth: BrowserAuth;
	readonly device: Layer.Layer<never>;
	readonly parts: AppParts;
	readonly path: string;
	readonly socket: ClientOptions;
	readonly work: ScreenWork;
}

export const drawnApp = Effect.fnUntraced(function* ({ auth, device, parts, path, socket, work }: Drawing) {
	let registry: AtomRegistry | undefined;
	let persons: AtomRegistry | undefined;
	// The page's own registry shows itself to whoever reads the session.
	const atom = Atom.transform(auth.session.atom, (get) => {
		registry = get.registry;
		return get(auth.session.atom);
	});
	const { api, client } = connect({ diary: Diary, me: Me, notes: Notes }, socket);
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
	const sent = parts.own.has("marketing pages") ? yield* sentDocument(prerenderApp(app), path) : undefined;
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
	return {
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
});
