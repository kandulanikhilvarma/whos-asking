#!/usr/bin/env bash
# Renders the stills, the six object clips and the film's frames. Finished frames are skipped, so it can be stopped and restarted.
#   BLENDER="/path/to/blender" art/render.sh stills|clips|film
set -euo pipefail
cd "$(dirname "$0")/.."
BLENDER="${BLENDER:-/c/Program Files/Blender Foundation/Blender 5.3/blender.exe}"
shot() { "$BLENDER" -b -P art/house.py -- "$@" 2>&1 | grep -E "DONE|Error|line [0-9]" || true; }

case "${1:?stills, clips or film}" in
stills)
  shot --shot social --at 1 --samples 64
  shot --shot hero-night --frames 0:1:1 --samples 64
  ;;
clips)
  for s in peephole glass bell chain false-door lock; do shot --shot "$s" --frames 0:60:1 --samples 20 --scale 75; done
  shot --shot hero --frames 0:96:1 --samples 24 --scale 70
  ;;
film)
  # Twelve new pictures a second: enough for slow moves, and half the wait.
  shot --shot film-ring --frames 0:216:2 --samples 20
  shot --shot film-push --frames 0:336:2 --samples 20
  shot --shot film-bell --frames 0:240:2 --samples 20
  shot --shot film-chain --frames 0:336:2 --samples 20
  shot --shot film-shut --frames 0:312:2 --samples 20
  ;;
esac
