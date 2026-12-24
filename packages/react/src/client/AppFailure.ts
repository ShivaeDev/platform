import { RegistryContext } from "@effect/atom-react";
import { type AnyRouter, CatchBoundary, useRouter } from "@tanstack/react-router";
import { type ComponentType, createContext, createElement, type ReactNode, useContext, useState } from "react";
import { crashId, FailingPage, reportCrash } from "#client/crashReports.ts";
import { FailureScreen } from "#client/FailureScreen.ts";
import type { ModuleParts } from "#client/module.ts";
import type { FailureLayout } from "#client/QueryView.ts";
import { PermissionContext } from "#PermissionContext.ts";

export const LoadFailureContext = createContext<ComponentType<FailureLayout>>(FailureScreen);

function nothing(): ReactNode {
	return null;
}

function unchanged() {
	return undefined;
}

function CrashParts({ error }: { readonly error: unknown }): ReactNode {
	const registry = useContext(RegistryContext);
	const router = useRouter<AnyRouter>();
	// Another try changes what the registry knows about the error, and the words a person has begun must stay.
	const [crash] = useState(() => crashId(router, registry, error));
	const modules: readonly ModuleParts[] = router.options.context?.modules ?? [];
	const signedIn = Boolean(useContext(PermissionContext)?.session);
	if (crash === undefined || !signedIn) {
		return null;
	}
	const children = modules.map(({ crashed }, index) => crashed && createElement(crashed, { crash, key: index }));
	return createElement(CatchBoundary, {
		children,
		errorComponent: nothing,
		getResetKey: unchanged,
		onCatch: (failure) => reportCrash(router, registry, failure),
	});
}

// Shows the application's failure screen, or the default one once the application's has thrown.
export function AppFailure(layout: FailureLayout): ReactNode {
	const registry = useContext(RegistryContext);
	const router = useRouter<AnyRouter>();
	const screen = useContext(LoadFailureContext);
	const [broken, setBroken] = useState(false);
	function replace(error: unknown) {
		reportCrash(router, registry, error);
		setBroken(true);
	}
	const children = createElement(screen, layout);
	const shown = broken
		? createElement(FailureScreen, layout)
		: createElement(CatchBoundary, { children, errorComponent: nothing, getResetKey: unchanged, onCatch: replace });
	return createElement(FailingPage, null, shown, createElement(CrashParts, { error: layout.error }));
}
