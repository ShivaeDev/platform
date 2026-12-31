import type { Saves } from "#effectui/form/exercises.ts";
import { form } from "#effectui/form/form.ts";
import * as Of from "#effectui/form/apps/schemas.ts";

export type Runs<P extends keyof typeof Of> = (typeof Of)[P] extends infer S extends import("effect").Schema.Top ? Saves<S, unknown> : never;

export const renameDay = (run: Runs<"DayRow">) => form(run, (day, { save }) => [day.name("Name"), save("Save name")]);
export const renameMeal = (run: Runs<"RenameMeal">) => form(run, (meal, { save }) => [meal.name("Name"), save("Save name")]);
export const saveMeal = (run: Runs<"SaveMeal">) =>
	form(run, (meal, { save }) => [meal.name("Name", { placeholder: "e.g. Weekday oats" }), save("Save meal")]);
export const newHousehold = (run: Runs<"NewHousehold">) =>
	form(run, (home, { save }) => [home.name("Household name", { placeholder: "Home" }), save("Save")]);
export const renameHousehold = (run: Runs<"RenameHousehold">) =>
	form(run, (home, { save }) => [home.name("Household name", { placeholder: "Home" }), save("Save")]);
export const askQuestion = (run: Runs<"Question">) =>
	form(run, (question, { save }) => [
		question.body("Answered from 1 to 5", { placeholder: "How did you sleep? 5 is very well" }),
		save("Save question"),
	]);
export const stepsGoal = (run: Runs<"StepsGoal">) =>
	form(run, (goal, { row, save }) => [row(goal.stepsMin("Steps from"), goal.stepsMax("Steps to")), save("Save goal")]);
export const foodGoals = (run: Runs<"FoodGoals">) =>
	form(run, (goal, { row, save }) => [
		row(goal.caloriesMin("Calories from"), goal.caloriesMax("Calories to")),
		row(goal.proteinMin("Protein from"), goal.proteinMax("Protein to")),
		row(goal.carbsMin("Carbs from"), goal.carbsMax("Carbs to")),
		row(goal.fatMin("Fat from"), goal.fatMax("Fat to")),
		goal.fiberTarget("Fiber at least"),
		goal.sugarLimit("Sugar at most"),
		goal.saturatedFatLimit("Sat fat at most"),
		save("Save goals"),
	]);
export const pour = (run: Runs<"Pour">) => form(run, (bottle, { row, save }) => [row(bottle.drankMl("Drank"), save("Log"))]);
export const reviewPot = (run: Runs<"Review">) =>
	form(run, (pot, { row, save }) => [
		row(pot.name("Name"), pot.starred("Star")),
		pot.taste("Taste out of 5", { 1: "1", 2: "2", 3: "3", 4: "4", 5: "5", null: "Not rated" }),
		pot.effort("Effort", { easy: "Easy", lots: "Lots", null: "Not said", some: "Some" }),
		pot.nextTime("Next time", { placeholder: "More beans, less oil" }),
		pot.method("Method", { placeholder: "Brown the mince, then the onion" }),
		save("Save"),
	]);
export const changeNote = (run: Runs<"NoteChange">) =>
	form(run, (note, { save }) => [note.body("Note"), note.pinned("Pin for the client"), save("Save note")]);

export const addEntry = (run: Runs<"AddEntry">) =>
	form(run, (entry, { row, save }) => [row(entry.name("Add to the list", { label: "hidden", placeholder: "What do you need?" }), save("Add"))]);
export const addNeed = (run: Runs<"AddNeed">) =>
	form(run, (need, { row, save }) => [row(need.name("Something you need for it", { placeholder: "Flour, spring onions…" }), save("Add it"))]);
export const renameSpace = (run: Runs<"RenameSpace">) => form(run, (space, { save }) => [space.name("Space name"), save("Save name")]);
export const joinSpace = (run: Runs<"Join">) =>
	form(run, (invite, { save }) => [invite.code("Invitation code", { placeholder: "8 letters and numbers" }), save("Join space", "Joining…")]);
export const setEpisode = (run: Runs<"SetEpisode">) =>
	form(run, (next, { row, save }) => [row(next.season("Season"), next.episode("Episode")), save("Save")]);

export const writeMessage = (run: Runs<"LooseEndMessage">) =>
	form(run, (message, { save }) => [message.body("Your message"), save("Send", "Sending…")]);
export const inviteUser = (run: Runs<"InviteUser">) =>
	form(run, (user, { save }) => [
		user.username("Username", { placeholder: "lowercase, 3-32 chars (a-z 0-9 _ -)" }),
		user.name("Display name", { placeholder: "Full name" }),
		user.email("Email", { placeholder: "user@example.com" }),
		save("Create invite", "Creating invite…"),
	]);
export const importPull = (run: Runs<"ImportPull">) =>
	form(run, (pull, { row, save }) => [row(pull.prNumber("Pull request number", { placeholder: "PR #" }), save("Import PR", "Importing…"))]);
export const changePassword = (run: Runs<"ChangePassword">) =>
	form(run, (own, { save }) => [
		own.currentPassword("Current password", { autocomplete: "current-password" }),
		own.newPassword("New password", { autocomplete: "new-password" }),
		own.confirmPassword("Confirm password", { autocomplete: "new-password" }),
		save("Update password", "Updating…"),
	]);
