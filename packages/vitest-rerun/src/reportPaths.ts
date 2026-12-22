import { join } from "node:path";

export function reportPaths(outputDir: string) {
	return { flaky: join(outputDir, "flaky-tests.json"), junit: join(outputDir, "tests.junit.xml") };
}
