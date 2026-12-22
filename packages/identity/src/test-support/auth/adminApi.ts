import { Effect, Schema, Stream } from "effect";
import { HttpRouter, HttpServerRequest, HttpServerResponse } from "effect/http";
import * as HttpStatus from "effect/http/HttpStatus";
import { Rpc, RpcGroup } from "effect/rpc";
import { SqlClient } from "effect/sql";
import {
	AuthUnavailable,
	Forbidden,
	InternalServerError,
	isAuthUnavailable,
	isForbidden,
	isUnauthorized,
	Unauthorized,
} from "@shivaedev/errors/taxonomy.ts";
import { rpcHandlers } from "@shivaedev/server/rpcHandlers.ts";
import { Identity, SessionUser } from "#identity.ts";
import { AuthenticatedUser } from "#middleware.ts";
import { permissionRoute } from "#server/adapters/permissionRoute.ts";
import { requireAccess } from "#server/requireAccess.ts";
import { requirePermission } from "#server/requirePermission.ts";
import { withSessionUser } from "#server/session.ts";
import { ManagementPermission, ManageTools, ToolsPermission, UseTools } from "#test/auth/permissions.ts";

export const AdminApi = RpcGroup.make(
	Rpc.make("readRecord", {
		error: Schema.Union([Forbidden, Unauthorized, AuthUnavailable]),
		payload: { id: Schema.String },
		success: Schema.String,
	}).middleware(AuthenticatedUser),
	Rpc.make("adminTools", { error: InternalServerError, success: Schema.String }).middleware(ToolsPermission),
	Rpc.make("adminFeed", { stream: true, success: Schema.String }).middleware(ToolsPermission),
	Rpc.make("ownerTools", { success: Schema.String }).middleware(ManagementPermission),
	Rpc.make("purgeTools", { success: Schema.String }).middleware(ToolsPermission),
);
export function adminHandlers(state: { handlerRequests: string[] }) {
	return rpcHandlers(AdminApi, {
		adminFeed: () => Stream.concat(Stream.fromEffect(Effect.map(SessionUser, (user) => `Admin feed for ${user.email}`)), Stream.never),
		adminTools: () =>
			Effect.map(SessionUser, (user) => {
				state.handlerRequests.push("adminTools");
				return `Admin tools for ${user.email}`;
			}),
		ownerTools: () => Effect.map(SessionUser, (user) => `Owner tools for ${user.email}`),
		purgeTools: () =>
			Effect.andThen(
				requirePermission(ManageTools),
				Effect.map(SessionUser, (user) => `Tools purged by ${user.email}`),
			),
		readRecord: ({ id }) =>
			Effect.gen(function* () {
				const sql = yield* SqlClient.SqlClient;
				const [record] = yield* sql<{
					id: string;
				}>`select id from members where id = ${id}`.pipe(Effect.orDie);
				if (record === undefined) {
					return yield* Effect.die("Missing record fixture");
				}
				yield* requireAccess(UseTools, record.id);
				return record.id;
			}),
	});
}

const routeErrors = {
	AuthUnavailable: () => Effect.succeed(HttpServerResponse.empty({ status: HttpStatus.fromLiteral("ServiceUnavailable") })),
	Forbidden: () => Effect.succeed(HttpServerResponse.empty({ status: HttpStatus.fromLiteral("Forbidden") })),
	Unauthorized: () => Effect.succeed(HttpServerResponse.empty({ status: HttpStatus.fromLiteral("Unauthorized") })),
};

export function adminRoutes(state: { handlerRequests: string[] }) {
	const guarded = permissionRoute(UseTools);
	const tools = guarded(
		Effect.gen(function* () {
			const request = yield* HttpServerRequest.HttpServerRequest;
			state.handlerRequests.push(request.method);
			const user = yield* SessionUser;
			const identity = yield* Identity;
			return HttpServerResponse.text(`Admin tools for ${user.email}`, {
				headers: { "x-admin-id": identity.id },
				status: request.method === "POST" ? HttpStatus.fromLiteral("Created") : HttpStatus.fromLiteral("OK"),
			});
		}),
	);
	return HttpRouter.use((router) =>
		Effect.all([
			router.add("GET", "/admin-tools", tools),
			router.add("POST", "/admin-tools", tools),
			router.add(
				"GET",
				"/tools-desk",
				permissionRoute(UseTools, ManageTools)(Effect.map(SessionUser, (user) => HttpServerResponse.text(`Tools desk for ${user.email}`))),
			),
			router.add(
				"GET",
				"/admin-failure",
				guarded(Effect.fail(new Forbidden({ message: "Handler failure" }))).pipe(
					Effect.catchIf(isForbidden, (error) =>
						Effect.succeed(HttpServerResponse.text(error.message, { status: HttpStatus.fromLiteral("UnprocessableEntity") })),
					),
				),
			),
			router.add("GET", "/profile", (request) =>
				SessionUser.pipe(
					withSessionUser(request.headers, "profile"),
					Effect.map(HttpServerResponse.jsonUnsafe),
					Effect.catchIf(isAuthUnavailable, routeErrors.AuthUnavailable),
					Effect.catchIf(isForbidden, routeErrors.Forbidden),
					Effect.catchIf(isUnauthorized, routeErrors.Unauthorized),
				),
			),
		]),
	);
}
