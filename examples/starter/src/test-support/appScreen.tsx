import { Effect } from "effect";
import { type OpenedAppOptions, openedApp } from "@shivaedev/test-kits/react/adapters/openedApp.ts";
import type { AppAccess } from "#AppAccess.ts";
import { App } from "#client/App.tsx";
import { appModules } from "#client/modules.ts";
import { startHost } from "#test-support/host.ts";

export function openApp(options: Pick<OpenedAppOptions, "host" | "route" | "visitor">) {
	return openedApp({ ...options, App, modules: appModules });
}

export const appScreen = Effect.fn("AppStory.appScreen")(function* ({
	account: { name, ...options },
	route,
}: {
	readonly account: { readonly name: string; readonly password?: string; readonly role?: typeof AppAccess.Role.Type };
	readonly route: string;
}) {
	const host = yield* startHost();
	const visitor = yield* host.signedIn(name, options);
	return { ...(yield* openApp({ host, route, visitor })), host, visitor };
});
