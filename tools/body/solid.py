"""Turns the skin (which has inner and outer layers) into one solid on a grid, right half of the body only."""
import sys; OUT=sys.argv[1]; H=float(sys.argv[2])
import numpy as np, time
from scipy import ndimage as nd
t=time.time(); d=np.load(OUT+'/skin_full.npz'); v=d['v'].astype(np.float32); f=d['f']
f=f[(v[f][:,:,0].min(1)<14)]
lo=np.array([-345.,-256.,-24.]); hi=np.array([14.,62.,1656.]); n=np.ceil((hi-lo)/H).astype(int); print('grid',n)
g=np.zeros(n,bool)
T=v[f]; e=np.max(np.linalg.norm(T-np.roll(T,1,1),axis=2),axis=1)
for a,b in ((0,1.2),(1.2,2.4),(2.4,5),(5,12),(12,1e9)):
    s=(e>=a)&(e<b); 
    if not s.any(): continue
    k=int(np.ceil(min(b,e[s].max())/(H*.45)))+1; tt=T[s]
    for i in range(k+1):
        for j in range(k+1-i):
            u,w=i/k,j/k; p=((tt[:,0]*(1-u-w)+tt[:,1]*u+tt[:,2]*w-lo)/H).astype(np.int32)
            ok=((p>=0)&(p<n)).all(1); p=p[ok]; g[p[:,0],p[:,1],p[:,2]]=True
print('shell',g.sum(),round(time.time()-t,1))
lab,c=nd.label(~g); out=lab==lab[0,0,0]; solid=~out; print('solid litres (half)',solid.sum()*H**3/1e6,round(time.time()-t,1))
np.savez(OUT+f'/solid.npz',solid=np.packbits(solid),shape=n,lo=lo,h=H)
