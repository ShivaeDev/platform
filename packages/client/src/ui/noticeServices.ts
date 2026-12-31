import { type Effect, Layer } from "effect";
import type * as AtomRegistry from "effect/reactivity/AtomRegistry";
import { Toaster } from "effect/ui/kit";
import { failedRefreshes } from "#ui/failedRefreshes.ts";
import { Notices } from "#ui/Notices.ts";
import { PressNotice } from "#ui/noticeCorner.ts";
import { SendCommand, type Serve } from "#ui/SendCommand.ts";
import type { UnexpectedWords } from "#ui/toldFailure.ts";

// What stands behind the one corner of a page: the commands that its components send, and the notices that tell how they went.
export function noticeServices<R>(
	words: UnexpectedWords,
	serve: Effect.Effect<Serve, never, R>,
): Layer.Layer<Notices | PressNotice | SendCommand | Toaster, never, AtomRegistry.AtomRegistry | R> {
	return Layer.mergeAll(SendCommand.for(words, serve), PressNotice.layer, failedRefreshes).pipe(
		Layer.provideMerge(Notices.layer),
		Layer.provideMerge(Toaster.layer),
	);
}
