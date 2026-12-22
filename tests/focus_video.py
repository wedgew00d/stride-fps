"""Label and juxtapose 960x540 raw in-game captures, preserving each source tick.
Run tests/focus.py for v0.4.0 and v0.4.1, then python tests/focus_video.py OLD NEW OUT.mp4.
Needs ffmpeg with libx264 and drawtext. Video is silent. No interpolation or temporal filtering."""
from pathlib import Path
import sys, subprocess, tempfile

left,right,out=map(Path,sys.argv[1:])
font="fonts/BarlowCondensed_700Bold.ttf"
def label(text,x,y,size,col):
    return f"drawtext=fontfile={font}:text='{text}':x={x}:y={y}:fontsize={size}:fontcolor={col}"
sections=[
 ('r0_',32,'01   /   SR-17     ADS','0.25x',False),
 ('r0_',32,'02   /   SR-17     CHEEK PAD     +     TREAD     /     3x CROP','0.25x',True),
 ('c',30,'03   /   MANTLE     2.05 M','0.50x',False),
 ('l',60,'04   /   LADDER     4.20 M','0.50x',False)
]
with tempfile.TemporaryDirectory() as tmp:
    files=[]
    for i,(prefix,count,chapter,speed,zoom) in enumerate(sections):
        path=Path(tmp)/f'part-{i}.mp4';files.append(path)
        cmd=['ffmpeg','-v','error','-nostdin','-y','-filter_complex_threads','2']
        for folder in (left,right):
            assert (folder/(prefix+str(count-1).zfill(2)+'.png')).is_file()
            cmd+=['-threads','2','-framerate','15','-start_number','0','-i',str(folder/(prefix+'%02d.png'))]
        view='crop=320:180:320:360,scale=960:540:flags=neighbor' if zoom else 'null'
        graph=f'[0:v]{view}[a];[1:v]{view}[b];[a][b]hstack=inputs=2:shortest=1,format=rgb24,pad=1920:700:0:88:color=0x0e171d,'
        graph+=','.join([
            'drawbox=x=0:y=84:w=960:h=4:c=0x778c98:t=fill',
            'drawbox=x=960:y=84:w=960:h=4:c=0x62e1c3:t=fill',
            'drawbox=x=958:y=88:w=4:h=540:c=0x0e171d:t=fill',
            label('STRIDE   /   v0.4.0',32,21,42,'0xe5edf2'),label('BEFORE',820,30,27,'0x9eb3be'),
            label('STRIDE   /   v0.4.1',992,21,42,'0x86efcf'),label('AFTER',1794,30,27,'0x86efcf'),
            label(chapter,32,649,31,'0xf1f5f8'),label('FLOW    /    '+speed+'    /    120 HZ SIMULATION',1490,649,29,'0x9eb3be'),
            'format=yuv420p'
        ])
        cmd+=['-filter_complex',graph,'-an','-frames:v',str(count),'-threads','3','-c:v','libx264','-preset','veryfast','-crf','14',str(path)]
        subprocess.run(cmd,check=True)
    manifest=Path(tmp)/'seq.txt'
    manifest.write_text(''.join("file '"+p.name+"'\n" for p in files))
    subprocess.run(['ffmpeg','-hide_banner','-loglevel','error','-y','-f','concat','-safe','1','-i',str(manifest),'-c','copy','-metadata','title=STRIDE v0.4.1 | ADS and climbing','-movflags','+faststart',str(out)],check=True)
