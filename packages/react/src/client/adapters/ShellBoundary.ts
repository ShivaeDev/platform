import { RegistryContext } from "@effect/atom-react";
import { type AnyRouter, CatchBoundary, type ErrorComponentProps, type RouterHistory, useRouter } from "@tanstack/react-router";
import { Cause } from "effect";
import { createElement, type ReactNode, useContext, useEffect, useState } from "react";
import { rereadFailedQuery } from "@shivaedev/client/adapters/rereadFailedQuery.ts";
import { AppFailure } from "#client/AppFailure.ts";
import { forgetCrash, reportCrash } from "#client/crashReports.ts";
import { useFailureLayout } from "#client/useFailureLayout.ts";

function ShellFailure({ error, reset }: ErrorComponentProps): ReactNode {
	const registry = useContext(RegistryContext);
	const router = useRouter<AnyRouter>();
	const history: RouterHistory = router.history;
	const layoutOf = useFailureLayout();
	const [retrying, setRetrying] = useState(false);
	// The router follows the history from under the shell, so while the shell is gone this does, and the new address renders the app again.
	useEffect(
		() =>
			history.subscribe(() => {
				void router.load();
				reset();
			}),
		[history, reset, router],
	);
	async function readAgain() {
		setRetrying(true);
		await rereadFailedQuery(registry, error);
		forgetCrash(router);
		reset();
	}
	function retry() {
		void readAgain();
	}
	return createElement(AppFailure, layoutOf({ cause: Cause.fail(error), retry, retrying }));
}

function unchanged() {
	return undefined;
}

// Catches what the application's own `shell` or `notices` throws. A page's error never gets here: its route catches it.
export function ShellBoundary({ children }: { readonly children: ReactNode }): ReactNode {
	const registry = useContext(RegistryContext);
	const router = useRouter<AnyRouter>();
	return createElement(CatchBoundary, {
		children,
		errorComponent: ShellFailure,
		getResetKey: unchanged,
		onCatch: (error) => reportCrash(router, registry, error),
	});
}
