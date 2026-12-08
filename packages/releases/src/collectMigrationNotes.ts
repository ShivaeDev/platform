import { Effect } from "effect";
import type { ReleasePlan } from "#model.ts";
import { parseChangeset } from "#parser.ts";
import { renderEntries } from "#sections.ts";

export const collectMigrationNotes = Effect.fn("Releases.collectMigrationNotes")(function* (plan: ReleasePlan) {
	const changesets = yield* Effect.forEach(plan.changesets, (source) => Effect.fromResult(parseChangeset(source)));
	const breaking = plan.releases.flatMap((release) => {
		const entries = changesets.flatMap((changeset) =>
			changeset.entries.filter((entry) => entry.package === release.name && entry.section === "Breaking"),
		);
		return entries.length === 0 ? [] : [`### ${release.name}\n\n${renderEntries(entries, false)}`];
	});
	const rules = changesets.flatMap((changeset) => changeset.entries.filter((entry) => entry.section === "Quality rules"));
	if (breaking.length === 0 && rules.length === 0) {
		return "No breaking changes or new or stricter quality rules in this release.";
	}
	return ["## Migration checklist", ...breaking, ...(rules.length === 0 ? [] : [renderEntries(rules).trimEnd()])].join("\n\n");
});
