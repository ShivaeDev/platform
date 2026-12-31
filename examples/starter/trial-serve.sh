#!/bin/sh
# usage: trial-serve.sh which
export NODE_OPTIONS="--conditions=@shivaedev/source" OUT=/tmp/claude-0/-home-user/43472742-8c5c-54ae-b984-96b783a57dd7/scratchpad/dist WHICH=$1 
cp $OUT/$1/$1.html $OUT/$1/index.html 2>/dev/null
exec npx vite preview -c trial.vite.config.ts
