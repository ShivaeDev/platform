// Meander's CMS: cms/src/client/routes/TestersPage.tsx. Each row says what came of its last press, and only one press runs at a time.
import { identity } from "effect";
import { page } from "@shivaedev/client/ui/page.ts";
import { send } from "@shivaedev/client/ui/send.ts";
import { Button } from "@shivaedev/kit/Button.ts";
import { Row } from "@shivaedev/kit/Row.ts";
import { api } from "#test/uses/api/api.ts";

export const TestersPage = page("/testers", {
	queries: () => ({ testers: api.testers.candidates.query() }),
	state: { synced: identity<number | null>(null), told: identity<Readonly<Record<string, string>>>({}) },
	title: "Testers",
	view: (h, { sending, set, synced, testers, title, told }) => {
		const syncs = sending(api.testers.syncRoles);
		const busy = syncs || sending(api.testers.invite);
		return h.main(
			h.h1(title),
			Button(h, syncs ? "Syncing…" : "Sync role holders", {
				disabled: busy,
				onDone: ({ changed }) => set({ synced: changed }),
				runs: send(api.testers.syncRoles, {}),
			}),
			synced !== null && !syncs && h.p(`${synced} changed.`),
			h.ul.attr("aria-label", "Testers").children(
				...testers.map(({ id, name }) => {
					const invites = sending(api.testers.invite, { id });
					return h.li.key(id).children(
						Row(h).children(
							name,
							Button(h, invites ? "Inviting…" : `Invite ${name}`, {
								disabled: busy,
								onDone: ({ status }) =>
									set({ told: (before) => ({ ...before, [id]: status === "sent" ? "Invite sent." : "Has no open messages." }) }),
								runs: send(api.testers.invite, { id }),
							}),
							!invites && told[id],
						),
					);
				}),
			),
		);
	},
	who: "signedIn",
});
