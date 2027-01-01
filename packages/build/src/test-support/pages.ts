// An application with two marketing pages, an invitation, a page to sign up and a page of its own, written without JSX so the build needs no React plugin.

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

const PAGES = `import { createRoute, Link } from "@tanstack/react-router";
import { createElement } from "react";
import { clientModule } from "@shivaedev/react/client/module.ts";

function Welcome() {
	return createElement("main", null, createElement("h1", null, "Welcome to Tally"), createElement(Link, { to: "/about" }, "About Tally"));
}

function About() {
	return createElement("main", null, createElement("h1", null, "About Tally"));
}

export const marketing = clientModule({}, () => ({
	routes: (root) => [
		createRoute({ component: Welcome, getParentRoute: () => root, path: "/", staticData: { marketing: true } }),
		createRoute({
			component: About,
			getParentRoute: () => root,
			head: () => ({ meta: [{ title: "About Tally" }] }),
			path: "/about",
			staticData: { marketing: true },
		}),
		createRoute({
			component: () => createElement("h1", null, "Join"),
			getParentRoute: () => root,
			head: () => ({ meta: [{ title: "You are invited" }] }),
			path: "/join/$code",
			staticData: { invitation: true, signedIn: true },
		}),
		createRoute({
			component: () => createElement("h1", null, "Create an account"),
			getParentRoute: () => root,
			head: () => ({ meta: [{ title: "Create an account" }] }),
			path: "/sign-up",
			staticData: { signedOut: true },
		}),
		createRoute({ component: () => createElement("h1", null, "Notes"), getParentRoute: () => root, path: "/notes", staticData: { signedIn: true } }),
	],
}));
`;

const PRICING_WITH_A_LOADER = `import { createRoute } from "@tanstack/react-router";
import { createElement } from "react";
import { clientModule } from "@shivaedev/react/client/module.ts";

export const marketing = clientModule({}, () => ({
	routes: (root) => [
		createRoute({ component: () => createElement("h1", null, "Pricing"), getParentRoute: () => root, loader: () => 42, path: "/pricing", staticData: { marketing: true } }),
	],
}));
`;

const PRERENDER = `import * as AsyncResult from "effect/reactivity/AsyncResult";
import * as Atom from "effect/reactivity/Atom";
import { prerenderPages } from "@shivaedev/react/client/prerender.ts";
import { marketing } from "#client/pages.ts";
import { createElement } from "react";

function SharePicture({ title }) {
	return createElement("div", { style: { background: "teal", color: "white", display: "flex", fontSize: 80, height: "100%", width: "100%" } }, title);
}

export const prerender = prerenderPages([marketing], { picture: SharePicture, auth: { signOut: Atom.make(AsyncResult.initial()) } });
`;

export const MARKETING_PAGES: Readonly<Record<string, string>> = {
	"index.html": INDEX_HTML,
	"public/favicon.svg": `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1 1"><path d="M0 0h1v1H0z" fill="teal" /></svg>
`,
	"src/client/main.css": "h1 { color: teal }\n",
	"src/client/pages.ts": PAGES,
	"src/client/prerender.ts": PRERENDER,
	"src/main.ts": `import "#client/main.css";

console.log("the app boots");
`,
};

export const PRICING_PAGES: Readonly<Record<string, string>> = { "src/client/pages.ts": PRICING_WITH_A_LOADER };
