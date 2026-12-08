import { Socket } from "node:net";
import process from "node:process";
import { Clock, Config, Duration, Effect, Option } from "effect";
import { STORY_CLOCK_CHANNEL } from "#test/cliProcess.ts";

let now = Effect.runSync(Config.Number("HEAVY_LOCK_STORY_TIME"));
const sleepers = new Map<() => void, number>();

// The story names itself so that a CLI nested in the command, which inherits the variable, leaves descriptor 3 alone.
const story = Option.contains(Effect.runSync(Config.option(Config.Number(STORY_CLOCK_CHANNEL))), process.ppid)
	? new Socket({ fd: 3, readable: true, writable: true })
	: undefined;

function advanced(time: number) {
	now = time;
	for (const [wake, at] of sleepers) {
		if (!(at <= now)) {
			continue;
		}
		sleepers.delete(wake);
		wake();
	}
	if (sleepers.size === 0) {
		story?.unref();
	}
}

let unread = "";
story?.setEncoding("utf8").on("data", (text: string) => {
	const lines = `${unread}${text}`.split("\n");
	unread = lines.pop() ?? "";
	for (const line of lines) {
		advanced(Number(line));
	}
});
story?.unref();

function millis() {
	return now;
}
function nanos() {
	return BigInt(now) * 1_000_000n;
}

// A preload keeps the real CLI entrypoint while controlling its outside-process clock.
Object.assign(Effect.runSync(Clock.Clock), {
	currentTimeMillis: Effect.sync(millis),
	currentTimeMillisUnsafe: millis,
	currentTimeNanos: Effect.sync(nanos),
	currentTimeNanosUnsafe: nanos,
	monotonicTimeNanos: Effect.sync(nanos),
	monotonicTimeNanosUnsafe: nanos,
	sleep: (duration: Duration.Duration) =>
		Effect.callback<void>((resume) => {
			story?.ref();
			function wake() {
				resume(Effect.void);
			}
			const at = now + Duration.toMillis(duration);
			sleepers.set(wake, at);
			story?.write(`${at}\n`);
			return Effect.sync(() => {
				sleepers.delete(wake);
				if (sleepers.size === 0) {
					story?.unref();
				}
			});
		}),
} satisfies Clock.Clock);
