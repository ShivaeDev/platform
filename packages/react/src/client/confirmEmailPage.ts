import { createRoute } from "@tanstack/react-router";
import { createElement } from "react";
import { type ConfirmEmailFrame, ConfirmEmailScreen, type ConfirmEmailSearch } from "#client/account/ConfirmEmailScreen.tsx";
import { type ClientModule, clientModule, type RootRoute } from "#client/module.ts";

export interface ConfirmEmailPageOptions {
	readonly frame: ConfirmEmailFrame;
}

function textOf(value: unknown): string | undefined {
	return typeof value === "string" ? value : undefined;
}

function confirmEmailRoute(root: RootRoute, frame: ConfirmEmailFrame) {
	const route = createRoute({
		component: () => createElement(ConfirmEmailScreen, { frame, search: route.useSearch(), session: root.useRouteContext().session() ?? undefined }),
		getParentRoute: () => root,
		path: "/confirm-email",
		staticData: { title: "Confirm your email" },
		validateSearch: ({ callbackURL, step, token }: Record<string, unknown>): ConfirmEmailSearch => ({
			"callbackURL": textOf(callbackURL),
			step: textOf(step),
			token: textOf(token),
		}),
	});
	return route;
}

export function confirmEmailPage({ frame }: ConfirmEmailPageOptions): ClientModule<ReturnType<typeof confirmEmailRoute>, never> {
	return clientModule({}, () => ({ routes: (root) => [confirmEmailRoute(root, frame)] }));
}
