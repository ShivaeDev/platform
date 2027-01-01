import { Duration, Schema, SchemaGetter } from "effect";

export const ASK_CODE_PATH = "/ask-sign-in-code";
export const USE_CODE_PATH = "/sign-in/code";
export const MORE_CODES_PATH = "/more-sign-in-codes";

export const CODE_LIVES = Duration.minutes(10);

const Address = Schema.String.pipe(
	Schema.decode({ decode: SchemaGetter.transform((typed) => typed.trim().toLowerCase()), encode: SchemaGetter.passthrough() }),
	Schema.check(
		Schema.isPattern(/^[^\s@<>(),;:"\\\p{Cc}]+@[^\s@<>(),;:"\\\p{Cc}]+$/u, { message: "Enter an email address." }),
		Schema.isMaxLength(254),
	),
);

// People type "123 456" and paste "123-456". A phone set to Arabic or Persian types its own digits and a Japanese keyboard wide ones, and the
// last four bits of each are its value.
function plainDigits(typed: string) {
	return typed.replaceAll(/[\u0660-\u0669\u06F0-\u06F9\uFF10-\uFF19]/gu, (digit) => String((digit.codePointAt(0) ?? 0) % 16)).replaceAll(/\D/gu, "");
}

export const MailedCode = Schema.String.pipe(
	Schema.decode({ decode: SchemaGetter.transform(plainDigits), encode: SchemaGetter.passthrough() }),
	Schema.check(Schema.isPattern(/^\d{6}$/u, { message: "Enter the six digits from the email." })),
);

export const AskCode = Schema.Struct({ email: Address });

// Only the page that asked has the ticket, and a code opens nothing without it.
export const CodeTicket = Schema.Struct({ ticket: Schema.String });

export const UseCode = Schema.Struct({
	...AskCode.fields,
	...CodeTicket.fields,
	code: MailedCode,
	name: Schema.optionalKey(Schema.Trim.check(Schema.isNonEmpty({ message: "Enter your name." }))),
});

export const AskedCode = Schema.Struct({ ...CodeTicket.fields, email: Schema.String, until: Schema.Number });
export type AskedCode = typeof AskedCode.Type;
