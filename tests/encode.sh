#!/bin/bash
# STRIDE v0.5.0, executed from project root
set -euo pipefail
src=$1
out=$2
bank=$3
test "$(find "$src" -name '*.jpg' | wc -l)" -eq 410
ffmpeg -y -v error -nostdin -framerate 30 -i "$src/%04d.jpg" -f f32le -ar 48000 -ac 2 -i "$bank/film.f32" -threads 3 -filter_threads 2 -vf 'scale=in_range=full:out_range=tv:out_color_matrix=bt709,format=yuv420p' -color_primaries bt709 -color_trc bt709 -colorspace bt709 -c:v libx264 -preset fast -crf 16 -c:a aac -b:a 224k -metadata title="STRIDE v0.5.0 | Weapon Handling" -movflags +faststart "$out/STRIDE-v050-Handling.mp4"
ffprobe -v error -show_entries stream=codec_name,width,height,nb_frames,avg_frame_rate,duration,sample_rate,channels:format_tags=title "$out/STRIDE-v050-Handling.mp4"
ffmpeg -nostdin -v error -xerror -i "$out/STRIDE-v050-Handling.mp4" -f null -
ffmpeg -nostdin -hide_banner -i "$out/STRIDE-v050-Handling.mp4" -vn -af ebur128=peak=true -f null - 2>&1|sed -n '/Summary:/,/Peak:/p'
