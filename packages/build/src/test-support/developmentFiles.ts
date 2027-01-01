import { NOTES_PROJECT } from "#test/notesProject.ts";

export const LIST = "src/modules/notes/list.ts";
export const LISTED = NOTES_PROJECT[LIST] ?? "";

// The runner lets a waiting page through as soon as the server listens, so the file must be there before.
const LISTENS_LATE = `import { createHash } from "node:crypto";
import { rmSync } from "node:fs";
import { createServer } from "node:http";
const app = createServer((_request, response) => response.end(greeting));
app.on("upgrade", ({ headers }, socket) => {
	const accepted = createHash("sha1").update(headers["sec-websocket-key"] + "258EAFA5-E914-47DA-95CA-C5AB0DC85B11").digest("base64");
	socket.write("HTTP/1.1 101 Switching Protocols\\r\\nUpgrade: websocket\\r\\nConnection: Upgrade\\r\\nSec-WebSocket-Accept: " + accepted + "\\r\\n\\r\\n");
});
setTimeout(() => {
	writeFileSync("listening.txt", "yes");
	rmSync("app.sock", { force: true });
	app.listen("app.sock");
}, 1000);
`;

function hostFile(kind: "server" | "worker") {
	return `import { fork } from "node:child_process";
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { getCompileCacheDir } from "node:module";
import { Worker } from "node:worker_threads";
import { label } from "#runtime";
import { greeting } from "#server/greeting.ts";
import "#generated/modules/notes/notes.ts";
import "#modules/notes/list.ts";
const client = readFileSync("src/generated/modules/notes/notes.ts", "utf8").includes("starred") ? "with starred" : "without starred";
const database = existsSync("database.txt") ? readFileSync("database.txt", "utf8") : "";
writeFileSync("${kind}.cache", getCompileCacheDir() ?? "none");
const helpers = [() => new Worker("./src/server/greeting.ts"), () => new Worker("./src/server/greeting.ts"), () => fork("./src/server/greeting.ts")];
for (const helper of helpers) {
	await new Promise((resolve, reject) => {
		helper().once("error", reject).once("exit", (code) => (code === 0 ? resolve() : reject(new Error("A helper of the ${kind} ended with exit code " + code))));
	});
}
console.log("APP_READY=" + JSON.stringify({ client, database, greeting, kind: "${kind}", label, pid: process.pid, trustedProxy: process.env.TRUSTED_PROXY ?? "none" }));
setInterval(() => {}, 1 << 30);
${kind === "server" ? LISTENS_LATE : ""}`;
}

// An application whose database is a file: its migration appends the name of each file in the migrations folder, unless one is broken.
export const DEVELOPMENT_FILES: Readonly<Record<string, string>> = {
	...NOTES_PROJECT,
	"holdRound.ts": `import fs, { existsSync, renameSync } from "node:fs";
import { syncBuiltinESMExports } from "node:module";
const { rename } = fs;
fs.rename = (from, to, done) => {
	if (existsSync("hold.txt")) {
		renameSync("hold.txt", "held.txt");
		console.log("The round waits until its generator closes");
	} else {
		rename(from, to, done);
	}
};
syncBuiltinESMExports();
`,
	"package.json": JSON.stringify({
		imports: { "#*": "./src/*", "#runtime": { "@shivaedev/source": "./src/selected.ts", default: "./src/unselected.ts" } },
		name: "fixture-app",
		type: "module",
	}),
	"src/modules/notes/server/migrations/0001_notes.ts": "export default undefined;\n",
	"src/selected.ts": 'export const label = "application";\n',
	"src/server/app.ts": "export const hasWorker = false;\n",
	"src/server/greeting.ts": 'export const greeting = "hello";\n',
	"src/server/main.ts": `import { channel } from "node:diagnostics_channel";
const command = process.argv[2];
if (command === "start") {
	const { hasWorker } = await import("#server/app.ts");
	if (hasWorker) {
		channel("@shivaedev/environment/foundWorker").publish(undefined);
	}
}
await import("#server/" + command + ".ts");
`,
	"src/server/migrate.ts": `import { readdirSync, readFileSync, writeFileSync } from "node:fs";
const files = readdirSync("src/modules/notes/server/migrations").sort();
const broken = files.find((file) => readFileSync("src/modules/notes/server/migrations/" + file, "utf8").includes("broken"));
if (broken !== undefined) {
	console.error("The migration " + broken + " is broken");
	process.exit(1);
}
writeFileSync("database.txt", readFileSync("prepared.txt", "utf8") + files.join());
`,
	"src/server/setup.ts": 'import { writeFileSync } from "node:fs";\nwriteFileSync("prepared.txt", "prepared: ");\n',
	"src/server/start.ts": hostFile("server"),
	"src/server/worker.ts": hostFile("worker"),
	"src/unselected.ts": 'throw new Error("Development did not start the hosts from source");\n',
	"vite.config.ts": `import { buildPlugin } from "@shivaedev/build/adapters/buildPlugin.ts";
const withoutFilesOfHosts = { ignored: ["**/*.cache", "**/*.sock", "**/*.txt", "**/node-compile-cache/**"] };
const proxy = { "/api/": { target: { socketPath: "app.sock" }, ws: true } };
export default { plugins: [buildPlugin()], server: { host: "127.0.0.1", proxy, port: Number(process.env.WEB_PORT ?? 0), strictPort: true, watch: withoutFilesOfHosts } };
`,
};
