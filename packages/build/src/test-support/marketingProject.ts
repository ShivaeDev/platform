// An application with two marketing pages and a page of its own, written without JSX so the build needs no React plugin.

const INDEX_HTML = `<!doctype html>
<html>
	<head>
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

export const prerender = prerenderPages([marketing], { auth: { signOut: Atom.make(AsyncResult.initial()) } });
`;

const PRERENDER_WITH_IMAGE = PRERENDER.replace("{ auth:", '{ image: "/social.png", auth:');

const MAIN = `console.log("the app boots");
`;

export const MARKETING_PROJECT = {
	"a pricing page with a loader": {
		"index.html": INDEX_HTML,
		"src/client/pages.ts": PRICING_WITH_A_LOADER,
		"src/client/prerender.ts": PRERENDER,
		"src/main.ts": MAIN,
	},
	"marketing pages": { "index.html": INDEX_HTML, "src/client/pages.ts": PAGES, "src/client/prerender.ts": PRERENDER, "src/main.ts": MAIN },
	"marketing pages and a preview image": {
		"index.html": INDEX_HTML,
		"src/client/pages.ts": PAGES,
		"src/client/prerender.ts": PRERENDER_WITH_IMAGE,
		"src/main.ts": MAIN,
	},
	"marketing pages and no prerender entry": { "index.html": INDEX_HTML, "src/client/pages.ts": PAGES, "src/main.ts": MAIN },
} as const satisfies Record<string, Readonly<Record<string, string>>>;
