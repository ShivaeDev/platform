import { clientApp } from "@shivaedev/react/client/app.ts";
import type { SessionRouter } from "@shivaedev/react/client/sessionRouter.ts";
import type { AppSession, AuthActions } from "#client/adapters/auth.ts";
import { adminArea } from "#client/admin/area.ts";
import { modules } from "#generated/client/modules.ts";

// The generated list holds every feature module; the admin area is one module built from every feature's admin screens.
export const appModules = [...modules, adminArea.module] as const;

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
