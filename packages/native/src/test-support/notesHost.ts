import { Effect } from "effect";
import { storyKit } from "@shivaedev/test-story/server/storyKit.ts";
import type { DeclaredApp } from "#DeclaredApp.ts";
import { defineNativeApp } from "#defineNativeApp.ts";
import type { NativeApp } from "#NativeApp.ts";
import { notes } from "#test/notes.ts";
import { startHost } from "#test/startHost.ts";

interface NotesHost {
	app: DeclaredApp<never>;
	url: string;
}

export const notesHost = storyKit({
	after: {
		*declared(state) {
			state.url = (yield* startHost(defineNativeApp(state.app))).url;
		},
	},
	create: (): NotesHost => ({ app: notes.app, url: "" }),
	name: "host of the notes app",
	stages: ["declared"],
	verbs: (state, story) => ({
		file: (path: string) =>
			Effect.gen(function* () {
				story.tell(`the phone's system reads ${path}`);
				const response = yield* Effect.promise(() => fetch(`${state.url}${path}`, { redirect: "manual" }));
				if (!response.ok) {
					return `status ${response.status}`;
				}
				const json: unknown = yield* Effect.promise(() => response.json());
				return { json, type: response.headers.get("content-type") };
			}),
		originAdmitted: (origin: string) =>
			Effect.gen(function* () {
				story.tell(`a page on ${origin} asks the host whether it may call it`);
				const response = yield* Effect.promise(() =>
					fetch(`${state.url}/rpc`, { headers: { "access-control-request-method": "POST", origin }, method: "OPTIONS" }),
				);
				return response.headers.get("access-control-allow-origin") === origin;
			}),
	}),
});

export function associated(declared: Partial<NonNullable<NativeApp["association"]>> = {}) {
	const links = declared.links === undefined ? "no links" : `the links ${declared.links.join(" and ")}`;
	const certificates = declared.playCertificates?.length === 0 ? ", before its first Play upload" : "";
	return notesHost.trait("declared", `the notes app is associated with its site and declares ${links}${certificates}`, (state) => {
		state.app = { ...notes.app, association: { ...notes.association, ...declared } };
	});
}
