import { adminApp } from "@shivaedev/admin/client/adminApp.ts";
import { clientApp } from "@shivaedev/react/client/app.ts";
import type { SessionRouter } from "@shivaedev/react/client/sessionRouter.ts";
import type { AppSession, AuthActions } from "#client/adapters/auth.ts";
import { adminScreens } from "#generated/client/adminScreens.ts";
import { modules } from "#generated/client/modules.ts";

export const appModules = [...modules, adminApp({ screens: adminScreens })] as const;

export const clientModules = clientApp(appModules);

declare module "@shivaedev/react/client/module.ts" {
	interface Register {
		readonly auth: AuthActions;
		readonly session: AppSession;
	}
}

declare module "@tanstack/react-router" {
	interface Register {
		router: SessionRouter<typeof clientModules>;
	}
}
