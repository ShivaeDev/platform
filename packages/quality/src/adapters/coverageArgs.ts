import { fileURLToPath } from "node:url";

export const coverageArgs = [
	"--coverage",
	"--coverage.provider=v8",
	"--coverage.reporter=lcov",
	"--coverage.reportOnFailure",
	"--coverage.reportsDirectory=coverage",
	"--reporter=default",
	`--reporter=${fileURLToPath(import.meta.resolve("#junitReporter.config.ts"))}`,
	"--outputFile.junit=coverage/junit.xml",
];
