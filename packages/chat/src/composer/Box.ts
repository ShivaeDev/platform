import { Effect, Equal, Predicate, Schema } from "effect";
import { Command, UiSchema } from "effect/ui";
import { Html, HtmlCommand } from "effect/ui/html";
import { hasFinger } from "@shivaedev/kit/pressing/hasFinger.ts";
import { newId } from "#adapters/newId.ts";
import { trusted } from "#adapters/trusted.ts";
import { ComposerMessage } from "#composer/Message.ts";
import { box, ChatField, sendButton, stopButton, suggestions, writingField } from "#composer/parts.ts";
import { sending } from "#composer/sending.ts";
import { Draft, written } from "#Draft.ts";
import { changeDraft, clearDraft, openDraft } from "#draft/change.ts";

const Look = Command.make("Chat.look", {}, () => Effect.succeed(ComposerMessage.Looked()));
const Submit = Command.make("Chat.submit", {}, () => Effect.succeed(ComposerMessage.Submitted()));

function argsOf(command: unknown): unknown {
	return Predicate.hasProperty(command, "args") ? command.args : undefined;
}

// The words stay in the draft until they went through, so nothing is lost when the page goes first. `arrived` are the ids of the messages that are
// there: words whose message is there have been sent, whatever became of the answer.
export const ComposerBox = Html.component({
	events: UiSchema.TaggedEnum({ Sent: { value: Schema.Unknown } }),
	message: ComposerMessage,
	model: Schema.Struct({
		failed: Schema.NullOr(Schema.String),
		fills: Schema.Int,
		sending: Schema.NullOr(Schema.Struct({ id: Schema.String, text: Schema.String })),
	}),
	name: "Composer",
	props: Schema.Struct({
		arrived: Schema.Array(Schema.String),
		busy: Schema.Boolean,
		draft: Schema.String,
		onDone: Schema.optional(Schema.Any),
		placeholder: Schema.optional(Schema.String),
		runs: Schema.Any,
		stops: Schema.optional(Schema.Any),
		suggests: Schema.Array(Schema.String),
		withoutText: Schema.Boolean,
		words: Schema.String,
	}),
	reads: {
		draft: { onChange: ({ fills, goes }) => ComposerMessage.Filled({ fills, goes }), provider: Draft, select: (_model, { draft }) => draft },
	},
	restore: false,
	slots: ["above", "beside"],
}).make({
	init: ($) => $.set({ failed: null, fills: 0, sending: null }).run(openDraft($.props.draft, () => ComposerMessage.Looked())),
	onPropsChange: ({ busy }, before) => (busy && !before.busy && hasFinger() ? ComposerMessage.Left() : ComposerMessage.Looked()),
	update: ($, message) => {
		const { arrived, busy, draft, onDone, runs, stops, withoutText } = $.props;
		const { sending: given } = $.model;
		const typed = $.reads.draft;
		const { went } = typed;
		function submit(text: string) {
			if (given !== null || busy || (text === "" && !withoutText)) {
				return $.model;
			}
			const again = runs({ id: typed.id, text });
			const isSame = went?.id !== typed.id || went.args === undefined || Equal.equals(went.args, argsOf(again));
			const id = isSame ? typed.id : newId();
			const made = isSame ? again : runs({ id, text });
			const runsNow = trusted<never>(sending(made, { id, onDone }));
			return Command.isUnmatched(made)
				? $.evolve({ failed: null, sending: { id, text } })
						.run(runsNow)
						.run(changeDraft(draft, ({ fills }) => ({ fills, goes: false, id, text, went: { args: argsOf(made), id, text } })))
				: $.evolve({ failed: null }).run(runsNow).run(clearDraft(draft, typed));
		}
		switch (message._tag) {
			case "Failed":
				return given?.id === message.id ? $.evolve({ failed: message.words, sending: null }) : $.model;
			case "Filled": {
				const next = $.evolve({ fills: message.fills });
				if (message.fills === $.model.fills) {
					return $.model;
				}
				return message.goes ? next.run(Submit.make()) : next.run(HtmlCommand.focus(ChatField, () => ComposerMessage.Looked()));
			}
			case "Left":
				// The keyboard makes room for the answer, but not under the fingers of somebody who writes on.
				return $.run(typed.text === "" || typed.id === went?.id ? HtmlCommand.blur(ChatField, () => ComposerMessage.Looked()) : Look.make());
			case "Looked":
				return went !== undefined && arrived.includes(went.id) ? $.evolve({ failed: null, sending: null }).run(clearDraft(draft, went)) : $.model;
			case "Sent": {
				const next = $.emit({ _tag: "Sent", value: message.value });
				return given?.id === message.id ? next.evolve({ sending: null }).run(clearDraft(draft, given)) : next;
			}
			case "Stopped":
				return $.run(trusted<never>(stops));
			case "Submitted":
				return submit(typed.text.trim());
			case "Suggested":
				return submit(message.text);
			default:
				return $.run(changeDraft(draft, ({ fills }) => ({ ...written(message.text, fills), went })));
		}
	},
	view: (h, { failed, sending: given }) => {
		const { busy, placeholder, stops, suggests, withoutText, words } = h.props;
		const { text } = h.reads.draft;
		const isSending = given !== null;
		const isEmpty = text.trim() === "";
		return h.form
			.class("chat-composer")
			.on("submit", ComposerMessage.Submitted())
			.children(
				suggests.length > 0 && isEmpty && !busy && !isSending && suggestions(h, suggests),
				box(h, {
					above: h.slots.above,
					beside: h.slots.beside,
					end: stops !== undefined && busy ? stopButton(h) : sendButton(h, { disabled: busy || (isEmpty && !withoutText), isSending }),
					field: writingField(h, { placeholder, text, words }),
				}),
				failed !== null && h.p.class("chat-failed").attr("role", "alert").children(failed),
			);
	},
});
