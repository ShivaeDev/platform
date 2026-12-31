// Both, the front page: src/modules/tonight/client/front/PlanLine.tsx. "Heat: did you watch it?" goes once it is answered, and the stars stay.
import { identity } from "effect";
import { page } from "@shivaedev/client/ui/page.ts";
import { part } from "@shivaedev/client/ui/part.ts";
import { send } from "@shivaedev/client/ui/send.ts";
import { Button } from "@shivaedev/kit/Button.ts";
import { Dialog } from "@shivaedev/kit/Dialog.ts";
import { api } from "#test/uses/api/api.ts";
import type { Item } from "#test/uses/records.ts";

const PlanLine = part("PlanLine", {
	queries: () => ({ plan: api.tonight.plan.query() }),
	state: { rates: identity<Item | null>(null) },
	view: (h, { plan, rates, set }) =>
		h.div(
			plan !== null && [
				h.p(`${plan.item.title}: did you watch it?`),
				Button(h, "Yes", { onDone: set({ rates: plan.item }), runs: send(api.items.setProgress, { itemId: plan.item.id, state: "done" }) }),
				Button(h, "Not yet", { runs: send(api.tonight.notYet, { decisionId: plan.decisionId }) }),
			],
			rates !== null && Dialog(h, "How was it?", { onClose: set({ rates: null }) }, () => h.p(`Stars for ${rates.title}`)),
		),
});

export const FrontPage = page("/front", { title: "Tonight", view: (h, { title }) => h.main(h.h1(title), PlanLine(h)), who: "signedIn" });
