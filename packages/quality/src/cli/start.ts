import { runWithHeapLimit } from "#adapters/runWithHeapLimit.ts";
import { heapLimit, heapLimitReached } from "#cli/heapLimit.ts";

export function start(args: readonly string[]): void {
	runWithHeapLimit(heapLimit(args), heapLimitReached, () => import("#cli/main.ts"));
}
