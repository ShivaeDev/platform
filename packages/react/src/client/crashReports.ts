import { type AnyRouter, useRouter } from "@tanstack/react-router";
import { Cause } from "effect";
import type * as AtomRegistry from "effect/reactivity/AtomRegistry";
import { type ReactNode, useEffect, useLayoutEffect, useRef } from "react";
import { reportBrowserError } from "@shivaedev/client/adapters/browserErrors.ts";
import { queriesFailedWith } from "@shivaedev/client/queriesFailedWith.ts";
import { isInternalServerError } from "@shivaedev/errors/taxonomy.ts";
import { type Crash, newCrash } from "#client/adapters/newCrash.ts";

interface Reported {
	readonly address: string;
	readonly messages: Map<string, Crash>;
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
	const crash = crashOf(router, error);
	if (!crash.sent) {
		crash.sent = true;
		reportBrowserError("error", error, { id: crash.id });
	}
}

function crashOf(router: AnyRouter, error: unknown): Crash {
	const address = router.state.location.href;
	const message = crashMessage(error);
	const earlier = reported.get(router);
	const messages = earlier?.address === address ? earlier.messages : new Map<string, Crash>();
	const crash = messages.get(message) ?? newCrash();
	reported.set(router, { address, messages: messages.set(message, crash) });
	return crash;
}

export function crashId(router: AnyRouter, registry: AtomRegistry.AtomRegistry, error: unknown): string | undefined {
	if (isInternalServerError(error)) {
		return error.requestId;
	}
	return answered(registry, error) ? undefined : crashOf(router, error).id;
}

export function forgetCrash(router: AnyRouter): void {
	reported.delete(router);
}

export function showsCrash(router: AnyRouter): boolean {
	return failing.has(router);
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
