import { testUtils } from "better-auth/plugins";
import { admin } from "better-auth/plugins/admin";
import { ConfigProvider, Effect, Layer } from "effect";
import { FetchHttpClient, HttpClient, HttpClientRequest, HttpRouter } from "effect/http";
import * as Reactivity from "effect/reactivity/Reactivity";
import { RpcClient, RpcSerialization, RpcServer } from "effect/rpc";
import { SqlClient } from "effect/sql";
import { role } from "@shivaedev/access/role.ts";
import { roleSet } from "@shivaedev/access/roleSet.ts";
import { contract } from "@shivaedev/contract/contract.ts";
import { liveServerLayer } from "@shivaedev/contract/live-server/layer.ts";
import { LiveServer } from "@shivaedev/contract/live-server/service.ts";
import { moduleHandlers } from "@shivaedev/contract/moduleHandlers.ts";
import { query } from "@shivaedev/contract/operation.ts";
import { memoryStore } from "@shivaedev/rate-limit/memoryStore.ts";
import { Store } from "@shivaedev/rate-limit/Store.ts";
import { rpcHandlers } from "@shivaedev/server/rpcHandlers.ts";
import { servedHandlers } from "@shivaedev/server/servedHandlers.ts";
import { RepositoryModels } from "@shivaedev/sql/RepositoryModels.ts";
import { ChangeObserver } from "@shivaedev/sql/transact.ts";
import { Account } from "#Account.ts";
import { Account as AccountClient } from "#generated/Account.ts";
import { SessionUser, SessionUserSchema } from "#identity.ts";
import { AuthenticatedUser } from "#middleware.ts";
import { AssignRoles } from "#roles.ts";
import { accountDeletion } from "#server/better-auth/accountDeletion.ts";
import { betterAuthDatabase } from "#server/better-auth/adapters/database.ts";
import { migrateBetterAuth } from "#server/better-auth/migrate.ts";
import { betterAuthMount } from "#server/better-auth/mount.ts";
import { SessionPolicy } from "#server/SessionPolicy.ts";
import { authenticatedUserLayer } from "#server/session.ts";
import { HandOverPlan } from "#test/account-deletion/HandOverPlan.ts";
import { ProjectHandOver } from "#test/account-deletion/service.ts";
import { hostRequestLimit } from "#test/hostRequestLimit.ts";
import { recordPublished } from "#test/recordPublished.ts";
import { ORIGIN, type Recorder } from "#test/rpc/harness.ts";

const Profile = contract("profile", {
	queries: [query("read", { readPolicy: () => Effect.succeed(true), reads: () => [], success: SessionUserSchema })],
}).middleware(AuthenticatedUser);

const Access = roleSet(role("user", []), role("admin", [AssignRoles]));
const ServedApi = Account.merge(Profile);
const Api = AccountClient.merge(Profile);

export const accountDeletionHost = Effect.fnUntraced(function* (plan: HandOverPlan["Service"], announced: unknown[], recorded: Recorder) {
	const options = {
		"baseURL": ORIGIN,
		database: yield* betterAuthDatabase(),
		emailAndPassword: { enabled: true },
		logger: { disabled: true },
		plugins: [admin(), testUtils()],
		session: { disableSessionRefresh: true },
		user: { changeEmail: { enabled: true }, deleteUser: { enabled: true } },
	};
	yield* migrateBetterAuth({ options });
	const store = Layer.succeed(Store, yield* Store.pipe(Effect.provide(memoryStore)));
	const mounted = yield* betterAuthMount({ options }).pipe(
		Effect.provide(store),
		Effect.provide(
			ConfigProvider.layer(ConfigProvider.fromEnv({ env: { "BETTER_AUTH_SECRET": "account-deletion-story-secret-with-32-characters" } })),
		),
	);
	const sql = yield* SqlClient.SqlClient;
	const story = Layer.mergeAll(
		Layer.succeed(SqlClient.SqlClient, sql),
		Layer.succeed(RepositoryModels, yield* RepositoryModels),
		Layer.succeed(ChangeObserver, recordPublished(announced)),
		recorded.layer,
		store,
	);
	const live = yield* LiveServer.pipe(Effect.provide(liveServerLayer));
	const handlers = servedHandlers(
		ServedApi,
		Layer.merge(
			moduleHandlers(Account).pipe(
				Layer.provide(accountDeletion({ options, roles: Access }, { handOver: ProjectHandOver })),
				Layer.provide(ProjectHandOver.layer.pipe(Layer.provide(Layer.succeed(HandOverPlan, plan)))),
			),
			rpcHandlers(Profile.application, { "profile.read": () => SessionUser }),
		),
	).pipe(Layer.provide(Layer.succeed(LiveServer, live)));
	const rpc = RpcServer.layerHttp({ group: ServedApi, path: "/rpc", protocol: "http" }).pipe(
		Layer.provide([handlers, authenticatedUserLayer(), RpcSerialization.layerNdjson]),
		Layer.provide(story),
	);
	const app = HttpRouter.toWebHandler(
		Layer.mergeAll(mounted.routes, rpc, hostRequestLimit).pipe(
			Layer.provide(Reactivity.layer),
			Layer.provide(Layer.succeed(SessionPolicy, mounted.sessions)),
		),
		{ disableLogger: true },
	);
	yield* Effect.addFinalizer(() => Effect.promise(() => app.dispose()));
	function fetch(path: string, init: RequestInit = {}) {
		return Effect.promise(() => app.handler(new Request(`${ORIGIN}${path}`, init)));
	}
	return {
		auth: mounted.auth,
		client: (headers: Headers) =>
			RpcClient.make(Api).pipe(
				Effect.provide(
					RpcClient.layerProtocolHttp({
						transformClient: (client) => HttpClient.mapRequest(client, HttpClientRequest.setHeaders(Object.fromEntries(headers))),
						url: `${ORIGIN}/rpc`,
					}).pipe(
						Layer.provide([FetchHttpClient.layer, RpcSerialization.layerNdjson]),
						Layer.provide(Layer.succeed(FetchHttpClient.Fetch, (input, init) => app.handler(new Request(input, init)))),
					),
				),
			),
		fetch,
	};
});

export type AccountDeletionHost = Effect.Success<ReturnType<typeof accountDeletionHost>>;
