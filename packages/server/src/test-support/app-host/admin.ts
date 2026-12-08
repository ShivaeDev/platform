import { mkdir, writeFile } from "node:fs/promises";
import { join } from "node:path";
import * as NodeHttpPlatform from "@effect/platform-node/NodeHttpPlatform";
import * as NodeServices from "@effect/platform-node/NodeServices";
import { Effect, Layer, Option, Schema, Stream } from "effect";
import { HttpRouter, HttpServerRequest, HttpServerRespondable, HttpStaticServer } from "effect/http";
import { Rpc, RpcGroup } from "effect/rpc";
import { AuthUnavailable, Conflict } from "@shivaedev/errors/taxonomy.ts";
import { SessionUser } from "@shivaedev/identity/identity.ts";
import { permissionRoute } from "@shivaedev/identity/server/adapters/permissionRoute.ts";
import { permissionLayer } from "@shivaedev/identity/server/permissionLayer.ts";
import { SessionPolicy } from "@shivaedev/identity/server/SessionPolicy.ts";
import { appHost } from "#appHost.ts";
import { rpcHandlers } from "#rpcHandlers.ts";
import { staticAssets } from "#test/app-host/fixture.ts";
import type { HostState } from "#test/app-host/state.ts";
import { host } from "#test/app-host/story.ts";
import { TestRoles, ToolsPermission, UseTools } from "#test/permissions.ts";

const Admin = RpcGroup.make(
	Rpc.make("adminRead", { success: Schema.String }),
	Rpc.make("adminReject", { error: Conflict, success: Schema.String }),
	Rpc.make("adminStream", { stream: true, success: Schema.String }),
).middleware(ToolsPermission);
const Api = Admin.merge(RpcGroup.make(Rpc.make("publicRead", { success: Schema.String })));

function memberSession(role: string) {
	return { user: { email: "member@example.test", emailVerified: true, id: "member", name: "Member", role } };
}

function adminSessions(state: HostState) {
	return {
		origin: () => true,
		provider: {
			get: (headers: Readonly<Record<string, string>>) =>
				Effect.suspend(() => {
					if (state.adminSession.unavailable) {
						return Effect.fail(new AuthUnavailable({ message: "Session provider unavailable" }));
					}
					return Effect.succeed(headers.authorization === "member" ? Option.some(memberSession(state.adminSession.role)) : Option.none());
				}),
		},
		roles: TestRoles,
	};
}

function adminRoutes(root: string, state: HostState) {
	return HttpRouter.use((router) =>
		Effect.gen(function* () {
			const spa = yield* HttpStaticServer.make({ root, spa: true });
			yield* router.add(
				"*",
				"/admin/*",
				permissionRoute(UseTools)(
					Effect.gen(function* () {
						const request = yield* HttpServerRequest.HttpServerRequest;
						state.calls.push(request.url);
						return yield* spa.pipe(Effect.catch(HttpServerRespondable.toResponse));
					}),
				),
			);
		}),
	).pipe(Layer.orDie, Layer.provide(NodeHttpPlatform.layer), Layer.provide(NodeServices.layer));
}

export const adminApplication = host.trait("configured", "admin routes and RPC share the session policy beside a public SPA", (state) =>
	Effect.promise(async () => {
		const files = await staticAssets();
		state.cleanup.push(files.close);
		await mkdir(join(files.path, "admin"));
		await writeFile(join(files.path, "admin", "index.html"), "<main>Hosted app</main>");
		await writeFile(join(files.path, "admin", "tools.js"), "admin tools");
		const sessions = adminSessions(state);
		const read = Effect.gen(function* () {
			state.calls.push("adminRead");
			return (yield* SessionUser).email;
		});
		const handlers = rpcHandlers(Api, {
			adminRead: () => read,
			adminReject: () =>
				Effect.andThen(
					Effect.sync(() => state.calls.push("adminReject")),
					Effect.fail(new Conflict({ message: "Read rejected" })),
				),
			adminStream: () => Stream.concat(Stream.fromEffect(read), Stream.never),
			publicRead: () => Effect.succeed("public result"),
		}).pipe(Layer.provideMerge(permissionLayer(ToolsPermission)));
		const routes = adminRoutes(files.path, state);
		state.build = () =>
			appHost({
				assets: { root: files.path, spa: true },
				config: state.config,
				group: Api,
				handlers,
				routes,
				services: Layer.empty,
				sessions: Layer.succeed(SessionPolicy, sessions),
			});
	}),
);

export function adminRole(role: string) {
	return host.trait("configured", `the member has the ${role} role`, (state) => {
		state.adminSession.role = role;
	});
}
export const unavailableAdminProvider = host.trait("configured", "the session provider is unavailable", (state) => {
	state.adminSession.unavailable = true;
});
