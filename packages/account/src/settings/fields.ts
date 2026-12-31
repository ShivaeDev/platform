import { Redacted, Schema } from "effect";

export const Name = Schema.Trim.check(Schema.isNonEmpty({ message: "Enter your name." }));
export const Email = Schema.Trim.check(Schema.isPattern(/^[^\s@]+@[^\s@]+\.[^\s@]+$/u, { message: "Enter an email address." }));

// Redacted reports only that its value is invalid, so the message sits on the Redacted itself.
function password(message: string) {
	return Schema.Redacted(Schema.String).check(Schema.makeFilter<Redacted.Redacted>((value) => Redacted.value(value).length > 0, { message }));
}

export const CurrentPassword = password("Enter your password.");
export const NewPassword = password("Enter a new password.");
