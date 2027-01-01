import { Route } from "effect/ui";
import { checksSession } from "@shivaedev/client/adapters/checksSession.ts";
import { makeAuth } from "@shivaedev/client/adapters/makeAuth.ts";
import { connect } from "@shivaedev/client/ui/connect.ts";
import { page as definePage } from "@shivaedev/client/ui/page.ts";
import { sessionApp } from "@shivaedev/client/ui/sessionApp.ts";
import { creature, DEFAULT_CREATURE } from "#client/creature/creature.ts";
import { noticeCard } from "#client/noticeCard.ts";
import { page as makeHomeView } from "#client/page.ts";
import { Board } from "#generated/modules/chalk/Board.ts";
import { Visitor } from "#generated/modules/chalk/Visitor.ts";

const AppRoute = Route.union({ HomePage: Route.make("/"), MissingPage: Route.make("/*") });
const { api, client } = connect({ board: Board, visitor: Visitor });
const auth = makeAuth();
const homeView = makeHomeView(api, auth.session.atom);
// A prerendered page is sent as finished HTML. It stays as it is when its visitor draws a flower and so becomes a guest, who has a session, so
// nothing that they typed or drew on it is lost. Everybody may open it, and it uses what needs a session only once there is one. TypeScript cannot
// see that, and `checksSession` checks nothing itself: it only tells TypeScript that the view does.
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
