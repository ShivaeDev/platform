import type { ToOptions } from "@tanstack/react-router";
import { Effect, Schema } from "effect";
import { expectTypeOf } from "vitest";
import { contract } from "@shivaedev/contract/contract.ts";
import { query } from "@shivaedev/contract/operation.ts";
import { queryRoute } from "@shivaedev/react/client/adapters/queryRoute.ts";
import { clientApp } from "@shivaedev/react/client/app.ts";
import { clientModule } from "@shivaedev/react/client/module.ts";
import type { SessionRouter } from "@shivaedev/react/client/sessionRouter.ts";
import type { ShellBrand, ShellState } from "@shivaedev/react/client/shellQuery.ts";
import { type AdminAreaRoute, type AdminScreen, adminApp, adminScreen } from "#client/adminApp.ts";
import { tasksScreen } from "#test/tasksScreen.tsx";
import { UsersPage } from "#users/Page.ts";

const Profile = query("profile", { readPolicy: () => Effect.succeed(true), reads: () => [], success: Schema.String });

const usersScreen = adminScreen(UsersPage, () => ({ component: () => null, detail: { component: () => null } }));

type Paths<TScreens extends readonly AdminScreen[]> = Extract<AdminAreaRoute<TScreens>["path"], `/admin/${string}`>;

expectTypeOf<Paths<[typeof tasksScreen, typeof usersScreen]>>().toEqualTypeOf<
	| "/admin/errors"
	| "/admin/jobs"
	| "/admin/overview"
	| "/admin/sessions"
	| "/admin/tasks"
	| "/admin/tasks/$title"
	| "/admin/users"
	| "/admin/users/$userId"
>();
expectTypeOf<Paths<[]>>().toEqualTypeOf<
	"/admin/errors" | "/admin/jobs" | "/admin/overview" | "/admin/sessions" | "/admin/users" | "/admin/users/$userId"
>();

// @ts-expect-error The area takes screens, not pages.
adminApp({ screens: [UsersPage] });

const Unguarded = contract("admin.unguarded", { queries: [Profile] });
// @ts-expect-error A page whose contract checks no permission would be open to everyone who signed in.
adminScreen({ contract: Unguarded, path: "/admin/unguarded", title: "Unguarded" }, () => ({ component: () => null }));

const adminModule = adminApp({ screens: [tasksScreen, usersScreen] });
const profileModule = clientModule({ profile: contract("app.profile", { queries: [Profile] }) }, ({ profile }) => ({
	shell: queryRoute(() => profile.profile.query()),
}));
const app = clientApp([profileModule, adminModule]);
type Router = SessionRouter<typeof app>;

// The area's module adds no shell query, so the app's own shell query keeps its type beside it.
type ShellOf<TRouter> = TRouter extends ShellBrand<infer TShell> ? ShellState<TShell> : "not branded";
expectTypeOf<ShellOf<Router>["data"]>().toEqualTypeOf<string>();

// A link to an admin page asks only for its own path's params, though another admin page has a detail path.
export const users: ToOptions<Router, "/", "/admin/users"> = { to: "/admin/users" };
export const tasks: ToOptions<Router, "/", "/admin/tasks"> = { to: "/admin/tasks" };
export const task: ToOptions<Router, "/", "/admin/tasks/$title"> = { params: { title: "7" }, to: "/admin/tasks/$title" };
// @ts-expect-error A detail link still names its page's params.
export const taskWithoutTitle: ToOptions<Router, "/", "/admin/tasks/$title"> = { to: "/admin/tasks/$title" };
