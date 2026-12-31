"""How far every spot lies from the skin, on a grid of the right half, with a neutral, flat pelvis."""
import sys; OUT=sys.argv[1]
import numpy as np, time
from scipy import ndimage as nd
t=time.time(); H=2.5
d=np.load(OUT+'/solid.npz'); n=d['shape']; lo=d['lo']; solid=np.unpackbits(d['solid'])[:np.prod(n)].reshape(n).astype(bool)
nx=int(round((0-lo[0])/H)); solid=solid[:nx]          # the right half, cut at the middle
X=lo[0]+(np.arange(nx)+.5)*H; Y=lo[1]+(np.arange(n[1])+.5)*H; Z=lo[2]+(np.arange(n[2])+.5)*H
print('mid plane at', X[-1]+H/2)
# A neutral, flat pelvis.
xx,yy=np.meshgrid(X,Y,indexing='ij')
for k,z in enumerate(Z):
    if 600<z<728: solid[xx>-11,k]=False
    if 640<z<822:
        front=-142 if z<735 else -142-(z-735)*.33
        solid[(xx>-52)&(yy<front),k]=False
solid=np.concatenate([solid,solid[::-1]],0)            # mirrored, so filters see a whole body
sdf=nd.distance_transform_edt(solid)*H-nd.distance_transform_edt(~solid)*H
sdf=np.where(sdf>0,sdf-H/2,sdf+H/2).astype(np.float32); print('distances',round(time.time()-t,1))
zz=Z[None,None,:]
soft=nd.gaussian_filter(sdf,1.0); softer=nd.gaussian_filter(sdf,2.0)
headness=np.clip((zz-1475)/30,0,1); smooth=soft*(1-headness)+softer*headness
pel=np.exp(-((zz-770)/70)**2); smooth=smooth*(1-pel)+softer*pel
np.savez_compressed(OUT+'/skin-sdf.npz',sdf=smooth[:nx].astype(np.float16),lo=lo,h=H); print('saved',round(time.time()-t,1))
