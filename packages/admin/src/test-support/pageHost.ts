import { Clock, Effect, Layer, Option } from "effect";
import { FetchHttpClient, HttpClient, HttpClientRequest, HttpRouter, HttpServer, HttpServerRequest, HttpServerResponse } from "effect/http";
import * as NetAddress from "effect/net/NetAddress";
import { RpcClient, RpcSerialization } from "effect/rpc";
import { makeClient } from "@shivaedev/contract/makeClient.ts";
import { SessionPolicy } from "@shivaedev/identity/server/SessionPolicy.ts";
import { appHost } from "@shivaedev/server/appHost.ts";
import { storyKit } from "@shivaedev/test-story/server/storyKit.ts";
import { answered } from "#test/answers.ts";
import { firstChange } from "#test/firstChange.ts";
import { workspaceBrowserClient } from "#test/workspaceBrowser.ts";
import { workspaceRegistration } from "#test/workspaceRegistration.ts";
import { WorkspaceAccess, type WorkspaceRole, Workspaces } from "#test/workspaces.ts";

function sessionFor(role: string | undefined) {
	return role === undefined
		? Option.none()
		: Option.some({ user: { email: "reader@app.test", emailVerified: true, id: "reader", name: "reader", role } });
}

export function workspaceSessions() {
	return {
		origin: () => true,
		provider: { get: (headers: Readonly<Record<string, string>>) => Effect.succeed(sessionFor(headers.authorization)) },
		roles: WorkspaceAccess,
	};
}

// The application's own catch-all serves every document, as a single-page app's does; the host puts the admin guard in front of it.
const documents = HttpRouter.add(
	"GET",
	"*",
	Effect.map(HttpServerRequest.HttpServerRequest, (request) => HttpServerResponse.html(`<main>App: ${request.url}</main>`)),
);

function workspaceHost() {
	return appHost({
		admin: workspaceRegistration,
		config: { host: "127.0.0.1", port: 0 },
		group: workspaceRegistration.group,
		handlers: workspaceRegistration.handlers,
		routes: documents,
		services: Layer.empty,
		sessions: Layer.succeed(SessionPolicy, workspaceSessions()),
	});
}

export const workspaceServer = Effect.gen(function* () {
	const clock = yield* Clock.Clock;
	const context = yield* Layer.build(workspaceHost().pipe(Layer.provideMerge(Layer.succeed(Clock.Clock, clock))));
	const { address } = yield* HttpServer.HttpServer.pipe(Effect.provideContext(context));
	if (!NetAddress.isInetAddress(address)) {
		throw new Error("The admin host must listen on TCP");
	}
	return { url: `http://127.0.0.1:${address.port}` };
});

export const pageHost = storyKit({
	clock: "test",
	create: () => workspaceServer,
	name: "admin page host",
	stages: [],
	verbs: ({ url }, story) => ({
		archiveFromBrowser: (role?: WorkspaceRole) => {
			story.tell(`${role ?? "a visitor"} archives workspace studio through the browser client of the merged page contracts`);
			return answered(Effect.scoped(Effect.flatMap(workspaceBrowserClient(url, role), (rpc) => rpc("admin.workspaces.archive", { id: "studio" }))));
		},
		changesFromBrowser: (role?: WorkspaceRole) => {
			story.tell(`${role ?? "a visitor"} subscribes to workspace studio's changes through the browser client of the merged page contracts`);
			return answered(
				Effect.scoped(
					Effect.flatMap(workspaceBrowserClient(url, role), (rpc) =>
						firstChange(rpc("admin.workspaces.$changes", { queries: [{ payload: { id: "studio" }, query: "read" }] })),
					),
				),
			);
		},
		openDocument: (path: string, role?: WorkspaceRole) => {
			story.tell(`${role ?? "a visitor"} opens ${path}`);
			return Effect.promise(async () => {
				const response = await fetch(`${url}${path}`, { headers: role === undefined ? {} : { authorization: role } });
				return { body: await response.text(), status: response.status };
			});
		},
		openDocumentHeaders: (path: string, role?: WorkspaceRole, method: "GET" | "HEAD" = "GET") => {
			story.tell(`${role ?? "a visitor"} sends ${method} ${path} and reads its status and cache policy`);
			return Effect.promise(async () => {
				const response = await fetch(`${url}${path}`, { headers: role === undefined ? {} : { authorization: role }, method });
				return { cacheControl: response.headers.get("cache-control"), status: response.status };
			});
		},
		readFromBrowser: (role?: WorkspaceRole) => {
			story.tell(`${role ?? "a visitor"} reads workspace studio through the browser client of the merged page contracts`);
			return answered(Effect.scoped(Effect.flatMap(workspaceBrowserClient(url, role), (rpc) => rpc("admin.workspaces.read", { id: "studio" }))));
		},
		readWorkspace: (role: WorkspaceRole) =>
			Effect.gen(function* () {
				story.tell(`${role} reads workspace studio through RPC`);
				const protocol = RpcClient.layerProtocolHttp({
					transformClient: HttpClient.mapRequest(HttpClientRequest.setHeader("authorization", role)),
					url: `${url}/rpc`,
				}).pipe(Layer.provide([FetchHttpClient.layer, RpcSerialization.layerNdjson]));
				const { client } = makeClient({ workspaces: Workspaces.contract }, { headers: { authorization: role }, protocol, url: `${url}/rpc` });
				return yield* answered(Effect.flatMap(client, (rpc) => rpc["admin.workspaces.read"]({ id: "studio" })));
			}),
	}),
});
