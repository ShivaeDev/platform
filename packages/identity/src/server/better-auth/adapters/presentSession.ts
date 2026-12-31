import type { GenericEndpointContext } from "better-auth";
import { dispatchAuthEndpoint, getSession } from "better-auth/api";

// A bearer session becomes readable only after the before hooks, so a hook that asks who is there dispatches that question by itself.
export function presentSession({ context, headers }: Pick<GenericEndpointContext, "context" | "headers">): Promise<unknown> {
	return dispatchAuthEndpoint(getSession(), { asResponse: false, context, headers, query: { disableRefresh: true } });
}
