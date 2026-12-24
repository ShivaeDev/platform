import { type AnyRouter, useRouter } from "@tanstack/react-router";
import { createElement, type ReactNode, Suspense } from "react";

// The build renders without a document, where the router leaves out the boundary its browser tree puts around the matches, and hydration matches boundaries by position.
export function useMatchesBoundary(matches: ReactNode): ReactNode {
	return useRouter<AnyRouter>().isServer ? createElement(Suspense, { fallback: null }, matches) : matches;
}
