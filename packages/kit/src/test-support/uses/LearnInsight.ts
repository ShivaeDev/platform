// Meander, game/components/InsightSpendConfirm.tsx. A question before something is spent, which cannot always be said yes to.
import type { Html } from "effect/ui/html";
import { Button } from "#Button.ts";

interface Insight<M> {
	readonly cost: number;
	readonly insight: number;
	readonly label: string;
	readonly onLearn: M;
}

export function LearnInsight<M>(h: Html.H<M>, { cost, insight, label, onLearn }: Insight<M>) {
	return Button(h, label, {
		asks: {
			cancel: "Not now",
			confirm: "Learn",
			description: `Spends ${Math.min(cost, insight)} of ${insight} Insight.`,
			destructive: false,
			title: `Learn ${label}?`,
		},
		disabled: insight <= 0 && `${cost} Insight to finish.`,
		size: "sm",
		variant: "secondary",
	}).on("click", onLearn);
}
