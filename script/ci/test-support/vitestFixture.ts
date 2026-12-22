import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import * as VitestNode from "vitest/node";
import { TestSequencer } from "#ci/adapters/TestSequencer.ts";

export async function vitestFixture(lastSeconds: Readonly<Record<string, number>>) {
	const root = mkdtempSync(join(tmpdir(), "platform-test-sequencer-"));
	for (const file of ["heavy.test.ts", "shared.test.ts", "small.test.ts", "new.test.ts"]) {
		writeFileSync(join(root, file), "");
	}
	for (const [index, [name, seconds]] of Object.entries(lastSeconds).entries()) {
		const reports = join(root, `.ci/test-balancing/coverage-tests-${index + 1}`);
		mkdirSync(reports, { recursive: true });
		writeFileSync(
			join(reports, "tests.junit.xml"),
			`<testsuites time="99">
    <testsuite name="a.test.ts" tests="1" time="${seconds}">
        <testcase classname="${name}" name="passes" time="0.5">
        </testcase>
    </testsuite>
</testsuites>`,
		);
	}
	const vitest = await VitestNode.createVitest({
		config: false,
		projects: [
			{ root, test: { exclude: ["heavy.test.ts"], include: ["*.test.ts"], maxWorkers: 5, name: "fixture:unit" } },
			{ root, test: { include: ["shared.test.ts"], maxWorkers: 5, name: "fixture:dom" } },
			{ root, test: { include: ["heavy.test.ts"], maxWorkers: 1, name: "fixture:heavy", sequence: { groupOrder: 1 } } },
		],
		root,
	});
	const sequencer = new TestSequencer(vitest);
	return {
		async close() {
			await vitest.close();
			rmSync(root, { force: true, recursive: true });
		},
		async shard(index: number, count: number, reversed: boolean) {
			const files = await vitest.globTestSpecifications();
			vitest.config.shard = { count, index };
			const selected = await sequencer.shard(reversed ? files.reverse() : files);
			return (await sequencer.sort(selected)).map((file) => sequencer.name(file));
		},
	};
}
