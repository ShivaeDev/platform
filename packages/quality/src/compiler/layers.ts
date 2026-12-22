import { Layer } from "effect";
import { Compiler } from "#compiler/service.ts";
import { DeclarationFiles } from "#declaration-files/service.ts";

export const compilerLayers = Layer.merge(Compiler.layer, DeclarationFiles.layer);
