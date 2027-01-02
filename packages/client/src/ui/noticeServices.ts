import { Effect, Layer, Queue, Stream } from "effect";
import type * as AtomRegistry from "effect/reactivity/AtomRegistry";
import { Toaster, type ToastRequest } from "effect/ui/kit";
import { focusStays } from "#adapters/focusStays.ts";
import { failedRefreshes } from "#ui/failedRefreshes.ts";
import type { GoTo } from "#ui/GoTo.ts";
import type { Serve } from "#ui/makeSend.ts";
import { Notices } from "#ui/Notices.ts";
import { PressNotice } from "#ui/noticeCorner.ts";
import { SendCommand } from "#ui/SendCommand.ts";
import type { UnexpectedWords } from "#ui/toldFailure.ts";
import { WaitBeforeRead } from "#ui/WaitBeforeRead.ts";
import { WaitBeforeShown } from "#ui/WaitBeforeShown.ts";

// The build draws pages as well, and has no document.
const keepsFocus = Layer.effectDiscard(
	Effect.suspend(() => (typeof document === "undefined" ? Effect.void : Effect.acquireRelease(Effect.sync(focusStays), (stop) => Effect.sync(stop)))),
);

// Effect's own keeps the newest 16 requests, and the answers that come at once after a tunnel are more: the one that was refused would be lost.
const everyNotice = Layer.effect(
	Toaster,
	Effect.map(Queue.unbounded<ToastRequest>(), (queue) => {
		function post(request: ToastRequest) {
			return Effect.asVoid(Queue.offer(queue, request));
		}
		return Toaster.of({
			add: (toast) => post({ _tag: "RequestedAdd", toast }),
			close: (id) => post({ _tag: "RequestedClose", id }),
			requests: Stream.fromQueue(queue),
			update: (changes) => post({ ...changes, _tag: "RequestedUpdate" }),
		});
	}),
);

export function noticeServices<R>(
	words: UnexpectedWords,
	serve: Effect.Effect<Serve, never, R>,
): Layer.Layer<Notices | PressNotice | SendCommand | Toaster | WaitBeforeRead | WaitBeforeShown, never, AtomRegistry.AtomRegistry | GoTo | R> {
	return Layer.mergeAll(
		SendCommand.for(words, serve),
		PressNotice.layer,
		WaitBeforeRead.layer,
		WaitBeforeShown.layer,
		failedRefreshes,
		keepsFocus,
	).pipe(Layer.provideMerge(Notices.layer), Layer.provideMerge(everyNotice));
}
