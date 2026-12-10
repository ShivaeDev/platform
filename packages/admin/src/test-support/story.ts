import { Cause, Effect, Layer, Option, Ref } from "effect";
import { storyKit } from "@shivaedev/test-story/server/storyKit.ts";
import { serveAdminPage } from "#server/serveAdminPage.ts";
import type { Access } from "#test/Access.ts";
import { adminEngine } from "#test/adminEngine.ts";
import { answered } from "#test/answers.ts";
import { FakeUsers } from "#test/FakeUsers.ts";
import { firstChange } from "#test/firstChange.ts";
import { Jobs, pagesBesideJobs } from "#test/pages.ts";
import { type RoutePaths, routePages } from "#test/routePages.ts";
import { validateAdminPages } from "#validateAdminPages.ts";

export const adminStory = storyKit({
	create: () => adminEngine,
	name: "admin pages",
	stages: ["session"],
	verbs: ({ client, liveFailedJobs }, story) => ({
		failedJobs: () => {
			story.tell("the caller reads the failed jobs");
			return answered(client["admin.jobs.failed"]());
		},
		jobChanges: () => {
			story.tell("the caller subscribes to job changes");
			return answered(firstChange(client["admin.jobs.$changes"]({ queries: [{ payload: undefined, query: "failed" }] })));
		},
		liveFailedJobs: () => {
			story.tell("the caller opens the live failed jobs query");
			return answered(liveFailedJobs());
		},
		profile: () => {
			story.tell("the caller reads their profile");
			return answered(client["admin.users.profile"]());
		},
		restrictedProfile: () => {
			story.tell("the caller reads a profile whose own query policy refuses access");
			return answered(client["admin.restricted.profile"]());
		},
		retry: (id: string) => {
			story.tell(`the caller retries ${id}`);
			return answered(client["admin.jobs.retry"]({ id }).pipe(Effect.as("retried")));
		},
		userChanges: () => {
			story.tell("the caller subscribes to user changes");
			return answered(firstChange(client["admin.users.$changes"]({ queries: [{ payload: undefined, query: "profile" }] })));
		},
	}),
});

export const signedOut = adminStory.trait("session", "no caller is signed in", ({ session }) => Ref.set(session, Option.none()));

export function signedInAs(role: typeof Access.Role.Type) {
	return adminStory.trait("session", `the caller is signed in as ${role}`, ({ session }) =>
		Ref.set(session, Option.some({ user: { email: `${role}@example.test`, emailVerified: true, id: role, name: role, role } })),
	);
}

function adminOutcome<A, E>(effect: Effect.Effect<A, E>, success: string) {
	return effect.pipe(
		Effect.as(success),
		Effect.catchCause((cause) => {
			const error = Cause.squash(cause);
			if (
				error instanceof Error
				&& /^(?:Duplicate admin (?:RPC tag|path): |Overlapping admin paths: |Admin (?:page|detail) path .* must be under |Admin page .* is served by a module )/u.test(
					error.message,
				)
			) {
				return Effect.succeed(error.message);
			}
			return Effect.failCause(cause);
		}),
	);
}

export const registrationStory = storyKit({
	create: () => ({ jobs: Jobs }),
	name: "admin registration",
	stages: [],
	verbs: ({ jobs }, story) => ({
		composeRoutes: (...routes: readonly RoutePaths[]) => {
			story.tell(`compose admin pages at ${routes.map((route) => route.detail ?? route.path).join(" and ")}`);
			return adminOutcome(validateAdminPages(routePages(routes)), "composed");
		},
		composeWithJobs: (page: keyof typeof pagesBesideJobs) => {
			story.tell(`compose the admin area of the jobs page and ${page}`);
			return adminOutcome(validateAdminPages([jobs, pagesBesideJobs[page]]), "composed");
		},
		serveJobsWithUsersModule: () => {
			story.tell("serve the jobs page with the users page's module");
			// The page's type already rejects a module with other operations; the story checks the runtime guard behind it.
			const served: { readonly handlers: Layer.Layer<never, unknown> } = Reflect.apply(serveAdminPage, undefined, [jobs, FakeUsers]);
			return adminOutcome(Layer.build(served.handlers).pipe(Effect.scoped), "started");
		},
	}),
});
