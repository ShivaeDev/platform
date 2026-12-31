import { Schema } from "effect";
import { UiSchema } from "effect/ui";
import { Html } from "effect/ui/html";
import { peopleList, type RoleName, type UsersClient } from "#client/ui/people/list.ts";

const Message = UiSchema.TaggedEnum({ Turned: { cursors: Schema.Array(Schema.Any) } });

export function peopleScreen(users: UsersClient, roleName: RoleName) {
	const List = peopleList(users, roleName);
	return Html.component({ message: Message, model: Schema.Struct({ cursors: Schema.Array(Schema.Any) }), name: "AdminPeople" }).make({
		init: () => ({ cursors: [] }),
		update: { Turned: ($, { cursors }) => $.set({ cursors }) },
		view: (h, { cursors }) =>
			List(h, {
				onEmit: {
					WentBack: () => Message.Turned({ cursors: cursors.slice(0, -1) }),
					WentOn: ({ cursor }) => Message.Turned({ cursors: [...cursors, cursor] }),
				},
				props: { cursor: cursors.at(-1) },
			}),
	});
}
