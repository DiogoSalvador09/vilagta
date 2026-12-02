import json,struct,numpy as np
def load(path):
    b=open(path,'rb').read()
    n=struct.unpack('<I',b[12:16])[0]; j=json.loads(b[20:20+n]); bin_=b[20+n+8:]
    def acc(i):
        a=j['accessors'][i]; v=j['bufferViews'][a['bufferView']]; off=v.get('byteOffset',0)+a.get('byteOffset',0)
        comp={5126:'f4',5125:'u4',5123:'u2'}[a['componentType']]; k={'VEC3':3,'VEC2':2,'SCALAR':1,'VEC4':4}[a['type']]
        stride=v.get('byteStride',0); isz=np.dtype(comp).itemsize
        if stride and stride!=k*isz:
            raw=np.frombuffer(bin_,dtype=np.uint8,count=stride*a['count'],offset=off).reshape(a['count'],stride)
            return raw[:,:k*isz].copy().view(comp).reshape(-1,k)
        arr=np.frombuffer(bin_,dtype=comp,count=a['count']*k,offset=off)
        return arr.reshape(-1,k) if k>1 else arr
    def mat(nd):
        M=np.eye(4)
        if 'matrix' in nd: M=np.array(nd['matrix']).reshape(4,4).T
        else:
            t=nd.get('translation',[0,0,0]); r=nd.get('rotation',[0,0,0,1]); s=nd.get('scale',[1,1,1])
            x,y,z,w=r; R=np.array([[1-2*(y*y+z*z),2*(x*y-z*w),2*(x*z+y*w)],[2*(x*y+z*w),1-2*(x*x+z*z),2*(y*z-x*w)],[2*(x*z-y*w),2*(y*z+x*w),1-2*(x*x+y*y)]])
            M[:3,:3]=R*np.array(s); M[:3,3]=t
        return M
    world={}
    def walk(i,P):
        nd=j['nodes'][i]; M=P@mat(nd); world[i]=M
        for c in nd.get('children',[]): walk(c,M)
    for r in j['scenes'][0]['nodes']: walk(r,np.eye(4))
    out=[]
    for i,nd in enumerate(j['nodes']):
        if 'mesh' not in nd: continue
        for p in j['meshes'][nd['mesh']]['primitives']:
            P=acc(p['attributes']['POSITION']); W=(world[i]@np.c_[P,np.ones(len(P))].T).T[:,:3]
            I=acc(p['indices']).astype(int).reshape(-1,3)
            out.append((nd.get('name'),W,I))
    return out
