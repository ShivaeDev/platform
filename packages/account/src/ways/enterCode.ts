import { Effect } from "effect";
import { Command, Component } from "effect/ui";
import { Html } from "effect/ui/html";
import { send } from "@shivaedev/client/ui/send.ts";
import type { AskedCode } from "@shivaedev/identity/mailedCode.ts";
import { Button } from "@shivaedev/kit/Button.ts";
import { Stack } from "@shivaedev/kit/Stack.ts";
import { CodeForm, sendCode } from "#ways/codeForms.ts";
import { focusField } from "#ways/focusField.ts";

interface Step<M> {
	readonly asked: AskedCode;
	readonly onDone: (newcomersCode: string | null) => M;
	readonly onSent: (asked: AskedCode) => M;
	readonly sentTo: string;
	readonly times: number;
}

const box = Html.ref("EnterCode", "div");

// Runs with each code that was sent. A screen reader then reads the field and what stands below it, and a phone offers the code from the mail.
export const focusCode = Command.make("Account.focusCode", {}, () => Effect.as(focusField(box), Component.noop));

export function anotherCode<M>(h: Html.H<M>, { asked, onSent }: Pick<Step<M>, "asked" | "onSent">) {
	return Button(h, "Send another code", { onDone: onSent, runs: send(sendCode, { email: asked.email }), variant: "outline" });
}

// The field for the code and the way to another one, which every place with the field needs once a code has ended. Each code gets an empty
// field: in a dialog that was left and opened again, the count alone would bring back what was typed for the code before.
export function enterCode<M>(h: Html.H<M>, { asked, onDone, onSent, sentTo, times }: Step<M>) {
	const told =
		times > 1
			? `You asked for ${times} codes. Only the newest one works.`
			: `${sentTo} Type them here within 10 minutes. No mail? Look in the spam folder.`;
	return Stack(h)
		.ref(box)
		.children(CodeForm(h, { asked, key: `${asked.until} ${times}`, onDone, told }), anotherCode(h, { asked, onSent }));
}
