import { Layer } from "effect";
import { machine } from "#adapters/runMain.ts";
import { compilerLayers } from "#compiler/layers.ts";

export const services = Layer.provideMerge(compilerLayers, machine);
