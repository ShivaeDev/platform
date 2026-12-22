import * as HttpStatus from "effect/http/HttpStatus";
import { expect } from "vitest";
import { archiveHolds, archives } from "#package-check/test-support/archives.ts";

const SERVER = `import { createServer } from "node:http";
const server = createServer((request, response) => {
  response.writeHead(${HttpStatus.fromLiteral("OK")}, { "content-type": "text/javascript" });
  response.end(request.url === "/client.js" ? "const unrelated = true; export { unrelated as session };" : "server");
});
server.listen(0, "127.0.0.1", () => console.log("http://127.0.0.1:" + server.address().port));
`;

archives.it(
	"rejects a packed server that serves other JavaScript than its browser client",
	[archiveHolds({ name: "@example/board", version: "1.0.0" }, { "server.js": SERVER })],
	function* ({ server }) {
		expect(yield* server()).toStrictEqual(["Packed server request failed: /client.js"]);
	},
);
