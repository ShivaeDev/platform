import { Effect, Option, Schema } from "effect";
import type { ProtocolFailure } from "@shivaedev/agent/failures.ts";
import { opencodeFailure } from "#failure.ts";

// OpenCode sends each event as one data line, and the largest carry one whole part: a tool part with its full
// input (a written file's content) or a file part with an attachment as a base64 data URL. Provider attachment
// limits keep those to a few MiB, so 16 MiB admits every real frame and stops a line that never ends.
const LINE_LIMIT_MIB = 16;
const LINE_LIMIT = LINE_LIMIT_MIB * 1024 * 1024;
const decodeFrame = Schema.decodeUnknownOption(Schema.fromJsonString(Schema.Unknown));
function dataFrames(lines: readonly string[], onMalformed: (line: string) => void): unknown[] {
	const frames: unknown[] = [];
	for (const line of lines) {
		if (!line.startsWith("data:")) {
			continue;
		}
		const frame = decodeFrame(line.slice(5));
		if (Option.isSome(frame)) {
			frames.push(frame.value);
		} else {
			onMalformed(line);
		}
	}
	return frames;
}
interface SseBuffer {
	readonly take: (chunk: string) => Effect.Effect<unknown[], ProtocolFailure>;
}
export function openSseBuffer(onMalformed: (line: string) => void): SseBuffer {
	let pending = "";
	const oversized = Effect.fail(opencodeFailure(`OpenCode sent an event line longer than ${LINE_LIMIT_MIB} MiB`));
	return {
		// Only the new chunk is searched for a line end, so a long line costs linear time while it accumulates.
		take: (chunk) =>
			Effect.suspend(() => {
				const boundary = chunk.lastIndexOf("\n");
				if (boundary === -1) {
					pending += chunk;
					return pending.length > LINE_LIMIT ? oversized : Effect.succeed([]);
				}
				const lines = `${pending}${chunk.slice(0, boundary)}`.split("\n");
				pending = chunk.slice(boundary + 1);
				return pending.length > LINE_LIMIT || lines.some((line) => line.length > LINE_LIMIT)
					? oversized
					: Effect.succeed(dataFrames(lines, onMalformed));
			}),
	};
}
