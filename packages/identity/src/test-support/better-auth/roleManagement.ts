import { Effect } from "effect";
import * as Reactivity from "effect/reactivity/Reactivity";
import { storyKit } from "@shivaedev/test-story/server/storyKit.ts";
import { type ManagedRole, type Person, roleManagementHost } from "#test/better-auth/roleManagementHost.ts";
import { storyClock, withIdentityDatabase } from "#test/clock.ts";
import { postgres, testDatabase } from "#test/postgres.ts";

export const roleManagement = storyKit({
	around: withIdentityDatabase,
	clock: storyClock,
	create: () => roleManagementHost().pipe(Effect.provide(Reactivity.layer)),
	layer: postgres,
	name: "framework role management",
	runIf: testDatabase,
	stages: [],
	verbs: (host, story) => ({
		changeOnUsersPage: (person: Person, role: ManagedRole) => {
			story.tell(`alice assigns ${role} to ${person} through the users page RPC`);
			return host.changeOnUsersPage(person, role);
		},
		seedRole: (person: Person, role: ManagedRole) => {
			story.tell(`an operator seed assigns ${role} to ${person} through identity`);
			return host.seedRole(person, role);
		},
		sessionRole: host.sessionRole,
	}),
});
