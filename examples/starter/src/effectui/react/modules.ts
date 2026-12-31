import { createRoute } from "@tanstack/react-router";
import { createElement } from "react";
import { clientModule } from "@shivaedev/react/client/module.ts";
import { LoginScreen } from "#client/LoginScreen.tsx";
import { notesModule } from "#modules/notes/client/module.tsx";

const signInModule = clientModule({}, () => ({
	routes: (root) => [
		createRoute({
			component: () => createElement(LoginScreen),
			getParentRoute: () => root,
			path: "/sign-in",
			staticData: { signedOut: true, title: "Sign in" },
		}),
	],
}));
export const modules = [signInModule, notesModule] as const;
