import { Effect } from "effect";
import * as Atom from "effect/reactivity/Atom";
import { browserTracing } from "@shivaedev/react/client/adapters/browserTracing.ts";
import { makeAuth } from "#client/adapters/auth.ts";
import { startApp } from "#client/startApp.tsx";
import "#client/main.css";

Effect.runSync(
	Effect.gen(function* () {
		const container = document.getElementById("root");
		if (container === null) {
			return yield* Effect.die(new Error("Missing application root"));
		}
		Atom.runtime.addGlobalLayer(browserTracing());
		startApp(container, makeAuth({ baseUrl: window.location.origin }));
	}),
);
