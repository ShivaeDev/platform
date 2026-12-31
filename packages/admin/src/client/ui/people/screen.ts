import { Schema } from "effect";
import * as Atom from "effect/reactivity/Atom";
import { UiAtom, UiSchema } from "effect/ui";
import { Html } from "effect/ui/html";
import type { UserCursor } from "@shivaedev/identity/users.ts";
import { peopleList, type UsersClient } from "#client/ui/people/list.ts";

const Message = UiSchema.TaggedEnum({ Turned: { cursors: Schema.Array(Schema.Any) } });

export function peopleScreen(users: UsersClient) {
	const List = peopleList(users);
	// Whoever opens a person from the third page comes back to the third page.
	const Turned = UiAtom.share(Atom.keepAlive(Atom.make<readonly (typeof UserCursor.Type)[]>([])), { name: "AdminPeopleTurned" });
	return Html.component({ message: Message, model: Schema.Null, name: "AdminPeople", reads: { cursors: Turned } }).make({
		init: () => null,
		update: { Turned: ($, { cursors }) => $.run(Turned.set(cursors)) },
		view: (h) => {
			const { cursors } = h.reads;
			return List(h, {
				onEmit: {
					WentBack: () => Message.Turned({ cursors: cursors.slice(0, -1) }),
					WentOn: ({ cursor }) => Message.Turned({ cursors: [...cursors, cursor] }),
				},
				props: { cursor: cursors.at(-1) },
			});
		},
	});
}
