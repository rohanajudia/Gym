"""Finds which way the fibres run on every muscle, from the sculpted relief, and turns that into one number per point:
the distance across the fibres in millimetres. Lines of equal value are the fibres, so the renderer can draw them at any size."""
import sys; sys.path.insert(0, sys.argv[1]); OUT=sys.argv[2]
import numpy as np, json, time
from scipy import sparse
from scipy.sparse import csgraph, linalg
from mesh import normals
t=time.time(); raw=np.load(OUT+'/raw.npz'); smo=np.load(OUT+'/composed.npz'); meta=json.load(open(OUT+'/small.json')); b=open(OUT+'/small.bin','rb').read(); res={}
for m in meta:
    k=m['name']; nv=m['verts']
    if k=='inner': res[k]=np.zeros(nv,np.float32); continue
    v=np.frombuffer(b,np.float32,nv*3,m['pos']).reshape(-1,3).astype(np.float64); n=np.frombuffer(b,np.float32,nv*3,m['nor']).reshape(-1,3).astype(np.float64); f=np.frombuffer(b,np.uint32,m['faces']*3,m['idx']).reshape(-1,3).astype(np.int64); src=np.frombuffer(b,np.uint32,nv,m['src'])
    F=raw[k+'_f']; Nr=normals(raw[k+'_v'].astype(np.float64),F); Ns=normals(smo[k+'_v'].astype(np.float64),F); N=len(Nr)
    e=np.concatenate([F[:,[0,1]],F[:,[1,2]],F[:,[2,0]]]); A=sparse.coo_matrix((np.ones(len(e)),(e[:,0],e[:,1])),(N,N)).tocsr(); A=((A+A.T)>0).astype(np.float64)+sparse.identity(N); A=sparse.diags(1/np.asarray(A.sum(1)).ravel())@A
    dn=Nr-Ns*(Nr*Ns).sum(1,keepdims=True); T=(dn[:,:,None]*dn[:,None,:]).reshape(N,9)
    for _ in range(24): T=A@T
    T=T[src].reshape(-1,3,3)
    # line directions on the small mesh, smoothed again there
    e=np.concatenate([f[:,[0,1]],f[:,[1,2]],f[:,[2,0]]]); e=np.unique(np.sort(e,1),axis=0); G=sparse.coo_matrix((np.ones(len(e)),(e[:,0],e[:,1])),(nv,nv)).tocsr(); G=G+G.T; B=G+sparse.identity(nv); B=sparse.diags(1/np.asarray(B.sum(1)).ravel())@B
    tr=np.trace(T,axis1=1,axis2=2)[:,None,None]; T=(T/np.maximum(tr,1e-9)).reshape(-1,9)
    for _ in range(5): T=B@T
    Pn=np.eye(3)[None]-n[:,:,None]*n[:,None,:]; T=Pn@T.reshape(-1,3,3)@Pn
    w,V=np.linalg.eigh(T); d=V[:,:,2]; d-=n*(d*n).sum(1,keepdims=True); d/=np.maximum(1e-9,np.linalg.norm(d,axis=1,keepdims=True)); coh=(w[:,2]-w[:,1])/np.maximum(w[:,2]+w[:,1],1e-9)
    # point all of them the same way: walk outwards from the clearest point of each piece
    cost=1.001-np.abs((d[e[:,0]]*d[e[:,1]]).sum(1)); Gw=sparse.coo_matrix((cost,(e[:,0],e[:,1])),(nv,nv)).tocsr(); tree=csgraph.minimum_spanning_tree(Gw); tree=tree+tree.T
    c,lab=csgraph.connected_components(tree,directed=False)
    for q in range(c):
        ids=np.where(lab==q)[0]; order,pred=csgraph.breadth_first_order(tree,ids[np.argmax(coh[ids])],directed=False)
        for i in order[1:]:
            if d[i]@d[pred[i]]<0: d[i]=-d[i]
    dm=(d[e[:,0]]+d[e[:,1]])/2; g=((v[e[:,1]]-v[e[:,0]])*dm).sum(1); len_=np.linalg.norm(v[e[:,1]]-v[e[:,0]],axis=1); wt=(.15+np.minimum(coh[e[:,0]],coh[e[:,1]]))/np.maximum(len_,.5)
    M=len(e); J=sparse.coo_matrix((np.concatenate([-wt,wt]),(np.tile(np.arange(M),2),np.concatenate([e[:,0],e[:,1]]))),(M,nv)).tocsr()
    H=(J.T@J)+sparse.identity(nv)*1e-7; phi=linalg.spsolve(H.tocsc(),J.T@(wt*g))
    grad=np.abs(phi[e[:,1]]-phi[e[:,0]])/np.maximum(np.abs(g),1e-6); res[k]=phi.astype(np.float32)
    print(f"{k:9} pieces {c:3} coherence {np.median(coh):.2f} range {np.ptp(phi):6.0f} mm  fit {1-((phi[e[:,1]]-phi[e[:,0]]-g)**2).sum()/max(1e-9,(g**2).sum()):.2f}")
np.savez(OUT+'/fibres.npz',**res); print(round(time.time()-t,1),'s')
o=0; pos={}; f=open(OUT+'/fibres.bin','wb')
for k,a in res.items():
    a=a-a.min() if len(a) and k!='inner' else a
    f.write(a.astype(np.float32).tobytes()); pos[k]=o; o+=len(a)*4
json.dump(pos,open(OUT+'/fibres.json','w'))
