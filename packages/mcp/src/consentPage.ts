import { createRoute } from "@tanstack/react-router";
import { createElement } from "react";
import { type ClientModule, clientModule, type RootRoute } from "@shivaedev/react/client/module.ts";
import { consentCalls } from "#adapters/consentCalls.ts";
import { ConsentView } from "#ConsentView.tsx";

export interface ConsentPageOptions {
	readonly app: string;
}

function consentRoute(root: RootRoute, app: string) {
	const calls = consentCalls();
	return createRoute({
		component: () => createElement(ConsentView, { app, calls }),
		getParentRoute: () => root,
		path: "/consent",
		staticData: { signedIn: true },
	});
}

export function consentPage({ app }: ConsentPageOptions): ClientModule<ReturnType<typeof consentRoute>, never> {
	return clientModule({}, () => ({ routes: (root) => [consentRoute(root, app)] }));
}
