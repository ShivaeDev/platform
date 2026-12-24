import { makeAuth } from "@shivaedev/react/client/adapters/makeAuth.ts";
import { startClient } from "@shivaedev/react/client/start.ts";
import { App } from "#client/App.tsx";
import "#client/main.css";

startClient(<App auth={makeAuth()} />);
