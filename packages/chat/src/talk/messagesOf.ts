import { Option, Schema } from "effect";
import type { AgUiSchema } from "effect/ai";
import type { CallPart, Part, Talk } from "#talk/Talk.ts";

type Message = AgUiSchema.Message;

const isJson = Schema.decodeUnknownOption(Schema.fromJsonString(Schema.Record(Schema.String, Schema.Unknown)));
const UNANSWERED = { Lost: "This did not finish.", Stopped: "The person stopped this." };

function toolMessage({ id, step }: CallPart, key: string): Message {
	const message = { id: key, role: "tool", toolCallId: id } as const;
	const failure = { metadata: { "effect/ai": { isFailure: true } } };
	if (step._tag === "Answered") {
		return { ...message, content: step.content, ...(step.failed && failure) };
	}
	return { ...message, content: step._tag === "Stopped" ? UNANSWERED.Stopped : UNANSWERED.Lost, ...failure };
}

// One round is one message with its calls, and their answers right behind it. A model refuses a call without an answer, one whose question is no JSON,
// and a conversation that goes on after its own last word.
function messagesIn(answer: string, parts: readonly Part[]): readonly Message[] {
	const messages: Message[] = [];
	let calls: CallPart[] = [];
	let text = "";
	function close() {
		if (text !== "" || calls.length > 0) {
			const id = `${answer}-${messages.length}`;
			const toolCalls = calls.map(({ asked, id: callId, name }) => ({
				function: { arguments: Option.isSome(isJson(asked)) ? asked : "{}", name },
				id: callId,
				type: "function" as const,
			}));
			messages.push({ content: text, id, role: "assistant", ...(calls.length > 0 && { toolCalls }) });
			messages.push(...calls.map((each, place) => toolMessage(each, `${id}-${place}`)));
		}
		calls = [];
		text = "";
	}
	for (const [place, part] of parts.entries()) {
		if (part.round !== parts[place - 1]?.round) {
			close();
		}
		if (part._tag === "Text") {
			text += text === "" || part.text === "" ? part.text : `\n\n${part.text}`;
		} else if (part._tag === "Call") {
			calls.push(part);
		}
	}
	close();
	return messages;
}

// The conversation as the protocol has it, for the agent's next answer.
export function messagesOf({ turns }: Talk): readonly Message[] {
	return turns.flatMap((turn): readonly Message[] =>
		turn._tag === "Mine" ? [{ content: turn.text, id: turn.id, role: "user" }] : messagesIn(turn.id, turn.parts),
	);
}
