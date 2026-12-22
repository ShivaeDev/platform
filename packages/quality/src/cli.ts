#!/usr/bin/env node
import { enableCompileCache } from "node:module";
import process from "node:process";

// Node keeps the compiled code of what loads after this call, so the next start is faster.
enableCompileCache();
const { start } = await import("#cli/start.ts");
start(process.argv.slice(2));
