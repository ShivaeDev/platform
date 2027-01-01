import { Config } from "effect";

export const USUAL_ORIGIN = "http://127.0.0.1:5173";

// Where Vite listens in development. PUBLIC_URL moves it, except that a tunnel with https leads to the usual address.
export const developmentOrigin = Config.URL("PUBLIC_URL").pipe(
	Config.map(({ origin, port, protocol }) => (protocol === "http:" && port !== "" ? origin : USUAL_ORIGIN)),
	Config.withDefault(USUAL_ORIGIN),
);
