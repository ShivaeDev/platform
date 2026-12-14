import { vi } from "vitest";

vi.resetModules();

export const namedHostCopy = await import("#namedHost.ts");
