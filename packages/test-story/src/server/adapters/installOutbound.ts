import { isIP } from "node:net";
import * as Effect from "effect/Effect";
import { unrouted } from "#server/errors.ts";

interface DispatchOptions {
	readonly headers?: Readonly<Record<string, string>>;
	readonly origin: string | URL;
}

interface Dispatcher {
	readonly dispatch: (options: DispatchOptions, handler: unknown) => boolean;
}

function isDispatcher(value: unknown): value is Dispatcher {
	return typeof value === "object" && value !== null && "dispatch" in value && typeof value.dispatch === "function";
}

interface Registration {
	readonly origins: ReadonlyMap<string, string>;
	refused?: Error;
}

type Registrations = Set<Registration>;

let installed: Registrations | undefined;

function routingFor(registrations: Registrations, hostname: string) {
	let target: string | undefined;
	let latest: Registration | undefined;
	for (const registration of registrations) {
		target = registration.origins.get(hostname) ?? target;
		latest = registration;
	}
	return { latest, target };
}

// Node's fetch calls every request "cors", after the caller has set its headers.
function asNavigation(options: DispatchOptions): DispatchOptions {
	return options.headers?.["sec-fetch-dest"] === "document" ? { ...options, headers: { ...options.headers, "sec-fetch-mode": "navigate" } } : options;
}

function installDispatchers(): Registrations {
	const registrations: Registrations = new Set();
	const slots = ["undici.globalDispatcher.1", "undici.globalDispatcher.2"].flatMap((name) => {
		const key = Symbol.for(name);
		const previous: unknown = Reflect.get(globalThis, key);
		return isDispatcher(previous) ? [{ key, previous }] : [];
	});
	if (slots.length === 0) {
		throw new Error("test-story outbound routing needs Node's built-in fetch dispatcher. Run the stories in Node.js 24 or newer.");
	}
	for (const { key, previous } of slots) {
		const router: Dispatcher = {
			dispatch(options, handler) {
				const { hostname, origin } = new URL(options.origin);
				const { latest, target } = routingFor(registrations, hostname);
				if (
					latest !== undefined
					&& target === undefined
					&& !["localhost", "[::1]"].includes(hostname)
					&& !(isIP(hostname) === 4 && hostname.startsWith("127."))
				) {
					latest.refused = unrouted(origin, hostname);
					throw latest.refused;
				}
				return previous.dispatch(asNavigation(target === undefined ? options : { ...options, origin: target }), handler);
			},
		};
		Object.defineProperty(globalThis, key, { value: router });
	}
	return registrations;
}

export const installOutbound = Effect.fnUntraced(function* (routes: Readonly<Record<string, string>>) {
	if (installed === undefined) {
		// A data URL initializes Node's bundled Undici without sending an HTTP request.
		yield* Effect.promise(() => fetch("data:,"));
	}
	installed ??= installDispatchers();
	const registrations = installed;
	const registration: Registration = {
		origins: new Map(Object.entries(routes).map(([hostname, target]) => [hostname, new URL(target).origin])),
	};
	registrations.add(registration);
	return () => {
		registrations.delete(registration);
		if (registration.refused !== undefined) {
			throw registration.refused;
		}
	};
});
