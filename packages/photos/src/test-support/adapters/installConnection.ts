import { Effect, Latch } from "effect";

// The person's connection: once it is lost, every photo on its way fails until it is back.
export function installConnection() {
	const { fetch } = globalThis;
	const gate = Latch.makeUnsafe(true);
	const connection = {
		arrived: 0,
		askedFor: 0,
		// Holds back what is sent from now on, until the Effect that it gives has run.
		holds: () => Effect.as(gate.close, gate.open),
		lostAfter: Number.POSITIVE_INFINITY,
	};
	globalThis.fetch = async (input, init) => {
		if (init?.method === "PUT" && String(input).includes("/_platform/photos/")) {
			if (connection.arrived >= connection.lostAfter) {
				throw new TypeError("Failed to fetch");
			}
			connection.arrived += 1;
			await Effect.runPromise(gate.await);
		}
		if (init?.method !== "PUT" && String(input).includes("/_platform/photos/")) {
			connection.askedFor += 1;
		}
		return fetch(input, init);
	};
	return {
		connection,
		restore: () => {
			globalThis.fetch = fetch;
		},
	};
}
