import { DateTime, Option, Schema } from "effect";
import { collection } from "@shivaedev/changes/keys.ts";

// Where and in which language an account lives is personal, so traces and error reports never carry it.
export const AccountTimezone = Schema.String.check(
	Schema.makeFilter((value) => Option.isSome(DateTime.zoneMakeNamed(value)), { expected: "an IANA timezone" }),
).annotate({ sensitive: true });

export const AccountPreferenceValues = Schema.Struct({
	locale: Schema.NonEmptyString.annotate({ sensitive: true }),
	timezone: AccountTimezone,
	units: Schema.Literals(["metric", "imperial"]),
});

export const accountPreferenceKeys = collection("identity.accountPreferences", Schema.String);
