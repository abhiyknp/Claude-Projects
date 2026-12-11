import cv2,numpy as np,subprocess
def rd(p):
    c=cv2.VideoCapture(p);F=[]
    while 1:
        r,f=c.read()
        if not r:break
        F.append(f)
    return F
A=rd('clips/clip1b-take1.mp4');B=rd('clips/clip2b-take-a.mp4');C=rd('clips/clip3b-take2.mp4')
dis=cv2.DISOpticalFlow_create(cv2.DISOPTICAL_FLOW_PRESET_MEDIUM)
H,W=1280,720
gx,gy=np.meshgrid(np.arange(W,dtype=np.float32),np.arange(H,dtype=np.float32))
def wp(img,fl,s):
    return cv2.remap(img,gx+fl[...,0]*s,gy+fl[...,1]*s,cv2.INTER_LINEAR,borderMode=cv2.BORDER_REPLICATE)
def morph(a,b,t):
    ga=cv2.cvtColor(a,6);gb=cv2.cvtColor(b,6)
    f=dis.calc(ga,gb,None)          # a->b
    fb=dis.calc(gb,ga,None)         # b->a
    wa=wp(a,fb,t)                   # a moved toward b  (sample a at x+t*fb? use backward map)
    wb=wp(b,f,1-t)
    return cv2.addWeighted(wa,1-t,wb,t,0)
def join(X,Y,n):
    # X,Y lists; overlap n frames: X's last n with Y's first n
    out=X[:-n]
    for k in range(n):
        t=(k+1)/(n+1);t=t*t*(3-2*t)
        out.append(morph(X[-n+k],Y[k],t))
    return out+Y[n:]
V=join(A,B,8)
V=join(V,C,8)
p=subprocess.Popen(['ffmpeg','-v','error','-y','-f','rawvideo','-pix_fmt','bgr24','-s','720x1280','-r','24','-i','-','-c:v','libx264','-crf','12','-pix_fmt','yuv420p','edit/wax-city-draft-v7.mp4'],stdin=subprocess.PIPE)
for f in V:p.stdin.write(f.tobytes())
p.stdin.close();p.wait();print(len(V))
