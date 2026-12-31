import { Route } from "effect/ui";
import { makeAuth } from "@shivaedev/client/adapters/makeAuth.ts";
import { connect } from "@shivaedev/client/ui/connect.ts";
import { page } from "@shivaedev/client/ui/page.ts";
import { sessionApp } from "@shivaedev/client/ui/sessionApp.ts";
import { ConnectedClients } from "@shivaedev/identity/generated/ConnectedClients.ts";
import { PersonalTokens } from "@shivaedev/identity/generated/PersonalTokens.ts";
import { PersonalTokensPanel } from "#client/ui/PersonalTokensPanel.ts";
import { programPages } from "#client/ui/programPages.ts";
import { programRoutes } from "#client/ui/programRoutes.ts";

const SiteRoute = Route.union({
	...programRoutes,
	Missing: Route.make("/*"),
	SignIn: Route.make("/sign-in"),
	Tokens: Route.make("/tokens"),
});

// An app with nothing but the pages for programs.
export function site() {
	const { client } = connect({ connectedClients: ConnectedClients, personalTokens: PersonalTokens });
	return sessionApp(SiteRoute, {
		auth: makeAuth(),
		client,
		pages: {
			...programPages({ can: ["read your notes", "add and remove notes"] }),
			Missing: page("/*", { title: "Page not found", view: (h, { title }) => h.main(h.h1(title)), who: "anybody" }),
			SignIn: page("/sign-in", { title: "Sign in", view: (h, { title }) => h.main(h.h1(title)), who: "signedOut" }),
			Tokens: page("/tokens", { title: "Tokens", view: (h, { title }) => h.main(h.h1(title), PersonalTokensPanel(h)), who: "signedIn" }),
		},
	});
}
