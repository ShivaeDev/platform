import { type AnyRouter, rootRouteId, type StaticDataRouteOption, useRouter, useRouterState } from "@tanstack/react-router";

function outsideShell(staticData: StaticDataRouteOption | undefined, signedIn: boolean): boolean {
	return staticData?.marketing === true || (signedIn && staticData?.signedOut === true);
}

export function useOutsideShell(signedIn: boolean): boolean {
	const router = useRouter<AnyRouter>();
	// The first render has no matches until its load finishes, so it reads the routes the location will match, and a prerendered page hydrates without the shell.
	return useRouterState({
		router,
		select: (state) =>
			state.matches.length > 0
				? state.matches.some((match) => outsideShell(match.staticData, signedIn) || (match.routeId === rootRouteId && match.status === "error"))
				: router.getMatchedRoutes(state.location.pathname)[0].some((route) => outsideShell(route.options.staticData, signedIn)),
	});
}
