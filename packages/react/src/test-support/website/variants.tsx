import { type AnyRoute, createRoute } from "@tanstack/react-router";
import { type ClientModule, clientModule } from "#client/module.ts";
import { Notes } from "#test/notes/Notes.ts";
import { Live, Plain, Press, Quotes } from "#test/website/pages.tsx";

const PUBLIC = { marketing: true } as const;

function site(routes: (root: AnyRoute) => readonly AnyRoute[]): ClientModule {
	return clientModule({}, () => ({ routes }));
}

function layoutWithIndex(root: AnyRoute, path: string) {
	const layout = createRoute({ component: Plain, getParentRoute: () => root, path, staticData: PUBLIC });
	return layout.addChildren([createRoute({ component: Plain, getParentRoute: () => layout, path: "/", staticData: PUBLIC })]);
}

export const websiteVariants = {
	"a layout and its index": site((root) => [layoutWithIndex(root, "/help")]),
	"a page only for members": site((root) => [
		createRoute({ component: Plain, getParentRoute: () => root, path: "/members", staticData: { ...PUBLIC, signedIn: true } }),
	]),
	"a page that crashes": site((root) => [createRoute({ component: Press, getParentRoute: () => root, path: "/press", staticData: PUBLIC })]),
	"a page that loads": site((root) => [
		createRoute({ component: Plain, getParentRoute: () => root, loader: () => 42, path: "/pricing", staticData: PUBLIC }),
	]),
	"a page that reads the server": clientModule({ notes: Notes }, () => ({
		routes: (root) => [createRoute({ component: Live, getParentRoute: () => root, path: "/live", staticData: PUBLIC })],
	})),
	"a page under the members' layout": site((root) => {
		const members = createRoute({ getParentRoute: () => root, id: "members", staticData: { signedIn: true } });
		return [members.addChildren([createRoute({ component: Plain, getParentRoute: () => members, path: "/perks", staticData: PUBLIC })])];
	}),
	"a page whose address needs a browser": site((root) => [
		createRoute({
			component: Plain,
			getParentRoute: () => root,
			path: "/sign-up",
			staticData: { signedOut: true },
			validateSearch: () => ({ from: window.location.href }),
		}),
	]),
	"a page whose query crashes": site((root) => [createRoute({ component: Quotes, getParentRoute: () => root, path: "/quotes", staticData: PUBLIC })]),
	"a page with a guard": site((root) => [
		createRoute({ beforeLoad: () => undefined, component: Plain, getParentRoute: () => root, path: "/trial", staticData: PUBLIC }),
	]),
	"a page with a parameter": site((root) => [createRoute({ component: Plain, getParentRoute: () => root, path: "/blog/$slug", staticData: PUBLIC })]),
	"a page with its own words and picture": site((root) => [
		createRoute({
			component: Plain,
			getParentRoute: () => root,
			head: () => ({ meta: [{ title: "Prices" }, { content: "Free for a year", property: "og:title" }] }),
			path: "/prices",
			staticData: PUBLIC,
		}),
		createRoute({
			component: Plain,
			getParentRoute: () => root,
			head: () => ({ meta: [{ content: "https://images.example.com/team.png", property: "og:image" }] }),
			path: "/team",
			staticData: PUBLIC,
		}),
	]),
	"an invitation": site((root) => [
		createRoute({
			component: Plain,
			getParentRoute: () => root,
			head: () => ({ meta: [{ title: "You are invited" }] }),
			path: "/join/$code",
			staticData: { invitation: true, signedIn: true },
		}),
	]),
	"an invitation and the pages for visitors": site((root) => {
		const visitors = createRoute({ getParentRoute: () => root, id: "visitors", staticData: { signedOut: true } });
		const door = { component: () => <h1>Sign up</h1>, getParentRoute: () => visitors };
		return [
			visitors.addChildren([
				createRoute({ ...door, head: () => ({ meta: [{ title: "Join us" }] }), path: "/sign-up" }),
				createRoute({ ...door, path: "/recover" }),
				createRoute({ ...door, path: "/recover/$token" }),
				createRoute({ ...door, loader: () => 42, path: "/plans" }),
			]),
			createRoute({
				component: Plain,
				getParentRoute: () => root,
				head: () => ({ meta: [{ title: "You are invited" }] }),
				path: "/join/$code",
				staticData: { invitation: true, signedIn: true },
			}),
		];
	}),
	"an invitation that shows its code": site((root) => [
		createRoute({
			component: Plain,
			getParentRoute: () => root,
			head: ({ params }) => ({ meta: [{ title: `Invitation ${String(params.code)}` }] }),
			path: "/join/$code",
			staticData: { invitation: true },
		}),
	]),
	"no marketing page": site((root) => [
		createRoute({ component: Plain, getParentRoute: () => root, path: "/notes", staticData: { signedIn: true } }),
	]),
	"two layouts for one address": site((root) => [layoutWithIndex(root, "/help"), layoutWithIndex(root, "/help/")]),
	"two pages for one address": site((root) => [
		createRoute({ component: Plain, getParentRoute: () => root, path: "/notes/$id" }),
		createRoute({ component: Plain, getParentRoute: () => root, path: "/notes/{$noteId}" }),
	]),
};
