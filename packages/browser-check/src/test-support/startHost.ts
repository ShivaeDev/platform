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
	if (request.url === "/throws") {
		return '<html><body><script>console.error("Logged failure");throw new Error("Uncaught failure");</script></body></html>';
	}
	const visitor = request.headers.cookie?.includes("session=alice") ? "Alice" : "Sign in";
	return `<html><body><nav hidden>${visitor} Settings</nav><h1>${visitor}</h1></body></html>`;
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
