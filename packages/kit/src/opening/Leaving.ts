import { Effect, Stream } from "effect";
import { Mount } from "effect/ui";
import { focusReturn } from "#adapters/focusReturn.ts";
import { slidesOut } from "#adapters/slidesOut.ts";

export const Leaving = Mount.makeStream("KitLeaving", { beforeCommit: true }, (node: HTMLElement) =>
	Stream.callback<never>(() =>
		Effect.acquireRelease(
			Effect.sync(() => focusReturn.comes(node)),
			() =>
				Effect.sync(() => {
					slidesOut(node);
					focusReturn.goes(node);
				}),
		),
	),
);
