import { relative } from "node:path";
import { BaseSequencer, type TestSpecification } from "vitest/node";
import { recordedSeconds } from "#ci/adapters/recordedSeconds.ts";
import { projectShards } from "#ci/projectShards.ts";

export class TestSequencer extends BaseSequencer {
	name(file: TestSpecification) {
		return `|${file.project.name}| ${relative(this.ctx.config.root, file.moduleId)}`;
	}

	override shard(files: TestSpecification[]) {
		const { count, index } = this.ctx.config.shard ?? { count: 1, index: 1 };
		const seconds = recordedSeconds(this.ctx.config.root);
		const costs = files.map((file) => ({ file, name: this.name(file), project: file.project.name, seconds: seconds(this.name(file)) }));
		return Promise.resolve([...(projectShards(costs, count)[index - 1] ?? [])]);
	}

	override async sort(files: TestSpecification[]) {
		const seconds = recordedSeconds(this.ctx.config.root);
		const slowestFirst = (await super.sort(files)).sort((a, b) => seconds(this.name(b)) - seconds(this.name(a)));
		// The projects are in the order of their slowest file, so no long file starts last and keeps the shard waiting.
		return [...Map.groupBy(slowestFirst, ({ project }) => project).values()]
			.flat()
			.sort((a, b) => a.project.config.sequence.groupOrder - b.project.config.sequence.groupOrder);
	}
}
