import type { Drawn, Known } from "#naming/Known.ts";

export interface Beside {
	readonly after: Known | undefined;
	readonly before: Known | undefined;
}

function standsBeside(known: Known | undefined, now: Known | undefined, crowded: boolean) {
	return known === now && !(crowded && now === undefined) ? 1 : 0;
}

interface Evidence {
	readonly isNamed: boolean;
	readonly isSameRecord: boolean;
	readonly kind: string;
	readonly reads: number;
	readonly stands: number;
}

function certainty({ isNamed, isSameRecord, kind, reads, stands }: Evidence) {
	const sure = reads + stands;
	if (!isSameRecord) {
		return reads > 0 && stands === 2 ? sure : 0;
	}
	if (isNamed) {
		return sure > 0 ? sure + 4 : 0;
	}
	// The page says whether it is open, so there is nothing to get wrong.
	if (kind === "shown") {
		return sure + 1;
	}
	return reads > 0 || stands === 2 ? sure : 0;
}

// How sure it is that a control is the one that stood there before, now that something about it changed. A wrong guess is harmless: what runs
// and what a question asks was kept as it was pressed. For what opens, a wrong guess would show other contents, so its place is no proof there.
export function likeness(known: Known, { crowded, traits }: Drawn, { after, before }: Beside) {
	const was = known.traits;
	const isSameRecord = was.about === traits.about;
	const reads = (was.words === traits.words ? 2 : 0) + (was.said === traits.said && traits.said !== "" ? 2 : 0);
	const stands = standsBeside(known.after, after, crowded) + standsBeside(known.before, before, crowded);
	const isLost = crowded && stands === 0;
	if (isLost || (traits.kind === "panel" && (crowded || !isSameRecord || (traits.about === "" && reads === 0)))) {
		return 0;
	}
	return certainty({ isNamed: traits.about !== "", isSameRecord, kind: traits.kind, reads, stands });
}
