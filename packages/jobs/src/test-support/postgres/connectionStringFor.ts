import { Redacted } from "effect";

// Every connection carries its runtime's name, so a story can tell one runtime's connections from another's.
export function connectionStringFor(database: Redacted.Redacted<string>, name: string, sslMode?: "require") {
	const url = new URL(Redacted.value(database));
	url.searchParams.delete("sslmode");
	url.searchParams.set("application_name", name);
	if (sslMode !== undefined) {
		url.searchParams.set("sslmode", sslMode);
	}
	return Redacted.make(url.toString());
}
