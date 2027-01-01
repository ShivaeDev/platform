import { Route } from "effect/ui";
import { checksSession } from "@shivaedev/client/adapters/checksSession.ts";
import { makeAuth } from "@shivaedev/client/adapters/makeAuth.ts";
import { connect } from "@shivaedev/client/ui/connect.ts";
import { page } from "@shivaedev/client/ui/page.ts";
import { sessionApp } from "@shivaedev/client/ui/sessionApp.ts";
import { creature, NOBODY } from "#client/creature/creature.ts";
import { noticeCard } from "#client/noticeCard.ts";
import { page as wall } from "#client/page.ts";
import { Board } from "#generated/modules/chalk/Board.ts";
import { Visitor } from "#generated/modules/chalk/Visitor.ts";

const AppRoute = Route.union({ HomePage: Route.make("/"), MissingPage: Route.make("/*") });
const { api, client } = connect({ board: Board, visitor: Visitor });
const auth = makeAuth();
const Home = wall(api, auth.session);
const HomePage = page("/", { prerendered: true, title: "Platform", view: (h) => checksSession(Home(h)), who: "anybody" });
const MissingPage = page("/*", {
	title: "There is no page here",
	view: (h, { title }) =>
		h.main.class("lost").children(creature(h, NOBODY, { how: "asleep" }), h.h1(title), h.a.attr("href", "/").children("To the start")),
	who: "anybody",
});
export const app = sessionApp(AppRoute, {
	auth,
	client,
	notices: { place: "notices", view: noticeCard },
	pages: { HomePage, MissingPage },
});
