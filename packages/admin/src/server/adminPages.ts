import { Effect, Layer } from "effect";
import { RpcGroup } from "effect/rpc";
import { adminPagesProblem } from "#adminPagesProblem.ts";
import type { AdminPage } from "#page.ts";
import type { ServedAdminPage } from "#server/serveAdminPage.ts";

// The application's admin area: every served page in declaration order, one RPC group and their handlers.
export function adminPages<const TServed extends readonly ServedAdminPage[]>(
	...served: TServed
): {
	readonly group: RpcGroup.RpcGroup<RpcGroup.Rpcs<TServed[number]["group"]>>;
	readonly handlers: Layer.Layer<
		Layer.Success<TServed[number]["handlers"]>,
		Layer.Error<TServed[number]["handlers"]>,
		Layer.Services<TServed[number]["handlers"]>
	>;
	readonly pages: readonly TServed[number]["page"][];
};
export function adminPages(...served: readonly ServedAdminPage[]): {
	readonly group: RpcGroup.Any;
	readonly handlers: Layer.Layer<never, unknown, unknown>;
	readonly pages: readonly AdminPage[];
} {
	const pages = served.map((entry) => entry.page);
	const problem = adminPagesProblem(pages);
	return {
		group: RpcGroup.make().merge(...served.map((entry) => entry.group)),
		handlers:
			problem === undefined
				? Layer.mergeAll(Layer.empty, ...served.map((entry) => entry.handlers))
				: Layer.effectDiscard(Effect.die(new Error(problem))),
		pages,
	};
}
