#!/bin/sh
# Usage: sh tools/landmark-shots.sh out.png sky "camX,camY,camZ" "lookX,lookY,lookZ" [fov]
# Retries when a Vite reload (other agents saving files) kills the page mid-shot.
out=$1; sky=$2; cam=$3; look=$4; fov=${5:-50}
for i in 1 2 3 4; do
  r=$(node tools/shot.mjs "$out" "(async()=>{await new Promise(r=>setTimeout(r,2500)); const v=window.__vila; await v.setSky($sky); v.view([$cam],[$look],$fov); await new Promise(r=>setTimeout(r,1500)); return v.info()})()" 3500 | head -1)
  echo "$out $r"
  case "$r" in *ERR*|*never*) sleep 15;; *) break;; esac
done
