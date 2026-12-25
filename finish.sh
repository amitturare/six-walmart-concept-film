#!/bin/sh
# sh finish.sh NAME.mp4 : joins Cycles frames, glow, words and sound
cd "$(dirname "$0")"; X=out/x
[ -f $X/black.jpg ] || ffmpeg -v error -y -f lavfi -i color=black:s=1920x1080 -frames:v 1 $X/black.jpg
for i in $(seq 0 1631); do [ -e $X/fx/$i.jpg ] || ln -s ../black.jpg $X/fx/$i.jpg; done
ffmpeg -v error -y -framerate 30 -i out/r/%05d.png -framerate 30 -i $X/fx/%d.jpg -framerate 30 -i $X/text/%d.png -i out/audio.wav -filter_complex "[0]format=gbrp,fillborders=left=3:right=3:top=3:bottom=3:mode=smear[a];[1]format=gbrp[b];[a][b]blend=all_mode=screen:all_opacity=0.75[c];[2]format=gbrap[t];[c][t]overlay=format=gbrp,noise=alls=2:allf=t,scale=out_range=tv:out_color_matrix=bt709,format=yuv420p,setparams=range=tv:colorspace=bt709:color_primaries=bt709:color_trc=bt709[v]" -map "[v]" -map 3:a -af loudnorm=I=-15:TP=-1.5:LRA=11 -ar 48000 -c:v libx264 -preset slow -crf 15 -c:a aac -b:a 256k -movflags +faststart -frames:v 1632 "$1"
