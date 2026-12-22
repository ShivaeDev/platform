import { type AnyRouter, useRouter } from "@tanstack/react-router";
import { Cause } from "effect";
import type * as AtomRegistry from "effect/reactivity/AtomRegistry";
import { type ReactNode, useEffect, useLayoutEffect, useRef } from "react";
import { reportBrowserError } from "#client/adapters/useBrowserErrors.ts";
import { queriesFailedWith } from "#queriesFailedWith.ts";

interface Reported {
	readonly address: string;
	readonly messages: Set<string>;
}

const reported = new WeakMap<AnyRouter, Reported>();
const failing = new WeakSet<AnyRouter>();

export function crashMessage(error: unknown): string {
	return error instanceof Error ? error.message : String(error);
}

function answered(registry: AtomRegistry.AtomRegistry, error: unknown): boolean {
	return queriesFailedWith(registry, error).some(({ cause }) => !Cause.hasDies(cause));
}

// Each load renders the page on screen several times, so one that keeps failing arrives here several times. It counts once until a page renders or
// the viewer asks for another try. A page also throws what its query answered with, which is no crash: the server chose or recorded it.
export function reportCrash(router: AnyRouter, registry: AtomRegistry.AtomRegistry, error: unknown): void {
	if (answered(registry, error)) {
		return;
	}
	const address = router.state.location.href;
	const message = crashMessage(error);
	const earlier = reported.get(router);
	const messages = earlier?.address === address ? earlier.messages : new Set<string>();
	if (!messages.has(message)) {
		reported.set(router, { address, messages: messages.add(message) });
		reportBrowserError("error", error);
	}
}

export function forgetCrash(router: AnyRouter): void {
	reported.delete(router);
}

// Wraps every error screen. A page that fails again replaces the screen with a new one in the same commit, whose layout effects run before
// this passive cleanup; if none has mounted by then, a page rendered. Strict Mode mounts the same screen again after it, which takes that back.
export function FailingPage({ children }: { readonly children?: ReactNode }): ReactNode {
	const router = useRouter<AnyRouter>();
	useLayoutEffect(() => {
		failing.add(router);
		return () => {
			failing.delete(router);
		};
	}, [router]);
	const forgottenRef = useRef<Reported | undefined>(undefined);
	useEffect(() => {
		if (forgottenRef.current !== undefined) {
			reported.set(router, forgottenRef.current);
		}
		return () => {
			forgottenRef.current = failing.has(router) ? undefined : reported.get(router);
			if (!failing.has(router)) {
				forgetCrash(router);
			}
		};
	}, [router]);
	return children;
}
