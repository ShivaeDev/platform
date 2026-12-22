import { use } from "react";

export function DraftSuspender({
	attempts,
	pending,
	suspend,
}: {
	readonly attempts: string[];
	readonly pending: Promise<void>;
	readonly suspend: boolean;
}) {
	if (suspend) {
		attempts.push("suspended");
		use(pending);
	}
	return null;
}
