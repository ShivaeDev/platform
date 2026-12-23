import { Data } from "effect";

export interface FailedJob {
	readonly failure: string;
	readonly id: string;
	readonly queue: string;
	readonly state: "failed" | "retry";
}

export class JobsCrashed extends Data.TaggedError("JobsCrashed")<{ readonly jobs: readonly FailedJob[] }> {
	override get message(): string {
		return this.jobs
			.map(
				({ failure, queue, state }) => `A job in ${queue} ${state === "failed" ? "failed for good" : "failed and waits for its retry"}: ${failure}`,
			)
			.join("\n");
	}
}
