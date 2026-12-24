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
  # Only the frames where something moves. art/film/ holds the last one of each and adds the camera push.
  shot --shot night-ring --frames 0:8:1 --samples 16
  shot --shot night-push --frames 0:60:1 --samples 16
  shot --shot night-strain --frames 0:36:1 --samples 16
  shot --shot night-bell --frames 0:42:1 --samples 16
  shot --shot night-shut --frames 0:27:1 --samples 16
  shot --shot night-near --frames 0:24:1 --samples 16
  ;;
esac
