import { Schema } from "effect";
import { part } from "@shivaedev/client/ui/part.ts";
import { send } from "@shivaedev/client/ui/send.ts";
import { Button } from "@shivaedev/kit/Button.ts";
import { DELETION_REFUSALS } from "#client/refusalText.ts";
import { UsersPage } from "#users/Page.ts";

export const Deletion = part("AdminDeletion", {
	contract: UsersPage.contract,
	props: { email: Schema.String, userId: Schema.String },
	view: (h, { api, email, goTo, userId }) =>
		Button(h, "Delete this account", {
			asks: {
				confirm: "Confirm delete",
				description: "Their data is erased and they are signed out everywhere.",
				title: `Delete ${email}?`,
			},
			onDone: goTo(UsersPage.path),
			runs: send(api.delete, { userId }, { rejections: DELETION_REFUSALS }),
			variant: "outline",
		}).attr("aria-label", `Delete ${email}`),
});
