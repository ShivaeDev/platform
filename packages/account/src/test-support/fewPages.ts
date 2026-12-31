import { Route } from "effect/ui";
import { makeAuth } from "@shivaedev/client/adapters/makeAuth.ts";
import { connect } from "@shivaedev/client/ui/connect.ts";
import { anybody } from "@shivaedev/client/ui/pages.ts";
import { sessionApp } from "@shivaedev/client/ui/sessionApp.ts";
import { accountPages } from "#accountPages.ts";
import { accountRoutes } from "#accountRoutes.ts";

const SiteRoute = Route.union({ Missing: Route.make("/*"), SignIn: accountRoutes.SignIn });

// An app like Tally, where people only sign in, and which draws that page itself.
export function fewPages() {
	return sessionApp(SiteRoute, {
		auth: makeAuth(),
		client: connect({}).client,
		pages: {
			...accountPages(SiteRoute, (h, { content, page, title }) => h.main(h.h1(page === "SignIn" ? "Coverage reports" : title), content)),
			Missing: anybody((h) => h.h1("Home")),
		},
	});
}
