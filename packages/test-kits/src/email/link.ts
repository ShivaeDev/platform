import { Data, Effect } from "effect";
import type { Email } from "@shivaedev/email/Email.ts";

export class MissingEmailLink extends Data.TaggedError("MissingEmailLink")<{
	readonly subject: string;
}> {
	override get message(): string {
		return `The delivered email "${this.subject}" has no link in its text`;
	}
}

export function emailLink(email: Email): Effect.Effect<string, MissingEmailLink> {
	const link = email.text.match(/https?:\/\/[^\s<>]+/u)?.[0];
	return link === undefined ? Effect.fail(new MissingEmailLink({ subject: email.subject })) : Effect.succeed(link);
}
