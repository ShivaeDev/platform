import type { PermissionSession } from "@shivaedev/identity/PermissionSession.ts";
import { useBrowserErrors } from "@shivaedev/react/client/adapters/useBrowserErrors.ts";
import type { ClientApp } from "@shivaedev/react/client/app.ts";
import { SessionApp } from "@shivaedev/react/client/SessionApp.ts";
import type { Auth, AuthActions } from "#test/shell/client/auth.ts";

declare module "@shivaedev/react/client/module.ts" {
	interface Register {
		readonly auth: AuthActions;
		readonly session: PermissionSession & { readonly user: { readonly id: string } };
	}
}

export function App({ app, auth }: { readonly app: ClientApp; readonly auth: Auth }) {
	useBrowserErrors();
	return <SessionApp app={app} auth={auth.actions} checking={<p role="status">Checking your session…</p>} session={auth.session} />;
}
