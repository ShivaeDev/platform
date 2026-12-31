import { Schema } from "effect";
import { UiSchema } from "effect/ui";
import { Html } from "effect/ui/html";
import { sends } from "@shivaedev/client/ui/sends.ts";
import { DirectoryUser } from "@shivaedev/identity/users.ts";
import { Select } from "@shivaedev/kit/Select.ts";
import { roleRefusal } from "#client/refusalText.ts";
import type { RoleName, UsersClient } from "#client/ui/people/list.ts";

const Message = UiSchema.TaggedEnum({ Changed: {}, Picked: { role: Schema.String }, Refused: { words: Schema.String } });

export function roleChoice(users: UsersClient, roleName: RoleName) {
	const change = sends(users.changeRole, {
		onFailure: (cause) => Message.Refused({ words: roleRefusal(cause) }),
		onSuccess: () => Message.Changed(),
		silent: true,
	});
	return Html.component({
		message: Message,
		model: Schema.Struct({ picked: Schema.NullOr(Schema.String), refused: Schema.NullOr(Schema.String) }),
		name: "AdminRoleChoice",
		props: Schema.Struct({ roles: Schema.Array(Schema.String), user: Schema.toType(DirectoryUser) }),
	}).make({
		init: () => ({ picked: null, refused: null }),
		update: {
			Changed: ($) => $.evolve({ picked: null }),
			Picked: ($, { role }) =>
				$.model.picked === null ? $.set({ picked: role, refused: null }).run(change({ role, userId: $.props.user.id })) : $.model,
			Refused: ($, { words }) => $.set({ picked: null, refused: words }),
		},
		view: (h, { picked, refused }) => {
			const { roles, user } = h.props;
			return h.div.class("space-y-2").children(
				Select(h)
					.attrs({ "aria-disabled": picked === null ? undefined : "true", "aria-label": `Role for ${user.email}` })
					.value(picked ?? user.role)
					.on("change", ({ value }) => Message.Picked({ role: value }))
					.children(...roles.map((role) => h.option.key(role).attr("value", role).children(roleName(role)))),
				refused !== null && h.p.class("text-destructive text-sm").attr("role", "alert").children(refused),
			);
		},
	});
}
