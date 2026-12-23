import { globSync, readFileSync } from "node:fs";
import { join } from "node:path";

const RECORDED_FILE = /<testsuite [^>]* time="(?<seconds>[^"]*)">\s*<testcase classname="(?<name>[^"]*)"/gu;

// A package that starts or stops sharing its projects keeps its recorded seconds, because only the part before the colon changes.
function kindAndPath(name: string) {
	return name.replace(/^\|[^|]*:/u, "|");
}

export function recordedSeconds(root: string) {
	const reports = globSync(".ci/test-balancing/*/tests.junit.xml", { cwd: root }).map((path) => readFileSync(join(root, path), "utf8"));
	const recorded = new Map(
		reports.flatMap((report) => [...report.matchAll(RECORDED_FILE)]).map(({ groups }) => [kindAndPath(groups?.name ?? ""), Number(groups?.seconds)]),
	);
	return (name: string) => recorded.get(kindAndPath(name)) ?? 1;
}
