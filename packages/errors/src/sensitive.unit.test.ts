import { expect, it } from "vitest";
import { isSensitiveKey, redactText } from "#sensitive.ts";

const random = "a1B2c3D4e5".repeat(4);

it.each([
	["key=value", "password=hunter2&status=ready", "password=<redacted>&status=ready"],
	["a quoted value with spaces", "password='a \"b\" c' status=ready", "password='<redacted>' status=ready"],
	["a quoted value with its own quotes escaped", 'token: "a \\"b\\" c"; status=ready', 'token: "<redacted>"; status=ready'],
	["a quoted value cut before its end", 'password="a b c', 'password="<redacted>'],
	["JSON", '{"pin":1234,"token":"a b","status":"ready"}', '{"pin":<redacted>,"token":"<redacted>","status":"ready"}'],
	[
		"JSON inside a JSON text",
		String.raw`{"error":"{\"access_token\":\"a b\",\"detail\":\"expired\"}"}`,
		String.raw`{"error":"{\"access_token\":\"<redacted>\",\"detail\":\"expired\"}"}`,
	],
	[
		"JSON two texts deep",
		String.raw`{"body":"{\"error\":\"{\\\"client_secret\\\":\\\"a \\\\\\\"b\\\",\\\"status\\\":\\\"ready\\\"}\"}"}`,
		String.raw`{"body":"{\"error\":\"{\\\"client_secret\\\":\\\"<redacted>\\\",\\\"status\\\":\\\"ready\\\"}\"}"}`,
	],
	[
		"a name after an escaped line break",
		String.raw`{"error":"line one\npin=1234 is wrong"}`,
		String.raw`{"error":"line one\npin=<redacted> is wrong"}`,
	],
	["a name inside another value", "error: sig=abc&x=1", "error: sig=<redacted>&x=1"],
	["a name after another secret name", "token: password: hunter2", "token: <redacted> <redacted>"],
	["a command-line option", "deploy --otp=123456 failed", "deploy --otp=<redacted> failed"],
	["a Bearer credential", "sent Bearer abc.def and failed", "sent Bearer <redacted> and failed"],
	["a sentence that names the token first", "Invalid bearer token: abc.def", "Invalid bearer token: <redacted>"],
	["a token that a sentence quotes", 'The bearer token "abc.def" expired', 'The bearer token "<redacted>" expired'],
	["an authorization header of another scheme", "proxy-authorization: Digest abc.def", "proxy-authorization: <redacted> <redacted>"],
	["a JWT", "rejected eyJhbGciOiJIUzI1NiJ9.eyJzdWIiOiJ1In0.c2lnbmF0dXJl", "rejected <redacted>"],
	["a GitHub token", `push failed with ghp_${random.slice(0, 36)} here`, "push failed with <redacted> here"],
	["a fine-grained GitHub token", `push failed with github_pat_${random} here`, "push failed with <redacted> here"],
	["a Stripe key", `charge failed with sk_live_${random.slice(0, 24)} here`, "charge failed with <redacted> here"],
	["an AWS key id", "upload failed with AKIAIOSFODNN7EXAMPLE here", "upload failed with <redacted> here"],
	["a Slack token", `post failed with xoxb-123456789012-${random.slice(0, 12)} here`, "post failed with <redacted> here"],
	["a token after an escape", `next=%3Dghp_${random.slice(0, 36)} failed`, "next=%3D<redacted> failed"],
	["a private key", "read -----BEGIN RSA PRIVATE KEY-----\nMIIkey\n-----END RSA PRIVATE KEY----- twice", "read <redacted> twice"],
	["a private key cut before its footer", "read -----BEGIN OPENSSH PRIVATE KEY-----\nb3BlbnNz", "read <redacted>"],
	["a connection string", "connect postgres://app:hunter2@db.internal:5432/app failed", "connect postgres://<redacted>@db.internal:5432/app failed"],
	[
		"an address with a query and a fragment inside a sentence",
		"GET https://app.test/callback?code=c1&state=s1#id failed. Try #2?",
		"GET https://app.test/callback?code=<redacted>&state=<redacted>#<redacted> failed. Try #2?",
	],
	["an address without a scheme", "open localhost:3000/path?code=c1 to sign in", "open localhost:3000/path?code=<redacted> to sign in"],
	[
		"an address in JSON",
		'{"url":"https://example.test/path?code=c1","status":"ready"}',
		'{"url":"https://example.test/path?code=<redacted>","status":"ready"}',
	],
])("masks the secret in %s", (_form, text, masked) => {
	expect(redactText(text, isSensitiveKey)).toBe(masked);
});

it.each([
	["url.query", "code=c1&state=s 1", "code=<redacted>&state=<redacted>"],
	["url.fragment", "id", "<redacted>"],
	["url.username", "alice", "<redacted>"],
])("masks the value of the %s attribute", (key, text, masked) => {
	expect(redactText(text, isSensitiveKey, undefined, key)).toBe(masked);
});

it.each([
	["a text", 'Expected number, got "private \\"note\\"\nsecond line"\n  at ["age"]', 'Expected number, got <redacted>\n  at ["age"]'],
	["an object", 'Expected string, actual {"note":"private"}\n  at ["name"]', 'Expected string, actual <redacted>\n  at ["name"]'],
	["a text without an expectation", 'decode failed: got "private" at ["age"]', 'decode failed: got <redacted> at ["age"]'],
])("masks %s that a Schema error quotes and keeps its path", (_kind, text, masked) => {
	expect(redactText(text, isSensitiveKey)).toBe(masked);
});

it.each([
	["an ordinary sentence", 'TypeError: "a public operation" is not a function; status=ready'],
	["a sentence with a number", "Order #42 is already paid."],
	["a sentence after a number", "Issue #12: disk full, retry in 5 s"],
	["a sentence after a question", "This name is taken. Is it yours? Sign in to edit it."],
	["a question at the start", "Lost? Reload the page."],
	["a stack frame in a file named after a secret", "Error: connect\n    at connect (file:///srv/token.ts:1:2)\n    at /srv/password.js:3:4"],
])("keeps %s readable", (_name, text) => {
	expect(redactText(text, isSensitiveKey)).toBe(text);
});

it("masks the names an application adds", () => {
	expect(redactText("note='a b c' status='ready now'", (key) => key === "note")).toBe("note='<redacted>' status='ready now'");
});

it("cuts a long text only after its secrets are masked", () => {
	expect(redactText(`password='${"secret ".repeat(500)}' failed`, isSensitiveKey, 23)).toBe("password='<redacted>' f…<5 more chars>");
});
