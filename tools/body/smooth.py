"""Takes the finest fibre relief off the surfaces (the renderer draws fibres itself) without shrinking the muscles."""
import sys; OUT=sys.argv[1]; IT=int(sys.argv[2])
import numpy as np, time
from scipy import sparse
t=time.time(); d=dict(np.load(OUT+'/raw.npz'))
for k in [k[:-2] for k in d if k.endswith('_v')]:
    v,f=d[k+'_v'].astype(np.float64),d[k+'_f']; m=len(v)
    e=np.concatenate([f[:,[0,1]],f[:,[1,2]],f[:,[2,0]]]); A=sparse.coo_matrix((np.ones(len(e)),(e[:,0],e[:,1])),(m,m)).tocsr(); A=((A+A.T)>0).astype(np.float64)
    # open edges (cuts, the middle of the body) only slide along themselves
    s=np.sort(e,1); key=s[:,0].astype(np.int64)*m+s[:,1]; u,c=np.unique(key,return_counts=True); b=u[c==1]; be=np.stack([b//m,b%m],1); edge=np.zeros(m,bool); edge[be.ravel()]=True
    B=sparse.coo_matrix((np.ones(len(be)),(be[:,0],be[:,1])),(m,m)).tocsr(); B=B+B.T
    W=sparse.diags((~edge).astype(float))@A+sparse.diags(edge.astype(float))@B; deg=np.maximum(1,np.asarray(W.sum(1)).ravel()); W=sparse.diags(1/deg)@W
    lone=np.asarray(W.sum(1)).ravel()<.5; mid=np.abs(v[:,0])<1e-3; it=IT if k not in ('forearms','neck') else int(IT*1.5)
    for i in range(it):
        for lam in (.5,-.53):
            q=W@v; q[lone]=v[lone]; v=v+lam*(q-v); v[mid,0]=0
    d[k+'_v']=v.astype(np.float32)
np.savez(OUT+'/composed.npz',**d); print('smoothed',round(time.time()-t,1))
