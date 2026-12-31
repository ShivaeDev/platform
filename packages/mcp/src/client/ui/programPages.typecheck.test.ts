import { Route } from "effect/ui";
import { makeAuth } from "@shivaedev/client/adapters/makeAuth.ts";
import { connect } from "@shivaedev/client/ui/connect.ts";
import { page } from "@shivaedev/client/ui/page.ts";
import { sessionApp } from "@shivaedev/client/ui/sessionApp.ts";
import { ConnectedClients } from "@shivaedev/identity/generated/ConnectedClients.ts";
import { PersonalTokensPanel } from "#client/ui/PersonalTokensPanel.ts";
import { programPages } from "#client/ui/programPages.ts";
import { programRoutes } from "#client/ui/programRoutes.ts";

const own = { Missing: Route.make("/*"), SignIn: Route.make("/sign-in") };
const Missing = page("/*", { title: "Page not found", view: (h, { title }) => h.main(h.h1(title)), who: "anybody" });
const SignIn = page("/sign-in", { title: "Sign in", view: (h, { title }) => h.main(h.h1(title)), who: "signedOut" });
const auth = makeAuth();
const { client } = connect({ connectedClients: ConnectedClients });

export const works = sessionApp(Route.union({ ...programRoutes, ...own }), { auth, client, pages: { ...programPages(), Missing, SignIn } });

export const noContract = sessionApp(Route.union({ ...programRoutes, ...own }), {
	auth,
	// @ts-expect-error the contract of the connected programs is not named
	client: connect({}).client,
	pages: { ...programPages(), Missing, SignIn },
});

export const noPages = sessionApp(Route.union({ ...programRoutes, ...own }), {
	auth,
	client,
	// @ts-expect-error the routes are spread and the pages are not
	pages: { Missing, SignIn },
});

export const noRoutes = sessionApp(Route.union(own), {
	auth,
	client,
	// @ts-expect-error the pages are spread and the routes are not
	pages: { ...programPages(), Missing, SignIn },
});

// @ts-expect-error visitors have no tokens
export const tokensForVisitors = page("/", { title: "Tokens", view: (h) => h.main(PersonalTokensPanel(h)), who: "anybody" });

// @ts-expect-error what programs can do is a list
export const oneText = programPages({ can: "read your notes" });
