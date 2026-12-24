import { type AnyRouter, useRouter } from "@tanstack/react-router";

// A link in an email opens the page it was asked for on.
export function usePagePath(): string {
	return useRouter<AnyRouter>().state.location.pathname;
}
