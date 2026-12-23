import { useAtomSuspense } from "@effect/atom-react";
import { Clock, Context } from "effect";
import { useCallback } from "react";
import { useConnection } from "#client/useConnectionStatus.ts";

export function useClock(): () => number {
	const clock = Context.get(useAtomSuspense(useConnection().runtime).value, Clock.Clock);
	return useCallback(() => clock.currentTimeMillisUnsafe(), [clock]);
}
