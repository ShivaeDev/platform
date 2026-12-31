import { Option, Schema } from "effect";
import { UiSchema } from "effect/ui";
import { Html } from "effect/ui/html";
import { contractView } from "@shivaedev/client/ui/contractView.ts";
import { queryView } from "@shivaedev/client/ui/queryView.ts";
import { Button } from "@shivaedev/kit/Button.ts";
import { EmptyState } from "@shivaedev/kit/EmptyState.ts";
import { Row } from "@shivaedev/kit/Row.ts";
import { entryCard, type InboxClient } from "#client/ui/admin/entryCard.ts";
import { Inbox } from "#generated/Inbox.ts";

const Turned = UiSchema.TaggedEnum({ Newer: {}, Older: { before: Schema.String } });

const Entries = queryView({
	events: Turned,
	name: "FeedbackEntries",
	queries: ({ before, inbox }: { readonly before: string | undefined; readonly inbox: InboxClient }) => ({
		page: inbox.entries.query(before === undefined ? {} : { cursor: before }),
	}),
	view: (h, { before, inbox, page: { entries, next } }) =>
		h.section.attr("aria-label", "Feedback").children(
			entries.length === 0
				? EmptyState(h, "No open feedback.", { description: "What people send you is here until you mark it as done." })
				: h.ul
						.class("grid min-w-0 gap-4")
						.attr("aria-label", "Feedback received")
						.children(entries.map((entry) => entryCard(h, inbox, entry))),
			(before !== undefined || Option.isSome(next))
				&& Row(h).children(
					Button(h, "Newer", { disabled: before === undefined, variant: "outline" }).on("click", Turned.Newer()),
					Button(h, "Older", { disabled: Option.isNone(next), variant: "outline" }).on(
						"click",
						Turned.Older({ before: Option.getOrElse(next, () => "") }),
					),
				),
		),
});

const Turning = Html.component({
	message: Turned,
	model: Schema.Struct({ before: Schema.Array(Schema.String) }),
	name: "FeedbackPages",
	props: Schema.Struct({ inbox: Schema.declare((_value): _value is InboxClient => true) }),
}).make({
	init: () => ({ before: [] }),
	update: {
		Newer: ($) => $.evolve({ before: (before) => before.slice(0, -1) }),
		Older: ($, { before }) => $.evolve({ before: (earlier) => [...earlier, before] }),
	},
	view: (h, { before }) =>
		Entries(h, {
			onEmit: { Newer: () => Turned.Newer(), Older: (older) => Turned.Older(older) },
			props: { before: before.at(-1), inbox: h.props.inbox },
		}),
});

// What people sent, to be drawn on a page of the admin area.
export const FeedbackInbox = contractView("FeedbackInbox", Inbox, (h, inbox) => Turning(h, { props: { inbox } }));
