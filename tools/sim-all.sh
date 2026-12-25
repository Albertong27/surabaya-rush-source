#!/bin/sh
# one process per vehicle, side by side
for v in bicycle motorbike car bus; do node tools/sim-test.mjs $v "$@" & done; wait
