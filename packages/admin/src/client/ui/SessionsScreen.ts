import { Effect, identity, Option, Schema } from "effect";
import type { Html } from "effect/ui/html";
import { endsSession } from "@shivaedev/client/ui/endsSession.ts";
import { part } from "@shivaedev/client/ui/part.ts";
import { appAuth } from "@shivaedev/client/ui/runningApp.ts";
import { send } from "@shivaedev/client/ui/send.ts";
import type { ContractClient } from "@shivaedev/contract/makeClient.ts";
import type { SessionListInput, SignedInSession } from "@shivaedev/identity/signedInSessions.ts";
import { Button } from "@shivaedev/kit/Button.ts";
import { EmptyState } from "@shivaedev/kit/EmptyState.ts";
import { Facts } from "@shivaedev/kit/Facts.ts";
import { Timestamp } from "@shivaedev/kit/Timestamp.ts";
import { pager } from "#client/ui/pager.ts";
import { SessionsPage } from "#sessions/Page.ts";

type SessionsClient = ContractClient<typeof SessionsPage.contract>;
type SessionCursor = NonNullable<typeof SessionListInput.Type.cursor>;

interface Listed {
	readonly own: string;
	readonly session: typeof SignedInSession.Type;
}

// Whoever ends the session they are in is signed out here as well.
function revocation({ revoke }: SessionsClient) {
	return Effect.fnUntraced(function* ({ id, own }: { readonly id: string; readonly own: string }) {
		const revoked = revoke.run({ id });
		return yield* id === own ? endsSession(yield* appAuth, revoked) : revoked;
	});
}

function sessionRow<M>(h: Html.H<M>, revokes: ReturnType<typeof revocation>, { own, session }: Listed) {
	const { expiresAt, id, lastActivityAt, startedAt, user } = session;
	return h.li
		.key(id)
		.class("min-w-0 space-y-3 p-4 wrap-anywhere")
		.children(
			h.div.class("flex flex-wrap items-start justify-between gap-3").children(
				h.div
					.class("min-w-0 flex-1 basis-40")
					.children(
						h.p.class("font-medium").children(user.name),
						h.p.class("text-muted-foreground text-sm").children(user.email),
						id === own && h.p.class("mt-1 text-sm font-medium").children("Your current session"),
					),
				Button(h, "Revoke session", {
					asks: {
						confirm: "Confirm revoke",
						description: id === own ? "This signs you out." : "Whoever uses it has to sign in again.",
						title: `End the session for ${user.email}?`,
					},
					runs: send(revokes, { id, own }, { rejections: { NotFound: () => "Could not revoke the session. Refresh and try again." } }),
					variant: "outline",
				}).attr("aria-label", `Revoke session for ${user.email}`),
			),
			Facts(h, [
				["Started", Timestamp(h, startedAt)],
				["Last activity", Timestamp(h, lastActivityAt)],
				["Expires", Timestamp(h, expiresAt)],
			]),
		);
}

// Who is signed in. `own` is the session of whoever looks, because ending that one signs them out.
export const SessionsScreen = part("AdminSessions", {
	contract: SessionsPage.contract,
	props: { own: Schema.String },
	queries: ({ api, cursors }) => {
		const cursor = cursors.at(-1);
		return { page: api.list.query({ ...(cursor === undefined ? {} : { cursor }), limit: 20 }) };
	},
	state: { cursors: identity<readonly SessionCursor[]>([]) },
	view: (h, { api, cursors, own, page: { next, sessions: listed }, refresh, refreshing, set }) => {
		const rows = listed.map((session) => sessionRow(h, revocation(api), { own, session }));
		return h.section
			.class("min-w-0 space-y-4")
			.attr("aria-label", "Signed-in sessions")
			.children(
				Button(h, "Refresh sessions", { disabled: refreshing, variant: "outline" }).on("click", refresh),
				listed.length === 0
					? EmptyState(h, "No signed-in sessions.", { description: "Everybody who signs in shows up here." })
					: h.ul.class("bg-card min-w-0 divide-y rounded-lg border").attr("aria-label", "Sessions").children(rows),
				pager(h, {
					label: "Session pages",
					next: Option.getOrUndefined(Option.map(next, (cursor) => set({ cursors: [...cursors, cursor] }))),
					previous: cursors.length === 0 ? undefined : set({ cursors: cursors.slice(0, -1) }),
					refreshing,
					things: " sessions",
				}),
			);
	},
});
