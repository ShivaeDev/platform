import { RegistryContext } from "@effect/atom-react";
import { type AnyRouter, CatchBoundary, useRouter } from "@tanstack/react-router";
import { type ComponentType, createContext, createElement, type ReactNode, useContext, useState } from "react";
import { FailingPage, reportCrash } from "#client/crashReports.ts";
import { FailureScreen } from "#client/FailureScreen.ts";
import type { FailureLayout } from "#client/QueryView.ts";

export const LoadFailureContext = createContext<ComponentType<FailureLayout>>(FailureScreen);

function nothing(): ReactNode {
	return null;
}

function unchanged() {
	return undefined;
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
	return createElement(FailingPage, null, shown);
}
