import { Option, Schema } from "effect";
import * as AsyncResult from "effect/reactivity/AsyncResult";
import * as Atom from "effect/reactivity/Atom";
import { Command, UiAtom, UiSchema } from "effect/ui";
import { Html } from "effect/ui/html";
import { can } from "@shivaedev/client/can.ts";
import type { AppClient } from "@shivaedev/client/ui/connect.ts";
import { live } from "@shivaedev/client/ui/live.ts";
import { Opening } from "@shivaedev/client/ui/Opening.ts";
import { Session } from "@shivaedev/client/ui/Session.ts";
import { SignOut } from "@shivaedev/client/ui/SignOut.ts";
import { clientActivity } from "@shivaedev/contract/clientActivity.ts";
import type { AppParts } from "#test/notes/appParts.ts";
import { ReadEverything } from "#test/notes/ReadEverything.ts";
import type { NotesApi } from "#test/notes/ui/Api.ts";
import { NotesRoute } from "#test/notes/ui/Route.ts";

const Message = UiSchema.TaggedEnum({ Left: {}, Pressed: {}, Stayed: {} });

function notebooks({ notes }: NotesApi) {
	return Html.component({
		message: Schema.Never,
		model: Schema.Null,
		name: "Notebooks",
		reads: { mine: { provider: live(notes.list), select: () => undefined } },
	}).make({
		init: () => null,
		update: ($) => $.model,
		view: (h) => {
			const all = Option.getOrElse(AsyncResult.value(h.reads.mine), () => []);
			const names = [...new Set(all.map(({ notebook }) => notebook))];
			return h.ul
				.attr("aria-label", "Notebooks")
				.children(...names.map((name) => h.li.key(name).children(`${name}: ${all.filter(({ notebook }) => notebook === name).length}`)));
		},
	});
}

function signOutWords(leaving: boolean, stayed: boolean) {
	if (leaving) {
		return "Signing out…";
	}
	return stayed ? "You are still signed in. Try again." : "";
}

export function menu(api: NotesApi, client: AppClient, { own }: AppParts) {
	const Notebooks = notebooks(api);
	const Connection = UiAtom.share(
		Atom.map(Atom.make(clientActivity(client)), (result) => (result._tag === "Success" ? result.value.connectionStatus : "live")),
		{ name: "Connection" },
	);
	return Html.component({
		message: Message,
		model: Schema.Struct({ stayed: Schema.Boolean }),
		name: "Menu",
		reads: { connection: Connection, opening: Opening, session: Session },
	}).make({
		init: () => ({ stayed: false }),
		update: {
			Left: ($) => $.model,
			Pressed: ($) =>
				$.set({ stayed: false }).run(SignOut.make().pipe(Command.match({ onFailure: () => Message.Stayed(), onSuccess: () => Message.Left() }))),
			Stayed: ($) => $.set({ stayed: true }),
		},
		view: (h, { stayed }) => {
			const leaving = h.isRunning(SignOut);
			return h.nav.attr("aria-label", "Account").children(
				h.a.attr("href", NotesRoute.List.href()).children("All notes"),
				h.a.attr("href", NotesRoute.Notebooks.href()).children("Notebooks"),
				h.a.attr("href", NotesRoute.Account.href()).children("Your account"),
				can(h.reads.session, ReadEverything) && h.a.attr("href", NotesRoute.Everything.href()).children("Everybody's notes"),
				own.has("notebooks in the menu") && Notebooks(h, {}),
				h.button
					.attrs({ "aria-disabled": `${leaving}`, type: "button" })
					.on("click", Message.Pressed())
					.children("Sign out"),
				h.output.attr("aria-label", "Sign-out").children(signOutWords(leaving, stayed)),
				h.output.attr("aria-label", "Connection").children(h.reads.connection === "live" ? "" : "Reconnecting…"),
				h.output.attr("aria-label", "Opening").children(h.reads.opening ? "Opening…" : ""),
			);
		},
	});
}
