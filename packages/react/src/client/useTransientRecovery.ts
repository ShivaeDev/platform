import { useAtomMount } from "@effect/atom-react";
import { type AnyRouter, useMatch, useRouter } from "@tanstack/react-router";
import { Duration, Effect, Random } from "effect";
import * as Atom from "effect/reactivity/Atom";
import { useEffect, useMemo, useRef } from "react";

export type RecoveryRuntime = Pick<Atom.AtomRuntime<never, unknown>, "atom">;

const idle = Atom.make(undefined);

// The failure screen mounts again for each failed read, so the failures in a row are counted per route match, not per screen.
const consecutiveFailures = new WeakMap<AnyRouter, Map<string, number>>();

function countsOf(router: AnyRouter): Map<string, number> {
	const existing = consecutiveFailures.get(router);
	if (existing !== undefined) {
		return existing;
	}
	const counts = new Map<string, number>();
	consecutiveFailures.set(router, counts);
	return counts;
}

function backoff(attempt: number) {
	const base = Math.min(Duration.toMillis("1 second") * 2 ** attempt, Duration.toMillis("30 seconds"));
	return Effect.flatMap(Random.next, (spread) => Effect.sleep(base * (0.8 + spread * 0.4)));
}

export function useTransientRecovery(transient: boolean, runtime: RecoveryRuntime, retry: () => void): void {
	const router = useRouter<AnyRouter>();
	const matchId = useMatch({ select: (match) => match.id, strict: false });
	const counts = countsOf(router);
	const retryRef = useRef(retry);
	retryRef.current = retry;
	const waited = useMemo(() => {
		if (!transient) {
			return idle;
		}
		const attempt = counts.get(matchId) ?? 0;
		return runtime
			.atom(
				Effect.andThen(
					backoff(attempt),
					Effect.sync(() => {
						counts.set(matchId, attempt + 1);
						retryRef.current();
					}),
				),
			)
			.pipe(Atom.setIdleTTL(0));
	}, [counts, matchId, transient, runtime]);
	useAtomMount(waited);
	useEffect(() => {
		if (!transient) {
			return;
		}
		function resume() {
			if (window.document.visibilityState === "visible") {
				counts.delete(matchId);
				retryRef.current();
			}
		}
		window.addEventListener("online", resume);
		window.addEventListener("visibilitychange", resume);
		return () => {
			window.removeEventListener("online", resume);
			window.removeEventListener("visibilitychange", resume);
			if (router.state.matches.find((match) => match.id === matchId)?.status !== "error") {
				counts.delete(matchId);
			}
		};
	}, [counts, matchId, router, transient]);
}
