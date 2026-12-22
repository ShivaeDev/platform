import { createServer, type IncomingMessage, type ServerResponse } from "node:http";
import { Effect } from "effect";
import { loopbackServer } from "@shivaedev/test-story/server/adapters/loopback.ts";

export interface SignIn {
	readonly email: string;
	readonly password: string;
}

export const startHost = Effect.gen(function* () {
	const visits: string[] = [];
	const signIns: SignIn[] = [];
	const server = createServer(async (request, response) => {
		if (request.url === "/api/auth/sign-in/email") {
			await signIn(request, response, signIns);
			return;
		}
		if (request.url === "/favicon.ico") {
			response.writeHead(404);
			response.end();
			return;
		}
		visits.push(request.url ?? "");
		if (request.url === "/missing") {
			response.writeHead(404);
			response.end("Missing page");
			return;
		}
		response.setHeader("content-type", "text/html");
		response.end(pageContent(request));
	});
	const url = yield* loopbackServer(server);
	return { signIns, url, visits };
});

function pageContent(request: IncomingMessage) {
	let heading = "Local app";
	if (request.url === "/account") {
		heading = request.headers.cookie?.includes("session=alice") ? "Alice's account" : "Sign in";
	} else if (request.url === "/throws") {
		return '<html><body><h1>Broken page</h1><script>console.error("Logged failure");throw new Error("Uncaught failure");</script></body></html>';
	}
	const hidden = request.url?.startsWith("/hidden") ? "<p hidden>Expected text</p>" : "";
	const visible = request.url === "/hidden-first" ? "<p>Expected text</p><p>Expected text</p>" : "";
	return `<html><body><h1>${heading}</h1>${hidden}${visible}</body></html>`;
}

async function signIn(request: IncomingMessage, response: ServerResponse, signIns: SignIn[]) {
	const chunks: Buffer[] = [];
	for await (const chunk of request) {
		chunks.push(chunk);
	}
	const body: SignIn = JSON.parse(Buffer.concat(chunks).toString());
	signIns.push(body);
	response.writeHead(body.email === "alice@example.com" && body.password === "alice-password" ? 200 : 401, {
		"content-type": "application/json",
		"set-cookie": "session=alice; Path=/; HttpOnly",
	});
	response.end("{}");
}
