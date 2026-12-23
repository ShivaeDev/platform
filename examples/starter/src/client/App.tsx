import { useBrowserErrors } from "@shivaedev/react/client/adapters/useBrowserErrors.ts";
import { SessionApp, type SessionAppProps } from "@shivaedev/react/client/SessionApp.ts";
import type { Auth } from "#client/adapters/auth.ts";
import { clientModules } from "#client/modules.ts";
import { routing } from "#client/routing.tsx";

type AppProps = { readonly auth: Auth } & Partial<Pick<SessionAppProps, "app">> & Pick<SessionAppProps, "history" | "persist">;

const checking = (
	<p className="p-8" role="status">
		Checking your session…
	</p>
);

// The session check waits inside SessionApp, so a marketing page, prerendered or not, shows while the check runs.
export function App({ app = clientModules, auth, history, persist }: AppProps) {
	useBrowserErrors();
	return <SessionApp {...routing} app={app} auth={auth.actions} checking={checking} history={history} persist={persist} session={auth.session} />;
}
