import type { ToolsOf } from "#inBrowser.ts";
import type { Said, SaidPart } from "#Said.ts";
import { callOf } from "#talk/callOf.ts";
import { isCall } from "#talk/parts.ts";
import type { Part, Talk, Turn } from "#talk/Talk.ts";

function once<Key extends object, A>(make: (key: Key) => A) {
	const known = new WeakMap<Key, A>();
	return (key: Key): A => {
		const made = known.get(key) ?? make(key);
		known.set(key, made);
		return made;
	};
}

// What a person sees of the conversation. A turn and a call are read once for as long as they stay the same, because a word arrives many times a
// second, and Effect compares what it gets field by field where it is not the same object.
export function reader(tools: ToolsOf) {
	const partOf = once((part: Part): SaidPart => {
		if (isCall(part)) {
			return { _tag: "Call", call: callOf(Object.hasOwn(tools, part.name) ? tools[part.name] : undefined, part) };
		}
		return { _tag: part._tag, text: part.text };
	});
	const saidIn = once((turn: Turn): readonly Said[] => {
		if (turn._tag === "Mine") {
			return [{ id: turn.id, mine: true, parts: [{ _tag: "Text", text: turn.text }] }];
		}
		const parts = turn.parts.filter((each) => isCall(each) || each.text !== "").map(partOf);
		return parts.length === 0 ? [] : [{ id: turn.id, mine: false, parts }];
	});
	return ({ turns }: Talk): readonly Said[] => turns.flatMap(saidIn);
}
