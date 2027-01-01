import { Redacted } from "effect";
import type { State } from "#test/app/state.ts";

// The word in the newest link of this kind, as it stands in the mail.
export function latestToken({ mail }: State, kind: "ConfirmAccount" | "ResetPassword") {
	const message = mail.messages.findLast(({ _tag }) => _tag === kind);
	return message !== undefined && "token" in message ? Redacted.value(message.token) : "no-such-link";
}
