import { Schema } from "effect";
import { UiSchema } from "effect/ui";
import { Html } from "effect/ui/html";
import { GoTo } from "@shivaedev/client/ui/GoTo.ts";
import { sends } from "@shivaedev/client/ui/sends.ts";
import { Button } from "@shivaedev/kit/Button.ts";
import { Stack } from "@shivaedev/kit/Stack.ts";
import { accountRoutes } from "#accountRoutes.ts";
import { ConfirmationAnswer, confirmationAnswer } from "#confirmation/answer.ts";
import { wantedPage } from "#pageAddress.ts";
import { ConfirmationNote } from "#settings/ConfirmationNote.ts";
import type { SignedOutPart } from "#signed-out/screen.ts";

const Message = UiSchema.TaggedEnum({ Answered: { answer: ConfirmationAnswer }, Asked: {}, Continued: {} });

const WORDS = {
	approved: ["ConfirmEmailApproved", "Change approved", "Now open the link we sent to your new address."],
	checking: ["ConfirmEmail", "Confirming your email…", "One moment."],
	confirmed: ["ConfirmEmail", "Confirming your email…", "One moment."],
	foreign: ["ConfirmEmailForeign", "This link is for another account", "Sign out of this account first. Then open the link again."],
	spent: ["ConfirmEmailSpent", "This link doesn't work anymore", "This link has expired or was already used."],
	unanswered: ["ConfirmEmailUnanswered", "We couldn't confirm your email", "Check your connection and try again. Your link still works."],
} as const;

const Search = Schema.Struct(accountRoutes.ConfirmEmail.search);

function linkIn({ step, token = "" }: typeof Search.Type) {
	return { approves: step === "approve", token };
}

const confirms = sends(
	{ name: "Account.confirmEmail", run: confirmationAnswer },
	{
		onSuccess: (answer) => Message.Answered({ answer }),
		says: ({ stage }) => (stage === "confirmed" ? { message: "Email confirmed" } : undefined),
	},
);

export function confirmEmailPage(Screen: SignedOutPart) {
	return Html.component({
		message: Message,
		model: Schema.Struct({ answer: Schema.NullOr(ConfirmationAnswer) }),
		name: "ConfirmEmailPage",
		props: Search,
	}).make({
		init: ($) => $.set({ answer: null }).run(confirms(linkIn($.props))),
		update: {
			Answered: ($, { answer }) => {
				const next = $.set({ answer });
				return answer.stage === "confirmed" ? next.run(GoTo.make({ href: wantedPage($.props.callbackURL) })) : next;
			},
			Asked: ($) => $.set({ answer: null }).run(confirms(linkIn($.props))),
			Continued: ($) => $.run(GoTo.make({ href: wantedPage($.props.callbackURL) })),
		},
		view: (h, { answer }) => {
			const stage = answer?.stage ?? "checking";
			const [page, title, words] = WORDS[stage];
			const returnTo = wantedPage(h.props.callbackURL);
			const email = stage === "spent" ? (answer?.sendsTo ?? null) : null;
			const goesOn = email === null && (stage === "approved" || stage === "foreign" || stage === "spent");
			return Screen(h, {
				props: { page, returnTo, title, words },
				slots: {
					content: Stack(h)
						.attr("aria-busy", stage === "checking" || stage === "confirmed" ? "true" : undefined)
						.children(
							email !== null && ConfirmationNote(h, { props: { email, next: returnTo } }),
							stage === "unanswered" && Button(h).on("click", Message.Asked()).children("Try again"),
							goesOn && Button(h).on("click", Message.Continued()).children("Continue"),
						),
				},
			});
		},
	});
}
