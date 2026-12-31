"""How much open sky every point sees: shading for the figure, and the way to tell what can never be seen."""
import sys; sys.path.insert(0, sys.argv[1]); OUT=sys.argv[2]; RAYS=int(sys.argv[3])
import numpy as np, time
from multiprocessing import Pool
from embreex import rtcore_scene as rtcs
from embreex.mesh_construction import TriangleMesh
from mesh import normals
t=time.time(); d=np.load(OUT+'/composed.npz'); inn=np.load(OUT+'/inner.npz')
parts=[('inner',inn['v'],inn['f'])]+[(k[:-2],d[k],d[k[:-2]+'_f']) for k in d.files if k.endswith('_v')]
tri=[]
for _,v,f in parts: a=v[f]; tri+= [a, (a*np.array([-1,1,1],np.float32))[:,::-1]]
tri=np.concatenate(tri).astype(np.float32); SC=rtcs.EmbreeScene(); TriangleMesh(SC,tri); print('scene',len(tri),round(time.time()-t,1))
pts=[];nor=[]
for _,v,f in parts: pts.append(v); nor.append(normals(v.astype(np.float64),f).astype(np.float32))
P=np.concatenate(pts);N=np.concatenate(nor)
rng=np.random.default_rng(1); i=np.arange(RAYS)+.5; r=np.sqrt(i/RAYS); th=np.pi*(1+5**.5)*i; DIR=np.stack([r*np.cos(th),r*np.sin(th),np.sqrt(1-r*r)],1).astype(np.float32)
def work(se):
    s,e=se; p=P[s:e];n=N[s:e]; a=np.where(np.abs(n[:,:1])>.7,np.array([[0,1,0]],np.float32),np.array([[1,0,0]],np.float32)); tx=np.cross(a,n); tx/=np.maximum(1e-9,np.linalg.norm(tx,axis=1,keepdims=True)); ty=np.cross(n,tx)
    open_=np.zeros(len(p),np.float32); o=(p+n*.5).astype(np.float32); far=np.full(len(p),260.,np.float32); rot=np.random.default_rng(s).uniform(0,2*np.pi,len(p)).astype(np.float32); c,sn=np.cos(rot),np.sin(rot)
    for q in DIR:
        x=q[0]*c-q[1]*sn; y=q[0]*sn+q[1]*c; w=tx*x[:,None]+ty*y[:,None]+n*q[2]
        open_+=SC.run(o,w.astype(np.float32),dists=far.copy(),query='OCCLUDED')<0
    return open_/len(DIR)
if __name__=='__main__':
    B=20000; jobs=[(s,min(s+B,len(P))) for s in range(0,len(P),B)]
    with Pool(4) as pool: ao=np.concatenate(pool.map(work,jobs))
    out={};o=0
    for (k,v,f),n in zip(parts,nor): out[k+'_ao']=ao[o:o+len(v)]; out[k+'_n']=n; o+=len(v)
    np.savez(OUT+'/light.npz',**out); print(len(P),'points',round(time.time()-t,1),{k[:-3]:round(float((out[k]>0.02).mean()),2) for k in out if k.endswith('_ao')})
