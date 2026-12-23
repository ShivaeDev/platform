import { Effect, Layer } from "effect";
import { RpcGroup } from "effect/rpc";
import { Jobs } from "@shivaedev/admin/Jobs.ts";
import { AppQueues } from "@shivaedev/admin/server/AppQueues.ts";
import { adminPages } from "@shivaedev/admin/server/adminPages.ts";
import { RegisteredQueues } from "@shivaedev/admin/server/RegisteredQueues.ts";
import { Users } from "@shivaedev/admin/Users.ts";
import { Sessions } from "@shivaedev/identity/Sessions.ts";
import { betterAuthUserDirectory } from "@shivaedev/identity/server/better-auth/userDirectory.ts";
import type { DescribedAuth, DescribedModules } from "#AppDescription.ts";
import { SweepExpiredSessions } from "#sessionSweep.ts";

type RoleAuth = DescribedAuth & { readonly roles: NonNullable<DescribedAuth["roles"]> };
export type ReadyPages<TAuth> = TAuth extends { readonly roles: object } ? Effect.Success<ReturnType<typeof readyPages>> : never;

export function readyPages(auth: RoleAuth, modules: DescribedModules | undefined) {
	const queues = Layer.succeed(AppQueues, [...(modules?.queues ?? []), SweepExpiredSessions]);
	const pages = {
		...adminPages(Jobs, Sessions, Users),
		services: Layer.merge(Layer.provide(RegisteredQueues.layer, queues), betterAuthUserDirectory(auth)),
	};
	const own = RpcGroup.make().merge(...(modules === undefined ? [] : [modules.group])).requests;
	const repeated = [...pages.group.requests.keys()].find((tag) => own.has(tag));
	// Merging would let one page replace the other without a word.
	return repeated === undefined
		? Effect.succeed(pages)
		: Effect.die(
				new Error(`Duplicate admin RPC tag: ${repeated}. The host serves this page itself, so take its module out of the app's registrations`),
			);
}
