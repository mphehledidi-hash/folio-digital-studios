"""Match the hero's 1.4 s / 50 fps / CRF 15 mobile playback.
Read original-film pixels, key chrome at source resolution, then resample to an
800 px delivery width with Lanczos (preserving each card's aspect ratio).
"""
from pathlib import Path
from PIL import Image
import json, subprocess
import numpy as np
from liquid_key import key

ROOT=Path(__file__).resolve().parents[1]
OUT=ROOT/'assets/liquid/hd'
SPECS={'design':(544,664,120,280),'build':(528,664,706,280),'motion':(520,664,1280,280)}
manifest={}
for name,(w,h,x,y) in SPECS.items():
 # Keep the complete source formation, accelerated to exactly seventy frames.
 raw=subprocess.check_output(['ffmpeg','-v','error','-i',str(ROOT/'assets/molt-film.mp4'),'-vf',f'trim=start=14.333333:end=20,setpts=(PTS-STARTPTS)*1.4/(20-14.333333),crop={w}:{h}:{x}:{y},fps=50','-frames:v','70','-an','-f','rawvideo','-pix_fmt','rgb24','-'])
 frames=np.frombuffer(raw,dtype=np.uint8).reshape(-1,h,w,3)
 assert len(frames)==70,(name,len(frames))
 size=(800,round(h*800/w/2)*2)
 output=OUT/(name+'.mp4')
 command=['ffmpeg','-y','-v','error','-f','rawvideo','-pix_fmt','rgb24','-s',f'{size[0]}x{size[1]}','-r','50','-i','-','-an','-c:v','libx264','-preset','slow','-crf','15','-profile:v','high','-pix_fmt','yuv420p','-movflags','+faststart',str(output)]
 with subprocess.Popen(command,stdin=subprocess.PIPE) as encode:
  for rgb in frames:
   chrome=key(rgb).resize(size,Image.Resampling.LANCZOS)
   canvas=Image.new('RGBA',size,'#17191c');canvas.alpha_composite(chrome)
   encode.stdin.write(canvas.convert('RGB').tobytes())
  encode.stdin.close()
  if encode.wait():raise SystemExit(name+' encoding failed')
 chrome.save(OUT/(name+'-hd-still.webp'),quality=95,method=6)
 manifest[name]={'sourceWidth':w,'sourceHeight':h,'width':size[0],'height':size[1],'frames':70,'fps':50,'ms':1400,'bytes':output.stat().st_size}
 print(name,manifest[name],flush=True)
(OUT/'service-video-manifest.json').write_text(json.dumps(manifest,indent=2)+'\n')
