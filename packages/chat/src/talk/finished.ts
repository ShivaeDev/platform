import { answerOf, closed, isCall, withAnswer } from "#talk/parts.ts";
import type { CallPart, Part, Talk } from "#talk/Talk.ts";

interface Round {
	readonly page: ReadonlySet<string>;
	readonly round: number;
	readonly run: string;
}

function hasSaid(part: Part) {
	return isCall(part) || (part._tag === "Text" && part.text.trim() !== "");
}

function begun(part: CallPart, isOwed: boolean): Part {
	if (part.step._tag !== "Asked") {
		return part;
	}
	return { ...part, step: isOwed ? { _tag: "Running", progress: undefined } : { _tag: "Lost" } };
}

// The model has said what it says for now. If it asked for tools of the page, they run and it goes on after them.
export function finished(talk: Talk, { page, round, run }: Round): Talk {
	function isOwed(part: Part) {
		return isCall(part) && part.round === round && page.has(part.name) && (part.step._tag === "Asked" || part.step._tag === "Stopped");
	}
	const parts = answerOf(talk);
	if (parts.some(isOwed)) {
		const kept = parts.filter((part) => !isCall(part) || part.step._tag !== "Writing");
		return {
			...withAnswer(
				talk,
				kept.map((part) => (isCall(part) ? begun(part, isOwed(part)) : part)),
			),
			now: { _tag: "Using", round, run },
		};
	}
	const said = closed(talk, { _tag: "Lost" });
	return { ...said, now: answerOf(said).some(hasSaid) ? { _tag: "Quiet" } : { _tag: "Failed", why: "There was no answer. Try again." } };
}
