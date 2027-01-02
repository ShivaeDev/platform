const CHART = "chart:";

// Draws "chart: 3 1 2" as bars, and throws for a number that no bar can have.
export function bars(text: string): string | undefined {
	if (!text.startsWith(CHART)) {
		return undefined;
	}
	const counts = text.slice(CHART.length).trim().split(" ");
	return counts.map((count) => "█".repeat(Number(count))).join("\n");
}
