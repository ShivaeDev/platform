import { Schema } from "effect";
import { db } from "#test/uses/db.ts";
import { host } from "#test/uses/host/host.ts";
import { own } from "#test/uses/host/own.ts";
import type { GitHubUnavailable } from "#test/uses/host/refusals.ts";

const { command, query } = host;
const Id = { id: Schema.String };

export const tally = {
	repositories: {
		list: query("repositories.list", (_: undefined) => db.repositories),
		switchOn: command(
			"repositories.switchOn",
			{ ...Id, on: Schema.Boolean },
			({ id, on }) => {
				db.repositories = db.repositories.map((each) => (each.id === id ? { ...each, enabled: on } : each));
				return null;
			},
			own<GitHubUnavailable>(),
		),
	},
	testers: {
		candidates: query("testers.candidates", (_: undefined) => db.testers),
		invite: command("testers.invite", Id, ({ id }) => {
			db.invited.add(id);
			return { status: id === "bob" ? ("skipped" as const) : ("sent" as const) };
		}),
		syncRoles: command("testers.syncRoles", {}, () => ({ changed: 2 })),
	},
};
