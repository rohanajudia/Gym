"""Where tendon and bare body show, and a trained build. Everything here works on positions in millimetres of the right half (x <= 0)."""
import numpy as np
from scipy.interpolate import PchipInterpolator as P
def ramp(v,a,b): q=np.clip((v-a)/(b-a),0,1); return q*q*(3-2*q)
def bell(v,c,w): return np.exp(-((v-c)/w)**2)
def own(a,y,z):
    """1 where the body shows its own skin level: head, hands, feet. The knee cap is separate, because it is coloured as tendon."""
    head=ramp(z-(1412+(y+190)*.33),0,24); arm=ramp(a,178,200); hand=arm*ramp(-(z-862)-(a-235)*.25,0,74); foot=ramp(-(z-134),0,66)*(1-arm)
    return np.clip(head+hand+foot,0,1)
def bone(phi,x,y,z):
    """Knee cap and the ligament below it, melted into the body."""
    x=-np.abs(x); q=np.sqrt(((x+84.5)/22)**2+((y+101)/13.5)**2+((z-418)/23)**2); cap=(1-q)*15
    a=np.array([-86,-103,404.]); b=np.array([-83,-97,352.]); u=b-a; t=np.clip(((x-a[0])*u[0]+(y-a[1])*u[1]+(z-a[2])*u[2])/(u@u),0,1)
    lig=(10.5+1.5*t)-np.sqrt((x-a[0]-t*u[0])**2+(y-a[1]-t*u[1])**2+(z-a[2]-t*u[2])**2)
    for f in (cap,lig): k=9.; h=np.clip(.5+.5*(phi-f)/k,0,1); phi=f*(1-h)+phi*h+k*h*(1-h)
    return phi
def gone(name,v):
    """Ends of muscles that are replaced by bare body: tendons inside the hand and foot, and the part of the quads around the knee cap."""
    a,y,z=-v[:,0],v[:,1],v[:,2]; cut=own(a,y,z)>.45
    if name=='quads': cut|=(z<441)&(y<-78)
    if name=='serratus': cut|=z>1300          # its top slip would peep out above the collarbone
    return cut
def tendon(name,v):
    a,y,z=-v[:,0],v[:,1],v[:,2]; down=lambda hi,lo: ramp(-z,-hi,-lo)
    if name=='inner': return 1-np.clip(own(a,y,z)*1.25,0,1)
    t={'calves':(215,160),'hams':(440,405),'forearms':(915,868),'shins':(185,135),'biceps':(1052,1028),'triceps':(1062,1030),'hipflex':(438,405),'adductors':(438,405),'quads':(464,440),'chest':(1182,1156),'neck':(1436,1392)}
    return down(*t[name]) if name in t else np.zeros(len(v))
# --- build -----------------------------------------------------------------
AXIS=np.array([[167,-73,1335],[212,-58,1050],[256,-110,823],[290,-150,640]],float)
K_ARM=P([-1,0,.35,.6,1,1.32,1.7,2,3,4],[.16,.16,.27,.27,.10,.2,.09,.03,0,0])
K_X=P([0,700,900,1000,1080,1160,1245,1330,1400,1460,1800],[0,0,0,-.04,.0,.055,.098,.084,.03,0,0])
SHIFT=P([0,640,823,1050,1250,1335,1800],[11,11,13,16,17,15,15])
K_THIGH=P([0,425,480,650,800,880,1800],[0,0,.055,.1,.06,0,0]); K_CALF=P([0,105,230,305,395,1800],[0,0,.12,.17,0,0]); K_NECK=P([0,1390,1440,1490,1800],[0,0,.1,0,0])
def along(p,line):
    """Closest point on a chain of lines, and how far along it lies."""
    best=np.full(len(p),1e18); c=np.zeros_like(p); t=np.zeros(len(p))
    for i in range(len(line)-1):
        u=line[i+1]-line[i]; s=((p-line[i])@u)/(u@u); s=np.clip(s,0,1); q=line[i]+s[:,None]*u; d=((p-q)**2).sum(1); m=d<best; best[m]=d[m]; c[m]=q[m]; t[m]=i+s[m]
    return c,t,np.sqrt(best)
GAP=None
def warp(v):
    p=v.astype(np.float64).copy(); p[:,0]*=-1; a,y,z=p[:,0].copy(),p[:,1].copy(),p[:,2].copy(); o=np.zeros_like(p)
    c,t,r=along(p,AXIS); o+=(p-c)*(K_ARM(t)*(1-ramp(r,42,88)))[:,None]
    arm=ramp(a,np.interp(z,[640,900,1050,1150,1200,1260],[172,160,146,140,128,120]),np.interp(z,[640,900,1050,1150,1200,1260],[196,184,172,164,168,190]))
    o[:,0]+=(1-arm)*K_X(z)*a+arm*SHIFT(z)
    q=np.stack([np.interp(z,[420,830],[72,60]),np.interp(z,[420,830],[-75,-92]),z],1); r=np.linalg.norm(p-q,axis=1); o+=(p-q)*(K_THIGH(z)*(1-ramp(r,100,150)))[:,None]
    q=np.stack([np.interp(z,[80,400],[73,78]),np.interp(z,[80,400],[-62,-70]),z],1); r=np.linalg.norm(p-q,axis=1); o+=(p-q)*(K_CALF(z)*(1-ramp(r,62,95)))[:,None]
    q=np.stack([np.zeros_like(z),np.full_like(z,-62),z],1); r=np.linalg.norm(p-q,axis=1); o+=(p-q)*(K_NECK(z)*(1-ramp(r,75,120)))[:,None]
    o[:,1]-=10*bell(a,88,52)*bell(z,1238,52)*ramp(-y,70,135)
    o[:,1]+=7*bell(a,112,45)*bell(z,1190,85)*ramp(y,-45,5)+8*bell(a,78,48)*bell(z,790,66)*ramp(y,-55,-5)
    lift=7.5*bell(a,66,36)*bell(z,1402,42)*ramp(a,0,30); o[:,0]+=lift*.35; o[:,2]+=lift*.9
    p+=o; p[:,0]*=-1; p[v[:,0]>-1e-3,0]=0; return p
def carry(v,n):
    """Normals that go with the warp."""
    h=.5; J=np.stack([(warp(v+np.eye(3)[i]*h-np.array([1e-2,0,0]))-warp(v-np.eye(3)[i]*h-np.array([1e-2,0,0])))/(2*h) for i in range(3)],2)
    m=np.linalg.solve(np.transpose(J,(0,2,1)),n[:,:,None])[:,:,0]; return m/np.maximum(1e-9,np.linalg.norm(m,axis=1,keepdims=True))
