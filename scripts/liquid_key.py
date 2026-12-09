"""Preserve the rendered chrome while removing the source-film backdrop."""
import numpy as np
from scipy import ndimage
from scipy.spatial import ConvexHull
from PIL import Image, ImageDraw

def key(rgb):
 hi=rgb.max(axis=2).astype(np.int16); lo=rgb.min(axis=2).astype(np.int16)
 background=(hi<=70)&((hi-lo)<=20)
 seed=np.zeros(background.shape,dtype=bool)
 seed[0,:]=background[0,:];seed[-1,:]=background[-1,:]
 seed[:,0]=background[:,0];seed[:,-1]=background[:,-1]
 outside=ndimage.binary_propagation(seed,mask=background)
 # Close tiny breaks in the reflected rim before filling the silhouette.
 # A raw colour key would cut out the dark chrome rim along with the backdrop.
 solid=ndimage.binary_closing(~outside,iterations=6)
 solid=ndimage.binary_fill_holes(solid)
 # Once a closed chrome surface has formed, retain its dark outside rim too.
 # Its silhouette is convex; colour-keying alone loses the black reflections.
 if solid.mean()>.68:
  boundary=solid & ~ndimage.binary_erosion(solid)
  points=np.column_stack(np.where(boundary))[:,::-1]
  hull=ConvexHull(points)
  matte=Image.new('L',(rgb.shape[1],rgb.shape[0]))
  ImageDraw.Draw(matte).polygon([tuple(p) for p in points[hull.vertices]],fill=255)
  solid=np.asarray(matte)>0
 solid=ndimage.binary_dilation(solid,iterations=3)
 alpha=np.clip(ndimage.gaussian_filter(solid.astype(np.float32),1.15)*255,0,255)
 h,w=background.shape;y,x=np.ogrid[:h,:w]
 feather=np.minimum(np.minimum(x,w-1-x),np.minimum(y,h-1-y))
 alpha=(alpha*np.minimum(1,feather/3)).astype(np.uint8)
 return Image.fromarray(np.dstack([rgb,alpha]))

