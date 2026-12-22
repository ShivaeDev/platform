import { globSync, readFileSync } from "node:fs";
import { join, relative } from "node:path";
import { BaseSequencer, type TestSpecification } from "vitest/node";

// Measured on CI runners: however many workers a parallel group has, the runner finishes about 2.6 seconds of recorded test time per second.
const RUNNER_PARALLELISM = 2.6;
// A serial file waits for its own fork to start and import under coverage, about 7 s that its recorded time leaves out.
const SERIAL_START_UP_SECONDS = 7;
const RECORDED_FILE = /<testsuite [^>]* time="(?<seconds>[^"]*)">\s*<testcase classname="(?<name>[^"]*)"/gu;

export class TestSequencer extends BaseSequencer {
	name(file: TestSpecification) {
		return `|${file.project.name}| ${relative(this.ctx.config.root, file.moduleId)}`;
	}

	override shard(files: TestSpecification[]) {
		const { count, index } = this.ctx.config.shard ?? { count: 1, index: 1 };
		const seconds = this.#recordedSeconds();
		const shards = Array.from({ length: count }, (): { files: TestSpecification[]; seconds: number } => ({ files: [], seconds: 0 }));
		const costs = files.map((file) => {
			const recorded = seconds(file);
			const { maxWorkers } = file.project.config;
			return { file, name: this.name(file), seconds: maxWorkers === 1 ? recorded + SERIAL_START_UP_SECONDS : recorded / RUNNER_PARALLELISM };
		});
		for (const cost of costs.sort((a, b) => b.seconds - a.seconds || a.name.localeCompare(b.name, "en"))) {
			const shortest = shards.reduce((a, b) => (a.seconds <= b.seconds ? a : b));
			shortest.files.push(cost.file);
			shortest.seconds += cost.seconds;
		}
		return Promise.resolve(shards[index - 1]?.files ?? []);
	}

	override async sort(files: TestSpecification[]) {
		const seconds = this.#recordedSeconds();
		return (await super.sort(files)).sort(
			(a, b) => a.project.config.sequence.groupOrder - b.project.config.sequence.groupOrder || seconds(b) - seconds(a),
		);
	}

	#recordedSeconds() {
		const { root } = this.ctx.config;
		const reports = globSync(".ci/test-balancing/*/tests.junit.xml", { cwd: root }).map((path) => readFileSync(join(root, path), "utf8"));
		const recorded = new Map(
			reports.flatMap((report) => [...report.matchAll(RECORDED_FILE)]).map(({ groups }) => [groups?.name, Number(groups?.seconds)]),
		);
		return (file: TestSpecification) => recorded.get(this.name(file)) ?? 1;
	}
}
