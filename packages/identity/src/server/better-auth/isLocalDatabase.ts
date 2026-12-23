import { Redacted } from "effect";

export function isLocalDatabase(value: Redacted.Redacted<string>) {
	const url = URL.parse(Redacted.value(value));
	return (
		url !== null
		&& ["postgres:", "postgresql:"].includes(url.protocol)
		&& ["localhost", "127.0.0.1", "[::1]"].includes(url.hostname)
		&& ![...url.searchParams.keys()].some((key) => ["host", "hostaddr", "service"].includes(key.toLowerCase()))
	);
}
