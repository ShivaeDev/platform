#!/bin/bash
lscpu | grep -E "Model name|^CPU\(s\)|Thread|MHz|L3" | sed 's/^/PROBE /'
node -e 'const t=performance.now();let x=0;for(let i=0;i<2e9;i++)x=(x*31+i)|0;console.log("PROBE one-thread loop",((performance.now()-t)/1e3).toFixed(2),"s",x)'
grep -E "pgmajfault|pswpout|allocstall" /proc/vmstat | paste -sd' ' | sed 's/^/PROBE before /'
( while sleep 0.5; do ps -eo rss=,comm= | awk '{s+=$1} END {print s/1024}'; free -m | awk 'NR==2{print "avail",$7} NR==3{print "swap",$3}'; done > /tmp/mem ) & sampler=$!
start=$(date +%s.%N)
NODE_OPTIONS="--import=$PWD/probe/hook.mjs" node --conditions=@shivaedev/source packages/quality/src/cli.ts lint --full > /tmp/out 2>&1; code=$?
echo "PROBE lint seconds $(echo "$(date +%s.%N) - $start" | bc) exit $code"
kill $sampler
echo "PROBE peak rss of all processes MB $(grep -v '[a-z]' /tmp/mem | sort -n | tail -1), least available MB $(grep avail /tmp/mem | sort -k2n | head -1), most swap MB $(grep swap /tmp/mem | sort -k2n | tail -1)"
grep -E "pgmajfault|pswpout|allocstall" /proc/vmstat | paste -sd' ' | sed 's/^/PROBE after /'
sed 's/^/PROBE pressure /' /proc/pressure/cpu /proc/pressure/memory
grep -h "^PROBE" /tmp/out; tail -3 /tmp/out
exit 0
