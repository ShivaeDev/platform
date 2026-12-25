import { adminApp } from "@shivaedev/admin/client/adminApp.ts";
import type { RememberedSession } from "@shivaedev/identity/client/SessionMemory.ts";
import type { AuthActions } from "@shivaedev/react/client/adapters/makeAuth.ts";
import { clientApp } from "@shivaedev/react/client/app.ts";
import { confirmEmailPage } from "@shivaedev/react/client/confirmEmailPage.ts";
import type { SessionRouter } from "@shivaedev/react/client/sessionRouter.ts";
import { AuthPage } from "#client/AuthPage.tsx";
import { adminScreens } from "#generated/client/adminScreens.ts";
import { modules } from "#generated/client/modules.ts";

export const appModules = [...modules, adminApp({ screens: adminScreens }), confirmEmailPage({ frame: AuthPage })] as const;

export const clientModules = clientApp(appModules);

declare module "@shivaedev/react/client/module.ts" {
	interface Register {
		readonly auth: AuthActions;
		readonly session: RememberedSession;
	}
}

declare module "@tanstack/react-router" {
	interface Register {
		router: SessionRouter<typeof clientModules>;
	}
}
