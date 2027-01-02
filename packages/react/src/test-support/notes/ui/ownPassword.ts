import { Redacted, Schema } from "effect";
import { UiSchema } from "effect/ui";
import { Html } from "effect/ui/html";
import { send } from "@shivaedev/client/ui/send.ts";
import type { BrowserAuth } from "#test/notes/browserAuth.ts";
import { unheard } from "#test/notes/ui/unheard.ts";

const Message = UiSchema.TaggedEnum({ Pressed: {} });
const typed = { currentPassword: Redacted.make("the-old-password"), newPassword: Redacted.make("a-new-password") };

export function ownPassword({ changePassword }: Pick<BrowserAuth, "changePassword">) {
	return Html.component({ message: Message, model: Schema.Null, name: "OwnPassword" }).make({
		init: () => null,
		update: ($) => $.run(send(changePassword, typed, { says: "Password changed." }).pipe(unheard)),
		view: (h) => h.button.attr("type", "button").on("click", Message.Pressed()).children("Change password"),
	});
}
