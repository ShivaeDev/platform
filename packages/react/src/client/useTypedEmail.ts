import { useRouterState } from "@tanstack/react-router";

declare module "@tanstack/react-router" {
	interface HistoryState {
		readonly typedEmail?: string;
	}
}

// The email address travels in the history entry, because an address bar ends up in logs and in shared links.
export function useTypedEmail(): string {
	return useRouterState({ select: ({ location }) => location.state.typedEmail ?? "" });
}
