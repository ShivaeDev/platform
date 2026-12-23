import { isTestSupport } from "#naming/testName.ts";

const ADAPTERS = /(?:^|\/)adapters\//u;

export function inAdapters(path: string): boolean {
	return ADAPTERS.test(path);
}

export function inAdaptersOrTestSupport(path: string): boolean {
	return inAdapters(path) || isTestSupport(path);
}
