const FRAMES = 50;

// Retaining the Error also retains V8's stack frames and their closed-over values.
export function callSite(): string | undefined {
	const limit = Error.stackTraceLimit;
	Error.stackTraceLimit = FRAMES;
	const site = new Error("call site");
	Error.stackTraceLimit = limit;
	return site.stack;
}

// Vitest puts a query behind the path of a file that Node loads.
export function stackLines(stack: string): string[] {
	return stack.replace(/\?[^\s:]+(?=:\d+:\d+)/gu, "").split("\n");
}

export function locate(stack: string | undefined, testFile: string): string | undefined {
	return stackLines(stack ?? "").find((line) => line.includes(`${testFile}:`));
}
