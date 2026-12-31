import type { Html } from "effect/ui/html";
import { AlertDialog } from "effect/ui/kit";
import type { AskedQuestion } from "#holding/Press.ts";
import type { Tell } from "#holding/teller.ts";
import { openMethod } from "#opening/openMethod.ts";
import { questionPanel } from "#opening/questionPanel.ts";

interface Asking {
	readonly asking: boolean;
	readonly failed: string | undefined;
	readonly running: boolean;
	readonly tell: Tell;
}

export function questionOf<M>(h: Html.H<M>, question: AskedQuestion, { asking, failed, running, tell }: Asking) {
	return AlertDialog(h, {
		onEmit: {
			RequestedClose: () => tell({ _tag: "Refused" }),
			RequestedOpen: () => undefined,
			Settled: () => tell({ _tag: "QuestionSettled" }),
		},
		props: { forceRenderBackdrop: true, open: asking, openMethod: openMethod() },
		view: (parts) => questionPanel(h, parts, question, { failed, running, yes: tell({ _tag: "Confirmed" }) }),
	});
}
