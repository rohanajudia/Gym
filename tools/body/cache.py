"""Loads every mesh once, welds it, brings it down to a workable size and keeps it as .npz. Four at a time."""
import sys; sys.path.insert(0, sys.argv[1]); OUT=sys.argv[2]
import numpy as np, trimesh, fast_simplification as fs, os, time
from concurrent.futures import ProcessPoolExecutor
from parts import *
def one(job):
    r,n,keep=job; p=path(n)
    if not p: return n,'missing',0,0
    m=trimesh.load(p); m.merge_vertices(); f0=len(m.faces)
    target=max(2500,int(f0*keep))
    v,f=(np.asarray(m.vertices),np.asarray(m.faces)) if target>=f0 else fs.simplify(np.asarray(m.vertices,np.float32),np.asarray(m.faces,np.int32),target_count=target,agg=7)
    np.savez(f'{OUT}/{r}__{n.replace(" ","_")}.npz',v=np.asarray(v,np.float32),f=np.asarray(f,np.int32)); return n,r,f0,len(f)
if __name__=='__main__':
    os.makedirs(OUT,exist_ok=True); t=time.time()
    jobs=[(r,n,.3) for r,ns in REGIONS.items() for n in ns]
    with ProcessPoolExecutor(4) as ex: res=list(ex.map(one,jobs))
    print([x for x in res if x[1]=='missing'], sum(x[2] for x in res), sum(x[3] for x in res), round(time.time()-t,1),'s')
