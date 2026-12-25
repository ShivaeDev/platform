import { Schema } from "effect";

const Day = Schema.Struct({ day: Schema.String, value: Schema.Finite });
const Amount = Schema.Struct({ amount: Schema.Finite, name: Schema.String });
const HeavyUser = Schema.Struct({ amount: Schema.Finite, id: Schema.String, name: Schema.String });

const Stayed = Schema.Struct({ joined: Schema.Int, stayed: Schema.Int, weeks: Schema.Int });

export const Overview = Schema.Struct({
	days: Schema.Array(Day),
	leastUsed: Schema.Array(Amount),
	mostUsed: Schema.Array(Amount),
	numbers: Schema.Array(Schema.Struct({ amount: Schema.Finite, name: Schema.String, people: Schema.Array(HeavyUser) })),
	people: Schema.Struct({ month: Schema.Int, today: Schema.Int, week: Schema.Int }),
	phones: Schema.Array(Amount),
	signUps: Schema.Struct({ month: Schema.Int, week: Schema.Int }),
	stayed: Schema.Array(Stayed),
	users: Schema.Array(HeavyUser),
});
export type Overview = typeof Overview.Type;

export const PersonActivity = Schema.Struct({
	activeDays: Schema.Int,
	days: Schema.Array(Day),
	lastActiveAt: Schema.OptionFromNullOr(Schema.DateTimeUtcFromDate),
	numbers: Schema.Array(Amount),
	operations: Schema.Array(Amount),
	uses: Schema.Finite,
});
export type PersonActivity = typeof PersonActivity.Type;

export const PersonSummary = Schema.Struct({
	activeDays: Schema.Int,
	lastActiveAt: Schema.DateTimeUtcFromDate,
	uses: Schema.Finite,
});
export type PersonSummary = typeof PersonSummary.Type;
