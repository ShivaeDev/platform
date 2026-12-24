import { createRoute } from "@tanstack/react-router";
import { createElement } from "react";
import { type ClientModule, clientModule, type RootRoute } from "@shivaedev/react/client/module.ts";
import { consentCalls } from "#client/adapters/consentCalls.ts";
import { ConsentView } from "#client/ConsentView.tsx";

export interface ConsentPageOptions {
	readonly app: string;
	readonly can?: readonly string[];
}

function consentRoute(root: RootRoute, options: ConsentPageOptions) {
	const calls = consentCalls();
	return createRoute({
		component: () => createElement(ConsentView, { ...options, calls }),
		getParentRoute: () => root,
		path: "/consent",
		staticData: { signedIn: true, title: "Connect a program" },
	});
}

export function consentPage(options: ConsentPageOptions): ClientModule<ReturnType<typeof consentRoute>, never> {
	return clientModule({}, () => ({ routes: (root) => [consentRoute(root, options)] }));
}
