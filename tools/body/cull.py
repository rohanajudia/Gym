"""Drops what can never be seen, tidies the shading and hands the result to the simplifier as plain binary."""
import sys; sys.path.insert(0, sys.argv[1]); OUT=sys.argv[2]
import numpy as np, json, time
from scipy import sparse
from scipy.sparse import csgraph
from shape import tendon, warp, carry, gone
BUILD=len(sys.argv)<4 or sys.argv[3]!='plain'
t=time.time(); d=np.load(OUT+'/composed.npz'); inn=np.load(OUT+'/inner.npz'); L=np.load(OUT+'/light.npz')
names=['inner']+[k[:-2] for k in d.files if k.endswith('_v')]; meta=[]; blob=bytearray()
def put(a): 
    o=len(blob); blob.extend(a.tobytes()); return o
for k in names:
    v,f=(inn['v'],inn['f']) if k=='inner' else (d[k+'_v'],d[k+'_f'])
    ao=L[k+'_ao']; n=L[k+'_n'].astype(np.float64); m=len(v)
    e=np.concatenate([f[:,[0,1]],f[:,[1,2]],f[:,[2,0]]]); A=sparse.coo_matrix((np.ones(len(e)),(e[:,0],e[:,1])),(m,m)).tocsr(); A=((A+A.T)>0).astype(np.float64); deg=np.maximum(1,np.asarray(A.sum(1)).ravel())
    seen=ao>.02; seen=seen|(A@seen.astype(float)>0)
    if k!='inner': seen=seen&~gone(k,v)
    keep=seen[f].any(1); f=f[keep]
    # little islands of leftover surface
    e=np.concatenate([f[:,[0,1]],f[:,[1,2]]]); _,lab=csgraph.connected_components(sparse.coo_matrix((np.ones(len(e)),(e[:,0],e[:,1])),(m,m)),directed=False)
    ar=np.linalg.norm(np.cross(v[f[:,1]]-v[f[:,0]],v[f[:,2]]-v[f[:,0]]),axis=1)/2; tot=np.bincount(lab[f[:,0]],ar,minlength=m); sky=np.bincount(lab[f[:,0]],ar*ao[f].mean(1),minlength=m)
    big=(tot>150)&(sky/np.maximum(tot,1e-6)>.05); f=f[big[lab[f[:,0]]]]
    # shading: average over the neighbourhood, but only from points that are seen
    a=ao.astype(np.float64); w=(ao>.02).astype(np.float64)+1e-3
    for _ in range(4): a=(a*w+A@(a*w))/(w+A@w)
    s=n.copy()
    for _ in range(2 if k!='inner' else 1): s=s+A@s*.8; s/=np.maximum(1e-9,np.linalg.norm(s,axis=1,keepdims=True))
    if k=='inner': s[np.abs(v[:,0])<1e-2,0]=0; s/=np.maximum(1e-9,np.linalg.norm(s,axis=1,keepdims=True))
    ten=tendon(k,v); w_=v.astype(np.float64)
    if BUILD: s=carry(w_,s); w_=warp(w_)
    if k=='inner': s[np.abs(v[:,0])<1e-2,0]=0; s/=np.maximum(1e-9,np.linalg.norm(s,axis=1,keepdims=True))
    u,inv=np.unique(f,return_inverse=True); f=inv.reshape(-1,3).astype(np.uint32)
    meta.append(dict(name=k,verts=len(u),faces=len(f),pos=put(w_[u].astype(np.float32)),nor=put(s[u].astype(np.float32)),ao=put(a[u].astype(np.float32)),ten=put(ten[u].astype(np.float32)),src=put(u.astype(np.uint32)),idx=put(f)))
open(OUT+'/culled.bin','wb').write(blob); json.dump(meta,open(OUT+'/culled.json','w')); print(sum(m['faces'] for m in meta),{m['name']:m['faces'] for m in meta},round(time.time()-t,1))
