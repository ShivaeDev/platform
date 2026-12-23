import { rawServers } from "#rules/stories/rawServers.ts";
import { repositoryShows, ruleStory } from "#test/ruleStory.ts";
import { assertThat } from "#testing/assertThat.ts";

const SHOP = {
	"src/server/host.ts": `import { createServer } from "node:http";

export const server = createServer().listen(3000);
`,
	"src/test-support/browser.ts": `import { createShop } from "#server/shop.ts";
import { createServer as createVite } from "vite";

export const vite = await createVite();
await vite.listen();
const shop = createShop();
shop.listen(0);
export const notes = (pg: Client) => pg.listen("notes");
`,
	"src/test-support/host.ts": `import * as NodeHttpServer from "@effect/platform-node/NodeHttpServer";
import { loopbackServer } from "@shivaedev/test-story/server/adapters/loopback.ts";
import { createServer, type Server } from "node:http";

const host = createServer((_request, response) => response.end()); // reported: Starts a node:http server with listen in test-support. Hand the server to loopbackServer
host.listen(0, "127.0.0.1");
export const direct = createServer().listen(0); // reported

const shop = createServer((_request, response) => response.end());
export const origin = loopbackServer(shop);
export const port = Effect.scoped(loopbackServer(createServer())); // reported: Closes a loopbackServer to learn a free port
export const layer = NodeHttpServer.layer(createServer, { port: 0 });
export const listens = (server: Server) => server.listen(0);
`,
	"src/test-support/ports.ts": `import { connect, createServer } from "node:net";

const probe = createServer(); // reported: Starts a node:net server with listen in test-support. For a listening endpoint
probe.listen(0, "127.0.0.1");

const relay = createServer((incoming) => incoming.pipe(connect(5432)).pipe(incoming));
relay.listen(0);
const answer = (incoming: Socket) => incoming.end();
export const answers = createServer(answer).listen(0);
export const stale = (path: string) => createServer().listen(\`\${path}.stale\`);
export const socket = createServer().listen("/tmp/shop.sock");
`,
};

ruleStory.it(
	"test support hands its server to loopbackServer instead of listening on a port itself",
	[repositoryShows(SHOP)],
	function* ({ check, marked }) {
		yield* check(rawServers);

		yield* assertThat(yield* marked(), (actual) => actual.toEqual(SHOP));
	},
);
