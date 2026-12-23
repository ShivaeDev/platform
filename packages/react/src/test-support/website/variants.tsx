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
	"a page that reads the server": clientModule({ notes: Notes }, ({ notes }) => ({
		routes: (root) => [createRoute({ component: () => <Live notes={notes} />, getParentRoute: () => root, path: "/live", staticData: PUBLIC })],
	})),
	"a page under the members' layout": site((root) => {
		const members = createRoute({ getParentRoute: () => root, id: "members", staticData: { signedIn: true } });
		return [members.addChildren([createRoute({ component: Plain, getParentRoute: () => members, path: "/perks", staticData: PUBLIC })])];
	}),
	"a page whose query crashes": site((root) => [createRoute({ component: Quotes, getParentRoute: () => root, path: "/quotes", staticData: PUBLIC })]),
	"a page with a guard": site((root) => [
		createRoute({ beforeLoad: () => undefined, component: Plain, getParentRoute: () => root, path: "/trial", staticData: PUBLIC }),
	]),
	"a page with a parameter": site((root) => [createRoute({ component: Plain, getParentRoute: () => root, path: "/blog/$slug", staticData: PUBLIC })]),
	"no marketing page": site((root) => [
		createRoute({ component: Plain, getParentRoute: () => root, path: "/notes", staticData: { signedIn: true } }),
	]),
	"two layouts for one address": site((root) => [layoutWithIndex(root, "/help"), layoutWithIndex(root, "/help/")]),
	"two pages for one address": site((root) => [
		createRoute({ component: Plain, getParentRoute: () => root, path: "/notes/$id" }),
		createRoute({ component: Plain, getParentRoute: () => root, path: "/notes/{$noteId}" }),
	]),
};
