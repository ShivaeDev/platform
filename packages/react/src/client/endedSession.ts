import type { QueryRouteRedirect } from "#queryRouteFailure.ts";
import type { SignInLocation } from "#signInSearch.ts";

// A read that answers Unauthorized has ended this session for the router, so the sign-in page it leads to keeps the visitor while the session check is in flight.
export function endedSession<TSession extends object>(
	session: () => TSession | null | undefined,
	signInAt: (location: SignInLocation) => QueryRouteRedirect,
) {
	let ended: TSession | undefined;
	function current(): TSession | null | undefined {
		const now = session();
		return now !== undefined && now !== null && now === ended ? null : now;
	}
	function signedOut(location: SignInLocation): QueryRouteRedirect {
		ended = session() ?? undefined;
		return signInAt(location);
	}
	return { current, signedOut };
}
