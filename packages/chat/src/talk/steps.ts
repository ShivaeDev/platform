import { answerOf, closed, isBusy, isCall, moved, withAnswer } from "#talk/parts.ts";
import type { Talk } from "#talk/Talk.ts";

// What a person, a tool of the page and a lost connection change in a conversation, each from one state to the next. Nothing here runs anything.

export function asked(talk: Talk, { id, run, text }: { readonly id: string; readonly run: string; readonly text: string }): Talk {
	if (isBusy(talk)) {
		return talk;
	}
	const threadId = talk.turns.length === 0 ? run : talk.threadId;
	return { ...talk, now: { _tag: "Answering", round: 0, run }, threadId, turns: [...talk.turns, { _tag: "Mine", id, text }] };
}

// What a tool has answered stays, because it may have changed something. Only what the agent said after it goes.
export function retried(talk: Talk, run: string): Talk {
	if (talk.now._tag !== "Failed") {
		return talk;
	}
	const parts = answerOf(talk);
	const last = parts.findLastIndex((part) => isCall(part) && part.step._tag !== "Lost");
	const kept = parts.slice(0, last + 1).filter((part) => !isCall(part) || part.step._tag !== "Lost");
	return withAnswer({ ...talk, now: { _tag: "Answering", round: (kept.at(-1)?.round ?? -1) + 1, run } }, kept);
}

export function stopped(talk: Talk): Talk {
	return isBusy(talk) ? { ...closed(talk, { _tag: "Stopped" }), now: { _tag: "Stopped" } } : talk;
}

export function stoppedCall(talk: Talk, id: string): Talk {
	return isBusy(talk) ? moved(talk, id, { _tag: "Stopped" }) : talk;
}

export function failed(talk: Talk, why: string): Talk {
	return isBusy(talk) ? { ...closed(talk, { _tag: "Lost" }), now: { _tag: "Failed", why } } : talk;
}

export function progressed(talk: Talk, id: string, progress: unknown): Talk {
	return moved(talk, id, { _tag: "Running", progress });
}

export function answered(talk: Talk, id: string, content: string, isFailure: boolean): Talk {
	return moved(talk, id, { _tag: "Answered", content, failed: isFailure });
}

export function resumed(talk: Talk): Talk {
	return talk.now._tag === "Using" ? { ...talk, now: { ...talk.now, _tag: "Answering", round: talk.now.round + 1 } } : talk;
}
