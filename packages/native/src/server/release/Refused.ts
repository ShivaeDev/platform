import { Data } from "effect";

// Everything that stands in the way of a release, found before anything is built, so a first release is not a string of single refusals.
export class ReleaseRefused extends Data.TaggedError("ReleaseRefused")<{ readonly problems: readonly string[] }> {
	override get message() {
		return ["Nothing was built or uploaded. Before this release can start:", ...this.problems.map((problem) => `- ${problem}`)].join("\n");
	}
}

export function refuse(...problems: readonly string[]) {
	return new ReleaseRefused({ problems });
}
