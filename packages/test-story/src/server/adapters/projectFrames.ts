import { relative, sep } from "node:path";
import process from "node:process";

const SHOWN = 2;

const FRAME = /^\s*at (?:.* \()?(?:file:\/\/)?(?<path>\/.+?):\d+:\d+\)?$/u;

function isFrame(line: string): boolean {
	return /^\s*at /u.test(line);
}

function inProject(line: string): boolean {
	const path = FRAME.exec(line)?.groups?.path;
	const within = path === undefined ? ".." : relative(process.cwd(), path);
	return !(within.startsWith("..") || within.split(sep).includes("node_modules"));
}

// The nearest lines of the code under test, without the frames of libraries.
export function projectFrames(stack: string): string[] {
	return stack
		.split("\n")
		.filter((line) => isFrame(line) && inProject(line))
		.slice(0, SHOWN);
}

export function shortened(stack: string): string {
	const kept = new Set(projectFrames(stack));
	return stack
		.split("\n")
		.filter((line) => !isFrame(line) || kept.has(line))
		.map((line) => line.replace(`${process.cwd()}${sep}`, ""))
		.join("\n");
}
