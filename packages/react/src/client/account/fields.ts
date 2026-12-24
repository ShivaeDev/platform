import { Redacted, Schema } from "effect";

const Name = Schema.Trim.pipe(Schema.decodeTo(Schema.String.check(Schema.isNonEmpty({ message: "Enter your name." }))));
const Email = Schema.Trim.pipe(
	Schema.decodeTo(Schema.String.check(Schema.isPattern(/^[^\s@]+@[^\s@]+\.[^\s@]+$/u, { message: "Enter an email address." }))),
);

// Redacted reports only that its value is invalid, so the message sits on the Redacted itself.
function password(message: string) {
	return Schema.Redacted(Schema.String).check(Schema.makeFilter<Redacted.Redacted>((value) => Redacted.value(value).length > 0, { message }));
}

const CurrentPassword = password("Enter your password.");

export const NameFields = Schema.Struct({ name: Name });
export const PasswordFields = Schema.Struct({ currentPassword: CurrentPassword, newPassword: password("Enter a new password.") });
export const PasswordProof = Schema.Struct({ password: CurrentPassword });
export const EmailProof = Schema.Struct({ email: Email });
export const NoFields = Schema.Struct({});

export function emailFields(current: string) {
	const another = Schema.makeFilter<string>((email) => email.toLowerCase() !== current.toLowerCase(), { message: "That's already your email." });
	return Schema.Struct({ newEmail: Email.check(another), password: CurrentPassword });
}
