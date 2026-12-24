import { Effect } from "effect";
import { hostCredential } from "#hostCredential.ts";
import { namedHost } from "#namedHost.ts";

type HostRequest = Omit<RequestInit, "headers"> & { readonly headers?: Readonly<Record<string, string>> };

// A request to one of the host's own addresses beside its calls. A page its host served is known by its cookie, even when it names that
// host. Any other presents the stored credential, which is for the named host alone, so it follows no redirect; fetch sends no cookie to
// another origin unless it is told to.
export const hostFetch = Effect.fnUntraced(function* (path: string, { headers = {}, ...init }: HostRequest = {}) {
	const host = namedHost();
	if (host === undefined || host.origin === window.location.origin) {
		return yield* Effect.tryPromise(() => fetch(path, { ...init, headers }));
	}
	const token = yield* hostCredential(host);
	return yield* Effect.tryPromise(() =>
		fetch(new URL(path, host.origin).href, {
			...init,
			headers: token === null ? headers : { ...headers, authorization: `Bearer ${token}` },
			redirect: "error",
		}),
	);
});
