const CHART = "chart:";

// Draws "chart: 3 1 2" as bars, and throws for a number that no bar can have.
export function Chart({ text }: { readonly text: string }) {
	if (!text.startsWith(CHART)) {
		return null;
	}
	const bars = text.slice(CHART.length).trim().split(" ");
	return <figure aria-label="Chart">{bars.map((bar) => "█".repeat(Number(bar))).join("\n")}</figure>;
}
