import { relative, sep } from "node:path";
import process from "node:process";

const SHOWN = 2;

const FRAME = /^\s*at (?:.* \()?(?:file:\/\/)?(?<path>\/.+?):\d+:\d+\)?$/u;

function inProject(path: string): boolean {
	const within = relative(process.cwd(), path);
	return !(within.startsWith("..") || within.split(sep).includes("node_modules"));
}

// Keeps what an error says and the nearest lines of the code under test, and drops the frames of libraries.
export function projectFrames(stack: string): string {
	let frames = 0;
	return stack
		.split("\n")
		.filter((line) => {
			const path = line.match(FRAME)?.groups?.path;
			if (path === undefined) {
				return !/^\s*at /u.test(line);
			}
			frames += inProject(path) ? 1 : 0;
			return inProject(path) && frames <= SHOWN;
		})
		.map((line) => line.replace(`${process.cwd()}${sep}`, ""))
		.join("\n");
}
