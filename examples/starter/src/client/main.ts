import { Effect, Layer } from "effect";
import { openApp } from "@shivaedev/client/ui/openApp.ts";
import { app } from "#client/app.ts";
import "#client/main.css";

openApp(app).pipe(Layer.launch, Effect.runFork);
