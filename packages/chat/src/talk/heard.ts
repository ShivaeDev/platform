import type { AgUiSchema } from "effect/ai";
import { finished } from "#talk/finished.ts";
import { answerOf, changed, changedCall, isCall, moved, withAnswer } from "#talk/parts.ts";
import { failed } from "#talk/steps.ts";
import type { Part, Talk, WordsPart } from "#talk/Talk.ts";

// What an agent says once its tools have answered is a new round. As long as one has not, it is still the same.
function roundAfter(parts: readonly Part[], round: number) {
	const calls = parts.filter(isCall).filter((part) => part.round === round);
	return calls.length > 0 && calls.every(({ step }) => step._tag === "Answered") ? round + 1 : round;
}

function longer(talk: Talk, tag: WordsPart["_tag"], id: string, delta: string): Talk {
	return changed(
		talk,
		(part): part is WordsPart => part._tag === tag && part.id === id,
		(part) => ({ ...part, text: part.text + delta }),
	);
}

function isFailure(metadata: AgUiSchema.Metadata | undefined) {
	const mark = metadata?.["effect/ai"];
	return typeof mark === "object" && mark !== null && "isFailure" in mark && mark.isFailure === true;
}

// What one event of the agent changes. `page` names the tools that run here.
export function heard(talk: Talk, event: AgUiSchema.Event, page: ReadonlySet<string>): Talk {
	if (talk.now._tag !== "Answering") {
		return talk;
	}
	const { round, run } = talk.now;
	const parts = answerOf(talk);
	function begun(made: (round: number) => Part): Talk {
		const next = roundAfter(parts, round);
		return withAnswer({ ...talk, now: { _tag: "Answering", round: next, run } }, [...parts, made(next)]);
	}
	switch (event.type) {
		case "TEXT_MESSAGE_START":
			return begun((at) => ({ _tag: "Text", id: event.messageId, round: at, text: "" }));
		case "REASONING_MESSAGE_START":
			return begun((at) => ({ _tag: "Thought", id: event.messageId, round: at, text: "" }));
		case "TOOL_CALL_START":
			return begun((at) => ({ _tag: "Call", asked: "", id: event.toolCallId, name: event.toolCallName, round: at, step: { _tag: "Writing" } }));
		case "TEXT_MESSAGE_CONTENT":
			return longer(talk, "Text", event.messageId, event.delta);
		case "REASONING_MESSAGE_CONTENT":
			return longer(talk, "Thought", event.messageId, event.delta);
		case "TOOL_CALL_ARGS":
			return changedCall(talk, event.toolCallId, (part) => (part.step._tag === "Writing" ? { ...part, asked: part.asked + event.delta } : part));
		case "TOOL_CALL_END":
			return changedCall(talk, event.toolCallId, (part) => (part.step._tag === "Writing" ? { ...part, step: { _tag: "Asked" } } : part));
		case "TOOL_CALL_RESULT":
			return moved(talk, event.toolCallId, { _tag: "Answered", content: event.content, failed: isFailure(event.metadata) });
		case "RUN_FINISHED":
			return finished({ ...talk, usage: [...talk.usage, ...(event.usage ?? [])] }, { page, round, run });
		case "RUN_ERROR":
			return failed({ ...talk, usage: [...talk.usage, ...(event.usage ?? [])] }, event.message);
		default:
			return talk;
	}
}
