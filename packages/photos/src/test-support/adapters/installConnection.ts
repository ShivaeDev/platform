// The person's connection: once it is lost, every photo on its way fails until it is back.
export function installConnection() {
	const { fetch } = globalThis;
	const connection = { arrived: 0, askedFor: 0, lostAfter: Number.POSITIVE_INFINITY };
	globalThis.fetch = (input, init) => {
		if (init?.method === "POST" && String(input).endsWith("/_platform/photos")) {
			if (connection.arrived >= connection.lostAfter) {
				return Promise.reject(new TypeError("Failed to fetch"));
			}
			connection.arrived += 1;
		}
		if (String(input).includes("/_platform/photos/")) {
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
