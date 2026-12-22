import { registerHooks } from "node:module";
import process from "node:process";

const rows = [];
const started = new WeakMap();
const KEPT = 16;
const SECOND = 1000;

globalThis.probeStart = (span) => started.set(span, performance.now());
globalThis.probeEnd = (span) => {
	const from = started.get(span);
	if (from !== undefined) {
		started.delete(span);
		rows.push({ from, name: span.name, to: performance.now() });
	}
};

function edit(loaded, url, pairs) {
	let source = String(loaded.source);
	for (const [before, after] of pairs) {
		if (!source.includes(before)) {
			throw new Error(`probe: ${url} lacks ${before}`);
		}
		source = source.replace(before, after);
	}
	return { ...loaded, source };
}

const TRACER = [
	["this.sampled = options.sampled;", "this.sampled = options.sampled; globalThis.probeStart(this);"],
	["end(endTime, exit) {", "end(endTime, exit) { globalThis.probeEnd(this);"],
];
const RUN_RULE = [
	[
		"Effect.suspend(() => rule.check(inputs))",
		'Effect.withSpan(Effect.suspend(() => rule.check(inputs)), "rule " + rule.id + (rule.half ? " (deep half)" : ""))',
	],
];
const PACKAGES = [
	["return Effect.sync(() => ({", "return Effect.withSpan(Effect.sync(() => ({"],
	["})).pipe(Effect.catchDefect", '})), "check " + id).pipe(Effect.catchDefect'],
	[
		"const read = programFiles(compiled, root, wanted);",
		'const read = yield* Effect.withSpan(Effect.sync(() => programFiles(compiled, root, wanted)), "names");',
	],
];

registerHooks({
	load(url, context, next) {
		const loaded = next(url, context);
		if (url.endsWith("/effect/dist/Tracer.js")) {
			return edit(loaded, url, TRACER);
		}
		if (url.endsWith("/engine/runRule.ts")) {
			return edit(loaded, url, RUN_RULE);
		}
		return url.endsWith("/rules/packageFindings.ts") ? edit(loaded, url, PACKAGES) : loaded;
	},
});

process.on("exit", () => {
	const kept = rows.filter(({ name }) => ["rule ", "check ", "names"].some((start) => name.startsWith(start)));
	const totals = Object.entries(Object.groupBy(kept, ({ name }) => name)).map(([name, spans]) => ({
		from: Math.min(...spans.map(({ from }) => from)),
		name,
		sum: spans.reduce((sum, { from, to }) => sum + to - from, 0),
		to: Math.max(...spans.map(({ to }) => to)),
	}));
	for (const { from, name, sum, to } of totals.toSorted((left, right) => right.sum - left.sum).slice(0, KEPT)) {
		const [seconds, begin, end] = [sum, from, to].map((time) => (time / SECOND).toFixed(1));
		process.stderr.write(`PROBE ${name}: ${seconds} s, from ${begin} to ${end}\n`);
	}
});
