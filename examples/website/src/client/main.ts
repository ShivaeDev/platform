import { createAuthClient } from "better-auth/client";
import { anonymousClient } from "better-auth/client/plugins";
import { Effect, Layer } from "effect";
import * as AsyncResult from "effect/reactivity/AsyncResult";
import * as Atom from "effect/reactivity/Atom";
import * as AtomRegistry from "effect/reactivity/AtomRegistry";
import { Route } from "effect/ui";
import { checksSession } from "@shivaedev/client/adapters/checksSession.ts";
import { makeAuth } from "@shivaedev/client/adapters/makeAuth.ts";
import { connect } from "@shivaedev/client/ui/connect.ts";
import { openApp } from "@shivaedev/client/ui/openApp.ts";
import { page } from "@shivaedev/client/ui/page.ts";
import { sessionApp } from "@shivaedev/client/ui/sessionApp.ts";
import { renewConnection } from "@shivaedev/contract/renewConnection.ts";
import { startGuest } from "@shivaedev/identity/client/startGuest.ts";
import { creature, NOBODY } from "#client/creature/creature.ts";
import { noticeCard } from "#client/noticeCard.ts";
import { page as wall } from "#client/page.ts";
import { Board } from "#generated/modules/chalk/Board.ts";
import { Visitor } from "#generated/modules/chalk/Visitor.ts";
import "#client/main.css";

const AppRoute = Route.union({ HomePage: Route.make("/"), MissingPage: Route.make("/*") });
const { api, client } = connect({ board: Board, visitor: Visitor });
const auth = makeAuth();
const guests = startGuest(createAuthClient({ "baseURL": window.location.origin, plugins: [anonymousClient()] }));
// The server knows a connection by the session it was opened with.
const reconnect = Effect.flatMap(AtomRegistry.AtomRegistry, (registry) => renewConnection(client, registry));
const Home = wall(api, auth.session, { becomeGuest: Effect.andThen(guests.run({}), reconnect), reconnect });
const HomePage = page("/", { title: "Platform", view: (h) => checksSession(Home(h)), who: "anybody" });
const MissingPage = page("/*", {
	title: "There is no page here",
	view: (h, { title }) =>
		h.main.class("lost").children(creature(h, NOBODY, { how: "asleep" }), h.h1(title), h.a.attr("href", "/").children("To the start")),
	who: "anybody",
});
// The page finds out by itself who is there. The app would put a new page in its place as soon as somebody became a guest, and what they had
// asked for and drawn would be gone.
const nobody = { atom: Atom.make(AsyncResult.success(null)), end: Effect.succeed(null), refresh: Effect.succeed(null) };
const app = sessionApp(AppRoute, {
	auth: { ...auth, session: nobody },
	client,
	notices: { place: "notices", view: noticeCard },
	pages: { HomePage, MissingPage },
});

openApp(app).pipe(Layer.launch, Effect.runFork);
