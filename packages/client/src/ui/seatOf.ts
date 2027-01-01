import type { Visitor } from "#ui/decide.ts";

// How many people have left this page. Whoever comes after one of them starts with nothing of theirs.
interface Left {
	readonly left: number;
	readonly who: string | null;
}

export type Seated = Visitor & { readonly seat: Left };

export const NOBODY_YET: Left = { left: 0, who: null };

export function seatOf(now: Visitor, { left, who }: Left): Left {
	// Somebody whom only the device remembers counts too: until the server answers, the page shows them what is theirs and sends as them.
	if (now._tag === "Unknown") {
		return { left, who };
	}
	const next = now._tag === "SignedIn" ? now.session.user.id : null;
	return { left: who === null || who === next ? left : left + 1, who: next };
}
