import { Effect, Stream } from "effect";
import type * as Atom from "effect/reactivity/Atom";
import type { HostVersion } from "@shivaedev/contract/HostVersion.ts";
import type { ContractClient, ContractsClient } from "@shivaedev/contract/makeClient.ts";
import { findNewerPage } from "@shivaedev/contract/newerPage.ts";
import { backoff } from "@shivaedev/errors/backoff.ts";
import { installedPage } from "#hostOrigin.ts";

// A page that a development server or a story made runs no script beside the one the host serves, so it is never called old.
function runsAnotherScript(served: URL): boolean {
	const folder = new URL(".", served).href;
	const own = [...document.querySelectorAll<HTMLScriptElement>("script[type=module][src]")].map(({ src }) => src);
	return !own.includes(served.href) && own.some((script) => script.startsWith(folder));
}

// The phone brings an installed app its newer page, and a service worker decides itself which page a reload shows.
function comparesItself(): boolean {
	return !(installedPage() || navigator.serviceWorker?.controller);
}

const reload = Effect.sync(() => window.location.reload());

function compare(script: string) {
	return Effect.sync(() => {
		const served = new URL(script, window.location.origin);
		findNewerPage(runsAnotherScript(served) ? { by: "reload", hostIsAhead: true, take: reload, version: served.href } : undefined);
	});
}

const again = backoff("50 millis", "5 seconds");

export function hostPage(client: ContractClient<typeof HostVersion>, runtime: Atom.AtomRuntime<ContractsClient>): Atom.Atom<unknown> {
	return runtime.atom(
		Effect.suspend(() => (comparesItself() ? client.watch.run().pipe(Stream.retry(again), Stream.runForEach(compare)) : Effect.void)),
	);
}
