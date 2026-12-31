import numpy as np
def normals(v, f):
    n = np.cross(v[f[:,1]]-v[f[:,0]], v[f[:,2]]-v[f[:,0]])
    vn = np.zeros_like(v)
    for k in range(3): np.add.at(vn, f[:,k], n)
    return vn/np.maximum(1e-9, np.linalg.norm(vn, axis=1, keepdims=True))
