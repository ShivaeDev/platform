import { createServer, type IncomingMessage, type ServerResponse } from "node:http";
import { Effect } from "effect";
import { loopbackServer } from "@shivaedev/test-story/server/adapters/loopback.ts";

export interface SignIn {
	readonly email: string;
	readonly password: string;
}

export const startHost = Effect.gen(function* () {
	const signIns: SignIn[] = [];
	const notes = { heading: "Notes" };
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
		if (request.url === "/missing") {
			response.writeHead(404);
			response.end("Missing page");
			return;
		}
		response.setHeader("content-type", "text/html");
		response.end(pageContent(request, notes.heading));
	});
	const url = yield* loopbackServer(server);
	return { notes, signIns, url };
});

function pageContent(request: IncomingMessage, heading: string) {
	if (request.url === "/throws") {
		return '<html><body><script>console.error("Logged failure");throw new Error("Uncaught failure");</script></body></html>';
	}
	if (request.url === "/slow") {
		return '<html><body style="margin: 0"><div id="root"><div id="boot-outline"></div></div><script>setTimeout(() => { root.innerHTML = "<h1 style=\'height: 2000px; margin: 0\'>Notes</h1>"; }, 1500);</script></body></html>';
	}
	if (request.url === "/clock") {
		return "<html><body><h1></h1><input autofocus><script>document.querySelector('h1').textContent = Date.now();</script></body></html>";
	}
	const visitor = request.headers.cookie?.includes("session=alice") ? "Alice" : "Sign in";
	const size = request.url === "/notes" ? "height: 2000px" : "";
	const title = request.url === "/notes" ? `${heading} of ${visitor}` : visitor;
	return `<html><head><meta name="viewport" content="width=device-width"></head><body style="margin: 0; ${size}"><nav hidden>${visitor} Settings</nav><h1>${title}</h1></body></html>`;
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
