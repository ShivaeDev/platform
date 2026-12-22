import { Array, DateTime, Effect, Order } from "effect";
import { makeClient } from "@shivaedev/contract/makeClient.ts";
import { withIsolatedDatabase } from "@shivaedev/test-sql/server/withIsolatedDatabase.ts";
import { answered } from "@shivaedev/test-story/server/answers.ts";
import { httpVisitor } from "@shivaedev/test-story/server/httpVisitor.ts";
import { storyKit } from "@shivaedev/test-story/server/storyKit.ts";
import { foundation } from "#admin/foundation.ts";
import type { AppAccess } from "#AppAccess.ts";
import { startHost } from "#test-support/host.ts";
import { postgres, testDatabase } from "#test-support/postgres.ts";
import { signedInVisitor } from "#test-support/signedInVisitor.ts";

const pages = { jobs: foundation.JobsPage.contract, users: foundation.UsersPage.contract };

export const foundationAdmin = storyKit({
	around: withIsolatedDatabase,
	clock: Effect.runSync(DateTime.now),
	*create() {
		const host = yield* startHost();
		const visitor = yield* httpVisitor(host.baseUrl);
		return { host, people: new Map([["visitor", visitor]]) };
	},
	inspect: ({ host, people }) => ({ baseUrl: host.baseUrl, people: [...people.keys()] }),
	layer: postgres,
	name: "foundation admin",
	runIf: testDatabase,
	stages: ["accounts"],
	verbs: ({ people }, story) => {
		const adminOf = Effect.fn("FoundationAdmin.adminOf")(function* (name: string) {
			const person = people.get(name);
			if (person === undefined) {
				return yield* Effect.die(`Give the story signedInAs("${name}", role)`);
			}
			return yield* makeClient(pages, { protocol: person.protocol }).client;
		});
		return {
			jobHealth: Effect.fn("FoundationAdmin.jobHealth")(function* (name: string) {
				story.tell(`${name} reads the job health page`);
				const admin = yield* adminOf(name);
				return yield* answered(
					Effect.map(admin["admin.jobs.health"](), ({ activeTotal, failedTotal }) => ({ active: activeTotal, failed: failedTotal })),
				);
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
	return foundationAdmin.trait("accounts", `${name} is signed in with the ${role} role`, function* ({ host, people }) {
		people.set(name, yield* signedInVisitor(host, name, role));
	});
}
