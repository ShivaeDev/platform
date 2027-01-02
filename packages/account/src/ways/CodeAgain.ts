import { identity, Schema } from "effect";
import { Component } from "effect/ui";
import { part } from "@shivaedev/client/ui/part.ts";
import { send } from "@shivaedev/client/ui/send.ts";
import type { AskedCode } from "@shivaedev/identity/mailedCode.ts";
import { Button } from "@shivaedev/kit/Button.ts";
import { askedBefore } from "#ways/askedBefore.ts";
import { sendCode } from "#ways/codeForms.ts";
import { enterCode, focusCode } from "#ways/enterCode.ts";

// Shows with a new code that it is still them. The dialog around it goes on by itself, because the server then says that they signed in just now.
export const CodeAgain = part("CodeAgain", {
	props: { email: Schema.String },
	starts: ({ email, set }, before) =>
		before === undefined && askedBefore((asked) => (asked?.email === email ? set({ asked, times: 1 }, focusCode.make()) : Component.noop)),
	state: { asked: identity<AskedCode | null>(null), times: 0 },
	view: (h, { asked, email, set, times }) => {
		function onSent(sent: AskedCode) {
			return set({ asked: sent, times: times + 1 }, focusCode.make());
		}
		return asked === null
			? Button(h, "Send me a code", { onDone: onSent, runs: send(sendCode, { email }) })
			: enterCode(h, { asked, onDone: () => set({}), onSent, sentTo: `We sent six digits to ${email}.`, times });
	},
});
