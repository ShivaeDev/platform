import { Effect, Schema } from "effect";
import { FlakyTests } from "#flakyTests.ts";
import { type App, ATTEMPTS, listFiles, RAN, readFile, SUMMARY } from "#test/app.ts";

const TESTCASE = /<testcase (?<attributes>[^>]*)>(?<body>[\s\S]*?)<\/testcase>/gu;
const ATTRIBUTE = /(?<key>\w+)="(?<value>[^"]*)"/gu;
const MESSAGE = /<(?:failure|error) message="(?<message>[^"]*)"/gu;
const COVERED_FUNCTION = /^FNDA:[1-9]\d*,(?<name>\w+)$/gmu;
const ENTITIES: Readonly<Record<string, string>> = { "&amp;": "&", "&apos;": "'", "&gt;": ">", "&lt;": "<", "&quot;": '"' };

const decodeFlaky = Schema.decodeUnknownSync(Schema.fromJsonString(FlakyTests));
const decodeEnvironment = Schema.decodeUnknownSync(Schema.fromJsonString(Schema.Record(Schema.String, Schema.String)));

function unescapeXml(value = ""): string {
	return value.replace(/&\w+;/gu, (entity) => ENTITIES[entity] ?? entity);
}

function sorted(values: Iterable<string>): string[] {
	return [...values].toSorted((left, right) => left.localeCompare(right, "en"));
}

function lines(contents: string | undefined): string[] {
	return (contents ?? "").split("\n").filter((line) => line !== "");
}

function testcases(xml: string) {
	return [...xml.matchAll(TESTCASE)].map((match) => {
		const { attributes = "", body = "" } = match.groups ?? {};
		const { classname, file, name, time } = Object.fromEntries(
			[...attributes.matchAll(ATTRIBUTE)].map(({ groups }) => [groups?.key ?? "", unescapeXml(groups?.value)]),
		);
		const messages = [...body.matchAll(MESSAGE)].map(({ groups }) => unescapeXml(groups?.message));
		const passed = body.includes("<skipped/>") ? "skipped" : "passed";
		return { classname, file, name, result: messages.length > 0 ? messages.join("; ") : passed, seconds: Number(time) };
	});
}

export function readouts(app: App) {
	function junit() {
		return testcases(readFile(app, "test-results/tests.junit.xml") ?? "");
	}
	function flaky() {
		const contents = readFile(app, "test-results/flaky-tests.json");
		return contents === undefined ? undefined : decodeFlaky(contents);
	}
	return {
		coveredFunctions: () =>
			Effect.sync(() => sorted([...(readFile(app, "coverage/lcov.info") ?? "").matchAll(COVERED_FUNCTION)].map(({ groups }) => groups?.name ?? ""))),
		environmentSeen: () => Effect.sync(() => lines(readFile(app, ATTEMPTS)).map((line) => decodeEnvironment(line))),
		exitCode: () => Effect.sync(() => app.runs.at(-1)?.exitCode),
		flakyTests: () => Effect.sync(() => flaky() ?? "not written"),
		jobSummary: () => Effect.sync(() => sorted(lines(readFile(app, SUMMARY)))),
		junitResults: () => Effect.sync(() => sorted(junit().map(({ classname, name, result }) => `${classname} ${name}: ${result}`))),
		printed: (text: RegExp) => Effect.sync(() => [...((app.runs.at(-1)?.output ?? "").match(text) ?? [])]),
		reports: () => Effect.sync(() => sorted(listFiles(app).filter((path) => /^(?:coverage|test-results)\/[^/]+\.\w+$/u.test(path)))),
		testsRun: () =>
			Effect.sync(() => {
				const attempts = lines(readFile(app, ATTEMPTS)).map((): string[] => []);
				for (const line of lines(readFile(app, RAN))) {
					const [attempt, project, name = ""] = line.split("\t");
					attempts[Number(attempt) - 1]?.push(project === "" ? name : `|${project}| ${name}`);
				}
				return attempts.map((names) => sorted(names));
			}),
		timeMissingFromJunit: () =>
			Effect.sync(() =>
				(flaky() ?? []).map(({ classname, durations, file, name }) => {
					const reported = junit().find((test) => test.classname === classname && test.file === file && test.name === name)?.seconds ?? 0;
					return Math.abs(Math.round(durations.reduce((sum, duration) => sum + duration, 0) - reported * 1000));
				}),
			),
	};
}
