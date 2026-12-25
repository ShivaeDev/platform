// A Schema error writes the path to a wrong field like a frame, but without a line number.
const FRAME = /^\s+at (?<frame>.+:\d+:\d+\)?)$/u;
const FOREIGN = /node_modules|node:/u;

// The server writes the innermost cause first, each error with its stack below it.
export function readReason(reason: string) {
	const lines = reason.split("\n");
	const firstFrame = lines.findIndex((line) => FRAME.test(line));
	const frames = lines.flatMap((line) => FRAME.exec(line)?.groups?.frame ?? []).filter((frame) => !FOREIGN.test(frame));
	return { cause: lines.slice(0, firstFrame === -1 ? lines.length : firstFrame).join("\n"), frames: [...new Set(frames)] };
}
