import type { Html } from "effect/ui/html";
import { type Belt, belt } from "#client/belt.ts";
import { type Counted, numbers } from "#client/numbers.ts";
import type { Heard } from "#client/wallNow.ts";

interface Dock extends Belt, Pick<Counted, "own" | "tookMs"> {
	readonly now: Heard;
	readonly windows: number | undefined;
}

export function dock<M>(h: Html.H<M>, { isNew, notes, now, openedAt, own, tookMs, windows }: Dock) {
	const statements = Math.max(now.shown?.statements ?? 0, now.growing?.statements ?? 0, now.rubs?.statements ?? 0);
	return h.footer
		.class("dock")
		.children(belt(h, { isNew, notes, openedAt }), windows !== undefined && numbers(h, { own, statements, tookMs, windows }));
}
