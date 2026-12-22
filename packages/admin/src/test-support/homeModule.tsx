import { createRoute } from "@tanstack/react-router";
import { clientModule } from "@shivaedev/react/client/module.ts";
import { AdminHome } from "#test/AdminHome.tsx";

export const homeModule = clientModule({}, () => ({
	routes: (root) => [
		createRoute({ component: AdminHome, getParentRoute: () => root, path: "/" }),
		createRoute({ component: () => <h1>Sign in</h1>, getParentRoute: () => root, path: "/sign-in", staticData: { signedOut: true } }),
	],
}));
