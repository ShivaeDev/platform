import { expect, it } from "vitest";
import { namedHost, nameHost } from "#namedHost.ts";
import { namedHostCopy } from "#test/namedHostCopy.ts";

for (const origin of [
	"https://notes.example.com",
	"https://notes.example.com:8443",
	"http://localhost:3000",
	"http://notes.localhost:3000",
	"http://127.0.0.1:3000",
	"http://[::1]:3000",
]) {
	it(`names a host at ${origin}`, () => {
		const release = nameHost({ bearerToken: null, origin });
		expect(namedHost()).toStrictEqual({ bearerToken: null, origin });

		release();
		expect(namedHost()).toBeUndefined();
	});
}

for (const origin of [
	"",
	"notes.example.com",
	"//notes.example.com",
	"http://notes.example.com",
	"http://localhost.example.com",
	"http://127.example.com",
	"capacitor://notes.example.com",
	" https://notes.example.com",
	"https://notes.example.com/",
	"https://notes.example.com/app",
	"https://notes.example.com?x=",
	"https://notes.example.com#x",
	"https://alice@notes.example.com",
	"https://notes.example.com:443",
	"https://Notes.example.com",
]) {
	it(`refuses ${JSON.stringify(origin)} as a host's origin, names the problem and leaves no host named`, () => {
		expect(() => nameHost({ bearerToken: null, origin })).toThrow(
			`nameHost cannot use ${JSON.stringify(origin)} as the host's origin. Pass an exact origin such as https://notes.example.com`,
		);
		expect(namedHost()).toBeUndefined();
	});
}

it("a host named through one copy of the package is named for another copy", () => {
	const release = nameHost({ bearerToken: null, origin: "https://notes.example.com" });
	expect(namedHostCopy.nameHost).not.toBe(nameHost);

	expect(namedHostCopy.namedHost()?.origin).toBe("https://notes.example.com");

	release();
	expect(namedHostCopy.namedHost()).toBeUndefined();
});

it("a host released before one named after it does not come back", () => {
	const releaseFirst = nameHost({ bearerToken: null, origin: "https://notes.example.com" });
	const releaseSecond = nameHost({ bearerToken: null, origin: "https://reader.example.com" });

	releaseFirst();
	expect(namedHost()?.origin).toBe("https://reader.example.com");

	releaseSecond();
	expect(namedHost()).toBeUndefined();
});
