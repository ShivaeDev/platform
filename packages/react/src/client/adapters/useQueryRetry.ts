import { type AnyRouteMatch, useMatch, useRouter } from "@tanstack/react-router";
import { forgetCrash } from "#client/crashReports.ts";

export function useQueryRetry(refresh: (match: AnyRouteMatch) => Promise<void> | void): () => Promise<void> {
	const router = useRouter();
	const match = useMatch({ strict: false });
	return async () => {
		await refresh(match);
		forgetCrash(router);
		await router.invalidate({ filter: (candidate) => candidate.id === match.id });
	};
}
