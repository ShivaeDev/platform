import type { Route } from "effect/ui";
import { type Page, signedIn } from "@shivaedev/client/ui/pages.ts";
import type { ContractClient } from "@shivaedev/contract/makeClient.ts";
import type { AreaRoutes, ReadyPages } from "#client/ui/adminArea.ts";
import type { BesideError } from "#client/ui/errorCard.ts";
import { errorsScreen } from "#client/ui/errorsScreen.ts";
import { jobsScreen } from "#client/ui/jobs/screen.ts";
import { overviewScreen } from "#client/ui/overview/screen.ts";
import { personView } from "#client/ui/people/personView.ts";
import { peopleScreen } from "#client/ui/people/screen.ts";
import { sessionsScreen } from "#client/ui/sessionsScreen.ts";

type ReadyClients = { readonly [K in keyof ReadyPages]: ContractClient<ReadyPages[K]["contract"]> };
type ReadyScreen = "AdminUsersDetail" | keyof ReadyPages;
type RouteValue<TRoutes, K extends keyof TRoutes> =
	TRoutes extends Readonly<Record<string, Route.Any>> ? Extract<Route.Union<TRoutes>["Type"], { readonly _tag: K }> : never;

export type OwnScreens<TRoutes> = {
	readonly [K in Exclude<keyof TRoutes, "Admin" | ReadyScreen>]: Page<RouteValue<TRoutes, K>, unknown>;
} & {
	readonly [K in Extract<keyof TRoutes, ReadyScreen>]?: Page<RouteValue<TRoutes, K>, unknown>;
};

export interface ReadyOptions {
	readonly api: ReadyClients;
	readonly besideError?: BesideError | undefined;
	// What a role is called on the pages. One that is not named here goes by its key.
	readonly roleNames?: Readonly<Record<string, string>> | undefined;
}

export function readyScreens(options: ReadyOptions): Readonly<Record<string, Page<unknown, unknown>>>;
export function readyScreens({ api, besideError, roleNames = {} }: ReadyOptions): OwnScreens<AreaRoutes<ReadyPages>> {
	function roleName(role: string) {
		return (Object.hasOwn(roleNames, role) ? roleNames[role] : undefined) ?? role;
	}
	const PeopleScreen = peopleScreen(api.AdminUsers, roleName);
	const SessionsScreen = sessionsScreen(api.AdminSessions);
	return {
		AdminErrors: signedIn(errorsScreen(api.AdminErrors, besideError)),
		AdminJobs: signedIn(jobsScreen(api.AdminJobs), ({ search }) => ({ asked: search.queue })),
		AdminOverview: signedIn(overviewScreen({ errors: api.AdminErrors, jobs: api.AdminJobs, overview: api.AdminOverview })),
		AdminSessions: signedIn((h) => SessionsScreen(h, {})),
		AdminUsers: signedIn((h) => PeopleScreen(h, {})),
		AdminUsersDetail: signedIn(personView(api.AdminUsers, roleName), ({ params }) => params),
	};
}
