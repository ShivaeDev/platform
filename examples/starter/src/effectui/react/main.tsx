// The React version cut to what the trial rebuilds, so the two bundles can be compared.
import { SessionApp } from "@shivaedev/react/client/SessionApp.ts";
import { clientApp } from "@shivaedev/react/client/app.ts";
import { makeAuth } from "@shivaedev/react/client/adapters/makeAuth.ts";
import { startClient } from "@shivaedev/react/client/start.ts";
import { modules } from "#effectui/react/modules.ts";
import { routing } from "#client/routing.tsx";
import "#client/main.css";

const auth = makeAuth();
startClient(
	<SessionApp
		{...routing}
		app={clientApp(modules)}
		auth={auth.actions}
		checking={<p role="status">Checking your session…</p>}
		session={auth.session}
	/>,
);
