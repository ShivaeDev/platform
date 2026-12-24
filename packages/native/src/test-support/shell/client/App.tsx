import type { PermissionSession } from "@shivaedev/identity/PermissionSession.ts";
import type { Auth, AuthActions } from "@shivaedev/react/client/adapters/makeAuth.ts";
import type { ClientApp } from "@shivaedev/react/client/app.ts";
import { SessionApp } from "@shivaedev/react/client/SessionApp.ts";

declare module "@shivaedev/react/client/module.ts" {
	interface Register {
		readonly auth: AuthActions;
		readonly session: PermissionSession & { readonly user: { readonly id: string } };
	}
}

export function App({ app, auth }: { readonly app: ClientApp; readonly auth: Auth }) {
	return <SessionApp app={app} auth={auth.actions} checking={<p role="status">Checking your session…</p>} session={auth.session} />;
}
