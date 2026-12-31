import { Effect, Redacted, Schema } from "effect";

const uuid = Schema.String.check(Schema.isUUID());
export const NewId = uuid.pipe(Schema.withConstructorDefault(Effect.sync(() => crypto.randomUUID())));
const between = (minimum: number, maximum: number, unit?: string) => Schema.isBetween({ maximum, minimum }, unit === undefined ? {} : { unit });
const Day = Schema.String.check(Schema.isPattern(/^\d{4}-\d{2}-\d{2}$/u)).annotate({ format: "date", message: "Pick a day" });
const Clock = Schema.String.check(Schema.isPattern(/^\d{2}:\d{2}$/u)).annotate({ format: "time", message: "Pick a time" });
const Moment = Schema.DateFromString;
const Version = Schema.Int;

const Name = Schema.Trim.check(Schema.isMinLength(1), Schema.isMaxLength(80));
export const DayRow = Schema.Struct({ deleted: Schema.Boolean, id: uuid, name: Name, position: Schema.Int, version: Version });
export const NewDay = Schema.Struct({ id: NewId, name: Name });
export const PastWorkout = Schema.Struct({ date: Day, dayId: Schema.NullOr(Schema.String), end: Clock, id: NewId, start: Clock });
const MealName = Schema.Trim.check(Schema.isMinLength(1), Schema.isMaxLength(60));
export const SaveMeal = Schema.Struct({ entryIds: Schema.Array(uuid), id: NewId, name: MealName });
export const RenameMeal = Schema.Struct({ id: uuid, name: MealName, version: Version });
export const Meal = Schema.Literals(["breakfast", "lunch", "snack", "dinner"]);
export const LogMeal = Schema.Struct({
	entryIds: Schema.Array(uuid),
	id: uuid,
	loggedAt: Moment,
	meal: Meal,
	share: Schema.Literals([0.5, 0.75, 1, 1.5, 2]).pipe(Schema.withConstructorDefault(Effect.succeed(1 as const))),
});
const HouseholdName = Schema.Trim.check(Schema.isMinLength(1), Schema.isMaxLength(40));
export const NewHousehold = Schema.Struct({ id: NewId, name: HouseholdName });
export const RenameHousehold = Schema.Struct({ householdId: uuid, name: HouseholdName });
export const Question = Schema.Struct({ body: Schema.Trim.check(Schema.isMinLength(1), Schema.isMaxLength(120)), id: NewId, place: Schema.Int });
export const Answering = Schema.Struct({ questionId: uuid, value: Schema.NullOr(Schema.Literals([1, 2, 3, 4, 5])), week: Day });

const Steps = Schema.Int.check(between(0, 100_000));
export const StepsGoal = Schema.Struct({ stepsMax: Steps, stepsMin: Steps }).check(
	Schema.makeFilter(({ stepsMax, stepsMin }) => stepsMin <= stepsMax || { issue: "Must be at least the lower number.", path: ["stepsMax"] }),
);
const Reading = Schema.NullOr(Schema.Finite.check(between(5, 300, "cm"))).pipe(Schema.withConstructorDefault(Effect.succeed(null)));
export const sites = ["neckCm", "chestCm", "waistCm", "hipsCm", "upperArmCm", "thighCm", "calfCm"] as const;
const Tape = {
	calfCm: Reading,
	chestCm: Reading,
	day: Day,
	hipsCm: Reading,
	id: NewId,
	neckCm: Reading,
	thighCm: Reading,
	upperArmCm: Reading,
	waistCm: Reading,
	weightKg: Schema.NullOr(Schema.Finite.check(between(20, 400, "kg"))).pipe(Schema.withConstructorDefault(Effect.succeed(null))),
};
const measured = Schema.makeFilter(
	(tape: { readonly [K in (typeof sites)[number] | "weightKg"]: number | null }) =>
		[...sites, "weightKg" as const].some((measure) => tape[measure] !== null) || { issue: "Enter at least one measurement", path: ["weightKg"] },
);
export const NewTape = Schema.Struct(Tape).check(measured);
export const TapeChange = Schema.Struct({ ...Tape, deleted: Schema.Boolean, version: Version }).check(measured);
const AmountMl = Schema.Int.check(between(1, 5000, "mL"));
export const NewWater = Schema.Struct({ amountMl: AmountMl, id: NewId, loggedAt: Moment });
export const WaterChange = Schema.Struct({ ...NewWater.fields, deleted: Schema.Boolean, version: Version });
export const Pour = Schema.Struct({ drankMl: AmountMl, id: uuid });

const FoodName = Schema.Trim.check(Schema.isMinLength(1), Schema.isMaxLength(120));
export const Amount = Schema.Finite.check(Schema.isGreaterThan(0, { message: "Enter an amount up to 10,000" }), Schema.isLessThanOrEqualTo(10_000));
const goal = (maximum: number, unit = "g") => Schema.Int.check(between(0, maximum, unit));
export const FoodGoals = Schema.Struct({
	caloriesMax: goal(20_000, "kcal"),
	caloriesMin: goal(20_000, "kcal"),
	carbsMax: goal(2000),
	carbsMin: goal(2000),
	fatMax: goal(2000),
	fatMin: goal(2000),
	fiberTarget: Schema.NullOr(goal(500)),
	proteinMax: goal(2000),
	proteinMin: goal(2000),
	saturatedFatLimit: Schema.NullOr(goal(500)),
	sugarLimit: Schema.NullOr(goal(1000)),
});
export const ChangeAmount = Schema.Struct({ amount: Amount, id: uuid, potId: uuid, version: Version });
export const StartPot = Schema.Struct({ householdId: Schema.NullOr(Schema.String), id: NewId, name: FoodName, startedAt: Moment });
export const Review = Schema.Struct({
	effort: Schema.NullOr(Schema.Literals(["easy", "some", "lots"])),
	id: uuid,
	method: Schema.NullOr(Schema.Trim.check(Schema.isMaxLength(4000))),
	name: FoodName,
	nextTime: Schema.NullOr(Schema.Trim.check(Schema.isMaxLength(1000))),
	starred: Schema.Boolean,
	taste: Schema.NullOr(Schema.Literals([1, 2, 3, 4, 5])),
	version: Version,
});
export const WeighPot = Schema.Struct({
	gross: Schema.NullOr(Amount),
	id: uuid,
	portions: Schema.NullOr(Schema.Int.check(between(1, 50))),
	tare: Schema.NullOr(Schema.Finite.check(between(0, 10_000))),
	version: Version,
});
const Portions = Schema.Finite.check(between(0.5, 50));
export const ServePlate = Schema.Struct({
	eaterId: Schema.NullOr(Schema.String),
	id: NewId,
	loggedAt: Moment,
	meal: Meal,
	potId: uuid,
	serving: Schema.Union([
		Schema.Struct({ grams: Schema.Finite.check(between(1, 10_000, "g")), kind: Schema.Literal("grams") }),
		Schema.Struct({ kind: Schema.Literal("portions"), portions: Portions }),
		Schema.Struct({ kind: Schema.Literal("share"), share: Schema.Literals([1, 0.5, 0.25]) }),
	]),
});
const measure = Schema.Finite.check(between(0, 5000));
const OwnFoodFields = {
	basis: Schema.Literals(["100g", "100ml", "portion"]).pipe(Schema.withConstructorDefault(Effect.succeed("100g" as const))),
	brand: Schema.NullOr(Schema.Trim.check(Schema.isMaxLength(120))),
	calories: Schema.Finite.check(between(0, 20_000)),
	carbs: measure,
	fat: measure,
	fiber: Schema.NullOr(measure),
	id: NewId,
	name: FoodName,
	portionAmount: Schema.NullOr(Amount),
	portionLabel: Schema.NullOr(Schema.String.check(Schema.isMaxLength(60))),
	protein: measure,
	saturatedFat: Schema.NullOr(measure),
	sugar: Schema.NullOr(measure),
};
export const OwnFood = Schema.Struct(OwnFoodFields);
export const LogPortion = Schema.Struct({
	drink: Schema.Boolean,
	foodId: uuid,
	id: NewId,
	loggedAt: Moment,
	meal: Meal,
	quantity: Schema.Union([
		Schema.Struct({ amount: Amount, certainty: Schema.Literal("exact") }),
		Schema.Struct({ amount: Amount, certainty: Schema.Literal("estimate"), high: Schema.NullOr(Amount), low: Schema.NullOr(Amount) }),
	]),
});

const Word = Schema.Trim.check(Schema.isMaxLength(300));
export const PlaceKind = Schema.Literals(["online", "place", "phone"]);
const Place = { minutes: Schema.Int.check(between(10, 480)), placeDetail: Schema.Trim.check(Schema.isMaxLength(200)), placeKind: PlaceKind };
export const Where = Schema.Struct(Place);
export const Hours = Schema.Struct({
	...Place,
	ends: Clock,
	id: uuid,
	starts: Clock,
	weekdays: Schema.Array(Schema.Literals([1, 2, 3, 4, 5, 6, 7])).check(Schema.isMinLength(1, { message: "Pick at least one day" })),
});
export const ChangeSession = Schema.Struct({ ...Place, id: uuid, startsAt: Moment, version: Version, word: Word });
export const MoveSession = Schema.Struct({ id: uuid, startsAt: Moment, version: Version, word: Word });
export const Cancellation = Schema.Struct({ alsoLater: Schema.optionalKey(Schema.Boolean), id: uuid, version: Version, word: Word });
export const Booking = Schema.Struct({
	...Place,
	clientId: Schema.String,
	id: NewId,
	startsAt: Moment,
	weeks: Schema.Literals([0, 1, 3, 7]).pipe(Schema.withConstructorDefault(Effect.succeed(0 as const))),
	word: Word,
});
export const SendTimes = Schema.Struct({
	clientIds: Schema.Array(Schema.String).check(Schema.isMinLength(1, { message: "Pick somebody" })),
	note: Word,
	times: Schema.Array(Schema.Date).check(Schema.isMinLength(1, { message: "Pick a time" })),
});
export const OpenTimes = Schema.Struct({ ...Place, date: Day, from: Clock, until: Clock });
export const BlockTime = Schema.Struct({
	id: NewId,
	span: Schema.Union([
		Schema.Struct({ first: Day, last: Day, length: Schema.Literal("days") }),
		Schema.Struct({ date: Day, from: Clock, length: Schema.Literal("hours"), until: Clock }),
	]),
	title: Schema.Trim.check(Schema.isMaxLength(80)),
});
const NoteBody = Schema.Trim.check(Schema.isMinLength(1), Schema.isMaxLength(2000));
export const NewNote = Schema.Struct({
	body: NoteBody,
	createdAt: Moment.pipe(Schema.withConstructorDefault(Effect.sync(() => new Date()))),
	exerciseId: Schema.NullOr(Schema.String),
	id: NewId,
	pinned: Schema.Boolean,
});
export const NoteChange = Schema.Struct({ body: NoteBody, deleted: Schema.Boolean, id: uuid, pinned: Schema.Boolean, version: Version });
const Level = Schema.Literals(["off", "view", "manage"]);
export const Grants = Schema.Struct({ body: Level, food: Level, training: Level, water: Level });
export const Grant = Schema.Struct({ coachId: Schema.String, grants: Grants });
export const NoteText = Schema.Struct({ id: uuid, note: Schema.NullOr(Schema.Trim.check(Schema.isMaxLength(1000))) });

export const Email = Schema.Trim.check(Schema.isPattern(/^[^\s@]+@[^\s@]+\.[^\s@]+$/u, { message: "Enter an email address." })).annotate({
	format: "email",
});
const secret = (message: string, allowed: (value: string) => boolean) =>
	Schema.makeFilter<Redacted.Redacted>((value) => allowed(Redacted.value(value)), { message });
const Password = Schema.Redacted(Schema.String).check(secret("Enter your password.", (value) => value.length > 0));
const NewPassword = Schema.Redacted(Schema.String).check(secret("Use at least 8 characters.", (value) => value.length >= 8));
export const SignIn = Schema.Struct({ email: Email, password: Password });
export const SignUp = Schema.Struct({
	"callbackURL": Schema.String,
	email: Email,
	name: Schema.Trim.check(Schema.isNonEmpty({ message: "Enter your name." })),
	password: NewPassword,
});
export const AskReset = Schema.Struct({ email: Email });
export const ResetPassword = Schema.Struct({ newPassword: NewPassword, token: Schema.String });

const required = (message: string, maximum: number) => Schema.String.check(Schema.isNonEmpty({ message }), Schema.isMaxLength(maximum));
export const kinds = ["watch", "eat", "do", "ideas", "shop", "names"] as const;
export const ListKind = Schema.Literals(kinds);
export const AddEntry = Schema.Struct({
	listId: Schema.String,
	name: Schema.Trim.check(Schema.isNonEmpty({ message: "Type what you need" }), Schema.isMaxLength(120)),
});
export const AddNeed = Schema.Struct({ itemId: Schema.String, name: AddEntry.fields.name });
export const RenameSpace = Schema.Struct({ name: required("Give your space a name", 60), spaceId: Schema.String });
export const CreateSpace = Schema.Struct({ kinds: Schema.Array(ListKind), name: RenameSpace.fields.name });
export const CreateList = Schema.Struct({ kind: ListKind, name: required("Give the list a name", 60), spaceId: Schema.String });
export const RenameList = Schema.Struct({
	kind: Schema.optionalKey(Schema.Literals(["eat", "do", "ideas", "names"])),
	listId: Schema.String,
	name: CreateList.fields.name,
});
export const Join = Schema.Struct({ code: required("Enter the invitation code", 200) });
export const Rate = Schema.Struct({
	itemId: Schema.String,
	note: Schema.optionalKey(Schema.String.check(Schema.isMaxLength(1000))),
	stars: Schema.Literals([1, 2, 3, 4, 5]).annotate({ message: "Pick your stars" }),
});
const EpisodeNumber = Schema.Int.check(between(1, 9999));
export const SetEpisode = Schema.Struct({ episode: EpisodeNumber, itemId: Schema.String, season: EpisodeNumber });
export const PlanSurprise = Schema.Struct({ day: Day, hint: Schema.String.check(Schema.isMaxLength(120)), itemId: Schema.String });
export const PlanItem = Schema.Struct({ day: Schema.NullOr(Day), itemId: Schema.String });
export const Details = Schema.Struct({
	day: Schema.NullOr(Day),
	distance: Schema.NullOr(Schema.Literals(["nearby", "day_trip", "travel"])),
	link: Schema.NullOr(Schema.String.check(Schema.isMaxLength(2000))),
	place: Schema.NullOr(Schema.String.check(Schema.isMaxLength(200))),
	price: Schema.NullOr(Schema.Literals([0, 1, 2, 3])),
	ways: Schema.Array(Schema.Literals(["cook", "order", "out"])),
});
const ItemFields = {
	description: Schema.String.check(Schema.isMaxLength(2000)),
	details: Details,
	photoId: Schema.NullOr(Schema.String).pipe(Schema.withConstructorDefault(Effect.succeed(null))),
	title: required("Give the item a title", 160),
};
export const Described = Schema.Struct(ItemFields);
export const AddItem = Schema.Struct({ ...ItemFields, listId: Schema.String, sayYes: Schema.Boolean });
export const EditItem = Schema.Struct({ ...ItemFields, itemId: Schema.String });
export const SetCountry = Schema.Struct({ country: Schema.String, spaceId: Schema.String });

const said = (message: string) => Schema.String.check(Schema.makeFilter((value) => value.trim() !== "" || message));
export const NewLooseEnd = Schema.Struct({
	kind: Schema.Literals(["loose_end", "needs_more"]).pipe(Schema.withConstructorDefault(Effect.succeed("loose_end" as const))),
	question: said("Question is required"),
	sources: Schema.Array(Schema.String).pipe(Schema.withConstructorDefault(Effect.succeed([]))),
	title: said("Title is required"),
});
export const LooseEndEdit = Schema.Struct({ ...NewLooseEnd.fields, id: Schema.String, version: Version });
export const LooseEndMessage = Schema.Struct({ body: said("Message is empty"), looseEndId: Schema.String });
export const InviteUser = Schema.Struct({
	email: Email,
	name: Schema.String.check(Schema.isMinLength(1)),
	username: Schema.String.check(Schema.isPattern(/^[a-z0-9_-]{3,32}$/u, { message: "Use 3 to 32 lowercase letters, digits, - or _" })),
});
export const Login = Schema.Struct({ password: Password, username: Schema.String.check(Schema.isNonEmpty({ message: "Username is required" })) });
const same = Schema.makeFilter(
	({ confirmPassword, newPassword }: { readonly confirmPassword: Redacted.Redacted; readonly newPassword: Redacted.Redacted }) =>
		Redacted.value(confirmPassword) === Redacted.value(newPassword) || { issue: "Passwords do not match", path: ["confirmPassword"] },
);
export const ChangePassword = Schema.Struct({
	confirmPassword: Schema.Redacted(Schema.String),
	currentPassword: Password,
	newPassword: NewPassword,
}).check(same);
export const ChoosePassword = Schema.Struct({
	confirmPassword: Schema.Redacted(Schema.String),
	newPassword: NewPassword,
	token: Schema.String,
}).check(same);
export const ImportPull = Schema.Struct({ prNumber: Schema.Int.check(Schema.isGreaterThan(0)) });
