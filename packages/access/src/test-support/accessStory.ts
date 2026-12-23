import { Effect, Schema } from "effect";
import { storyKit } from "@shivaedev/test-story/server/storyKit.ts";
import { hasPermission, type Permission } from "#permission.ts";
import { Access, AssignRoles, ReadAllUsers, ReadJobDetails, ReadJobs, ReadUsers } from "#test/policy.ts";

type RoleName = typeof Access.Role.Type;

interface AccessEngine {
	role: RoleName | undefined;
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

function signedInRole({ role }: AccessEngine) {
	return role === undefined ? Effect.die(new Error("Declare signedIn(role) before reading alice's grants")) : Effect.succeed(role);
}

export const accessStory = storyKit({
	create: (): AccessEngine => ({ role: undefined }),
	name: "application access",
	stages: ["session"],
	verbs: (engine) => ({
		resolve: (stored: string) => outcomeOf(Access.resolve(stored)),
		shownGrants: () => Effect.map(signedInRole(engine), (role) => grantedOf(Access.grants(role))),
	}),
});

export function signedIn(role: RoleName) {
	return accessStory.trait("session", `alice is already signed in as a ${role}`, (engine) => {
		engine.role = role;
	});
}
