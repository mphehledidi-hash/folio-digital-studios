"""Give the closing chrome blob the hero's 1.4 s / 50 fps / CRF 15 playback.
Key the original 640 px film crop before resampling to an 800 px delivery size.
"""
from pathlib import Path
from PIL import Image
import json, subprocess
import numpy as np
from liquid_key import key

ROOT=Path(__file__).resolve().parents[1]
OUT=ROOT/'assets/liquid/hd'
raw=subprocess.check_output(['ffmpeg','-v','error','-i',str(ROOT/'assets/molt-film.mp4'),'-vf','trim=start=25.833333:end=31.25,setpts=(PTS-STARTPTS)*1.4/(31.25-25.833333),crop=640:640:640:260,fps=50','-frames:v','70','-an','-f','rawvideo','-pix_fmt','rgb24','-'])
frames=np.frombuffer(raw,dtype=np.uint8).reshape(-1,640,640,3)
assert len(frames)==70,len(frames)
output=OUT/'core.mp4'
command=['ffmpeg','-y','-v','error','-f','rawvideo','-pix_fmt','rgb24','-s','800x800','-r','50','-i','-','-an','-c:v','libx264','-preset','slow','-crf','15','-profile:v','high','-pix_fmt','yuv420p','-movflags','+faststart',str(output)]
with subprocess.Popen(command,stdin=subprocess.PIPE) as encode:
 for rgb in frames:
  chrome=key(rgb).resize((800,800),Image.Resampling.LANCZOS)
  canvas=Image.new('RGBA',(800,800),'#17191c');canvas.alpha_composite(chrome)
  encode.stdin.write(canvas.convert('RGB').tobytes())
 encode.stdin.close()
 if encode.wait():raise SystemExit('Closing blob encoding failed')
chrome.save(OUT/'core-hd-still.webp',quality=95,method=6)
manifest={'sourceWidth':640,'sourceHeight':640,'width':800,'height':800,'frames':70,'fps':50,'ms':1400,'bytes':output.stat().st_size}
(OUT/'core-video-manifest.json').write_text(json.dumps(manifest,indent=2)+'\n')
print('core',manifest,flush=True)
