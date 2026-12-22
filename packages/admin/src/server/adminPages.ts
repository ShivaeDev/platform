import { Effect, Layer } from "effect";
import type { HttpRouter } from "effect/http";
import { RpcGroup } from "effect/rpc";
import type { SessionPolicy } from "@shivaedev/identity/server/SessionPolicy.ts";
import { adminPagesProblem } from "#adminPagesProblem.ts";
import type { AdminPage } from "#page.ts";
import { adminDocuments } from "#server/adminDocuments.ts";
import type { ServedAdminPage } from "#server/serveAdminPage.ts";

// An application without pages leaves /admin to its own routes, so its host needs no session policy for it.
export type AdminDocuments<TServed extends ServedAdminPage> = Layer.Layer<
	never,
	never,
	[TServed] extends [never] ? never : HttpRouter.HttpRouter | SessionPolicy
>;

// The application's admin area: every served page in declaration order, one RPC group, their handlers and the guard on their documents.
export function adminPages<const TServed extends readonly ServedAdminPage[]>(
	...served: TServed
): {
	readonly documents: AdminDocuments<TServed[number]>;
	readonly group: RpcGroup.RpcGroup<RpcGroup.Rpcs<TServed[number]["group"]>>;
	readonly handlers: Layer.Layer<
		Layer.Success<TServed[number]["handlers"]>,
		Layer.Error<TServed[number]["handlers"]>,
		Layer.Services<TServed[number]["handlers"]>
	>;
	readonly pages: readonly TServed[number]["page"][];
};
export function adminPages(...served: readonly ServedAdminPage[]): {
	readonly documents: AdminDocuments<ServedAdminPage>;
	readonly group: RpcGroup.Any;
	readonly handlers: Layer.Layer<never, unknown, unknown>;
	readonly pages: readonly AdminPage[];
} {
	const pages = served.map((entry) => entry.page);
	const problem = adminPagesProblem(pages);
	return {
		documents: pages.length === 0 ? Layer.empty : adminDocuments(pages),
		group: RpcGroup.make().merge(...served.map((entry) => entry.group)),
		handlers:
			problem === undefined
				? Layer.mergeAll(Layer.empty, ...served.map((entry) => entry.handlers))
				: Layer.effectDiscard(Effect.die(new Error(problem))),
		pages,
	};
}
