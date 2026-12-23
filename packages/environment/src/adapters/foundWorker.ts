import { channel } from "node:diagnostics_channel";

// Only the app's description knows whether it has a worker. The web server says so here, and the development runner then starts one.
export const foundWorker = channel("@shivaedev/environment/foundWorker");
