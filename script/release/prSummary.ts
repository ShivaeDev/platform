import { Effect } from "effect";
import { ReleaseError } from "@shivaedev/releases/error.ts";
import type { ReleasePlan } from "@shivaedev/releases/model.ts";

export const releasePrSummary = Effect.fn("Release.releasePrSummary")(function* ({ releases }: ReleasePlan) {
	const lead = releases.find(({ name }) => name === "@shivaedev/platform") ?? releases[0];
	if (lead === undefined) {
		return yield* new ReleaseError({ message: "A release PR needs a pending release." });
	}
	const others = releases.length - 1;
	const rest = others === 0 ? "" : ` and ${others} more ${others === 1 ? "package" : "packages"}`;
	const packages = releases.map(({ bump, from, name, to }) => `| ${name} | ${from} | ${to} | ${bump} |`).join("\n");
	return {
		body: `### Why?\n\nThese packages have changes on main that npm does not have yet.\n\n### How?\n\nPress **Approve and run**, then add it to the merge queue, which runs every check. The merge publishes the packages to npm.\n\n| Package | Current | Release | Bump |\n| --- | --- | --- | --- |\n${packages}\n\nWhat changed in each package is in its \`CHANGELOG.md\` in this diff. [The release steps](https://github.com/ShivaeDev/platform/blob/main/docs/releases.md#release-packages) say when this pull request updates itself.\n`,
		title: `Release ${lead.name} ${lead.to}${rest}`,
	};
});
