#!/bin/bash
S=/tmp/claude-0/-home-user/43472742-8c5c-54ae-b984-96b783a57dd7/scratchpad
for p in $(pgrep -f "vite.* preview -c trial"); do kill $p; done; sleep 1
nohup ./trial-serve.sh $1 > $S/prev.log 2>&1 & sleep 3; grep Local $S/prev.log
