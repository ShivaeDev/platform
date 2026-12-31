import type { Html } from "effect/ui/html";
import { type Belt, belt } from "#client/belt.ts";
import { type Counted, numbers } from "#client/numbers.ts";
import type { Heard } from "#client/wallNow.ts";

interface Dock extends Belt, Pick<Counted, "own" | "tookMs"> {
	readonly now: Heard;
}

export function dock<M>(h: Html.H<M>, { isNew, notes, now, openedAt, own, tookMs }: Dock) {
	const statements = Math.max(0, ...now.answers.map((answer) => answer.statements));
	return h.footer.class("dock").children(belt(h, { isNew, notes, openedAt }), numbers(h, { notes, own, rubs: now.rubs.length, statements, tookMs }));
}
