import { expect, it } from "vitest";
import { cookieSessionResponse } from "#server/better-auth/adapters/cookieSessionResponse.ts";

const headers = { location: "/callback", "set-cookie": "application-cookie=value; HttpOnly" };

it.each([
	["a redirect", '{ "token": "redirect-body" }', "application/json", 302],
	["an empty body", "", "application/json", 200],
	["a blank body", " \n", "application/json", 200],
	["malformed JSON", '{ "message": "unfinished"', "application/json", 200],
	["a body that is not JSON", '{ "token": "plain-text" }', "text/plain", 200],
	["no body", null, "application/json", 204],
])("an answer without a session token in its JSON reaches the browser as it is: %s", async (_name, body, contentType, status) => {
	const answer = await cookieSessionResponse(new Response(body, { headers: { ...headers, "content-type": contentType }, status }));

	expect({ body: await answer.text(), headers: Object.fromEntries(answer.headers), status: answer.status }).toStrictEqual({
		body: body ?? "",
		headers: { ...headers, "content-type": contentType },
		status,
	});
});
