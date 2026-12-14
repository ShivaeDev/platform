import { RegistryProvider } from "@effect/atom-react";
import { createRoot } from "react-dom/client";
import { type ClientApp, clientApp } from "@shivaedev/react/client/app.ts";
import { App } from "#test/shell/client/App.tsx";
import type { Auth } from "#test/shell/client/auth.ts";
import { accountModule, notesModule } from "#test/shell/client/modules.tsx";

export const notesClient = clientApp([accountModule, notesModule]);

// The one way the notes app starts, on the web and on a phone.
export function startApp(container: Element, auth: Auth, app: ClientApp = notesClient) {
	const root = createRoot(container);
	root.render(
		<RegistryProvider>
			<App app={app} auth={auth} />
		</RegistryProvider>,
	);
	return root;
}
