"""The neutral body: skin level at the head, hands and feet, and just below the muscles everywhere else."""
import sys; sys.path.insert(0, sys.argv[1]); OUT=sys.argv[2]; MARGIN=float(sys.argv[3])
import numpy as np, time, trimesh, os
from scipy import ndimage as nd
from skimage import measure
t=time.time(); d=np.load(OUT+'/skin-sdf.npz'); half=d['sdf'].astype(np.float32); lo=d['lo']; H=float(d['h']); nx=half.shape[0]
P=24                                                   # mirrored margin past the middle
smooth=np.concatenate([half,half[::-1][:P]],0)
X=lo[0]+(np.arange(nx+P)+.5)*H; Y=lo[1]+(np.arange(half.shape[1])+.5)*H; Z=lo[2]+(np.arange(half.shape[2])+.5)*H
depth=np.full(half.shape,99,np.float32); c=np.load(OUT+'/composed.npz')
seen_=np.load(OUT+'/light.npz') if len(sys.argv)>4 and os.path.exists(OUT+'/light.npz') else None   # second round: only what can be seen counts
from shape import own as own_, bone, gone
for k in c.files:
    if not k.endswith('_v'): continue
    v=c[k]; use=~gone(k[:-2],v)
    if seen_ is not None: use&=seen_[k[:-2]+'_ao']>.02
    v=v[use]; i=np.round((v-lo)/H-.5).astype(int); i=i[((i>=0)&(i<np.array(half.shape))).all(1)]
    np.minimum.at(depth,(i[:,0],i[:,1],i[:,2]),half[i[:,0],i[:,1],i[:,2]])
depth=np.concatenate([depth,depth[::-1][:P]],0)
near=nd.minimum_filter(depth,size=5); seen=near<48
deep=nd.maximum_filter(np.where(seen,near,0),size=5)   # never above a low point of the muscles around it
seen=deep>0; a=nd.gaussian_filter(np.where(seen,deep,0),3.2); b=nd.gaussian_filter(seen.astype(np.float32),3.2)
a2=nd.gaussian_filter(np.where(seen,deep,0),7.); b2=nd.gaussian_filter(seen.astype(np.float32),7.)
D=np.where(b>.02,a/np.maximum(b,1e-4),np.where(b2>1e-4,a2/np.maximum(b2,1e-4),6.)); print('levels',round(time.time()-t,1))
xg=np.abs(X)[:,None,None]; yg=Y[None,:,None]; zz=Z[None,None,:]
own=own_(xg,yg,zz)
# where no muscle lies beside a spot, bone sits right under the skin: breastbone, hip crest, shin, elbow
mus=near<40; _,ix=nd.distance_transform_edt(~(depth<40),return_indices=True)
gx,gy,gz=np.gradient(smooth); gl=np.sqrt(gx*gx+gy*gy+gz*gz)+1e-6; I=np.indices(smooth.shape).astype(np.float32)
r=[ix[j]-I[j] for j in range(3)]; al=(r[0]*gx+r[1]*gy+r[2]*gz)/gl; side=np.sqrt(np.maximum(0,r[0]**2+r[1]**2+r[2]**2-al*al))*H
gap=nd.gaussian_filter(np.clip((side-4)/9,0,1).astype(np.float32),1.2); level=D+MARGIN; level=level-gap*np.clip(level-4.2,0,2.2); level=np.maximum(level,nd.gaussian_filter(np.where(seen,deep+MARGIN,0),.7))   # never above a muscle that can be seen
soft=nd.gaussian_filter(smooth,2.3); face=np.clip((zz-1452)/26,0,1); face=face*face*(3-2*face)   # a plain, calm face
base=smooth*(1-face)+soft*face
phi=nd.gaussian_filter(base-level*(1-own),.9)
phi=bone(phi,X[:,None,None],yg,zz)
# samples exactly on the middle of the body, so the half ends in a clean line there
phi=(phi[:-1]+phi[1:])/2; X2=X[:-1]+H/2; keep=X2<=1e-6; phi=phi[keep]; assert abs(X2[keep][-1])<1e-6
v,f,_,_=measure.marching_cubes(phi,0,spacing=(H,H,H)); v=v+np.array([X2[0],Y[0],Z[0]])
m=trimesh.Trimesh(v,f[:,::-1],process=True); pieces=sorted([q for q in m.split(only_watertight=False) if q.area>4000],key=lambda q:-q.area)   # hands and feet can be pieces of their own
print('pieces',[(int(q.area),q.bounds.round().tolist()) for q in pieces]); ends=[[q.bounds[0][2]<760 and q.bounds[0][0]<-250 for q in pieces],[q.bounds[0][2]<10 for q in pieces]]; assert all(map(any,ends)),'a hand or foot is missing'
m=trimesh.util.concatenate(pieces)
v=np.asarray(m.vertices).copy(); v[v[:,0]>-1e-4,0]=0; f=np.asarray(m.faces)
n=np.cross(v[f[:,1]]-v[f[:,0]],v[f[:,2]]-v[f[:,0]]); vol=(v[f[:,0]]*n).sum()/6
if vol<0: f=f[:,::-1]
np.savez(OUT+'/inner.npz',v=v.astype(np.float32),f=f.astype(np.int32)); print(len(f),round(time.time()-t,1))
