import { RcMap, Semaphore } from "effect";

// Each route and major gets its own queue; one that no call has used for a minute is released, so idle channels do not accumulate.
export const initialize = RcMap.make({ idleTimeToLive: "1 minute", lookup: (_queue: string) => Semaphore.make(1) });
