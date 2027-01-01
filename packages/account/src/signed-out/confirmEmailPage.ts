import { identity } from "effect";
import { Command, Component } from "effect/ui";
import { GoTo } from "@shivaedev/client/ui/GoTo.ts";
import { part } from "@shivaedev/client/ui/part.ts";
import { send } from "@shivaedev/client/ui/send.ts";
import { Button } from "@shivaedev/kit/Button.ts";
import { Stack } from "@shivaedev/kit/Stack.ts";
import { accountRoutes } from "#accountRoutes.ts";
import { type ConfirmationAnswer, confirmationAnswer } from "#confirmation/answer.ts";
import { wantedPage } from "#pageAddress.ts";
import { ConfirmationNote } from "#settings/ConfirmationNote.ts";
import type { SignedOutPart } from "#signed-out/screen.ts";

const WORDS = {
	approved: ["ConfirmEmailApproved", "Change approved", "Now open the link we sent to your new address."],
	checking: ["ConfirmEmail", "Confirming your email…", "One moment."],
	confirmed: ["ConfirmEmail", "Confirming your email…", "One moment."],
	foreign: ["ConfirmEmailForeign", "This link is for another account", "Sign out of this account first. Then open the link again."],
	signIn: [
		"ConfirmEmailSignIn",
		"Sign in to confirm your email",
		"If you don't have an account here, close this page. Changing your email? Sign in with the old one.",
	],
	spent: ["ConfirmEmailSpent", "This link doesn't work anymore", "This link has expired or was already used."],
	unanswered: ["ConfirmEmailUnanswered", "We couldn't confirm your email", "Check your connection and try again. Your link still works."],
} as const;

function confirms({ step, token = "" }: { readonly step?: string; readonly token?: string }) {
	return send(
		confirmationAnswer,
		{ approves: step === "approve", token },
		{ says: ({ stage }) => (stage === "confirmed" ? "Email confirmed" : undefined) },
	);
}

// The sign-in page leads back here, and by then the link has what it was missing.
function signInFor(link: Readonly<Record<string, string | undefined>>) {
	const search = new URLSearchParams(Object.entries(link).flatMap(([name, value]) => (value === undefined ? [] : [[name, value]])));
	return `${accountRoutes.SignIn.path}?${new URLSearchParams({ returnTo: `${accountRoutes.ConfirmEmail.path}?${search}` })}`;
}

export function confirmEmailPage(Screen: SignedOutPart) {
	return part("ConfirmEmailPage", {
		props: accountRoutes.ConfirmEmail.search,
		starts: ({ "callbackURL": wanted, set, ...link }, before) =>
			before === undefined
			&& confirms(link).pipe(
				Command.match({
					onFailure: () => Component.noop,
					onSuccess: (answer) => set({ answer }, ...(answer.stage === "confirmed" ? [GoTo.make({ href: wantedPage(wanted) })] : [])),
				}),
			),
		state: { answer: identity<ConfirmationAnswer | null>(null) },
		view: (h, { answer, "callbackURL": wanted, goTo, set, ...link }) => {
			const stage = answer?.stage ?? "checking";
			const [page, title, words] = WORDS[stage];
			const returnTo = wantedPage(wanted);
			const email = stage === "spent" ? (answer?.sendsTo ?? null) : null;
			const goesOn = email === null && (stage === "approved" || stage === "foreign" || stage === "spent");
			return Screen(h, {
				props: { page, returnTo, title, words },
				slots: {
					content: Stack(h)
						.attr("aria-busy", stage === "checking" || stage === "confirmed" ? "true" : undefined)
						.children(
							email !== null && ConfirmationNote(h, { props: { email, next: returnTo } }),
							stage === "unanswered" && Button(h, "Try again", { onDone: (again) => set({ answer: again }), runs: confirms(link) }),
							stage === "signIn" && Button(h, "Sign in").on("click", goTo(signInFor({ "callbackURL": wanted, step: link.step, token: link.token }))),
							goesOn && Button(h, "Continue").on("click", goTo(returnTo)),
						),
				},
			});
		},
	});
}
