import { Schema } from "effect";
import { UiSchema } from "effect/ui";
import { Html } from "effect/ui/html";
import { GoTo } from "@shivaedev/client/ui/GoTo.ts";
import { sends } from "@shivaedev/client/ui/sends.ts";
import { Button } from "@shivaedev/kit/Button.ts";
import { Confirm } from "@shivaedev/kit/Confirm.ts";
import { deletionRefusal } from "#client/refusalText.ts";
import type { UsersClient } from "#client/ui/people/list.ts";
import { UsersPage } from "#users/Page.ts";

const Message = UiSchema.TaggedEnum({ Asked: {}, Cancelled: {}, Confirmed: {}, Deleted: {}, Refused: { words: Schema.String } });

export function deletion(users: UsersClient) {
	const remove = sends(users.delete, {
		onFailure: (cause) => Message.Refused({ words: deletionRefusal(cause) }),
		onSuccess: () => Message.Deleted(),
		silent: true,
	});
	return Html.component({
		message: Message,
		model: Schema.Struct({ asking: Schema.Boolean, deleting: Schema.Boolean, refused: Schema.UndefinedOr(Schema.String) }),
		name: "AdminDeletion",
		props: Schema.Struct({ email: Schema.String, userId: Schema.String }),
	}).make({
		init: () => ({ asking: false, deleting: false, refused: undefined }),
		update: {
			Asked: ($) => $.set({ asking: true, deleting: false, refused: undefined }),
			Cancelled: ($) => $.evolve({ asking: false }),
			Confirmed: ($) => ($.model.deleting ? $.model : $.evolve({ deleting: true, refused: undefined }).run(remove({ userId: $.props.userId }))),
			Deleted: ($) => $.evolve({ asking: false }).run(GoTo.make({ href: UsersPage.path })),
			Refused: ($, { words }) => $.evolve({ deleting: false, refused: words }),
		},
		view: (h, { asking, deleting, refused }) =>
			h.div.children(
				Button(h, { variant: "outline" }).attr("aria-label", `Delete ${h.props.email}`).on("click", Message.Asked()).children("Delete this account"),
				Confirm(h, {
					busy: deleting,
					confirm: "Confirm delete",
					description: "Their data is erased and they are signed out everywhere.",
					destructive: true,
					error: refused,
					onCancel: Message.Cancelled(),
					onConfirm: Message.Confirmed(),
					open: asking,
					title: `Delete ${h.props.email}?`,
				}),
			),
	});
}
