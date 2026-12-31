import { Schema } from "effect";
import { Command, Component, UiSchema } from "effect/ui";
import { Html } from "effect/ui/html";
import { Session } from "@shivaedev/client/ui/Session.ts";
import { SignOut } from "@shivaedev/client/ui/SignOut.ts";
import { sends } from "@shivaedev/client/ui/sends.ts";
import { SignedInSession } from "@shivaedev/identity/signedInSessions.ts";
import { Confirm } from "@shivaedev/kit/Confirm.ts";
import { type SessionsClient, sessionList } from "#client/ui/sessionList.ts";

const Message = UiSchema.TaggedEnum({
	Cancelled: {},
	Confirmed: {},
	Picked: { session: Schema.toType(SignedInSession) },
	Refused: {},
	Revoked: {},
	Turned: { cursors: Schema.Array(Schema.Any) },
});

// The question keeps its session after it is answered, so its words stay while it closes.
const Model = Schema.Struct({
	asking: Schema.Boolean,
	cursors: Schema.Array(Schema.Any),
	refused: Schema.Boolean,
	revoking: Schema.Boolean,
	session: Schema.NullOr(Schema.toType(SignedInSession)),
});

export function sessionsScreen(sessions: SessionsClient) {
	const List = sessionList(sessions);
	const revoke = sends(sessions.revoke, { onFailure: () => Message.Refused(), onSuccess: () => Message.Revoked(), silent: true });
	return Html.component({ message: Message, model: Model, name: "AdminSessions", reads: { own: Session } }).make({
		init: () => ({ asking: false, cursors: [], refused: false, revoking: false, session: null }),
		update: {
			Cancelled: ($) => $.evolve({ asking: false }),
			Confirmed: ($) => {
				const { revoking, session } = $.model;
				return session === null || revoking ? $.model : $.evolve({ refused: false, revoking: true }).run(revoke({ id: session.id }));
			},
			Picked: ($, { session }) => $.evolve({ asking: true, refused: false, session }),
			Refused: ($) => $.evolve({ refused: true, revoking: false }),
			Revoked: ($) => {
				const next = $.evolve({ asking: false, revoking: false });
				return $.model.session?.id === $.reads.own.session?.id
					? next.run(SignOut.make().pipe(Command.match({ onFailure: () => Component.noop, onSuccess: () => Component.noop })))
					: next;
			},
			Turned: ($, { cursors }) => $.evolve({ asking: false, cursors }),
		},
		view: (h, { asking, cursors, refused, revoking, session }) => {
			const own = h.reads.own.session?.id;
			return h.section.attr("aria-label", "Signed-in sessions").children(
				List(h, {
					onEmit: {
						Picked: ({ session: picked }) => Message.Picked({ session: picked }),
						WentBack: () => Message.Turned({ cursors: cursors.slice(0, -1) }),
						WentOn: ({ cursor }) => Message.Turned({ cursors: [...cursors, cursor] }),
					},
					props: { cursor: cursors.at(-1), own },
				}),
				Confirm(h, {
					busy: revoking,
					confirm: "Confirm revoke",
					description: session?.id === own ? "This signs you out." : "Whoever uses it has to sign in again.",
					destructive: true,
					error: refused ? "Could not revoke the session. Refresh and try again." : undefined,
					onCancel: Message.Cancelled(),
					onConfirm: Message.Confirmed(),
					open: asking,
					title: `End the session for ${session?.user.email}?`,
				}),
			);
		},
	});
}
