#!/usr/bin/env bash
# Moves a finger over the web page in the iPhone simulator: `tap.sh c 10 20 dd 1 2 dm 3 4 du 5 6`, in the page's own pixels.
set -euo pipefail
osascript -e 'tell application "Simulator" to activate'
IFS=', ' read -r left top width height < <(osascript -e 'tell application "System Events" to tell process "Simulator" to get {position, size} of window 1')
# The window's own bar is what its height has more than a screen of 402 by 874, and the page starts 62 below the top of that.
moves=$(awk -v l="$left" -v t="$top" -v w="$width" -v h="$height" -v all="$*" \
	'BEGIN { n = split(all, a, " "); s = w / 402; bar = h - 874 * s; for (i = 1; i < n; i += 3) printf "%s:%d,%d ", a[i], l + a[i + 1] * s, t + bar + (62 + a[i + 2]) * s }')
read -ra steps <<< "$moves"
cliclick -w 60 "${steps[@]}"
screencapture -x .ci/look/shots/mac.png
