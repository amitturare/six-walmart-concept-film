#!/bin/sh
# full Cycles render in pieces; safe to stop and start again (finished frames are kept)
cd "$(dirname "$0")"; mkdir -p out/r
for pass in 1 2; do s=0; while [ $s -le 1631 ]; do e=$((s+67)); [ $e -gt 1631 ] && e=1631
 n=$(for i in $(seq $s $e); do [ -f out/r/$(printf %05d $i).png ] || echo $i; done | wc -l)
 [ $n -gt 0 ] && blender -b -P blender_render.py -- --frames $s-$e --samples 28 2>&1 | grep -E "^FRAME|Error|Traceback" >> out/render.log
 s=$((e+1)); done; done; echo ALLDONE >> out/render.log
