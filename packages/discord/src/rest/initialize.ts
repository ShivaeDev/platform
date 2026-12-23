import { Effect, RcMap, Semaphore } from "effect";
import { restLimits } from "#restLimits.ts";

export const initialize = Effect.all({
	limits: restLimits,
	// Each route and major gets its own queue; one that no call has used for a minute is released, so idle channels do not accumulate.
	queues: RcMap.make({ idleTimeToLive: "1 minute", lookup: (_queue: string) => Semaphore.make(1) }),
});
