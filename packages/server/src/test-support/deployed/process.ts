import * as NodeRuntime from "@effect/platform-node/NodeRuntime";
import { Layer } from "effect";
import { deployedHost } from "#test/deployed/host.ts";

NodeRuntime.runMain(Layer.launch(deployedHost));
