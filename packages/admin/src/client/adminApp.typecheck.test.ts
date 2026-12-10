import type { ToOptions } from "@tanstack/react-router";
import { expectTypeOf } from "vitest";
import { contract } from "@shivaedev/contract/contract.ts";
import { queryRoute } from "@shivaedev/react/client/adapters/queryRoute.ts";
import { clientApp } from "@shivaedev/react/client/app.ts";
import { clientModule } from "@shivaedev/react/client/module.ts";
import type { SessionRouter } from "@shivaedev/react/client/sessionRouter.ts";
import type { ShellBrand, ShellState } from "@shivaedev/react/client/shellQuery.ts";
import { type AdminAreaRoute, adminApp, adminScreen } from "#client/adminApp.ts";
import { AdminShell } from "#test/AdminShell.tsx";
import { Jobs, Profile, Users } from "#test/pages.ts";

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

const adminArea = adminApp({ modules: [jobsModule, usersModule], shell: AdminShell });
const profileModule = clientModule({ profile: contract("app.profile", { queries: [Profile] }) }, ({ profile }) => ({
	shell: queryRoute(() => profile.profile.query()),
}));
const app = clientApp([profileModule, jobsModule, usersModule, adminArea.module]);
type Router = SessionRouter<typeof app>;

// The area's module adds no shell query, so the app's own shell query keeps its type beside it.
type ShellOf<TRouter> = TRouter extends ShellBrand<infer TShell> ? ShellState<TShell> : "not branded";
expectTypeOf<ShellOf<Router>["data"]>().toEqualTypeOf<string>();

// A link to an admin page asks only for its own path's params, though another admin page has a detail path.
export const users: ToOptions<Router, "/", "/admin/users"> = { to: "/admin/users" };
export const jobs: ToOptions<Router, "/", "/admin/jobs"> = { to: "/admin/jobs" };
export const job: ToOptions<Router, "/", "/admin/jobs/$id"> = { params: { id: "7" }, to: "/admin/jobs/$id" };
// @ts-expect-error A detail link still names its page's params.
export const jobWithoutId: ToOptions<Router, "/", "/admin/jobs/$id"> = { to: "/admin/jobs/$id" };
