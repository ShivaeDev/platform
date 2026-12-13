import { type AnyRouter, CatchBoundary, type RouterHistory, useRouter } from "@tanstack/react-router";
import { createElement, type ReactNode, useEffect, useLayoutEffect, useReducer } from "react";

const crashed = new WeakSet<AnyRouter>();
const mounted = new WeakSet<AnyRouter>();

function PassCrashOn({ error }: { readonly error: unknown }): never {
	crashed.add(useRouter<AnyRouter>());
	throw error;
}

export function Pages({ children }: { readonly children: ReactNode }): ReactNode {
	const router = useRouter<AnyRouter>();
	useLayoutEffect(() => {
		crashed.delete(router);
		mounted.add(router);
		return () => {
			mounted.delete(router);
		};
	}, [router]);
	return createElement(CatchBoundary, { children, errorComponent: PassCrashOn, getResetKey: () => "pages" });
}

// The router listens to history beside the pages, inside the shell, so an application's error boundary that replaces crashed pages stops it
// listening too. Until the pages are back this loads each new location instead, and then mounts the shell again, which clears the boundary.
// A shell that leaves its pages out on purpose has not crashed and stays as it is.
export function useShellGeneration(router: AnyRouter): number {
	const [generation, mountAgain] = useReducer((count: number) => count + 1, 0);
	useEffect(() => {
		let recovering = false;
		const stopMounting = router.subscribe("onBeforeRouteMount", () => {
			if (recovering) {
				recovering = false;
				crashed.delete(router);
				mountAgain();
			}
		});
		const history: RouterHistory = router.history;
		const stopListening = history.subscribe(({ action }) => {
			if (crashed.has(router) && !mounted.has(router)) {
				recovering = true;
				void router.load({ action });
			}
		});
		return () => {
			stopListening();
			stopMounting();
		};
	}, [router]);
	return generation;
}
