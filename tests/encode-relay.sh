#!/bin/bash
# Encode the exported canvas frames and the same Web Audio graph on its 120 Hz event timeline.
set -eu
frames="$1"
out="$2"
font=fonts/BarlowCondensed_700Bold.ttf
vf="drawbox=x=17:y=15:w=258:h=39:color=0x091c2a:t=fill,drawbox=x=17:y=15:w=5:h=39:color=0xff6219:t=fill,drawtext=fontfile=$font:text='STRIDE':fontsize=23:fontcolor=white:x=34:y=26,drawtext=fontfile=$font:text='v0.6.0    /    RELAY   06':fontsize=18:fontcolor=0x93f9ec:x=114:y=28"
ffmpeg -nostdin -loglevel error -y -framerate 20 -i "$frames/%04d.jpg" -i "$frames/game.wav" \
 -vf "$vf" -af volume=19dB -c:v libx264 -threads 3 -pix_fmt yuv420p -crf 17 -c:a aac -b:a 192k \
 -shortest -metadata 'title=STRIDE v0.6.0 / RELAY 06' -movflags +faststart "$out"
ffmpeg -nostdin -loglevel error -xerror -i "$out" -f null -
ffprobe -loglevel error -show_entries stream=codec_name,width,height,nb_frames,avg_frame_rate,duration,sample_rate,channels "$out"
ffmpeg -nostdin -hide_banner -i "$out" -af ebur128=peak=true -f null - 2>&1 | tail -15
