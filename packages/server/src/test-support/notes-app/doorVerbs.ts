import { request } from "node:http";
import { Effect } from "effect";
import { close, start } from "#test/app-host/lifecycle.ts";
import { databaseOf, type HostState } from "#test/app-host/state.ts";
import { notesHost, PUBLIC_URL, type Site } from "#test/notes-app/host.ts";
import { settingsFor } from "#test/notes-app/settingsFor.ts";
import { startupOf } from "#test/notes-app/startupOf.ts";
import type { NotesApp } from "#test/notes-app/story.ts";

type Headers = Readonly<Record<string, string>>;

function requestOf(tag: string, payload: object | null) {
	return `${JSON.stringify({ _tag: "Request", headers: [], id: "1", payload, tag })}\n`;
}

// fetch cannot send another Host, so the call goes through node:http as a browser or a proxy would send it.
function posted({ url }: HostState, headers: Headers, call: string) {
	return Effect.callback<{ readonly body: string; readonly status: number | undefined }>((resume) => {
		const outgoing = request(`${url}/rpc`, { headers: { "content-type": "application/ndjson", ...headers }, method: "POST" }, (response) => {
			let body = "";
			response.setEncoding("utf8");
			response.on("data", (part: string) => {
				body += part;
			});
			response.on("end", () => resume(Effect.succeed({ body, status: response.statusCode })));
		});
		outgoing.on("error", (error) => resume(Effect.die(error)));
		outgoing.end(call);
	});
}

function attempted(app: NotesApp, env: Readonly<Record<string, string>>, site: Site = {}) {
	return Effect.suspend(() => {
		app.second.bootFailure = undefined;
		app.second.build = notesHost(app.modules, app.members, app.ledger, site);
		app.second.env = { ...settingsFor(databaseOf(app.second)), ...env };
		return start(app.second).pipe(
			Effect.match({ onFailure: () => startupOf(app.second), onSuccess: () => `listens on ${app.second.bindAddress}` }),
			Effect.ensuring(close(app.second).pipe(Effect.orDie)),
		);
	});
}

export function doorVerbs(app: NotesApp, tell: (line: string) => void) {
	return {
		posts: (device: string, headers: Headers) => {
			tell(`${device}'s browser posts a call with ${JSON.stringify(headers)}`);
			return Effect.map(
				posted(app.first, { cookie: `session=${encodeURIComponent(device)}`, ...headers }, requestOf("theme.current", {})),
				({ status }) => (status === 200 ? "answered" : `refused with ${status}`),
			);
		},
		sentFor: (device: string, operation: string) => {
			tell(`${device}'s browser asks for ${operation}`);
			return Effect.map(posted(app.first, { cookie: `session=${encodeURIComponent(device)}` }, requestOf(operation, null)), ({ body }) => body);
		},
		startsWith: (env: Readonly<Record<string, string>>) => {
			tell(`a second host starts with ${JSON.stringify(env)}`);
			return attempted(app, env);
		},
		startsWithAlias: (alias: string) => {
			tell(`a second host starts with the alias host ${alias}`);
			return attempted(app, { "PUBLIC_URL": PUBLIC_URL }, { aliasHosts: [alias] });
		},
	};
}
