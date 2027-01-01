import process from "node:process";
import type { Connect, ResolvedConfig } from "vite";

const PATH = "/@shivaedev/development";

// Ending the `pnpm` of a `pnpm dev` leaves the development server behind, so whoever starts the next one has to be told where it is.
export function sayWhoRuns({ root }: ResolvedConfig): Connect.NextHandleFunction {
	return (request, response, next) => {
		if (request.url === PATH) {
			response.end(`the pnpm dev in ${root}. Use that one, or end it with \`kill ${process.pid}\``);
		} else {
			next();
		}
	};
}

// The words that go after "Port 5173 is already in use by".
export async function whoRuns({ server: { host, port } }: ResolvedConfig) {
	const address = `http://${typeof host === "string" ? host : "127.0.0.1"}:${port}${PATH}`;
	const answer = await fetch(address, { signal: AbortSignal.timeout(1000) }).catch(() => undefined);
	return answer?.ok === true ? await answer.text() : undefined;
}
