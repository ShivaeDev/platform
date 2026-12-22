import * as NodeServices from "@effect/platform-node/NodeServices";
import { Effect, FileSystem, Layer, Path, PlatformError, Predicate, Sink, Stream } from "effect";
import { HttpClient, type HttpClientRequest, HttpClientResponse } from "effect/http";
import { ChildProcessSpawner } from "effect/process";
import { answerStore, answerTool } from "#test/release/answers.ts";
import type { ToolAnswer, World } from "#test/release/World.ts";

const REAL = new Set(["git", "tar", "unzip"]);

type Started = Extract<Parameters<ChildProcessSpawner.ChildProcessSpawner["Service"]["spawn"]>[0], { readonly command: string }>;

function finished({ exitCode, stderr, stdout }: ToolAnswer) {
	const [err, out] = [stderr, stdout].map((text) => Stream.make(new TextEncoder().encode(text)));
	const code = ChildProcessSpawner.ExitCode(exitCode);
	return ChildProcessSpawner.makeHandle({
		all: Stream.concat(out ?? Stream.empty, err ?? Stream.empty),
		exitCode: Effect.succeed(code),
		exitStatus: Effect.succeed({ _tag: "Exited", code } as const),
		getInputFd: () => Sink.drain,
		getOutputFd: () => Stream.empty,
		isRunning: Effect.succeed(false),
		kill: () => Effect.void,
		pid: ChildProcessSpawner.ProcessId(1),
		stderr: err ?? Stream.empty,
		stdin: Sink.drain,
		stdout: out ?? Stream.empty,
		unref: Effect.succeed(Effect.void),
	});
}

const started = Effect.fn("ReleaseStory.started")(function* (world: World, { args, command, options }: Started) {
	const path = yield* Path.Path;
	const tool = path.basename(command);
	if (world.notInstalled.has(tool)) {
		return yield* Effect.fail(PlatformError.systemError({ _tag: "NotFound", method: "spawn", module: "ChildProcess", pathOrDescriptor: command }));
	}
	const { ANDROID_UPLOAD_PASSWORD: password = "", TMPDIR: temporary = `${world.folder}/temporary` } = options.env ?? {};
	const input = Stream.isStream(options.stdin) ? yield* Stream.mkString(Stream.decodeText(options.stdin)) : "";
	const call = { args: args.filter(Predicate.isString), input, password: String(password), temporary: String(temporary), tool };
	return finished(yield* Effect.orDie(answerTool(world, call)));
});

function bodyOf({ body }: HttpClientRequest.HttpClientRequest): Uint8Array {
	return body._tag === "Uint8Array" ? body.body : new Uint8Array();
}

// The computer of a release that runs in the story's own process: the story answers for the programs of the phones' systems and for the
// stores, and what the release makes on the way goes into the story's folder for temporary files.
export function storyComputer(world: World) {
	const files = Layer.effect(
		FileSystem.FileSystem,
		Effect.map(FileSystem.FileSystem, (fs) => {
			const directory = `${world.folder}/temporary`;
			return {
				...fs,
				makeTempDirectory: (options) => fs.makeTempDirectory({ directory, ...options }),
				makeTempDirectoryScoped: (options) => fs.makeTempDirectoryScoped({ directory, ...options }),
			};
		}),
	);
	const programs = Layer.effect(
		ChildProcessSpawner.ChildProcessSpawner,
		Effect.gen(function* () {
			const { spawn } = yield* ChildProcessSpawner.ChildProcessSpawner;
			const computer = yield* Effect.context<NodeServices.NodeServices>();
			return ChildProcessSpawner.make((command) =>
				command._tag === "StandardCommand" && !REAL.has(command.command) ? Effect.provide(started(world, command), computer) : spawn(command),
			);
		}),
	);
	const stores = Layer.succeed(
		HttpClient.HttpClient,
		HttpClient.make((request, url) =>
			Effect.map(
				answerStore(world, { authorization: request.headers.authorization ?? "", body: bodyOf(request), method: request.method, url }),
				({ body, status }) =>
					HttpClientResponse.fromWeb(request, body === undefined ? new Response(undefined, { status }) : Response.json(body, { status })),
			),
		),
	);
	return Layer.mergeAll(files, programs, stores).pipe(Layer.provideMerge(NodeServices.layer));
}
