import { startClient } from "@shivaedev/react/client/start.ts";
import { App } from "#client/App.tsx";
import { deviceStorage, makeAuth } from "#client/adapters/auth.ts";
import "#client/main.css";

startClient(<App auth={makeAuth()} persist={deviceStorage} />);
