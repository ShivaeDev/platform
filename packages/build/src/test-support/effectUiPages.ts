const APP = `import { Route } from "effect/ui";
import { makeAuth } from "@shivaedev/client/adapters/makeAuth.ts";
import { connect } from "@shivaedev/client/ui/connect.ts";
import { page } from "@shivaedev/client/ui/page.ts";
import { sessionApp } from "@shivaedev/client/ui/sessionApp.ts";

const AppRoute = Route.union({ AboutPage: Route.make("/about"), MissingPage: Route.make("/*"), WelcomePage: Route.make("/") });

export const app = sessionApp(AppRoute, {
	auth: makeAuth(),
	client: connect({}).client,
	pages: {
		AboutPage: page("/about", { prerendered: true, title: "About Tally", view: (h) => h.h1("About Tally"), who: "anybody" }),
		MissingPage: page("/*", { title: "Nothing here", view: (h) => h.h1("There is no page here"), who: "anybody" }),
		WelcomePage: page("/", { prerendered: true, title: "Tally", view: (h) => h.h1("Welcome to Tally"), who: "anybody" }),
	},
});
`;

const PRERENDER = `import { prerenderApp } from "@shivaedev/client/ui/prerenderApp.ts";
import { app } from "#client/app.ts";

export const prerender = prerenderApp(app, { picture: (h, { title }) => h.div(title) });
`;

// The two files in which an app on Effect UI says what its build writes.
export const EFFECT_UI_PAGES: Readonly<Record<string, string>> = { "src/client/app.ts": APP, "src/client/prerender.ts": PRERENDER };
