import { Schema } from "effect";
import { UiSchema } from "effect/ui";
import { Html } from "effect/ui/html";
import { returnPath } from "@shivaedev/client/returnPath.ts";
import { GoTo } from "@shivaedev/client/ui/GoTo.ts";
import { sends } from "@shivaedev/client/ui/sends.ts";
import { Button } from "@shivaedev/kit/Button.ts";
import { Stack } from "@shivaedev/kit/Stack.ts";
import type { AccountAuth } from "#AccountAuth.ts";
import { ConfirmationAnswer, confirmationAnswer } from "#confirmation/answer.ts";
import { pageAddress } from "#pageAddress.ts";
import { unconfirmedNote } from "#settings/unconfirmedNote.ts";

const Message = UiSchema.TaggedEnum({ Answered: { answer: ConfirmationAnswer }, Asked: {}, Continued: {} });

const WORDS = {
	approved: ["Change approved", "Now open the link we sent to your new address."],
	checking: ["Confirming your email…", "One moment."],
	confirmed: ["Confirming your email…", "One moment."],
	foreign: ["This link is for another account", "Sign out of this account first. Then open the link again."],
	spent: ["This link doesn't work anymore", "This link has expired or was already used."],
	unanswered: ["We couldn't confirm your email", "The server did not answer. Your link still works."],
} as const;

function openedLink() {
	const { href, search } = pageAddress();
	const asked = new URLSearchParams(search);
	return {
		link: { approves: asked.get("step") === "approve", token: asked.get("token") ?? "" },
		next: returnPath(asked.get("callbackURL") ?? "/", href),
	};
}

// The page at /confirm-email, where the links in the mails about an address lead.
export function confirmEmail(auth: AccountAuth) {
	const confirms = sends(
		{ name: "Account.confirmEmail", run: confirmationAnswer(auth) },
		{
			onSuccess: (answer) => Message.Answered({ answer }),
			says: ({ stage }) => (stage === "confirmed" ? { message: "Email confirmed" } : undefined),
		},
	);
	const Unconfirmed = unconfirmedNote(auth);
	return Html.component({
		message: Message,
		model: Schema.Struct({
			answer: Schema.NullOr(ConfirmationAnswer),
			link: Schema.Struct({ approves: Schema.Boolean, token: Schema.String }),
			next: Schema.String,
		}),
		name: "ConfirmEmail",
	}).make({
		init: ($) => {
			const opened = openedLink();
			return $.set({ ...opened, answer: null }).run(confirms(opened.link));
		},
		update: {
			Answered: ($, { answer }) => {
				const next = $.evolve({ answer });
				return answer.stage === "confirmed" ? next.run(GoTo.make({ href: $.model.next })) : next;
			},
			Asked: ($) => $.evolve({ answer: null }).run(confirms($.model.link)),
			Continued: ($) => $.run(GoTo.make({ href: $.model.next })),
		},
		view: (h, { answer, next }) => {
			const stage = answer?.stage ?? "checking";
			const [title, words] = WORDS[stage];
			const resend = stage === "spent" && answer !== null && answer.sendsTo !== null && Unconfirmed?.(h, { props: { email: answer.sendsTo, next } });
			const goesOn = !resend && (stage === "approved" || stage === "foreign" || stage === "spent");
			return Stack(h)
				.attr("aria-busy", stage === "checking" || stage === "confirmed" ? "true" : undefined)
				.children(
					h.h1.children(title),
					h.p.attr("role", "status").children(words),
					resend,
					stage === "unanswered" && Button(h).on("click", Message.Asked()).children("Try again"),
					goesOn && Button(h).on("click", Message.Continued()).children("Continue"),
				);
		},
	});
}
