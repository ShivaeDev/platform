import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { environment } from "#test/environment.ts";

environment.it(
	"development opens to the network only for a PUBLIC_URL that is plain HTTP at an address other than this machine's own names",
	[],
	function* ({ networkOriginOf }) {
		yield* outcomes([
			["an address", () => networkOriginOf("http://192.168.1.20:5173/notes"), "listens on 192.168.1.20, forwards for 192.168.1.20:5173"],
			["an IPv6 address", () => networkOriginOf("http://[fd00::20]:5173"), "listens on fd00::20, forwards for [fd00::20]:5173"],
			["a name", () => networkOriginOf("http://laptop.local:5173"), "listens on laptop.local, forwards for laptop.local:5173"],
			["nothing", () => networkOriginOf(undefined), "this machine only"],
			["the usual address", () => networkOriginOf("http://127.0.0.1:5173"), "this machine only"],
			["the same in IPv6", () => networkOriginOf("http://[::1]:5173"), "this machine only"],
			["localhost", () => networkOriginOf("http://localhost:5173"), "this machine only"],
			["a name under localhost", () => networkOriginOf("http://notes.localhost:5173"), "this machine only"],
			["a tunnel with https", () => networkOriginOf("https://notes.example"), "this machine only"],
		]);
	},
);
