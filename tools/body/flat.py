"""Outlines of every muscle group as seen from the front and the back, through the same camera as the 3D view.
Writes flat.json: for each side, a map from muscle to an SVG path in a 400 x 1000 box."""
import sys; sys.path.insert(0, sys.argv[1]); OUT=sys.argv[2]
import numpy as np, json, time
from embreex import rtcore_scene as rtcs
from embreex.mesh_construction import TriangleMesh
from skimage import measure, morphology
from scipy import ndimage as nd
t=time.time(); meta=json.load(open(OUT+'/small.json')); b=open(OUT+'/small.bin','rb').read()
V=[];F=[];K=[];o=0
for i,m in enumerate(meta):
    v=np.frombuffer(b,np.float32,m['verts']*3,m['pos']).reshape(-1,3); f=np.frombuffer(b,np.uint32,m['faces']*3,m['idx']).reshape(-1,3).astype(np.int64)
    for s in (1,-1): V.append(np.stack([v[:,0]*s,v[:,2],-v[:,1]-60],1)); F.append(f+o); K.append(np.full(len(f),i)); o+=len(v)
V=(np.concatenate(V)/1000).astype(np.float32); F=np.concatenate(F).astype(np.int32); K=np.concatenate(K); H=float(V[:,1].max()); tri=V[F]
sc=rtcs.EmbreeScene(); TriangleMesh(sc,tri)
W,Hh=400,1000; SS=3; LENS=1/np.tan(.19); half=H*.545; far=half*LENS; w,h=W*SS,Hh*SS
gx,gy=np.meshgrid(((np.arange(w)+.5)/w*2-1)*W/Hh,1-(np.arange(h)+.5)/h*2); res={}
for name,sg in (('front',1),('back',-1)):
    eye=np.array([0,H/2,sg*far],np.float32); d=np.stack([gx.ravel()*sg/LENS,gy.ravel()/LENS,np.full(w*h,-sg*1.)],1).astype(np.float32); d/=np.linalg.norm(d,axis=1,keepdims=True)
    hit=sc.run(np.repeat(eye[None],w*h,0),d); lab=np.where(hit>=0,K[np.maximum(hit,0)],-1).reshape(h,w); out={}
    for i,m in enumerate(meta):
        if m['name'] in ('inner','neck'): continue
        mask=lab==i; mask=morphology.remove_small_objects(mask,max_size=22*SS*SS); mask=morphology.remove_small_holes(mask,max_size=15*SS*SS)
        if mask.sum()<140*SS*SS: continue
        g=nd.gaussian_filter(np.pad(mask,2).astype(np.float32),SS*.45); path=[]
        for c in measure.find_contours(g,.5):
            c=(c-2+.5)/SS; c=measure.approximate_polygon(c,.42)
            if len(c)<4: continue
            q=np.round(c[:-1,::-1],1); q=q[np.r_[True,(np.diff(q,axis=0)!=0).any(1)]]; n=np.round(np.diff(q,axis=0),1); num=lambda v:('%g'%v).replace('0.','.') if abs(v)<1 else '%g'%v
            path.append('M'+num(q[0][0])+' '+num(q[0][1])+'l'+' '.join(num(x)+' '+num(y) for x,y in n)+'z')
        out[m['name']]=''.join(path).replace(' -','-')
    res[name]=out; print(name,{k:len(v) for k,v in out.items()})
json.dump(res,open(OUT+'/flat.json','w'),separators=(',',':')); import gzip; r=json.dumps(res,separators=(',',':')).encode(); print(len(r),'bytes',len(gzip.compress(r)),'gzip',round(time.time()-t,1),'s; box half height',half,'height',H)
