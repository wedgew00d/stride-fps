#!/bin/sh
# STRIDE v0.7.3. Preserve the 6-tick cadence. Close with four paused Studio / HUD views.
set -eu
frames=${1:-review/frames}
media=${2:-media/v073}
output=${3:-review/STRIDE-v073-Body.mp4}
ffmpeg -y -v error -framerate 20 -i "$frames/%04d.jpg" \
 -loop 1 -framerate 20 -t 1.25 -i "$media/STRIDE-v073-LowSide.jpg" \
 -loop 1 -framerate 20 -t 1.25 -i "$media/STRIDE-v073-Pilot.jpg" \
 -loop 1 -framerate 20 -t 1.75 -i "$media/STRIDE-v073-Seat.jpg" \
 -loop 1 -framerate 20 -t 1.25 -i "$media/STRIDE-v073-Joints.jpg" \
 -filter_complex "[0:v]trim=end_frame=130,setpts=PTS-STARTPTS,setsar=1,format=yuv420p[a];[1:v]scale=960:540:flags=lanczos,setsar=1,format=yuv420p[b];[2:v]scale=960:540:flags=lanczos,setsar=1,format=yuv420p[c];[3:v]scale=960:540:flags=lanczos,setsar=1,format=yuv420p[d];[4:v]scale=960:540:flags=lanczos,setsar=1,format=yuv420p[e];[a][b][c][d][e]concat=n=5:v=1:a=0[v]" \
 -map "[v]" -c:v libx264 -pix_fmt yuv420p -crf 16 -preset veryfast -movflags +faststart -metadata title='STRIDE v0.7.3 • Body Awareness' "$output"
