import { Layer } from "effect";
import { machine } from "#adapters/runMain.ts";
import { Compiler } from "#compiler/service.ts";

export const services = Layer.provideMerge(Compiler.layer, machine);
