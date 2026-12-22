import process from "node:process";
import { fileURLToPath } from "node:url";
import { Console, Deferred, Effect, Schema, Stream } from "effect";
import { startCommand } from "@shivaedev/command/runCommand.ts";
import { HostNews } from "#test/app-host/tellParent.ts";

export const hostProcess = Effect.fnUntraced(function* (module: URL, env: NodeJS.ProcessEnv) {
	const closed: string[] = [];
	const url = yield* Deferred.make<string, Error>();
	const stopped = yield* Deferred.make<number, Error>();
	const child = yield* startCommand(process.execPath, ["--conditions=@shivaedev/source", fileURLToPath(module)], {
		channel: Stream.never,
		env,
		extendEnv: false,
		killSignal: "SIGKILL",
	});
	yield* Effect.forkScoped(Stream.runDrain(child.stdout));
	yield* Effect.forkScoped(Stream.runForEach(child.stderr, (line) => Console.error(line)));
	yield* child.channel.pipe(
		Stream.mapEffect((line) => Schema.decodeUnknownEffect(HostNews)(line)),
		Stream.runForEach(
			Effect.fnUntraced(function* (news) {
				if (news._tag === "Listening") {
					yield* Deferred.succeed(url, news.url);
				} else if (news._tag === "Stopped") {
					yield* Deferred.succeed(stopped, news.millis);
				} else {
					closed.push(news.what);
				}
			}),
		),
		Effect.andThen(child.exitCode),
		Effect.flatMap((code) => Effect.fail(new Error(`The host exited with code ${code}`))),
		Effect.catch((cause) => {
			const error = new Error("The host said nothing more", { cause });
			return Effect.andThen(Deferred.fail(url, error), Deferred.fail(stopped, error));
		}),
		Effect.forkScoped,
	);
	return { closed, signal: child.signal, stopped: Deferred.await(stopped), url: yield* Deferred.await(url) };
});
