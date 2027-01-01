import process from "node:process";
import type { Connect, ResolvedConfig } from "vite";

const PATH = "/@shivaedev/development";
const FOLDER = "x-development-folder";

// Ending the `pnpm` of a `pnpm dev` leaves the development server behind, so whoever starts the next one has to be told where it is.
export function sayWhoRuns({ root }: ResolvedConfig): Connect.NextHandleFunction {
	return (request, response, next) => {
		if (request.url === PATH) {
			response.setHeader(FOLDER, encodeURIComponent(root));
			response.end(String(process.pid));
		} else {
			next();
		}
	};
}

export async function whoRuns({ server: { host, port } }: ResolvedConfig) {
	const address = `http://${typeof host === "string" ? host : "127.0.0.1"}:${port}${PATH}`;
	const answer = await fetch(address, { signal: AbortSignal.timeout(1000) }).catch(() => undefined);
	const folder = answer?.headers.get(FOLDER);
	// Most servers answer every address with their page, so only the header tells ours.
	return answer === undefined || typeof folder !== "string"
		? "another program"
		: `the pnpm dev in ${decodeURIComponent(folder)}. Use that one, or end it with \`kill ${await answer.text()}\``;
}
