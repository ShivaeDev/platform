import { Effect, Schema } from "effect";
import * as AsyncResult from "effect/reactivity/AsyncResult";
import * as AtomRegistry from "effect/reactivity/AtomRegistry";
import { Html } from "effect/ui/html";
import { connectionRenewals } from "@shivaedev/contract/renewConnection.ts";
import { Button } from "@shivaedev/kit/Button.ts";
import type { Auth } from "#Auth.ts";
import { checksSession } from "#adapters/checksSession.ts";
import { ShelfRoute } from "#test/shelf/Route.ts";
import type { ShelfServer } from "#test/shelf/server.ts";
import { asResult } from "#ui/asResult.ts";
import { Here } from "#ui/Here.ts";
import { page } from "#ui/page.ts";
import { part } from "#ui/part.ts";
import { send } from "#ui/send.ts";
import { startGuest } from "#ui/startGuest.ts";

// The server takes what somebody sends for the guest's only on a connection that began after they became one.
const tries = Effect.fnUntraced(function* () {
	yield* startGuest();
	return (yield* AtomRegistry.AtomRegistry).get(connectionRenewals);
});

// A finished page for everybody. Somebody writes into it before they say who they are, and then it also shows what is theirs.
export function guestbook({ reads }: ShelfServer, auth: Pick<Auth, "session">) {
	const Mine = part("Mine", {
		queries: () => ({ mine: asResult(reads("mine")) }),
		view: (h, { mine }) => h.p(AsyncResult.getOrElse(mine, () => "Nothing read yet")),
	});
	const Signature = part("Signature", {
		queries: () => ({ who: asResult(auth.session.atom) }),
		view: (h, { who }) => h.p(`Signed ${AsyncResult.getOrElse(who, () => null)?.user.name ?? "by nobody"}`),
	});
	const Greeting = Html.component({
		message: Schema.Never,
		model: Schema.Null,
		name: "Greeting",
		reads: { here: Here },
	}).make({
		init: () => null,
		update: ($) => $.model,
		view: (h) => {
			const { session } = h.reads.here;
			return h.div.children(session === null ? "Hello stranger" : `Hello ${session.user.name}`, session !== null && Mine(h));
		},
	});
	return page("/guestbook", {
		prerendered: true,
		title: "Guestbook",
		view: (h, { title }) =>
			h.main(
				h.h1(title),
				checksSession(Greeting(h, {})),
				h.input.attr("aria-label", "Note"),
				Signature(h),
				Button(h, "Try it", { runs: send(tries, undefined, { says: (renewals) => `Sent after ${renewals} new connection` }) }),
				h.a.attr("href", `${ShelfRoute.GuestbookPage.href()}#more`).children("Further down"),
				h.a.attr("href", ShelfRoute.BooksPage.href()).children("To the books"),
			),
		who: "anybody",
	});
}
