import type { Visitor } from "#ui/decide.ts";

// How many people have left this page. Whoever comes after one of them starts with nothing of theirs.
interface Left {
	readonly left: number;
	readonly who: string | null;
}

export type Seated = Visitor & { readonly seat: Left };

export const NOBODY_YET: Left = { left: 0, who: null };

export function seatOf(now: Visitor, { left, who }: Left): Left {
	// Only what the server said counts: what it answers on a page belongs to them, whoever the device remembers.
	if (now._tag === "Unknown" || (now._tag === "SignedIn" && now.checking)) {
		return { left, who };
	}
	const next = now._tag === "SignedIn" ? now.session.user.id : null;
	return { left: who === null || who === next ? left : left + 1, who: next };
}
