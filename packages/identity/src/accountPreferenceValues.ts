import { DateTime, Option, Schema } from "effect";

export const AccountTimezone = Schema.String.check(
	Schema.makeFilter((value) => Option.isSome(DateTime.zoneMakeNamed(value)), { expected: "an IANA timezone" }),
);

export const AccountPreferenceValues = Schema.Struct({
	locale: Schema.NonEmptyString,
	timezone: AccountTimezone,
	units: Schema.Literals(["metric", "imperial"]),
});
