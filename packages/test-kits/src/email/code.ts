import { Data, Effect } from "effect";
import type { Email } from "@shivaedev/email/Email.ts";

export class MissingEmailCode extends Data.TaggedError("MissingEmailCode")<{
	readonly subject: string;
}> {
	override get message(): string {
		return `The delivered email "${this.subject}" has no six digits in its subject`;
	}
}

// The six digits that somebody types to sign in.
export function emailCode({ subject }: Email): Effect.Effect<string, MissingEmailCode> {
	const code = subject.match(/\b\d{6}\b/u)?.[0];
	return code === undefined ? Effect.fail(new MissingEmailCode({ subject })) : Effect.succeed(code);
}
