import { Option, Schema } from "effect";
import { UiSchema } from "effect/ui";
import type { Html } from "effect/ui/html";
import { queryView } from "@shivaedev/client/ui/queryView.ts";
import type { ContractClient } from "@shivaedev/contract/makeClient.ts";
import { type SessionListInput, SignedInSession } from "@shivaedev/identity/signedInSessions.ts";
import { Button } from "@shivaedev/kit/Button.ts";
import { EmptyState } from "@shivaedev/kit/EmptyState.ts";
import { facts } from "#client/ui/facts.ts";
import { timestamp } from "#client/ui/timestamp.ts";
import type { SessionsPage } from "#sessions/Page.ts";

export type SessionsClient = ContractClient<typeof SessionsPage.contract>;
export type SessionCursor = NonNullable<typeof SessionListInput.Type.cursor>;

export const SessionListEvents = UiSchema.TaggedEnum({
	Picked: { session: Schema.toType(SignedInSession) },
	WentBack: {},
	WentOn: { cursor: Schema.Any },
});

interface Shown {
	readonly cursor: SessionCursor | undefined;
	readonly own: string | undefined;
}

type Session = typeof SignedInSession.Type;

function sessionRow<M>(h: Html.H<M>, session: Session, own: string | undefined, pressed: M) {
	const { expiresAt, id, lastActivityAt, startedAt, user } = session;
	return h.li
		.key(id)
		.class("min-w-0 space-y-3 p-4 wrap-anywhere")
		.children(
			h.div.class("flex flex-wrap items-start justify-between gap-3").children(
				h.div
					.class("min-w-0")
					.children(
						h.p.class("font-medium").children(user.name),
						h.p.class("text-muted-foreground text-sm").children(user.email),
						id === own && h.p.class("mt-1 text-sm font-medium").children("Your current session"),
					),
				Button(h, { variant: "outline" })
					.attr("aria-label", `Revoke session for ${user.email}`)
					.on("click", () => pressed)
					.children("Revoke session"),
			),
			facts(h, [
				["Started", timestamp(h, startedAt)],
				["Last activity", timestamp(h, lastActivityAt)],
				["Expires", timestamp(h, expiresAt)],
			]),
		);
}

export function sessionList(sessions: SessionsClient) {
	return queryView({
		events: SessionListEvents,
		name: "AdminSessionList",
		queries: ({ cursor }: Shown) => ({ page: sessions.list.query({ ...(cursor === undefined ? {} : { cursor }), limit: 20 }) }),
		view: (h, { page }, { props: { cursor, own }, refresh, refreshing }) => {
			const next = Option.getOrUndefined(page.next);
			function pageButton(words: string, message: typeof SessionListEvents.Type | undefined) {
				const usable = message !== undefined && !refreshing;
				return Button(h, { variant: "outline" })
					.attr("aria-disabled", usable ? undefined : "true")
					.on("click", () => (usable ? message : undefined))
					.children(words);
			}
			return h.div.class("min-w-0 space-y-4").children(
				Button(h, { variant: "outline" })
					.attr("aria-disabled", refreshing ? "true" : undefined)
					.on("click", () => (refreshing ? undefined : refresh))
					.children("Refresh sessions"),
				page.sessions.length === 0
					? EmptyState(h, { description: "Everybody who signs in shows up here.", title: "No signed-in sessions." })
					: h.ul
							.class("bg-card min-w-0 divide-y rounded-lg border")
							.attr("aria-label", "Sessions")
							.children(...page.sessions.map((session) => sessionRow(h, session, own, SessionListEvents.Picked({ session })))),
				h.nav
					.class("mt-4 flex flex-wrap gap-3")
					.attr("aria-label", "Session pages")
					.children(
						pageButton("Previous sessions", cursor === undefined ? undefined : SessionListEvents.WentBack()),
						pageButton("Next sessions", next === undefined ? undefined : SessionListEvents.WentOn({ cursor: next })),
					),
			);
		},
	});
}
