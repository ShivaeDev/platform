import { Effect } from "effect";
import { assignRole } from "@shivaedev/identity/server/better-auth/assignRole.ts";
import { type Engine, person } from "#test/host.ts";
import { Roles } from "#test/tools.ts";

// Better Auth's server API, because identity's mount serves none of its admin addresses.
export function adminVerbs(engine: Engine, tell: (line: string) => void) {
	function adminCall(admin: string, name: string) {
		return { body: { userId: person(engine, name).id }, headers: new Headers({ cookie: person(engine, admin).cookie }) };
	}
	return {
		bans: (admin: string, name: string) =>
			Effect.suspend(() => {
				tell(`${admin} bans ${name}`);
				return Effect.promise(() => engine.auth.api.banUser(adminCall(admin, name)));
			}),
		removesAccount: (admin: string, name: string) =>
			Effect.suspend(() => {
				tell(`${admin} removes ${name}'s account`);
				return Effect.promise(() => engine.auth.api.removeUser(adminCall(admin, name)));
			}),
		stepsDown: (name: string) =>
			Effect.suspend(() => {
				tell(`${name} steps down from admin to user through identity’s operator verb`);
				return assignRole({ roles: Roles }, person(engine, name).id, "user").pipe(Effect.asVoid);
			}),
	};
}
