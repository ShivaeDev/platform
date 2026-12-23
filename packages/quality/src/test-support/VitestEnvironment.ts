// Vitest reads a test file's environment from this pragma anywhere in its text, so tests never spell it out whole.
export const VITEST_ENVIRONMENT = ["@vitest", "environment"].join("-");
