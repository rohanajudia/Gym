"""Muscles by region with the covering tissue cut away from the abs and the lower back, everything on the right half only."""
import sys; sys.path.insert(0, sys.argv[1]); C=sys.argv[2]; OUT=sys.argv[3]
import numpy as np, glob, trimesh, time
from parts import *
t=time.time()
def L(name):
    d=np.load(glob.glob(f'{C}/*__{name.replace(" ","_")}.npz')[0]); return d['v'].astype(np.float64),d['f']
rv,_=L('right rectus abdominis')
zs=np.arange(800,1215,6.); W=np.array([np.abs(rv[np.abs(rv[:,2]-z)<6][:,0]).max() if (np.abs(rv[:,2]-z)<6).any() else 0 for z in zs])
W=np.convolve(np.pad(W,4,'edge'),np.ones(9)/9,'valid')
def cut_oblique(v,f):
    c=v[f].mean(1); w=np.interp(c[:,2],zs,W,left=0,right=0)
    return f[~((np.abs(c[:,0])<w-1.5)&(c[:,1]<-130)&(c[:,2]<1206))]
def cut_lat(v,f):
    c=v[f].mean(1); a=np.abs(c[:,0])
    return f[~((c[:,2]<1080-1.30*a-.0016*a*a)&(c[:,1]>-60))]
def clip(v,f):
    if v[:,0].max()<=0: return v,f
    m=trimesh.intersections.slice_mesh_plane(trimesh.Trimesh(v,f,process=False),[-1,0,0],[0,0,0],cap=False)
    return np.asarray(m.vertices),np.asarray(m.faces)
out={}
for r,names in REGIONS.items():
    V=[];F=[];o=0;P=[]
    for i,n in enumerate(names):
        v,f=L(n)
        if n=='right external oblique': f=cut_oblique(v,f)
        if n=='right latissimus dorsi': f=cut_lat(v,f)
        v,f=clip(v,f)
        u,inv=np.unique(f,return_inverse=True); v=v[u]; f=inv.reshape(-1,3)
        V.append(v);F.append(f+o);P.append(np.full(len(f),i));o+=len(v)
    out[r+'_v']=np.concatenate(V).astype(np.float32); out[r+'_f']=np.concatenate(F).astype(np.int32); out[r+'_p']=np.concatenate(P).astype(np.int16)
np.savez(OUT+'/raw.npz',**out); print({k[:-2]:len(v) for k,v in out.items() if k.endswith('_f')}, round(time.time()-t,1))
