"""Encode the existing HD hero frames for hardware playback with an ended event.
The mobile screen has the same solid #17191c background. No chrome is re-keyed.
"""
from pathlib import Path
from PIL import Image
import subprocess
root=Path(__file__).resolve().parents[1]
source=Image.open(root/'assets/liquid/hd/hero.webp')
w,h=source.size
command=['ffmpeg','-y','-v','error','-f','rawvideo','-pix_fmt','rgb24','-s',f'{w}x{h}','-r','50','-i','-','-an','-c:v','libx264','-preset','slow','-crf','15','-profile:v','high','-pix_fmt','yuv420p','-movflags','+faststart',str(root/'assets/liquid/hd/hero.mp4')]
with subprocess.Popen(command,stdin=subprocess.PIPE) as encode:
 for i in range(source.n_frames):
  source.seek(i)
  frame=Image.new('RGBA',(w,h),'#17191c');frame.alpha_composite(source.convert('RGBA'))
  encode.stdin.write(frame.convert('RGB').tobytes())
 encode.stdin.close()
 if encode.wait():raise SystemExit('Hero encoding failed')
print('Hero:',w,h,source.n_frames,'frames;', (root/'assets/liquid/hd/hero.mp4').stat().st_size,'bytes')
