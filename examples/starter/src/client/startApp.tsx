import { RegistryProvider } from "@effect/atom-react";
import { createRoot, hydrateRoot } from "react-dom/client";
import { App } from "#client/App.tsx";
import { type Auth, deviceStorage } from "#client/adapters/auth.ts";
import { applyTheme, savedTheme } from "#client/applyTheme.ts";

export function startApp(container: Element, auth: Auth) {
	applyTheme(savedTheme());
	const app = (
		<RegistryProvider>
			<App auth={auth} persist={deviceStorage} />
		</RegistryProvider>
	);
	// The build wrote this page's markup into the root, so React attaches to it instead of replacing it.
	if (container.hasAttribute("data-prerendered")) {
		return hydrateRoot(container, app);
	}
	const root = createRoot(container);
	root.render(app);
	return root;
}
