export function bytesInWords(bytes: Buffer): string {
	return [...bytes.toString("latin1").matchAll(/[\x20-\x7e]+|[^\x20-\x7e]+/gu)]
		.map(([run]) =>
			/^[\x20-\x7e]/u.test(run) ? run : `<${[...Buffer.from(run, "latin1")].map((byte) => byte.toString(16).padStart(2, "0")).join(" ")}>`,
		)
		.join("");
}
