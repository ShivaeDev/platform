import { Effect, Layer } from "effect";
import { openApp } from "@shivaedev/client/ui/openApp.ts";
import { app } from "#client/app.ts";
import "#client/main.css";

// The browser starts here: index.html loads this file, and the app runs in its #root for as long as the page is open.
openApp(app).pipe(Layer.launch, Effect.runFork);
