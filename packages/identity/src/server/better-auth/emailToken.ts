import { Schema } from "effect";

export type EmailToken = typeof EmailToken.Type;
const EmailToken = Schema.Struct({
	email: Schema.optionalKey(Schema.String),
	iat: Schema.optionalKey(Schema.Number),
	updateTo: Schema.optionalKey(Schema.String),
	userId: Schema.optionalKey(Schema.String),
});
const decode = Schema.decodeUnknownOption(Schema.fromJsonString(EmailToken));

// Reads what a link in an email is for. It proves nothing: Better Auth checks the signature when the link is used.
export function readEmailToken(token: string) {
	return decode(Buffer.from(token.split(".")[1] ?? "", "base64url").toString("utf8"));
}
