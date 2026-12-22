import { Effect, type Schema, Stream } from "effect";
import type { ServiceUnavailable } from "@shivaedev/errors/taxonomy.ts";
import { decodePages } from "#decodePages.ts";
import { list } from "#github/list.ts";
import type { GitHubState } from "#initializeGitHub.ts";
import type { ListOptions } from "#ListOptions.ts";

export function listBounded(state: GitHubState) {
	return Effect.fn("GitHub.listBounded")(
		<TSchema extends Schema.Constraint, E = ServiceUnavailable>(path: string, schema: TSchema, pageCap: number, options?: ListOptions<E>) =>
			Effect.flatMap(list(state)(path, options?.beforeRequest, options?.responseByteLimit), (pages) =>
				decodePages(pages, schema, options).pipe(
					Stream.take(pageCap),
					Stream.runCollect,
					Effect.map((collected) => ({
						items: collected.flatMap((page) => page.items),
						skipped: collected.reduce((count, page) => count + page.skipped, 0),
						truncated: collected.at(-1)?.hasNext ?? false,
					})),
				),
			),
	);
}
