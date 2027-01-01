import { createAuthClient } from "better-auth/client";
import { anonymousClient } from "better-auth/client/plugins";
import { Effect } from "effect";
import * as AsyncResult from "effect/reactivity/AsyncResult";
import * as Atom from "effect/reactivity/Atom";
import * as AtomRegistry from "effect/reactivity/AtomRegistry";
import { Route } from "effect/ui";
import { checksSession } from "@shivaedev/client/adapters/checksSession.ts";
import { makeAuth } from "@shivaedev/client/adapters/makeAuth.ts";
import { connect } from "@shivaedev/client/ui/connect.ts";
import { page as definePage } from "@shivaedev/client/ui/page.ts";
import { sessionApp } from "@shivaedev/client/ui/sessionApp.ts";
import { renewConnection } from "@shivaedev/contract/renewConnection.ts";
import { startGuest } from "@shivaedev/identity/client/startGuest.ts";
import { creature, DEFAULT_CREATURE } from "#client/creature/creature.ts";
import { noticeCard } from "#client/noticeCard.ts";
import { page as makeHomeView } from "#client/page.ts";
import { Board } from "#generated/modules/chalk/Board.ts";
import { Visitor } from "#generated/modules/chalk/Visitor.ts";

const AppRoute = Route.union({ HomePage: Route.make("/"), MissingPage: Route.make("/*") });
const { api, client } = connect({ board: Board, visitor: Visitor });
const auth = makeAuth();
const guestSignIn = startGuest(createAuthClient({ plugins: [anonymousClient()] }));
// The server knows a connection by the session it was opened with, so a browser that becomes a guest needs a new one.
const reconnect = Effect.flatMap(AtomRegistry.AtomRegistry, (registry) => renewConnection(client, registry));
const becomeGuest = Effect.andThen(guestSignIn.run({}), reconnect);
const homeView = makeHomeView(api, auth.session, { becomeGuest, reconnect });
const HomePage = definePage("/", { prerendered: true, title: "Platform", view: (h) => checksSession(homeView(h)), who: "anybody" });
const MissingPage = definePage("/*", {
	title: "There is no page here",
	view: (h, { title }) =>
		h.main
			.class("not-found")
			.children(creature(h, DEFAULT_CREATURE, { pose: "asleep" }), h.h1(title), h.a.attr("href", "/").children("To the start")),
	who: "anybody",
});
// A visitor becomes a guest, with a session, the first time they draw a flower on the home page. The app is always told that nobody is signed in, or
// it would replace the page with a fresh one at that moment, and what they have typed and drawn on it would be gone. So the home page reads the real
// session by itself. TypeScript cannot see that, and `checksSession` tells it that this view may use what needs a session.
const signedOutSession = { atom: Atom.make(AsyncResult.success(null)), end: Effect.succeed(null), refresh: Effect.succeed(null) };
export const app = sessionApp(AppRoute, {
	auth: { ...auth, session: signedOutSession },
	client,
	notices: { place: "notices", view: noticeCard },
	pages: { HomePage, MissingPage },
});
