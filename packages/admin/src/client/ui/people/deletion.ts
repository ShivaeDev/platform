import { Schema } from "effect";
import { UiSchema } from "effect/ui";
import { Html } from "effect/ui/html";
import { GoTo } from "@shivaedev/client/ui/GoTo.ts";
import { send } from "@shivaedev/client/ui/send.ts";
import { Button } from "@shivaedev/kit/Button.ts";
import { DELETION_REFUSALS } from "#client/refusalText.ts";
import type { UsersClient } from "#client/ui/people/list.ts";
import { UsersPage } from "#users/Page.ts";

const Message = UiSchema.TaggedEnum({ Deleted: {} });

export function deletion(users: UsersClient) {
	return Html.component({
		message: Message,
		model: Schema.Null,
		name: "AdminDeletion",
		props: Schema.Struct({ email: Schema.String, userId: Schema.String }),
	}).make({
		init: () => null,
		update: { Deleted: ($) => $.run(GoTo.make({ href: UsersPage.path })) },
		view: (h) => {
			const { email, userId } = h.props;
			return Button(h, "Delete this account", {
				asks: {
					confirm: "Confirm delete",
					description: "Their data is erased and they are signed out everywhere.",
					title: `Delete ${email}?`,
				},
				onDone: Message.Deleted(),
				runs: send(users.delete, { userId }, { failures: DELETION_REFUSALS }),
				variant: "outline",
			}).attr("aria-label", `Delete ${email}`);
		},
	});
}
