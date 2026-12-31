import type { Html } from "effect/ui/html";
import { belt } from "#client/belt.ts";
import { type Counted, numbers } from "#client/numbers.ts";
import { type Heard, isNewSince, wallNow } from "#client/wallNow.ts";

// The page draws it again only for new arguments, because it counts every point of the chalk and the wiper moves many times a second.
export function dock<M>(h: Html.H<M>, now: Heard, newest: number | null, openedAt: number, own: Counted["own"], tookMs: number | null) {
	const notes = wallNow(now);
	const isNew = isNewSince(newest);
	const statements = Math.max(0, ...now.answers.map((answer) => answer.statements));
	return h.footer
		.class("dock", own !== undefined && "mine")
		.children(belt(h, { isNew, notes, openedAt }), numbers(h, { notes, own, rubs: now.rubs.length, statements, tookMs }));
}
