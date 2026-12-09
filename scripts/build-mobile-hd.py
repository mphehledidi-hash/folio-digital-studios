"""Extract native-resolution, pre-keyed mobile liquid from the original film.
Requires FFmpeg, Pillow, NumPy and SciPy. No per-frame pixel processing on phones.
"""
from pathlib import Path
import json, subprocess, sys
import numpy as np
from liquid_key import key

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / 'assets/liquid/hd'
OUT.mkdir(parents=True, exist_ok=True)
SPECS = {
 'hero': (800,720,1020,250,2.833333,6.5,1.25),
 'design': (544,664,120,280,14.333333,20.0,1.5),
 'build': (528,664,706,280,14.333333,20.0,1.5),
 'motion': (520,664,1280,280,14.333333,20.0,1.5),
 'core': (640,640,640,260,25.833333,31.25,1.5),
}


def retime_existing():
 # Update only WebP timing bytes: keep every compressed frame and chrome detail.
 manifest=json.loads((OUT/'manifest.json').read_text())
 for name, spec in manifest.items():
  path=OUT/(name+'.webp');data=bytearray(path.read_bytes())
  assert data[:4]==b'RIFF' and data[8:12]==b'WEBP'
  offset=12;frames=0
  while offset<len(data):
   size=int.from_bytes(data[offset+4:offset+8],'little')
   if data[offset:offset+4]==b'ANMF':
    data[offset+20:offset+23]=(20).to_bytes(3,'little');frames+=1
   offset+=8+size+(size%2)
  assert frames==spec['frames'], (name,frames,spec['frames'])
  path.write_bytes(data);spec['ms']=frames*20
 (OUT/'manifest.json').write_text(json.dumps(manifest,indent=2)+'\n')

if '--retime' in sys.argv:
 retime_existing()
 sys.exit(0)

manifest={}
for name,(w,h,x,y,start,end,speed) in SPECS.items():
 # Limit at the source before speeding up, so unrelated frames never enter a clip.
 command=['ffmpeg','-v','error','-i',str(ROOT/'assets/molt-film.mp4'),'-vf',f'trim=start={start}:end={end},setpts=(PTS-STARTPTS)/{speed},crop={w}:{h}:{x}:{y},fps=24','-an','-f','rawvideo','-pix_fmt','rgb24','-']
 raw=subprocess.check_output(command)
 frames=[key(frame) for frame in np.frombuffer(raw,dtype=np.uint8).reshape(-1,h,w,3)]
 durations=[20]*len(frames)
 frames[0].save(OUT/(name+'.webp'),save_all=True,append_images=frames[1:],duration=durations,loop=1,quality=86,method=4,allow_mixed=True,minimize_size=True)
 frames[-1].save(OUT/(name+'-still.webp'),quality=90,method=6)
 manifest[name]={'width':w,'height':h,'frames':len(frames),'ms':sum(durations)}
 print(name,manifest[name],(OUT/(name+'.webp')).stat().st_size,flush=True)
 del raw,frames
# A real rendered chrome droplet for the four process labels, at 3x display size.
raw=subprocess.check_output(['ffmpeg','-v','error','-ss','9.3','-i',str(ROOT/'assets/molt-film.mp4'),'-vf','crop=110:110:103:74','-frames:v','1','-f','rawvideo','-pix_fmt','rgb24','-'])
key(np.frombuffer(raw,dtype=np.uint8).reshape(110,110,3)).save(OUT/'process-droplet.webp',quality=95,method=6)
(OUT/'manifest.json').write_text(json.dumps(manifest,indent=2)+'\n')
