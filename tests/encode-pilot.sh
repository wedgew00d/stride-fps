#!/usr/bin/env bash
# STRIDE v0.6.1. Compose two 20 fps game renders. 1x with actual v061 cues, then 1/3 speed in silence.
set -eu
old=$1
new=$2
out=$3
font=fonts/BarlowCondensed_700Bold.ttf
for folder in "$old" "$new"; do test -s "$folder/0145.jpg"; done
filters="
[0:v][1:v]hstack=inputs=2,pad=1920:680:0:74:color=0x091520,
drawbox=x=958:y=74:w=4:h=540:c=0x091520:t=fill,
drawbox=x=24:y=20:w=6:h=35:c=0xff8035:t=fill,
drawbox=x=984:y=20:w=6:h=35:c=0x6ef3dc:t=fill,
drawtext=fontfile=$font:text='STRIDE   v0.6.0':x=50:y=24:fontsize=34:fontcolor=white,
drawtext=fontfile=$font:text='FORWARD   GRIP':x=910-tw:y=29:fontsize=25:fontcolor=0xffb481,
drawtext=fontfile=$font:text='STRIDE   v0.6.1':x=1010:y=24:fontsize=34:fontcolor=white,
drawtext=fontfile=$font:text='ARMREST   CONTROLS':x=1870-tw:y=29:fontsize=25:fontcolor=0x6ef3dc,
drawtext=fontfile=$font:text='RELAY  06     /     PILOT VIEW':x=32:y=632:fontsize=27:fontcolor=0xb4c9d5,
drawtext=fontfile=$font:text='APPROACH':x=(w-tw)/2:y=632:fontsize=28:fontcolor=white:enable='lt(n,8)',
drawtext=fontfile=$font:text='GRIP':x=(w-tw)/2:y=632:fontsize=28:fontcolor=white:enable='between(n,8,20)',
drawtext=fontfile=$font:text='CONTROL':x=(w-tw)/2:y=632:fontsize=28:fontcolor=0x6ef3dc:enable='between(n,21,129)',
drawtext=fontfile=$font:text='RELEASE':x=(w-tw)/2:y=632:fontsize=28:fontcolor=white:enable='gte(n,130)',
split=3[a][b][c];
[a]drawtext=fontfile=$font:text='01     /     REAL TIME':x=1888-tw:y=632:fontsize=27:fontcolor=white,fps=20[ab];
[b]trim=start_frame=6:end_frame=26,setpts=3*(PTS-STARTPTS),fps=20[bb];
[c]trim=start_frame=126:end_frame=146,setpts=3*(PTS-STARTPTS),fps=20[cb];
[bb][cb]concat=n=2:v=1:a=0,drawtext=fontfile=$font:text='02     /     REPLAY    0.33 x':x=1888-tw:y=632:fontsize=27:fontcolor=0xffb481[slow];
[ab][slow]concat=n=2:v=1:a=0,fps=20,format=yuv420p[vid];
[2:a]atrim=start=7.45:duration=7.30,asetpts=PTS-STARTPTS,afade=t=in:d=0.015,afade=t=out:st=7.14:d=0.16,volume=23dB,apad[aud]"
ffmpeg -nostdin -loglevel error -y -framerate 20 -i "$old/%04d.jpg" -framerate 20 -i "$new/%04d.jpg" -i "$new/game.wav" \
 -filter_complex_threads 2 -filter_complex "$filters" -map '[vid]' -map '[aud]' -shortest -c:v libx264 -threads 3 -crf 16 \
 -c:a aac -b:a 160k -metadata 'title=STRIDE v0.6.0 and v0.6.1 / Pilot View' -movflags +faststart "$out"
ffmpeg -nostdin -loglevel error -xerror -i "$out" -f null -
ffprobe -loglevel error -show_entries stream=codec_name,width,height,nb_frames,avg_frame_rate,duration,sample_rate,channels "$out"
ffmpeg -nostdin -hide_banner -i "$out" -af ebur128=peak=true -f null - 2>&1 | tail -15
