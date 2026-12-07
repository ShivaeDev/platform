import type { RouterHistory } from "@tanstack/react-router";
import type * as AtomRegistry from "effect/reactivity/AtomRegistry";
import type { AppConnection, ClientApp } from "#client/app.ts";
import type { RegisteredAuth } from "#client/module.ts";
import { type SessionRouting, sessionRouter } from "#client/sessionRouter.ts";

export interface SignedOutRouting extends SessionRouting {
	readonly auth: RegisteredAuth;
	readonly history: RouterHistory | undefined;
}

export interface SignedOutRouter {
	readonly connection: AppConnection;
	readonly registry: AtomRegistry.AtomRegistry;
	readonly router: ReturnType<typeof sessionRouter>;
}

// The one place the signed-out tree is built: the app before its session check answers, the signed-out app and the build's prerender all read it, so a prerendered page and the page that hydrates it come from the same routes.
export function signedOutRouter(app: ClientApp, routing: SignedOutRouting, registry: AtomRegistry.AtomRegistry): SignedOutRouter {
	const connection = app.connect(undefined, registry);
	return { connection, registry, router: sessionRouter({ ...routing, connection, registry, session: () => null }) };
}
