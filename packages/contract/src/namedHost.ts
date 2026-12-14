import { type Effect, Result, Schema } from "effect";

// A bearerToken answers null while signed out. Null in place of the Effect states that the host has no sessions.
export interface NamedHost {
	readonly bearerToken: Effect.Effect<string | null> | null;
	readonly origin: string;
}

const LOOPBACK = /^(?:(?:.+\.)?localhost|127(?:\.\d+){3}|\[::1\])$/u;

function isHostOrigin(value: string) {
	const url = Result.getOrUndefined(Result.try(() => new URL(value)));
	return url?.origin === value && (url.protocol === "https:" || (url.protocol === "http:" && LOOPBACK.test(url.hostname)));
}

const HostOrigin = Schema.String.check(
	Schema.makeFilter(
		(value) =>
			isHostOrigin(value)
			|| `nameHost cannot use ${JSON.stringify(value)} as the host's origin. Pass an exact origin such as https://notes.example.com: lower case, with nothing after the host but a port, and http only on a loopback host such as http://localhost:3000.`,
	),
);

const decodeOrigin = Schema.decodeUnknownSync(HostOrigin);

// A value and not a service, so a page whose layers are slow or failed still knows its host. Clients read it when they connect, the tracer when
// its layer builds and error reports when they are sent. Copies of this package in one bundle share the names.
const NamedHosts = Symbol.for("@shivaedev/contract/NamedHosts");
const shared: typeof globalThis & { [NamedHosts]?: readonly NamedHost[] } = globalThis;

export function nameHost({ bearerToken, origin }: NamedHost): () => void {
	const host = { bearerToken, origin: decodeOrigin(origin) };
	shared[NamedHosts] = [...(shared[NamedHosts] ?? []), host];
	return () => {
		shared[NamedHosts] = shared[NamedHosts]?.filter((other) => other !== host) ?? [];
	};
}

export function namedHost(): NamedHost | undefined {
	return shared[NamedHosts]?.at(-1);
}
