import { Effect, Schema } from "effect";
import { storyKit } from "@shivaedev/test-story/server/storyKit.ts";
import { hasPermission, type Permission } from "#permission.ts";
import type { User } from "#roleSet.ts";
import { Access, AssignRoles, ReadAllUsers, ReadJobDetails, ReadJobs, ReadUsers } from "#test/policy.ts";

type RoleName = typeof Access.Role.Type;
type Owner = "alice" | "bob";

interface AccessEngine {
	user: User<RoleName> | undefined;
}

const DECLARED_PERMISSIONS = [ReadUsers, ReadAllUsers, AssignRoles, ReadJobs, ReadJobDetails];

function grantNames(permissions: readonly Permission[]): readonly string[] {
	return permissions.map(({ name, strength }) => (strength === "any" ? `${name}.any` : name));
}

function failureOf(error: unknown) {
	if (error instanceof Schema.SchemaError) {
		return "rejected as an undeclared role";
	}
	return `unexpected failure: ${String(error)}`;
}

function outcomeOf<A, E>(effect: Effect.Effect<A, E>) {
	return Effect.catch(effect, (error) => Effect.succeed(failureOf(error)));
}

function grantedOf(grants: readonly Permission[]) {
	return grantNames(DECLARED_PERMISSIONS.filter((permission) => hasPermission(grants, permission)));
}

function signedInUser(engine: AccessEngine) {
	return engine.user === undefined ? Effect.die(new Error("Declare signedIn(role) before reading alice's grants")) : Effect.succeed(engine.user);
}

export const accessStory = storyKit({
	create: (): AccessEngine => ({ user: undefined }),
	name: "application access",
	stages: ["session"],
	verbs: (engine) => ({
		checkRead: (owner: Owner) => Effect.sync(() => Access.canAccess(engine.user, ReadUsers, owner)),
		checkSignedOutRead: (user: null | undefined) => Effect.sync(() => Access.canAccess(user, ReadUsers, "alice")),
		resolve: (stored: string) => outcomeOf(Access.resolve(stored)),
		shownGrants: () => Effect.map(signedInUser(engine), (user) => grantedOf(Access.grants(user.role))),
	}),
});

export function signedIn(role: RoleName) {
	return accessStory.trait("session", `alice is already signed in as a ${role}`, (engine) => {
		engine.user = { id: "alice", role };
	});
}
