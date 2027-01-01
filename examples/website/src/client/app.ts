import { Effect } from "effect";
import { Route } from "effect/ui";
import { checksSession } from "@shivaedev/client/adapters/checksSession.ts";
import { makeAuth } from "@shivaedev/client/adapters/makeAuth.ts";
import { connect } from "@shivaedev/client/ui/connect.ts";
import { page as definePage } from "@shivaedev/client/ui/page.ts";
import { sessionApp } from "@shivaedev/client/ui/sessionApp.ts";
import { connectionRenewed } from "@shivaedev/client/ui/sessionFollower.ts";
import { creature, DEFAULT_CREATURE } from "#client/creature/creature.ts";
import { noticeCard } from "#client/noticeCard.ts";
import { page as makeHomeView } from "#client/page.ts";
import { Board } from "#generated/modules/chalk/Board.ts";
import { Visitor } from "#generated/modules/chalk/Visitor.ts";

const AppRoute = Route.union({ HomePage: Route.make("/"), MissingPage: Route.make("/*") });
const { api, client } = connect({ board: Board, visitor: Visitor });
const auth = makeAuth();
// The open connection still belongs to a visitor without a session, so nothing can be saved as a guest until the client has connected again.
const becomeGuest = Effect.andThen(auth.actions.startGuest.run({}), connectionRenewed);
const homeView = makeHomeView(api, auth.session.atom, becomeGuest);
// A prerendered page stays as it is when its visitor becomes a guest, so nothing that they typed or drew on it is lost. Everybody may open it, and it
// uses what needs a session only once there is one. TypeScript cannot see that, so `checksSession` vouches for it and does nothing else.
const HomePage = definePage("/", { prerendered: true, title: "Platform", view: (h) => checksSession(homeView(h)), who: "anybody" });
const MissingPage = definePage("/*", {
	title: "There is no page here",
	view: (h, { title }) =>
		h.main
			.class("not-found")
			.children(creature(h, DEFAULT_CREATURE, { pose: "asleep" }), h.h1(title), h.a.attr("href", "/").children("To the start")),
	who: "anybody",
});
export const app = sessionApp(AppRoute, {
	auth,
	client,
	notices: { place: "notices", view: noticeCard },
	pages: { HomePage, MissingPage },
});
