import { createRootRouteWithContext, createRoute } from "@tanstack/react-router";
import { Effect, Schema } from "effect";
import type * as AtomRegistry from "effect/reactivity/AtomRegistry";
import { expectTypeOf } from "vitest";
import { contract } from "@shivaedev/contract/contract.ts";
import { makeClient } from "@shivaedev/contract/makeClient.ts";
import { query } from "@shivaedev/contract/operation.ts";
import { queryRoute } from "#client/adapters/queryRoute.ts";

class NoteMissing extends Schema.TaggedError<NoteMissing>()("NoteMissing", { id: Schema.String }) {}
const Get = query("get", {
	payload: { id: Schema.String, page: Schema.Number },
	readPolicy: () => Effect.succeed(true),
	reads: () => [],
	rejections: { NoteMissing },
	success: Schema.Struct({ id: Schema.String, title: Schema.String }),
});
const Notes = contract("notes", { queries: [Get] });
const RouterSearch = Schema.Struct({ page: Schema.Number });

function notesClient() {
	return makeClient({ notes: Notes }, { url: "http://notes.invalid/rpc" });
}

function missingNotice(error: NoteMissing) {
	return { message: error.id };
}

export function typedQueryRoute() {
	const root = createRootRouteWithContext<{
		registry: AtomRegistry.AtomRegistry;
		client: ReturnType<typeof notesClient>;
		viewer: { id: string };
	}>()();
	const route = createRoute({
		getParentRoute: () => root,
		params: {
			parse: ({ id }) => ({ id: Schema.decodeUnknownSync(Schema.NumberFromString)(id) }),
			stringify: ({ id }: { id: number }) => ({ id: String(id) }),
		},
		path: "/notes/$id",
		validateSearch: Schema.toStandardSchemaV1(RouterSearch),
		...queryRoute(
			({ context, params, search }: { context: typeof root.types.allContext; params: { id: number }; search: typeof RouterSearch.Type }) => {
				expectTypeOf(context.viewer.id).toEqualTypeOf<string>();
				// @ts-expect-error The router does not declare this context field.
				expectTypeOf(context.session);
				expectTypeOf(params.id).toEqualTypeOf<number>();
				expectTypeOf(search.page).toEqualTypeOf<number>();
				// @ts-expect-error Search validation produces a number, not a string.
				context.client.api.notes.get.query({ id: String(params.id), page: "1" });
				// @ts-expect-error The query builder has only the declared params.
				expectTypeOf(params.missing);
				return context.client.api.notes.get.query({ id: String(params.id), page: search.page });
			},
			{ failures: { NoteMissing: missingNotice } },
		),
	});
	expectTypeOf<typeof route.types.loaderData>().toEqualTypeOf<{ readonly id: string; readonly title: string }>();
	expectTypeOf<typeof route.types.fullSearchSchema>().toEqualTypeOf<{ readonly page: number }>();
	expectTypeOf<typeof route.types.allParams>().toEqualTypeOf<{ id: number }>();
	const firstNote = queryRoute(
		({ context }: { context: typeof root.types.allContext; params: object; search: object }) =>
			context.client.api.notes.get.query({ id: "first", page: 1 }),
		{ failures: { NoteMissing: "message" } },
	);
	// @ts-expect-error The query can fail with NoteMissing, which the app declared: the route must say what it shows.
	queryRoute(({ context }: { context: typeof root.types.allContext; params: object; search: object }) =>
		context.client.api.notes.get.query({ id: "first", page: 1 }),
	);
	queryRoute(
		({ context }: { context: typeof root.types.allContext; params: object; search: object }) =>
			context.client.api.notes.get.query({ id: "first", page: 1 }),
		// @ts-expect-error `failures` must name NoteMissing.
		{ failures: {} },
	);
	queryRoute(
		({ context }: { context: typeof root.types.allContext; params: object; search: object }) =>
			context.client.api.notes.get.query({ id: "first", page: 1 }),
		// @ts-expect-error A rejection's class says whether it offers Try again, so a route does not.
		{ failures: { NoteMissing: { retry: true, show: missingNotice } } },
	);
	expectTypeOf<ReturnType<typeof firstNote.useQuery>["data"]>().toEqualTypeOf<{ readonly id: string; readonly title: string }>();
	expectTypeOf<ReturnType<typeof firstNote.useLoaded>["loaded"]>().toEqualTypeOf<{ readonly id: string; readonly title: string }>();
	const requiresSession = queryRoute(
		({ context }: { context: typeof root.types.allContext & { session: string } }) =>
			context.client.api.notes.get.query({ id: context.session, page: 1 }),
		{ failures: { NoteMissing: missingNotice } },
	);
	// @ts-expect-error The query factory requires a session the router does not provide.
	createRoute({
		getParentRoute: () => root,
		path: "/session",
		...requiresSession,
	});
	return route;
}
