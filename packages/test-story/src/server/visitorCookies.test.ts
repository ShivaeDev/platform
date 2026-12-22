import { expect } from "vitest";
import { outcomes } from "#server/outcomes.ts";
import { seeded, visitor, visitorApp } from "#test/visitorApp.ts";

visitorApp.it("each visitor sends its own cookies, HttpOnly included", [visitor("ada"), visitor("bob")], function* ({ as }) {
	yield* as("ada").receivesCookies(["session=ada; Path=/; HttpOnly", "theme=dark; Path=/"]);
	yield* as("bob").receivesCookies(["session=bob; Path=/; HttpOnly"]);

	yield* outcomes([
		["ada", () => as("ada").asks(), { cookies: "session=ada; theme=dark" }],
		["bob", () => as("bob").asks(), { cookies: "session=bob" }],
	]);
});

visitorApp.it(
	"a Secure cookie is set and sent over HTTPS only",
	[visitor("ada", { baseUrl: "https://localhost" }), visitor("bob", { baseUrl: "http://app.example" })],
	function* ({ as }) {
		yield* as("ada").receivesCookies(["session=ada; Secure; Path=/", "theme=dark; Path=/"]);
		yield* as("bob").receivesCookies(["session=bob; Secure; Path=/", "theme=dark; Path=/"]);

		yield* outcomes([
			["set and sent over HTTPS", () => as("ada").asks(), { cookies: "session=ada; theme=dark" }],
			["sent over HTTP", () => as("ada").asks("http://localhost/echo"), { cookies: "theme=dark" }],
			["set over HTTP", () => as("bob").asks("https://app.example/echo"), { cookies: "theme=dark" }],
		]);
	},
);

visitorApp.it("a cookie goes to its own path and domain, the most specific path first", [visitor("ada")], function* ({ as }) {
	yield* as("ada").receivesCookies([
		"session=root; Path=/",
		"session=notes; Path=/notes",
		"shared=yes; Domain=.app.example; Path=/",
		"foreign=no; Domain=elsewhere.test; Path=/",
	]);
	yield* as("ada").receivesCookies(["draft=one"], "/cookies/account");

	yield* outcomes([
		["the path of a cookie", () => as("ada").asks("/notes/echo"), { cookies: "session=notes; session=root; shared=yes" }],
		["a path that only starts the same", () => as("ada").asks("/notes-other"), { cookies: "session=root; shared=yes" }],
		["the directory that set a cookie without a path", () => as("ada").asks("/cookies/echo"), { cookies: "draft=one; session=root; shared=yes" }],
		["a subdomain", () => as("ada").asks("https://child.app.example/echo"), { cookies: "shared=yes" }],
		["another domain", () => as("ada").asks("https://elsewhere.test/echo"), { cookies: "" }],
	]);
});

visitorApp.it("the app replaces, deletes and expires a cookie, and the story's clock decides when", [visitor("ada")], function* ({ as, timePasses }) {
	yield* as("ada").receivesCookies(["session=old; Path=/", "theme=dark; Path=/", "language=en; Path=/"]);
	yield* as("ada").receivesCookies([
		"session=new; Max-Age=30; Expires=Thu, 01 Jan 1970 00:00:00 GMT; Path=/",
		"theme=; Max-Age=0; Path=/",
		"language=; Expires=Thu, 01 Jan 1970 00:00:00 GMT; Path=/",
	]);
	expect(yield* as("ada").asks()).toMatchObject({ cookies: "session=new" });

	yield* timePasses(30);

	yield* outcomes([
		["the next request", () => as("ada").asks(), { cookies: "" }],
		["the cookies it holds", () => as("ada").cookies(), []],
	]);
});

visitorApp.it("a redirect returns to the story and keeps the cookie it sets", [visitor("ada")], function* ({ as }) {
	yield* outcomes([
		["the redirect", () => as("ada").visitsRedirect(), "HTTP 303 to /echo"],
		["the next request", () => as("ada").asks(), { cookies: "redirect=arrived" }],
	]);
});

visitorApp.it(
	"a visitor can start with a session, and the story reads each cookie with its scope and flags",
	[visitor("ada"), seeded("ada", [{ domain: "app.example", httpOnly: true, name: "session", path: "/app", value: "ada token" }])],
	function* ({ as }) {
		yield* outcomes([
			["under the session's path", () => as("ada").asks("/app/echo"), { cookies: "session=ada%20token" }],
			["elsewhere", () => as("ada").asks(), { cookies: "" }],
		]);

		yield* as("ada").receivesCookies(["theme=dark%20blue; Path=/; Secure; SameSite=Lax"]);

		expect(yield* as("ada").cookies()).toMatchObject([
			{ domain: "app.example", httpOnly: false, name: "theme", path: "/", sameSite: "lax", secure: true, value: "dark blue" },
			{ domain: "app.example", httpOnly: true, name: "session", path: "/app", value: "ada token" },
		]);
	},
);
