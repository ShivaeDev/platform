import { Schema } from "effect";
import * as Atom from "effect/reactivity/Atom";
import { Command, Component, UiSchema } from "effect/ui";
import { Html } from "effect/ui/html";
import { contractView } from "@shivaedev/client/ui/contractView.ts";
import { Session } from "@shivaedev/client/ui/Session.ts";
import { SignOut } from "@shivaedev/client/ui/SignOut.ts";
import { type SessionsClient, sessionList } from "#client/ui/sessionList.ts";
import { SessionsPage } from "#sessions/Page.ts";

const Message = UiSchema.TaggedEnum({ Revoked: { id: Schema.String }, Turned: { cursors: Schema.Array(Schema.Any) } });

const leaves = SignOut.make().pipe(Command.match({ onFailure: () => Component.noop, onSuccess: () => Component.noop }));

function sessionsScreen(sessions: SessionsClient) {
	const List = sessionList(sessions);
	return Html.component({
		message: Message,
		model: Schema.Struct({ cursors: Schema.Array(Schema.Any) }),
		name: "AdminSessions",
		reads: { own: Session },
	}).make({
		init: () => ({ cursors: [] }),
		update: {
			Revoked: ($, { id }) => (id === $.reads.own.session?.id ? $.run(leaves) : $.model),
			Turned: ($, { cursors }) => $.set({ cursors }),
		},
		view: (h, { cursors }) =>
			h.section.attr("aria-label", "Signed-in sessions").children(
				List(h, {
					onEmit: {
						Revoked: ({ id }) => Message.Revoked({ id }),
						WentBack: () => Message.Turned({ cursors: cursors.slice(0, -1) }),
						WentOn: ({ cursor }) => Message.Turned({ cursors: [...cursors, cursor] }),
					},
					props: { cursor: cursors.at(-1), own: h.reads.own.session?.id },
				}),
			),
	});
}

const screenOf = Atom.family(sessionsScreen);
export const SessionsScreen = contractView("AdminSessionsScreen", SessionsPage.contract, (h, api) => screenOf(api)(h, {}));
