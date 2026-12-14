import type { NativeApp } from "#NativeApp.ts";

// Names that the standards keep out of the public internet, so nobody's phone reaches a host with one of them.
const RESERVED = ["example", "example.com", "example.net", "example.org", "home.arpa", "internal", "invalid", "local", "localhost", "test"];
const EXAMPLE_TEAM = "ABCDE12345";

function isReserved(host: string): boolean {
	return RESERVED.some((name) => host === name || host.endsWith(`.${name}`));
}

// What a declaration still holds from an example or a test, which no store takes or no phone can use.
export function exampleValues({ association, id, origin }: NativeApp): readonly string[] {
	const host = new URL(origin).hostname;
	return [
		...(isReserved(id.toLowerCase().split(".").toReversed().join(".")) ? [`Choose an id of your own in src/nativeApp.ts; ${id} is an example`] : []),
		...(isReserved(host) ? [`Declare the origin people use in src/nativeApp.ts; no phone reaches ${host}`] : []),
		...(association?.appleTeam === EXAMPLE_TEAM ? [`Declare your own association.appleTeam in src/nativeApp.ts; ${EXAMPLE_TEAM} is an example`] : []),
	];
}
