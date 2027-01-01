import { Array, Effect, Order } from "effect";
import { JobsPage } from "@shivaedev/admin/jobs/Page.ts";
import { UsersPage } from "@shivaedev/admin/users/Page.ts";
import { makeClient } from "@shivaedev/contract/makeClient.ts";
import { answered } from "@shivaedev/test-story/server/answers.ts";
import { storyKit } from "@shivaedev/test-story/server/storyKit.ts";
import type { AppAccess } from "#AppAccess.ts";
import { postgres } from "#test-support/postgres.ts";
import { startHost } from "#test-support/startHost.ts";

const pages = { jobs: JobsPage.contract, users: UsersPage.contract };

export const foundationAdmin = storyKit({
	...postgres,
	*create() {
		return { host: yield* startHost() };
	},
	inspect: ({ host }) => ({ baseUrl: host.baseUrl }),
	name: "foundation admin",
	stages: ["accounts"],
	verbs: ({ host }, story) => {
		const adminOf = Effect.fn("FoundationAdmin.adminOf")(function* (name: string) {
			const { protocol } = yield* name === "visitor" ? host.visitor() : host.signedIn(name);
			return yield* makeClient(pages, { protocol }).client;
		});
		return {
			jobHealth: Effect.fn("FoundationAdmin.jobHealth")(function* (name: string) {
				story.tell(`${name} reads the job health page`);
				const admin = yield* adminOf(name);
				return yield* answered(
					Effect.map(admin["admin.jobs.health"](), ({ activeTotal, failedTotal }) => ({ active: activeTotal, failed: failedTotal })),
				);
			}),
			queues: Effect.fn("FoundationAdmin.queues")(function* (name: string) {
				story.tell(`${name} reads which queues the jobs page has`);
				const admin = yield* adminOf(name);
				return yield* answered(Effect.map(admin["admin.jobs.queues"](), (queues) => queues.map((queue) => queue.name)));
			}),
			users: Effect.fn("FoundationAdmin.users")(function* (name: string) {
				story.tell(`${name} reads the users page`);
				const admin = yield* adminOf(name);
				return yield* answered(
					Effect.map(admin["admin.users.list"]({ limit: 20 }), ({ users }) =>
						Array.sort(
							users.map(({ email }) => email),
							Order.String,
						),
					),
				);
			}),
		};
	},
});

export function signedInAs(name: string, role: typeof AppAccess.Role.Type) {
	return foundationAdmin.trait("accounts", `${name} is signed in with the ${role} role`, function* ({ host }) {
		yield* host.signedIn(name, { role });
	});
}
