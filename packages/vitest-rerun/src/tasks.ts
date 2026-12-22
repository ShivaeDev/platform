import type { Vitest } from "vitest/node";

export type Files = ReturnType<Vitest["state"]["getFiles"]>;
export type File = Files[number];
export type Task = File["tasks"][number];
