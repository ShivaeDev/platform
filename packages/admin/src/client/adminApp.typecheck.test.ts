import { expectTypeOf } from "vitest";
import { clientModule } from "@shivaedev/react/client/module.ts";
import { type AdminAreaRoute, adminScreen } from "#client/adminApp.ts";
import { Jobs, Users } from "#test/pages.ts";

const jobsModule = clientModule({}, () => ({}), {
	admin: [adminScreen(Jobs, () => ({ component: () => null, detail: { component: () => null } }))],
});
const usersModule = clientModule({}, () => ({}), { admin: [adminScreen(Users, () => ({ component: () => null }))] });
const plainModule = clientModule({}, () => ({}));

type Paths<TModules extends readonly (typeof plainModule)[]> = Extract<AdminAreaRoute<TModules>["path"], `/admin/${string}`>;

expectTypeOf<Paths<[typeof jobsModule, typeof plainModule, typeof usersModule]>>().toEqualTypeOf<
	"/admin/jobs" | "/admin/jobs/$id" | "/admin/users"
>();
expectTypeOf<Paths<[typeof plainModule]>>().toEqualTypeOf<never>();

// @ts-expect-error A module's admin part takes screens, not pages.
clientModule({}, () => ({}), { admin: [Users] });
