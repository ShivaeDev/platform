import { Layer } from "effect";
import { machine } from "#adapters/runMain.ts";
import { compilers } from "#compiler/compilers.ts";

export const services = Layer.provideMerge(compilers, machine);
