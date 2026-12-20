import { Schema } from "effect";

export class MailerError extends Schema.TaggedError<MailerError>()("MailerError", {
	original: Schema.Redacted(Schema.Unknown),
	status: Schema.optionalKey(Schema.Number),
	type: Schema.optionalKey(Schema.String),
}) {
	override get message() {
		const answer = [this.status, this.type].filter((part) => part !== undefined).join(" ");
		return answer === "" ? "Resend could not deliver the email" : `Resend could not deliver the email: ${answer}`;
	}
}
