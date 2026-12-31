import type { Runs } from "#effectui/form/apps/asIs.ts";
import type { NewTape, NewWater, sites, Where } from "#effectui/form/apps/schemas.ts";
import { type FieldsOf, form, type Ui } from "#effectui/form/form.ts";

type Choices = readonly (readonly [id: string, name: string])[];
export interface Food {
	readonly calories: number;
	readonly name: string;
}
const meals = { breakfast: "Breakfast", dinner: "Dinner", lunch: "Lunch", snack: "Snack" };
const kcal = (food: Food, share: number) => `${Math.round(food.calories * share)} kcal`;

export const newDay = (run: Runs<"NewDay">) =>
	form(run, (day, { pick, row, save }, { position }: { readonly position: number }) => [
		day.name("Name", { placeholder: `Day ${position}` }),
		row(...["Upper", "Lower", "Push", "Pull", "Legs", "Full body"].map((name) => pick(name, { name }))),
		save("Create day", "Creating…"),
	]);

export const pastWorkout = (run: Runs<"PastWorkout">) =>
	form(run, (workout, { row, save }, { days }: { readonly days: Choices }) => [
		workout.dayId("Day", [...days, [null, "No day"]]),
		workout.date("Date"),
		row(workout.start("Started"), workout.end("Ended")),
		save("Log its sets", "Opening…"),
	]);

export const logMeal = (run: Runs<"LogMeal">) =>
	form(run, (log, { hint, save }, { foods }: { readonly foods: readonly Food[] }) => [
		...foods.map((food) => hint(`${food.name}, ${kcal(food, log.share.value ?? 1)}`)),
		log.share("Helping", { 0.5: "½", 0.75: "¾", 1: "1×", 1.5: "1½×", 2: "2×" }),
		log.meal("Meal", meals),
		save(`Log ${foods.length} foods`, "Logging…"),
	]);

// One view, two commands: a new row and a changed one ask the same.
const names = { calfCm: "Calf", chestCm: "Chest", hipsCm: "Hips", neckCm: "Neck", thighCm: "Thigh", upperArmCm: "Upper arm", waistCm: "Waist" };
const tapeView = (tape: FieldsOf<typeof NewTape>, { save }: Ui, { asked }: { readonly asked: readonly (typeof sites)[number][] }) => [
	tape.day("Date"),
	tape.weightKg("Weight"),
	...asked.map((site) => tape[site](names[site])),
	save("Save measurements"),
];
export const newTape = (run: Runs<"NewTape">) => form(run, tapeView);
export const changeTape = (run: Runs<"TapeChange">) => form(run, tapeView);

const waterView = (water: FieldsOf<typeof NewWater>, { save }: Ui, { zone }: { readonly zone: string }) => [
	water.amountMl("Amount"),
	water.loggedAt("When", { zone }),
	save("Save water"),
];
export const newWater = (run: Runs<"NewWater">) => form(run, waterView);
export const changeWater = (run: Runs<"WaterChange">) => form(run, waterView);

export const changeAmount = (run: Runs<"ChangeAmount">) =>
	form(run, (item, { hint, save }, { was }: { readonly was: Food & { readonly amount: number } }) => [
		item.amount("Amount (g)"),
		item.amount.value !== undefined && hint(kcal(was, item.amount.value / was.amount)),
		save("Save"),
	]);

export const startPot = (run: Runs<"StartPot">) =>
	form(run, (pot, { save }, { households }: { readonly households: Choices }) => [
		pot.name("What are you cooking?", { placeholder: "Turkey chili" }),
		households.length > 0 && pot.householdId("Cook with", [[null, "Just me"], ...households]),
		save("Start a pot", "Starting…"),
	]);

export const weighPot = (run: Runs<"WeighPot">) =>
	form(run, (pot, { hint, row, save }) => {
		const food = (pot.gross.value ?? 0) - (pot.tare.value ?? 0);
		return [
			row(pot.gross("Pot with food (g)"), pot.tare("Empty pot (g)")),
			food > 0 && hint(`The food weighs ${food} g`),
			pot.portions("Portions or boxes it makes"),
			save("Save"),
		];
	});

export const servePlate = (run: Runs<"ServePlate">) =>
	form(run, (plate, { hint, save }, { left, people }: { readonly left: Food & { readonly grams: number }; readonly people: Choices }) => [
		people.length > 0 && plate.eaterId("Who eats it", [[null, "Me"], ...people]),
		plate.serving("Measure by", {
			grams: ["Weight", ({ grams }) => [grams("On the plate"), grams.value !== undefined && hint(kcal(left, grams.value / left.grams))]],
			portions: ["Portions", ({ portions }) => portions("Portions")],
			share: ["Share", ({ share }) => share("Share of what is left", { 0.25: "A quarter", 0.5: "Half", 1: "All of it" })],
		}),
		plate.meal("Meal", meals),
		save(plate.eaterId.value == null ? "Log this plate" : "Serve this plate"),
	]);

export const ownFood = (run: Runs<"OwnFood">) =>
	form(run, (food, { hint, row, save }) => {
		const adds = (food.protein.value ?? 0) * 4 + (food.carbs.value ?? 0) * 4 + (food.fat.value ?? 0) * 9;
		const unit = food.basis.value === "100ml" ? "mL" : "g";
		return [
			food.name("Food"),
			food.brand("Brand"),
			food.basis("Values on the label are for", { "100g": "100 g", "100ml": "100 mL", portion: "1 portion" }),
			row(food.portionLabel("Portion name", { placeholder: "e.g. 1 slice" }), food.portionAmount(`Portion ${unit}`)),
			row(food.calories("Calories"), food.protein("Protein"), food.carbs("Carbs"), food.fat("Fat")),
			adds > 0 && hint(`Protein, carbs and fat add up to ${adds} kcal.`),
			row(food.fiber("Fiber"), food.sugar("Sugar"), food.saturatedFat("Sat fat")),
			save("Save food"),
		];
	});

export const logPortion = (run: Runs<"LogPortion">) =>
	form(run, (log, { pick, row, save }, { drinkable, presets }: { readonly drinkable: boolean; readonly presets: readonly number[] }) => [
		log.quantity("Certainty", {
			estimate: ["Estimate", ({ amount, high, low }) => row(low("At least"), amount("Amount (g)"), high("At most"))],
			exact: [
				"Exact",
				({ amount }) => [row(...presets.map((each) => pick(`${each} g`, { quantity: { amount: each, certainty: "exact" } }))), amount("Amount (g)")],
			],
		}),
		drinkable && log.drink("Counts as a drink"),
		log.meal("Meal", meals),
		save(`Log ${log.quantity.value?.amount ?? "food"}`, "Logging…"),
	]);

const levels = { manage: "Manage", off: "Off", view: "View" };
// The coach's access: every tap saves.
export const coachAccess = (run: Runs<"Grant">) =>
	form(run, ({ grants }, { autosave }) => [
		grants.body("Body", levels),
		grants.food("Food", levels),
		grants.training("Training", levels),
		grants.water("Water", levels),
		autosave("Changes save as you make them."),
	]);
export const answerQuestion = (run: Runs<"Answering">) =>
	form(run, (answer, { autosave }, { question }: { readonly question: string }) => [
		answer.value(question, { 1: "1", 2: "2", 3: "3", 4: "4", 5: "5", null: "Not said" }),
		autosave("Saves by itself"),
	]);
export const workoutNote = (run: Runs<"NoteText">) => form(run, (own, { autosave }) => [own.note("Note"), autosave("")]);

const places = { online: "Online", phone: "Phone", place: "In person" };
const asks = { online: "Link", phone: "Number", place: "Address" };
export type Known = Partial<Record<keyof typeof places, string>>;
const wherePlace = ({ minutes, placeDetail, placeKind }: FieldsOf<typeof Where>, { row }: Ui<typeof Where>, known: Known) =>
	[
		placeKind("Where", places, { sets: (kind) => ({ placeDetail: known[kind] ?? "" }) }),
		row(placeDetail(asks[placeKind.value ?? "online"]), minutes("Minutes")),
	] as const;
const weekdays = { 1: "Mon", 2: "Tue", 3: "Wed", 4: "Thu", 5: "Fri", 6: "Sat", 7: "Sun" };

export const weeklyHours = (run: Runs<"Hours">) =>
	form(run, (hours, ui, { known }: { readonly known: Known }) => [
		hours.weekdays("Weekdays", weekdays),
		ui.row(hours.starts("From"), hours.ends("To")),
		...wherePlace(hours, ui, known),
		ui.save("Save hours"),
	]);
export const changeSession = (run: Runs<"ChangeSession">) =>
	form(run, (session, ui, { known, withName, zone }: { readonly known: Known; readonly withName: string; readonly zone: string }) => [
		session.startsAt("When", { zone }),
		...wherePlace(session, ui, known),
		session.word(`Word to ${withName}`),
		ui.save("Save session"),
	]);
export const bookSession = (run: Runs<"Booking">) =>
	form(run, (session, ui, { clients, known, zone }: { readonly clients: Choices; readonly known: Known; readonly zone: string }) => [
		session.clientId("Client", clients),
		session.startsAt("When", { zone }),
		session.weeks("Repeat", { 0: "Once", 1: "2 weeks", 3: "4 weeks", 7: "8 weeks" }),
		...wherePlace(session, ui, known),
		session.word("Word to them"),
		ui.save(session.weeks.value ? `Book ${session.weeks.value + 1} sessions` : "Book session"),
	]);
export const openTimes = (run: Runs<"OpenTimes">) =>
	form(run, (open, ui, { known }: { readonly known: Known }) => [
		open.date("Date"),
		ui.row(open.from("From"), open.until("To")),
		...wherePlace(open, ui, known),
		ui.save("Open these times"),
	]);
type Times = readonly (readonly [at: Date, words: string])[];
export const moveSession = (run: Runs<"MoveSession">) =>
	form(run, (session, { save }, { times, withName }: { readonly times: Times; readonly withName: string }) => [
		session.startsAt("Free times", times),
		session.word(`Word to ${withName}`),
		save(`Move to ${times.find(([at]) => at.getTime() === session.startsAt.value?.getTime())?.[1] ?? "another time"}`),
	]);
export const cancelSession = (run: Runs<"Cancellation">) =>
	form(run, (session, { save }, { later, withName }: { readonly later: number; readonly withName: string }) => [
		later > 0 && session.alsoLater(`Also the ${later} sessions after it`),
		session.word(`Word to ${withName}`),
		save(session.alsoLater.value ? `Cancel ${later + 1} sessions` : "Cancel session", "Cancelling…"),
	]);
export const sendTimes = (run: Runs<"SendTimes">) =>
	form(run, (offer, { save }, { clients, free }: { readonly clients: Choices; readonly free: Times }) => [
		offer.clientIds("To", clients),
		offer.times("Times", free),
		offer.note("Word to them"),
		save(`Send ${offer.times.value?.length ?? 0} times to ${offer.clientIds.value?.length ?? 0} clients`),
	]);
export const blockTime = (run: Runs<"BlockTime">) =>
	form(run, (block, { row, save }) => [
		block.title("Name", { placeholder: "Holiday" }),
		block.span("Length", {
			days: ["Whole days", ({ first, last }) => row(first("First day"), last("Last day"))],
			hours: ["Hours", ({ date, from, until }) => row(date("Date"), from("From"), until("To"))],
		}),
		save("Block this time"),
	]);
export const newNote = (run: Runs<"NewNote">) =>
	form(run, (note, { row, save }, { exercises }: { readonly exercises: Choices }) => [
		note.body("New note", { placeholder: "Left knee caves when tired; cue knees out." }),
		note.exerciseId("About", [[null, "In general"], ...exercises]),
		row(note.pinned("Pin for the client"), save("Add note")),
	]);

export const signIn = (run: Runs<"SignIn">) =>
	form(run, (own, { save }) => [
		own.email("Email", { autocomplete: "email" }),
		own.password("Password", { autocomplete: "current-password" }),
		save("Sign in", "Signing in…"),
	]);
export const signUp = (run: Runs<"SignUp">) =>
	form(run, (own, { save }) => [
		own.name("Name", { autocomplete: "name" }),
		own.email("Email", { autocomplete: "email" }),
		own.password("Password", { autocomplete: "new-password" }),
		save("Create account", "Creating account…"),
	]);
export const forgotPassword = (run: Runs<"AskReset">) =>
	form(run, (own, { save }) => [own.email("Email", { autocomplete: "email" }), save("Send reset link", "Sending…")]);
export const resetPassword = (run: Runs<"ResetPassword">) =>
	form(run, (own, { save }) => [own.newPassword("New password", { autocomplete: "new-password" }), save("Save password")]);
