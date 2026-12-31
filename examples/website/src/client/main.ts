import { createAuthClient } from "better-auth/client";
import { anonymousClient } from "better-auth/client/plugins";
import { Effect, Layer } from "effect";
import { Route } from "effect/ui";
import { makeAuth } from "@shivaedev/client/adapters/makeAuth.ts";
import { connect } from "@shivaedev/client/ui/connect.ts";
import { openApp } from "@shivaedev/client/ui/openApp.ts";
import { anybody } from "@shivaedev/client/ui/pages.ts";
import { sessionApp } from "@shivaedev/client/ui/sessionApp.ts";
import { startGuest } from "@shivaedev/identity/client/startGuest.ts";
import { creature } from "#client/creature.ts";
import { noticeCard } from "#client/noticeCard.ts";
import { page } from "#client/page.ts";
import { Board } from "#generated/modules/chalk/Board.ts";
import { Visitor } from "#generated/modules/chalk/Visitor.ts";
import "#client/main.css";

const AppRoute = Route.union({ Home: Route.make("/"), Missing: Route.make("/*") });
const { api, client } = connect({ board: Board, visitor: Visitor });
const auth = makeAuth();
const guests = startGuest(createAuthClient({ "baseURL": window.location.origin, plugins: [anonymousClient()] }));
const Home = page(api, auth.session, guests.run({}));
const Lost = anybody((h) =>
	h.main
		.class("lost")
		.children(
			creature(h, { colour: "yellow", hat: "none", name: "" }, "nothing", true),
			h.h1("There is no page here"),
			h.a.attr("href", "/").children("To the start"),
		),
);
const app = sessionApp(AppRoute, {
	auth,
	client,
	notices: { place: "notices", view: noticeCard },
	pages: { Home: anybody((h) => Home(h, {})), Missing: Lost },
});

openApp(app).pipe(Layer.launch, Effect.runFork);
