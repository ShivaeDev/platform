import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { credentials } from "#test/fakeGitHub.ts";
import { github } from "#test/github.ts";

const body = JSON.stringify({ action: "completed" });
const signature = credentials.webhookSignature(Buffer.from(body));

github.it(
	"a delivery that GitHub signed is accepted, and an altered, forged, unsigned or wrongly signed one is refused before anyone reads it",
	[],
	function* ({ receive, receiveUnread }) {
		yield* outcomes([
			["signed", () => receive({ body, signature }), { action: "completed" }],
			["signed, not decoded", () => receiveUnread({ body, signature }), "signed by GitHub"],
			["altered, not decoded", () => receiveUnread({ body: `${body} `, signature }), "signature rejected"],
			["altered into something unreadable", () => receive({ body: "not JSON", signature }), "signature rejected"],
			["signed by a stranger", () => receive({ body, secret: "another secret", signature }), "signature rejected"],
			["unsigned", () => receive({ body, signature: undefined }), "signature rejected"],
			["half a signature", () => receive({ body, signature: signature.slice(0, -1) }), "signature rejected"],
			["checked without a secret", () => receive({ body, secret: "", signature }), "signature rejected"],
		]);
	},
);
