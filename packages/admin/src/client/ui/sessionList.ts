import { Option, Schema } from "effect";
import { UiSchema } from "effect/ui";
import type { Html } from "effect/ui/html";
import { queryView } from "@shivaedev/client/ui/queryView.ts";
import { send } from "@shivaedev/client/ui/send.ts";
import type { ContractClient } from "@shivaedev/contract/makeClient.ts";
import type { SessionListInput, SignedInSession } from "@shivaedev/identity/signedInSessions.ts";
import { Button } from "@shivaedev/kit/Button.ts";
import { EmptyState } from "@shivaedev/kit/EmptyState.ts";
import { Facts } from "@shivaedev/kit/Facts.ts";
import { Timestamp } from "@shivaedev/kit/Timestamp.ts";
import { pager } from "#client/ui/pager.ts";
import type { SessionsPage } from "#sessions/Page.ts";

export type SessionsClient = ContractClient<typeof SessionsPage.contract>;
export type SessionCursor = NonNullable<typeof SessionListInput.Type.cursor>;

export const SessionListEvents = UiSchema.TaggedEnum({
	Revoked: { id: Schema.String },
	WentBack: {},
	WentOn: { cursor: Schema.Any },
});

interface Shown {
	readonly cursor: SessionCursor | undefined;
	readonly own: string | undefined;
}

interface Listed<M> {
	readonly onRevoked: M;
	readonly own: string | undefined;
	readonly session: typeof SignedInSession.Type;
}

function sessionRow<M>(h: Html.H<M>, revoke: SessionsClient["revoke"], { onRevoked, own, session }: Listed<M>) {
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
					onDone: onRevoked,
					runs: send(revoke, { id }, { failures: { NotFound: () => ({ message: "Could not revoke the session. Refresh and try again." }) } }),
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

export function sessionList(sessions: SessionsClient) {
	return queryView({
		events: SessionListEvents,
		name: "AdminSessionList",
		queries: ({ cursor }: Shown) => ({ page: sessions.list.query({ ...(cursor === undefined ? {} : { cursor }), limit: 20 }) }),
		view: (h, { cursor, own, page, refresh, refreshing }) => {
			const list = h.ul.class("bg-card min-w-0 divide-y rounded-lg border").attr("aria-label", "Sessions");
			const rows = page.sessions.map((session) =>
				sessionRow(h, sessions.revoke, { onRevoked: SessionListEvents.Revoked({ id: session.id }), own, session }),
			);
			const next = Option.getOrUndefined(page.next);
			return h.div.class("min-w-0 space-y-4").children(
				Button(h, "Refresh sessions", { disabled: refreshing, variant: "outline" }).on("click", refresh),
				page.sessions.length === 0
					? EmptyState(h, "No signed-in sessions.", { description: "Everybody who signs in shows up here." })
					: list.children(...rows),
				pager(h, {
					label: "Session pages",
					next: next === undefined ? undefined : SessionListEvents.WentOn({ cursor: next }),
					previous: cursor === undefined ? undefined : SessionListEvents.WentBack(),
					refreshing,
					things: " sessions",
				}),
			);
		},
	});
}
