#!/usr/bin/env node
import { cachedStart } from "#adapters/cachedStart.ts";

cachedStart(() => import("#cli/start.ts"));
