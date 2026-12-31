import type { CallPart, Part, Step, Talk } from "#talk/Talk.ts";

export function isBusy({ now }: Talk) {
	return now._tag === "Answering" || now._tag === "Using";
}

export function isCall(part: Part): part is CallPart {
	return part._tag === "Call";
}

export function isOpen({ step }: CallPart) {
	return step._tag === "Writing" || step._tag === "Asked" || step._tag === "Running";
}

export function answerOf({ turns }: Talk): readonly Part[] {
	const last = turns.at(-1);
	return last?._tag === "Theirs" ? last.parts : [];
}

export function runningIn(talk: Talk) {
	return answerOf(talk)
		.filter(isCall)
		.filter(({ step }) => step._tag === "Running");
}

export function withAnswer(talk: Talk, parts: readonly Part[]): Talk {
	const before = talk.turns.at(-1)?._tag === "Theirs" ? talk.turns.slice(0, -1) : talk.turns;
	return { ...talk, turns: parts.length === 0 ? before : [...before, { _tag: "Theirs", id: `${before.at(-1)?.id}-answer`, parts }] };
}

export function changed<T extends Part>(talk: Talk, is: (part: Part) => part is T, change: (part: T) => Part): Talk {
	const parts = answerOf(talk);
	const place = parts.findLastIndex(is);
	const found = parts[place];
	return found !== undefined && is(found) ? withAnswer(talk, parts.with(place, change(found))) : talk;
}

// The latest one of that id, because a model may count from zero again in every answer.
export function changedCall(talk: Talk, id: string, change: (part: CallPart) => Part): Talk {
	return changed(talk, (part): part is CallPart => isCall(part) && part.id === id, change);
}

export function moved(talk: Talk, id: string, step: Step): Talk {
	return changedCall(talk, id, (part) => (isOpen(part) ? { ...part, step } : part));
}

// A call that nobody finished asking for never happened. One without an answer keeps the reason.
export function closed(talk: Talk, step: Step): Talk {
	const parts = answerOf(talk).filter((part) => !isCall(part) || part.step._tag !== "Writing");
	return withAnswer(
		talk,
		parts.map((part) => (isCall(part) && isOpen(part) ? { ...part, step } : part)),
	);
}
