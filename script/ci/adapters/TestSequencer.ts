import { relative } from "node:path";
import { BaseSequencer, type TestSpecification } from "vitest/node";
import { recordedSeconds } from "#ci/adapters/recordedSeconds.ts";
import { projectShards } from "#ci/projectShards.ts";

// Measured on CI runners: however many workers a parallel group has, the runner finishes about 2.6 seconds of recorded test time per second.
const RUNNER_PARALLELISM = 2.6;
// A serial file waits for its own fork to start and import under coverage, about 7 s that its recorded time leaves out.
const SERIAL_START_UP_SECONDS = 7;

export class TestSequencer extends BaseSequencer {
	name(file: TestSpecification) {
		return `|${file.project.name}| ${relative(this.ctx.config.root, file.moduleId)}`;
	}

	override shard(files: TestSpecification[]) {
		const { count, index } = this.ctx.config.shard ?? { count: 1, index: 1 };
		const seconds = recordedSeconds(this.ctx.config.root);
		const costs = files.map((file) => {
			const recorded = seconds(this.name(file));
			const { maxWorkers } = file.project.config;
			const cost = maxWorkers === 1 ? recorded + SERIAL_START_UP_SECONDS : recorded / RUNNER_PARALLELISM;
			return { file, name: this.name(file), project: file.project.name, seconds: cost };
		});
		return Promise.resolve([...(projectShards(costs, count)[index - 1] ?? [])]);
	}

	override async sort(files: TestSpecification[]) {
		const seconds = recordedSeconds(this.ctx.config.root);
		const filesByProject = Map.groupBy(await super.sort(files), ({ project }) => project);
		return [...filesByProject.values()]
			.map((own) => ({
				files: own.sort((a, b) => seconds(this.name(b)) - seconds(this.name(a))),
				seconds: own.reduce((sum, file) => sum + seconds(this.name(file)), 0),
			}))
			.sort((a, b) => b.seconds - a.seconds)
			.flatMap((project) => project.files)
			.sort((a, b) => a.project.config.sequence.groupOrder - b.project.config.sequence.groupOrder);
	}
}
