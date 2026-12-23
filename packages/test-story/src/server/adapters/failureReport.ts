import { relative } from "node:path";
import process from "node:process";
import * as CommandLine from "effect/process/CommandLine";
import * as Result from "effect/Result";
import { locate } from "#server/adapters/callSite.ts";
import { engineSnapshot } from "#server/adapters/engineSnapshot.ts";
import type { Narration, Subject } from "#server/narration.ts";
import { describeValue } from "#server/render.ts";
import { explained, WIDTH, wrap } from "#server/wrap.ts";

export interface FailedTest {
	readonly file: string;
	readonly name: string;
	readonly stack: string | undefined;
}

export function creationReport(name: string, test: FailedTest): string {
	return `${explained(
		`the ${name} story kit failed during create`,
		`create builds the engine before traits and the story run. Fix the create hook in the ${name} story kit or the resources it needs. If window is not defined, name the test file *.dom.spec.ts.`,
	)}\n\n${rerun(test)}`;
}

export function failureReport<TEngine>(narration: Narration, subject: Subject<TEngine>, test: FailedTest): string {
	try {
		return [...guide(subject.name), "", ...storyRows(narration, test), "", ...engineSnapshot(subject, test), "", rerun(test)].join("\n");
	} catch (error) {
		return `test-story could not print the story of this ${subject.name}: ${describeValue(error)}`;
	}
}

function guide(name: string): string[] {
	return [
		"╭─ test-story: how to read the story below",
		...wrap(
			`"given" lines are the test's traits, the other lines were told by verbs and engine steps as they ran, and ✗ marks where the test stopped. The traits, verbs and steps live in the ${name} story kit that this test imports.`,
			{ first: "│ ", rest: "│ " },
		),
		"╰─",
	];
}

function storyRows(narration: Narration, test: FailedTest): string[] {
	const rows = narration.lines.map(
		(line, index) => `${narration.refused?.index === index ? "✗" : " "} ${index < narration.given ? "given" : "     "}  ${line}`,
	);
	if (narration.refused !== undefined) {
		const where = locate(narration.sites[narration.refused.index], test.file);
		rows.splice(narration.refused.index + 1, 0, ...(where === undefined ? [] : [`         refused at ${where}`]));
		return rows;
	}
	const where = locate(test.stack, test.file) ?? locate(narration.at, test.file);
	return [
		...rows,
		`✗        the test failed ${rows.length === 0 ? "before the story told a line" : "after the line above"}`,
		...(where === undefined ? [] : [`         at ${where}`]),
	];
}

function shellWord(word: string): string {
	return Result.getOrThrow(CommandLine.quote(word));
}

function rerun(test: FailedTest): string {
	const run = `Rerun: vitest run ${shellWord(relative(process.cwd(), test.file))}`;
	const filter = `-t ${shellWord(test.name.replaceAll(/[$()*+.?[\\\]^{|}]/gu, "\\$&"))}`;
	return run.length + 1 + filter.length > WIDTH ? `${run} \\\n  ${filter}` : `${run} ${filter}`;
}
