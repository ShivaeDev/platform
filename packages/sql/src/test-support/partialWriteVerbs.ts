import { Effect } from "effect";
import { attempt, endingOf } from "#test/outcome.ts";
import { original, type Profile, printed } from "#test/partialWriteModels.ts";
import type { PartialWriteEngine } from "#test/partialWrites.ts";

export function partialWriteVerbs({ profiles, sql, tableName }: PartialWriteEngine, tell: (line: string) => void) {
	function shown<E, R>(write: Effect.Effect<Profile, E, R>) {
		return attempt(Effect.map(write, printed));
	}
	return {
		insertProfile: (details: Profile["details"]) =>
			Effect.suspend(() => {
				tell("profile 1 is inserted with structured details");
				return shown(profiles.insert({ ...original, details }));
			}),
		profile: () => shown(profiles.findById(1)),
		storedDetails: () =>
			Effect.map(sql<{ readonly details: string | null }>`select details::text as details from ${sql(tableName)} where id = '1'`, ([row]) =>
				row === undefined ? "no profile" : (row.details ?? "SQL NULL"),
			),
		updateDetails: (details: Profile["details"]) =>
			Effect.suspend(() => {
				tell("only the details of profile 1 are updated");
				return shown(profiles.update({ details, id: 1 }, { columns: ["details"] }));
			}),
		updateMissingNote: () =>
			Effect.suspend(() => {
				tell("the note of profile 1 is chosen for an update, and no note is given");
				const update: ReturnType<typeof profiles.update> = Reflect.apply(profiles.update, profiles, [{ id: 1 }, { columns: ["note"] }]);
				return shown(update);
			}),
		updateName: (id: number) =>
			Effect.suspend(() => {
				tell(`only the name of profile ${id} is updated`);
				return shown(profiles.update({ id, name: "Published" }, { columns: ["name"] }));
			}),
		updateNameOrFail: (id: number) =>
			Effect.suspend(() => {
				tell(`only the name of profile ${id} is updated, with onMissing "fail"`);
				return shown(profiles.update({ id, name: "Published" }, { columns: ["name"], onMissing: "fail" }));
			}),
		updateOwnerVoid: (owner: string) =>
			Effect.suspend(() => {
				tell(`only the owner of profile 1 is updated to ${owner}, without returning a row`);
				return endingOf(profiles.updateVoid({ id: 1, owner }, { columns: ["owner"] }));
			}),
	};
}
