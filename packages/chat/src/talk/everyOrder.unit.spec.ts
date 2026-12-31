import type { AgUiSchema } from "effect/ai";
import { expect, it } from "vitest";
import { heard } from "#talk/heard.ts";
import { messagesOf } from "#talk/messagesOf.ts";
import { answerOf, isCall, isOpen } from "#talk/parts.ts";
import { answered, asked, failed, progressed, resumed, retried, stopped, stoppedCall } from "#talk/steps.ts";
import { newTalk, type Talk } from "#talk/Talk.ts";

const DEPTH = 8;
const PAGE = new Set(["walk"]);

function hears(event: AgUiSchema.Event) {
	return (talk: Talk) => heard(talk, event, PAGE);
}

// `walk` runs on the page and `read` on the server.
const STEPS: Readonly<Record<string, (talk: Talk) => Talk>> = {
	answered: (talk) => (talk.now._tag === "Using" ? answered(talk, "c", "2", false) : talk),
	asked: (talk) => asked(talk, { id: "me", run: "r", text: "q" }),
	cut: (talk) => failed(talk, "cut"),
	error: hears({ message: "away", type: "RUN_ERROR" }),
	finished: hears({ runId: "r", threadId: "t", type: "RUN_FINISHED" }),
	progressed: (talk) => (talk.now._tag === "Using" ? progressed(talk, "c", 1) : talk),
	read: hears({ toolCallId: "d", toolCallName: "read", type: "TOOL_CALL_START" }),
	readEnds: hears({ toolCallId: "d", type: "TOOL_CALL_END" }),
	readFound: hears({ content: "1", messageId: "m", toolCallId: "d", type: "TOOL_CALL_RESULT" }),
	resumed: (talk) => (callsOf(talk).some(({ step }) => step._tag === "Running") ? talk : resumed(talk)),
	retried: (talk) => retried(talk, "r"),
	stopped,
	stoppedCall: (talk) => stoppedCall(talk, "c"),
	text: hears({ messageId: "0", role: "assistant", type: "TEXT_MESSAGE_START" }),
	textGoesOn: hears({ delta: "x", messageId: "0", type: "TEXT_MESSAGE_CONTENT" }),
	walk: hears({ toolCallId: "c", toolCallName: "walk", type: "TOOL_CALL_START" }),
	walkEnds: hears({ toolCallId: "c", type: "TOOL_CALL_END" }),
	walkGoesOn: hears({ delta: "{", toolCallId: "c", type: "TOOL_CALL_ARGS" }),
};

function callsOf(talk: Talk) {
	return answerOf(talk).filter(isCall);
}

function answersIn(talk: Talk) {
	return callsOf(talk).filter(({ step }) => step._tag === "Answered").length;
}

// A model takes a conversation in which each call asks with JSON and has its one answer right behind it, and that does not end with its own words.
function refusedBy(talk: Talk) {
	const messages = messagesOf(talk);
	return messages.filter((message, place) => {
		if (message.role !== "assistant") {
			return false;
		}
		const calls = message.toolCalls ?? [];
		const isAnswered = calls.every(({ id }, at) => {
			const answer = messages[place + 1 + at];
			return answer?.role === "tool" && answer.toolCallId === id;
		});
		const isJson = calls.every(({ function: { arguments: asks } }) => typeof JSON.parse(asks) === "object");
		return !(isAnswered && isJson) || (calls.length === 0 && message.content === "");
	});
}

function faultsOf(before: Talk, after: Talk, step: string) {
	const isAnswering = after.now._tag === "Answering";
	const begins = isAnswering && before.now._tag !== "Answering";
	const open = callsOf(after).filter(isOpen);
	return [
		!isAnswering && refusedBy(after).length > 0 && "a model refuses it",
		!isAnswering && open.some((call) => after.now._tag !== "Using" || call.step._tag !== "Running") && "a call stays open",
		begins && messagesOf(after).at(-1)?.role === "assistant" && "it ends with the words of the model",
		step === "retried" && answersIn(before) !== answersIn(after) && "a tool would run again",
	].filter((fault) => fault !== false);
}

it("whatever the agent says and the person presses, in every order, the conversation is one that a model takes", () => {
	const known = new Set([JSON.stringify(newTalk)]);
	const faults: string[] = [];
	let last: readonly Talk[] = [newTalk];
	for (let depth = 0; depth < DEPTH; depth += 1) {
		const next: Talk[] = [];
		for (const before of last) {
			for (const [name, step] of Object.entries(STEPS)) {
				const after = step(before);
				const words = JSON.stringify(after);
				faults.push(...faultsOf(before, after, name).map((fault) => `${name}: ${fault}, ${words}`));
				if (!known.has(words)) {
					known.add(words);
					next.push(after);
				}
			}
		}
		last = next;
	}
	expect(faults.slice(0, 3)).toStrictEqual([]);
	expect(last.some(({ now }) => now._tag === "Using")).toBe(true);
});
