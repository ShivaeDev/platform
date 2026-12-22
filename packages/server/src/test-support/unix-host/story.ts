import { NodeServices } from "@effect/platform-node";
import { Context, Effect, Exit, FileSystem, Layer, Path, Queue, Scope, Stream } from "effect";
import { HttpServer } from "effect/http";
import * as NetAddress from "effect/net/NetAddress";
import * as Reactivity from "effect/reactivity/Reactivity";
import { liveServerLayer } from "@shivaedev/contract/live-server/layer.ts";
import { storyKit } from "@shivaedev/test-story/server/storyKit.ts";
import { appHost } from "#appHost.ts";
import { httpClient, liveClient } from "#test/unix-host/client.ts";
import { Api, handlers, Note } from "#test/unix-host/feature.ts";
import { staleSocket } from "#test/unix-host/staleSocket.ts";

const openHost = Effect.fnUntraced(function* (path: string, tcp: boolean) {
	const scope = yield* Scope.fork(yield* Scope.Scope);
	const services = liveServerLayer.pipe(Layer.provideMerge(Reactivity.layer), Layer.merge(Note.layer));
	const context = yield* Layer.buildWithScope(
		appHost({
			config: { socketPath: path, ...(tcp ? { port: 0 } : {}), disablePreemptiveShutdown: true },
			group: Api,
			handlers,
			policy: "loopback",
			services,
		}),
		scope,
	);
	return { address: Context.get(context, HttpServer.HttpServer).address, scope };
});
interface State {
	host?: Effect.Success<ReturnType<typeof openHost>>;
	readonly path: string;
	readonly results: Queue.Queue<string>;
}

export const unixHost = storyKit({
	clock: "test",
	*create() {
		const folder = yield* (yield* FileSystem.FileSystem).makeTempDirectoryScoped();
		const state: State = { path: (yield* Path.Path).join(folder, "app.sock"), results: yield* Queue.unbounded<string>() };
		return state;
	},
	layer: NodeServices.layer,
	name: "host on a socket file",
	stages: ["found"],
	verbs: (state: State, story) => ({
		fileContents: () => FileSystem.FileSystem.use((fs) => fs.readFileString(state.path)),
		follow: () =>
			Effect.gen(function* () {
				story.tell("a page follows the note over the socket file");
				const client = yield* liveClient(state.path);
				yield* client("notes.$changes", { queries: [{ payload: undefined, query: "read" }] }).pipe(
					Stream.mapEffect(() => client("notes.read", undefined)),
					Stream.runForEach((value) => Queue.offer(state.results, value)),
					Effect.forkScoped,
				);
			}),
		listensOn: () =>
			Effect.sync(() => (state.host && NetAddress.isUnixPathAddress(state.host.address) ? "the socket file alone" : "a port and the socket file")),
		nextResult: () => Queue.take(state.results),
		read: () => Effect.scoped(Effect.flatMap(httpClient(state.path), (client) => client("notes.read", undefined))),
		save: (text: string) => {
			story.tell(`somebody saves "${text}" over the socket file`);
			return Effect.scoped(Effect.flatMap(httpClient(state.path), (client) => client("notes.save", { text })));
		},
		socketFile: () =>
			Effect.gen(function* () {
				const fs = yield* FileSystem.FileSystem;
				if (!(yield* fs.exists(state.path))) {
					return "missing";
				}
				const info = yield* fs.stat(state.path);
				return { mode: info.mode & 0o777, type: info.type };
			}),
		starts: (besidePort: "beside a port" | "alone" = "alone") => {
			story.tell(`a host starts on the socket file, ${besidePort}`);
			return openHost(state.path, besidePort === "beside a port").pipe(
				Effect.map((host) => {
					state.host = host;
					return "started";
				}),
				Effect.catch((error) => Effect.succeed(error instanceof Error ? error.message.replaceAll(state.path, "app.sock") : String(error))),
			);
		},
		stops: () => {
			story.tell("the host stops");
			return state.host ? Scope.close(state.host.scope, Exit.void) : Effect.die("Host not started");
		},
	}),
});

export const crashedBefore = unixHost.trait("found", "a crashed process left its socket file", (state) => staleSocket(state.path));

export const regularFile = unixHost.trait("found", "a regular file is where the socket file belongs", ({ path }) =>
	FileSystem.FileSystem.use((fs) => fs.writeFileString(path, "Keep this file")),
);
