import { request } from "node:http";
import { Effect } from "effect";
import { close, start } from "#test/app-host/lifecycle.ts";
import type { HostState } from "#test/app-host/state.ts";
import { notesHost, PUBLIC_URL, type Site } from "#test/notes-app/host.ts";
import { startupOf } from "#test/notes-app/startupOf.ts";
import type { NotesApp } from "#test/notes-app/story.ts";

type Headers = Readonly<Record<string, string>>;

const THEME = `${JSON.stringify({ _tag: "Request", headers: [], id: "1", payload: {}, tag: "theme.current" })}\n`;

// fetch cannot send another Host, so the call goes through node:http as a browser or a proxy would send it.
function posted({ url }: HostState, headers: Headers) {
	return Effect.callback<string>((resume) => {
		const outgoing = request(`${url}/rpc`, { headers: { "content-type": "application/ndjson", ...headers }, method: "POST" }, (response) => {
			response.resume();
			resume(Effect.succeed(response.statusCode === 200 ? "answered" : `refused with ${response.statusCode}`));
		});
		outgoing.on("error", (error) => resume(Effect.die(error)));
		outgoing.end(THEME);
	});
}

function attempted(app: NotesApp, env: Readonly<Record<string, string>>, site: Site, host?: string) {
	return Effect.suspend(() => {
		app.second.bootFailure = undefined;
		app.second.build = notesHost(app.modules, app.members, app.ledger, {}, site);
		app.second.config = { port: 0, ...(host === undefined ? {} : { host }) };
		app.second.env = env;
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
			return posted(app.first, { cookie: `session=${encodeURIComponent(device)}`, ...headers });
		},
		startsWith: (env: Readonly<Record<string, string>>, host?: string) => {
			tell(`a second host starts with ${JSON.stringify(env)}${host === undefined ? "" : ` and its own config naming ${host}`}`);
			return attempted(app, env, {}, host);
		},
		startsWithAlias: (alias: string) => {
			tell(`a second host starts with the alias host ${alias}`);
			return attempted(app, { "PUBLIC_URL": PUBLIC_URL }, { aliasHosts: [alias] });
		},
	};
}
