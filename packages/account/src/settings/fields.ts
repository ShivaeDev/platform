import { Redacted, Schema } from "effect";

function password(shortest: number, message: string) {
	return Schema.Redacted(Schema.String).check(Schema.makeFilter<Redacted.Redacted>((value) => Redacted.value(value).length >= shortest, { message }));
}

export const Name = Schema.Trim.check(Schema.isNonEmpty({ message: "Enter your name." }));
// Its format gives a phone the keyboard with the @, and stops it from writing a capital letter.
export const Email = Schema.Trim.check(Schema.isPattern(/^[^\s@]+@[^\s@]+\.[^\s@]+$/u, { message: "Enter an email address." })).annotate({
	format: "email",
});
export const CurrentPassword = password(1, "Enter your password.");
// The least that Better Auth takes.
export const NewPassword = password(8, "Use at least 8 characters.");
