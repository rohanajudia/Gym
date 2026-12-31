"""The skin of the whole body, welded."""
import sys; sys.path.insert(0, sys.argv[1]); OUT=sys.argv[2]
import numpy as np, trimesh, time
from parts import *
t=time.time(); m=trimesh.load(path('skin')); m.merge_vertices(); print(len(m.faces), m.bounds, m.is_watertight, round(time.time()-t,1))
np.savez(OUT+'/skin_full.npz', v=np.asarray(m.vertices,np.float32), f=np.asarray(m.faces,np.int32))
