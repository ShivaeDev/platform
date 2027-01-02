// An application with two marketing pages, an invitation, a page to sign up and a page of its own, as an app from create-app writes them.

const INDEX_HTML = `<!doctype html>
<html>
	<head>
		<link href="/favicon.svg" rel="icon" />
		<title>Tally</title>
	</head>
	<body>
		<div id="root"><div class="boot-outline"><div></div></div></div>
		<script type="module" src="/src/main.ts"></script>
	</body>
</html>
`;

const APP = `import { Schema } from "effect";
import { Route } from "effect/ui";
import { connect } from "@shivaedev/client/ui/connect.ts";
import { page } from "@shivaedev/client/ui/page.ts";
import { sessionApp } from "@shivaedev/client/ui/sessionApp.ts";
import { makeAuth } from "@shivaedev/client/adapters/makeAuth.ts";

const AppRoute = Route.union({
	AboutPage: Route.make("/about"),
	JoinPage: Route.make("/join/:code", { params: { code: Schema.String } }),
	MissingPage: Route.make("/*"),
	NotesPage: Route.make("/notes"),
	SignUpPage: Route.make("/sign-up"),
	WelcomePage: Route.make("/"),
});

export const app = sessionApp(AppRoute, {
	auth: makeAuth(),
	client: connect({}).client,
	pages: {
		AboutPage: page("/about", { prerendered: true, title: "About Tally", view: (h) => h.h1("About Tally"), who: "anybody" }),
		JoinPage: page("/join/:code", { linkPreview: { title: "You are invited" }, title: "Invitation", view: (h) => h.h1("Join"), who: "signedIn" }),
		MissingPage: page("/*", { title: "Nothing here", view: (h) => h.h1("There is no page here"), who: "anybody" }),
		NotesPage: page("/notes", { title: "Notes", view: (h) => h.h1("Notes"), who: "signedIn" }),
		SignUpPage: page("/sign-up", { title: "Create an account", view: (h) => h.h1("Create an account"), who: "signedOut" }),
		WelcomePage: page("/", { prerendered: true, title: "Tally", view: (h) => h.h1("Welcome to Tally"), who: "anybody" }),
	},
});
`;

const PRERENDER = `import { prerenderApp } from "@shivaedev/client/ui/prerenderApp.ts";
import { app } from "#client/app.ts";

export const prerender = prerenderApp(app, {
	picture: (h, { title }) => h.div.attr("style", "background:teal;color:white;display:flex;font-size:80px;height:100%;width:100%").children(title),
});
`;

export const MARKETING_PAGES: Readonly<Record<string, string>> = {
	"index.html": INDEX_HTML,
	"public/favicon.svg": `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1 1"><path d="M0 0h1v1H0z" fill="teal" /></svg>
`,
	"src/client/app.ts": APP,
	"src/client/main.css": "h1 { color: teal }\n",
	"src/client/prerender.ts": PRERENDER,
	"src/main.ts": `import "#client/main.css";

console.log("the app boots");
`,
};
