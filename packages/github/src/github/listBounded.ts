import { Effect, type Schema, Stream } from "effect";
import { bindGitHubContext } from "#adapters/bindGitHubContext.ts";
import { decodePages, type ListOptions } from "#decodePages.ts";
import { list } from "#github/list.ts";
import type { GitHubState } from "#initializeGitHub.ts";

export function listBounded(state: GitHubState) {
	return Effect.fn("GitHub.listBounded")(function* <TSchema extends Schema.Constraint>(
		path: string,
		schema: TSchema,
		pageCap: number,
		options?: ListOptions,
	) {
		const pages = decodePages(yield* list(state)(path), schema, options);
		const collected = yield* Stream.runCollect(Stream.take(pages, pageCap));
		return {
			items: collected.flatMap((page) => page.items),
			skipped: collected.reduce((count, page) => count + page.skipped, 0),
			truncated: collected.at(-1)?.hasNext ?? false,
		};
	}, bindGitHubContext);
}
