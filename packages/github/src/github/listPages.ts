import { Effect, type Schema } from "effect";
import type { ServiceUnavailable } from "@shivaedev/errors/taxonomy.ts";
import { decodePages } from "#decodePages.ts";
import { list } from "#github/list.ts";
import type { GitHubState } from "#initializeGitHub.ts";
import type { ListOptions } from "#pagedLists.ts";

export function listPages(state: GitHubState) {
	return Effect.fn("GitHub.listPages")(
		<TSchema extends Schema.Constraint, E = ServiceUnavailable>(path: string, schema: TSchema, options?: ListOptions<E>) =>
			Effect.map(list(state)(path, options?.beforeRequest, options?.responseByteLimit), (pages) => decodePages(pages, schema, options)),
	);
}
