import { useComputer } from "#client/useComputer.ts";

export function Page() {
	if (useComputer()) {
		return <p>The menu stands at the left.</p>;
	}
	return <p>The menu opens with a tap.</p>;
}
