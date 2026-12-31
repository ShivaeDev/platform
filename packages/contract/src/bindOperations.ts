import type { clientOperations } from "#clientOperations.ts";
import type { ClientContract } from "#makeClient.ts";

export function bindOperations(
	{ commands, name, queries, streams, subject }: ClientContract["declaration"],
	bind: ReturnType<typeof clientOperations>,
) {
	return Object.fromEntries<object>([
		...queries.map((query) => [query.name, bind.query(name, query, subject?.error)] as const),
		...commands.map((command) => [command.name, bind.command(name, command)] as const),
		...streams.map((stream) => [stream.name, bind.stream(name, stream)] as const),
	]);
}
