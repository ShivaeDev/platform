import { describeValue } from "#server/render.ts";

export class FailedReadout {
	readonly error: unknown;
	readonly text: string;

	constructor(error: unknown) {
		this.error = error;
		this.text = `the readout failed: ${describeValue(error)}`;
	}
}
