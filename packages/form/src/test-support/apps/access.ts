import { Schema } from "effect";
import type { Saves } from "#test/apps/exercise.ts";
import { form } from "#ui/form.ts";

const Level = Schema.Literals(["off", "view", "manage"]);
export const Grant = Schema.Struct({ coachId: Schema.String, grants: Schema.Struct({ body: Level, food: Level, training: Level, water: Level }) });
const levels = { manage: "Manage", off: "Off", view: "View" };

// Marginalia's page for what a coach may see, where every tap saves.
export function coachAccess(save: Saves<typeof Grant, typeof Grant.Type>) {
	return form(save, ({ grants }, { autosave }) => [
		grants.body("Body", levels),
		grants.food("Food", levels),
		grants.training("Training", levels),
		grants.water("Water", levels),
		autosave("Changes save as you make them."),
	]);
}
