import { globSync, readFileSync } from "node:fs";
import { join } from "node:path";

const RECORDED_FILE = /<testsuite [^>]* time="(?<seconds>[^"]*)">\s*<testcase classname="(?<name>[^"]*)"/gu;

export function recordedSeconds(root: string) {
	const reports = globSync(".ci/test-balancing/*/tests.junit.xml", { cwd: root }).map((path) => readFileSync(join(root, path), "utf8"));
	const recorded = new Map(
		reports.flatMap((report) => [...report.matchAll(RECORDED_FILE)]).map(({ groups }) => [groups?.name ?? "", Number(groups?.seconds)]),
	);
	return (name: string) => recorded.get(name) ?? 1;
}
