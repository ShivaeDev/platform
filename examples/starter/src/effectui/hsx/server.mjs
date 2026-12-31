// @ts-nocheck
import { transform } from "./transform.mjs";

let waiting = Buffer.alloc(0);
const answers = {
	closeProject: () => null,
	initialize: () => ({ diagnosticSource: "hsx", positionEncoding: "utf-16" }),
	openProject: () => ({}),
	transform: ({ content }) => {
		const { errors, segments, text } = transform(content);
		return {
			diagnostics: errors.map((error) => ({ code: 1, length: 1, messageText: error.message, start: error.labels?.[0]?.start ?? 0 })),
			extension: ".ts",
			mappings: segments,
			text,
		};
	},
};
process.stdin.on("data", (chunk) => {
	waiting = Buffer.concat([waiting, chunk]);
	for (;;) {
		const head = waiting.indexOf("\r\n\r\n");
		const length = Number(/Content-Length: (\d+)/i.exec(waiting.subarray(0, Math.max(head, 0)).toString())?.[1]);
		if (head < 0 || waiting.length < head + 4 + length) {
			return;
		}
		const { id, method, params } = JSON.parse(waiting.subarray(head + 4, head + 4 + length).toString());
		waiting = waiting.subarray(head + 4 + length);
		if (id !== undefined) {
			const body = JSON.stringify({ id, jsonrpc: "2.0", result: answers[method]?.(params) ?? null });
			process.stdout.write(`Content-Length: ${Buffer.byteLength(body)}\r\n\r\n${body}`);
		}
	}
});
