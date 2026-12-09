import { Effect, Stream } from "effect";
import * as Atom from "effect/reactivity/Atom";
import type { ClientOptions } from "@shivaedev/contract/ClientOptions.ts";
import { HostVersion } from "@shivaedev/contract/HostVersion.ts";
import { makeClient } from "@shivaedev/contract/makeClient.ts";
import { backoff } from "@shivaedev/errors/backoff.ts";

export function deployUpdate(
	options: ClientOptions & {
		readonly loadedVersion: string;
		readonly reload: () => void;
	},
) {
	const client = makeClient({ hostVersion: HostVersion }, options);
	const version = Atom.make<string | undefined>(undefined);
	const connection = client.runtime.atom((get) =>
		client.api.hostVersion.watch.run().pipe(
			Stream.retry(backoff("500 millis", "5 seconds")),
			Stream.runForEach((next) => Effect.sync(() => get.set(version, next))),
		),
	);
	const state = Atom.make((get) => {
		get.mount(connection);
		const next = get(version);
		return { available: next !== undefined && next !== options.loadedVersion, version: next };
	});
	return { reload: options.reload, state };
}
