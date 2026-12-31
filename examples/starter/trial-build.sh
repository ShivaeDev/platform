#!/bin/sh
export NODE_OPTIONS="--conditions=@shivaedev/source" OUT=/tmp/claude-0/-home-user/43472742-8c5c-54ae-b984-96b783a57dd7/scratchpad/dist
for w in "$@"; do WHICH=$w npx vite build -c trial.vite.config.ts 2>&1 | grep -E "rror|built in"; cp $OUT/$w/$w.html $OUT/$w/index.html 2>/dev/null; done
