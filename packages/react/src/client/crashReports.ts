import { type AnyRouter, useRouter } from "@tanstack/react-router";
import { type ReactNode, useEffect, useLayoutEffect } from "react";
import { reportBrowserError } from "#client/adapters/useBrowserErrors.ts";

const reported = new WeakMap<AnyRouter, string>();
const failing = new WeakSet<AnyRouter>();

// Each load renders the page on screen several times, so one that keeps failing arrives here several times. It counts once until a page renders or
// the viewer asks for another try.
export function reportCrash(router: AnyRouter, error: unknown): void {
	const crash = `${router.state.location.href} ${error instanceof Error ? error.message : String(error)}`;
	if (reported.get(router) !== crash) {
		reported.set(router, crash);
		reportBrowserError("error", error);
	}
}

export function forgetCrash(router: AnyRouter): void {
	reported.delete(router);
}

// Wraps every error screen. A page that fails again replaces the screen with a new one in the same commit, whose layout effects run before
// this passive cleanup; if none has mounted by then, a page rendered.
export function FailingPage({ children }: { readonly children?: ReactNode }): ReactNode {
	const router = useRouter<AnyRouter>();
	useLayoutEffect(() => {
		failing.add(router);
		return () => {
			failing.delete(router);
		};
	}, [router]);
	useEffect(
		() => () => {
			if (!failing.has(router)) {
				forgetCrash(router);
			}
		},
		[router],
	);
	return children;
}
