// Meander, the game's ErrorReportPanel.tsx, and Tally's list of what failed: a text to copy, and more to read for who wants it.
import type { Html } from "effect/ui/html";
import { CopyButton } from "#CopyButton.ts";
import { Details } from "#Details.ts";
import { List } from "#List.ts";

interface Report {
	readonly stack: string;
	readonly steps: readonly string[];
	readonly title: string;
}

export function ErrorReport<M>(h: Html.H<M>, { stack, steps, title }: Report) {
	return List(h, title).children(
		Details(h, "What happened before", { hint: `${steps.length} steps` }).children(steps.map((step) => h.p(step))),
		Details(h, "Stack").children(h.pre(stack), CopyButton(h, "Copy stack", { size: "sm", text: stack, variant: "outline" })),
	);
}
