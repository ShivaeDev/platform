import { Effect, identity, Schema } from "effect";
import { Component } from "effect/ui";
import { part } from "@shivaedev/client/ui/part.ts";
import { send } from "@shivaedev/client/ui/send.ts";
import type { AskedCode } from "@shivaedev/identity/mailedCode.ts";
import { Button } from "@shivaedev/kit/Button.ts";
import { Stack } from "@shivaedev/kit/Stack.ts";
import { actions } from "#account.ts";
import type { SignedOutPart } from "#signed-out/screen.ts";
import { askedBefore } from "#ways/askedBefore.ts";
import { EmailForm, NameForm } from "#ways/codeForms.ts";
import { anotherCode, enterCode, focusCode } from "#ways/enterCode.ts";
import { ProviderButtons } from "#ways/ProviderButtons.ts";
import { ProviderRefusal } from "#ways/ProviderRefusal.ts";

function forgetCode() {
	return Effect.flatMap(actions, (own) => own.forgetCode);
}

type Step =
	| { readonly at: "address" }
	| { readonly asked: AskedCode; readonly at: "code" }
	// Only somebody new gets here, with the code that they typed.
	| { readonly asked: AskedCode; readonly at: "name"; readonly code: string };

const START: Step = { at: "address" };

// Six digits by mail: an address, the code, and a name where the address is new here. Somebody whose phone closed the page while they read the
// mail comes back to the field for the code.
export function codePage(Screen: SignedOutPart) {
	return part("SignInWithCode", {
		props: { returnTo: Schema.String, signUp: Schema.Boolean },
		starts: ({ set }, before) =>
			before === undefined && askedBefore((asked) => (asked === null ? Component.noop : set({ step: { asked, at: "code" }, times: 1 }))),
		state: { step: identity<Step>(START), times: 0 },
		view: (h, { returnTo, set, signUp, step, times }) => {
			function onSent(sent: AskedCode) {
				return set({ step: { asked: sent, at: "code" }, times: times + 1 }, ...(step.at === "code" ? [focusCode.make()] : []));
			}
			if (step.at === "address") {
				return Screen(h, {
					props: {
						page: "SignIn",
						returnTo,
						title: "Sign in",
						words: `We email you a code. You need no password.${signUp ? " Are you new here? Start the same way." : ""}`,
					},
					slots: { content: Stack(h).children(ProviderRefusal(h, {}), EmailForm(h, { onDone: onSent }), ProviderButtons(h, {})) },
				});
			}
			const { asked } = step;
			const other = Button(h, "Use another email", { onDone: () => set({ step: START, times: 0 }), runs: send(forgetCode), variant: "outline" });
			if (step.at === "name") {
				return Screen(h, {
					props: {
						page: "SignInName",
						returnTo,
						title: "What is your name?",
						words: `${asked.email} has no account here yet. Did you join with another email? Then use that one.`,
					},
					slots: { content: Stack(h).children(NameForm(h, { asked, code: step.code }), other, anotherCode(h, { asked, onSent })) },
				});
			}
			const told = signUp ? `We sent six digits to ${asked.email}.` : `If ${asked.email} has an account, six digits are on their way.`;
			return Screen(h, {
				props: { page: "SignInCode", returnTo, title: "Enter your code" },
				slots: {
					content: Stack(h).children(
						enterCode(h, { asked, onDone: (code) => set(code === null ? {} : { step: { asked, at: "name", code } }), onSent, sentTo: told, times }),
						other,
					),
				},
			});
		},
	});
}
