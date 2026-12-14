import { Option } from "effect";
import type { PermissionSession } from "@shivaedev/identity/PermissionSession.ts";
import { useBrowserErrors } from "@shivaedev/react/client/adapters/useBrowserErrors.ts";
import type { ClientApp } from "@shivaedev/react/client/app.ts";
import { useQuery } from "@shivaedev/react/client/resultState.ts";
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
	const session = useQuery(auth.session.atom);
	return (
		<SessionApp
			app={app}
			auth={auth.actions}
			checking={<p role="status">Checking your session…</p>}
			recheck={auth.session.refresh}
			session={Option.getOrUndefined(session.data)}
		/>
	);
}
