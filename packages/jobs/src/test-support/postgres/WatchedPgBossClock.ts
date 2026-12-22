import { TestClock } from "pg-boss";
import { notifyWork, type WorkLog } from "#test/workers.ts";

// pg-boss's test clock hides its timers, so a story could pass time before a worker has set the wake it waits for.
export class WatchedPgBossClock extends TestClock {
	readonly delays: number[] = [];
	readonly #work: WorkLog;

	constructor(now: number, work: WorkLog) {
		super(now);
		this.#work = work;
	}

	override setTimeout(...[wake, millis]: Parameters<TestClock["setTimeout"]>): ReturnType<TestClock["setTimeout"]> {
		const timer = super.setTimeout(wake, millis);
		this.delays.push(millis);
		// pg-boss can wake a worker only once this call has returned, and a wake before that is lost.
		queueMicrotask(() => notifyWork(this.#work));
		return timer;
	}
}
