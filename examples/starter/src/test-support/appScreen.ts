import { Effect } from "effect";
import { type OpenedAppOptions, openedApp } from "@shivaedev/test-kits/ui/openedApp.ts";
import type { AppAccess } from "#AppAccess.ts";
import { app } from "#client/app.ts";
import { startHost } from "#test-support/startHost.ts";

export function openApp(options: Pick<OpenedAppOptions, "host" | "route" | "visitor"> & Partial<Pick<OpenedAppOptions, "app">>) {
	return openedApp({ app, ...options });
}

export const appScreen = Effect.fn("AppStory.appScreen")(function* ({
	account: { name, ...options },
	...opened
}: Partial<Pick<OpenedAppOptions, "app">> & {
	readonly account: { readonly name: string; readonly password?: string; readonly role?: typeof AppAccess.Role.Type };
	readonly route: string;
}) {
	const host = yield* startHost();
	const visitor = yield* host.signedIn(name, options);
	return { ...(yield* openApp({ ...opened, host, visitor })), host, visitor };
});
