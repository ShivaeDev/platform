import { createRoute } from "@tanstack/react-router";
import { createElement } from "react";
import { ConnectedClients } from "@shivaedev/identity/generated/ConnectedClients.ts";
import { type ClientModule, clientModule, type RootRoute } from "@shivaedev/react/client/module.ts";
import { ConnectedAppsView } from "#client/ConnectedAppsView.tsx";

export interface ConnectedAppsPageOptions {
	readonly app: string;
}

function connectedAppsRoute(root: RootRoute, app: string) {
	return createRoute({
		component: () => createElement(ConnectedAppsView, { app }),
		getParentRoute: () => root,
		path: "/connected-apps",
		staticData: { signedIn: true, title: "Connected programs" },
	});
}

export function connectedAppsPage({ app }: ConnectedAppsPageOptions): ClientModule<ReturnType<typeof connectedAppsRoute>, never> {
	return clientModule({ ConnectedClients }, () => ({ routes: (root) => [connectedAppsRoute(root, app)] }));
}
