import { locate } from "#server/callSite.ts";
import { engineSnapshot } from "#server/engineSnapshot.ts";
import { loggedErrors } from "#server/loggedErrors.ts";
import type { Narration, TakenSubject } from "#server/narration.ts";
import { describeValue } from "#server/render.ts";
import { explained } from "#server/wrap.ts";

export interface FailedTest {
	readonly file: string;
	readonly name: string;
	readonly stack: string | undefined;
}

export function creationReport(name: string): string {
	return `${explained(
		`the story did not start, because create in the ${name} story kit failed`,
		"follow the error above. It comes from what create starts, such as the app, or from create itself. If window is not defined, name the test file *.dom.spec.ts.",
	)}${loggedErrors()
		.map((line) => `\n${line}`)
		.join("")}`;
}

export function failureReport(narration: Narration, subject: TakenSubject, test: FailedTest): string {
	try {
		return [...storyRows(narration), ...loggedErrors(), "", ...engineSnapshot(subject, test)].join("\n");
	} catch (error) {
		return `test-story could not print the story of this ${subject.name}: ${describeValue(error)}`;
	}
}

export function failedLine(narration: Narration, test: FailedTest): string | undefined {
	return narration.refused === undefined
		? (locate(test.stack, test.file) ?? narration.at)
		: locate(narration.sites[narration.refused.index], test.file);
}

function storyRows(narration: Narration): string[] {
	const rows = narration.lines.map(
		(line, index) => `${narration.refused?.index === index ? "✗" : " "} ${index < narration.given ? "given" : "     "}  ${line}`,
	);
	if (narration.refused !== undefined) {
		return rows;
	}
	return [...rows, `✗        the test failed ${rows.length === 0 ? "before the story told a line" : "after the line above"}`];
}
