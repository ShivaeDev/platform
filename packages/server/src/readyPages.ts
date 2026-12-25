import { Effect, Layer } from "effect";
import { RpcGroup } from "effect/rpc";
import { Errors } from "@shivaedev/admin/Errors.ts";
import { Jobs } from "@shivaedev/admin/Jobs.ts";
import { Overview } from "@shivaedev/admin/Overview.ts";
import { AppOperations } from "@shivaedev/admin/server/AppOperations.ts";
import { AppQueues } from "@shivaedev/admin/server/AppQueues.ts";
import { adminPages } from "@shivaedev/admin/server/adminPages.ts";
import { RegisteredQueues } from "@shivaedev/admin/server/RegisteredQueues.ts";
import { Users } from "@shivaedev/admin/Users.ts";
import { Sessions } from "@shivaedev/identity/Sessions.ts";
import type { DescribedModules, RoleAuth } from "#AppDescription.ts";
import { EraseDeletedRows } from "#deletedRows.ts";
import { MailNewErrors } from "#errorMailQueue.ts";
import { isCounted } from "#isCounted.ts";
import { sessionQueues } from "#sessionSweep.ts";

export type ReadyPages<TAuth> = TAuth extends { readonly roles: object } ? Effect.Success<ReturnType<typeof readyPages>> : never;

export function readyPages(auth: RoleAuth, modules: DescribedModules | undefined) {
	const queues = Layer.succeed(AppQueues, [...(modules?.queues ?? []), MailNewErrors, EraseDeletedRows, ...sessionQueues(auth)]);
	const own = RpcGroup.make().merge(...(modules === undefined ? [] : [modules.group])).requests;
	const operations = Layer.succeed(
		AppOperations,
		[...own.keys()].filter((tag) => isCounted(tag) && !tag.endsWith(".$changes")),
	);
	const pages = {
		...adminPages(Errors, Jobs, Overview, Sessions, Users),
		services: Layer.merge(Layer.provide(RegisteredQueues.layer, queues), operations),
	};
	const repeated = [...pages.group.requests.keys()].find((tag) => own.has(tag));
	// Merging would let one page replace the other without a word.
	return repeated === undefined
		? Effect.succeed(pages)
		: Effect.die(
				new Error(`Duplicate admin RPC tag: ${repeated}. The host serves this page itself, so take its module out of the app's registrations`),
			);
}
