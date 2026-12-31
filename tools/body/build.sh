#!/bin/bash
# Rebuilds the muscle figure from BodyParts3D. See README.md.
# Usage: tools/body/build.sh <BodyParts3D_data folder> <empty work folder>
set -e
HERE=$(cd "$(dirname "$0")" && pwd); APP=$HERE/../../src/body
export BODYPARTS3D=$(cd "$1" && pwd); mkdir -p "$2"; WORK=$(cd "$2" && pwd); PY="${PYTHON:-python3} -I"
$PY $HERE/cache.py $HERE $WORK/cache
$PY $HERE/skin.py $HERE $WORK
$PY $HERE/solid.py $WORK 2.5
$PY $HERE/distances.py $WORK
$PY $HERE/compose.py $HERE $WORK/cache $WORK
$PY $HERE/smooth.py $WORK 30
# Twice: the second time the body only makes room for muscles that can be seen.
$PY $HERE/body.py $HERE $WORK 1.5
$PY $HERE/light.py $HERE $WORK 16
$PY $HERE/body.py $HERE $WORK 1.5 seen
$PY $HERE/light.py $HERE $WORK 48
$PY $HERE/cull.py $HERE $WORK
node $HERE/simplify.mjs $WORK 2.4 1.8 0.1
$PY $HERE/fibres.py $HERE $WORK
node $HERE/pack.mjs $WORK $APP/muscles.glb
$PY $HERE/flat.py $HERE $WORK
cp $WORK/flat.json $APP/outlines.json
node $HERE/pictures.mjs $WORK
$PY $HERE/pictures.py $WORK $APP $HERE/../../public/about/img
