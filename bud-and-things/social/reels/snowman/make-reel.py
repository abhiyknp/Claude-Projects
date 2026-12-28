import cv2,numpy as np,subprocess,sys
P='photos/';W,H,FPS=1080,1920,30
order=[('front',2.4),('side2',2.2),('side',2.2),('back',2.2),('top',2.0),('front',2.4)]
XF=0.5
def scene(name,n,zin,seed):
    im=cv2.imread(P+name+'.png')
    base=cv2.resize(im,(H,H),interpolation=cv2.INTER_LANCZOS4)   # cover: fill the whole 9:16 frame
    out=[]
    for i in range(n):
        t=i/(n-1);e=t*t*(3-2*t)
        z=1.0+0.06*(e if zin else 1-e)
        s=int(H*z)
        ph=cv2.resize(base,(s,s),interpolation=cv2.INTER_CUBIC)
        x0=(s-W)//2;y0=(s-H)//2
        out.append(ph[y0:y0+H,x0:x0+W].copy())
    return out
def whip(img,amt,sh):
    if amt>=2:
        k=np.zeros((1,amt),np.float32);k[0,:]=1.0/amt
        img=cv2.filter2D(img,-1,k,borderType=cv2.BORDER_REFLECT)
    M=np.float32([[1,0,sh],[0,1,0]])
    return cv2.warpAffine(img,M,(W,H),borderMode=cv2.BORDER_REFLECT)
WN=6   # frames of whip on each side of a cut: no crossfade, so no ghost double exposure
frames=[]
for k,(nm,d) in enumerate(order):
    sc=scene(nm,int(d*FPS),k%2==0,k)
    if k>0:
        for i in range(WN):
            u=(i+1)/WN;sc[i]=whip(sc[i],int(70*(1-u)**1.5)+1,int(-90*(1-u)**2))
    if k<len(order)-1:
        for i in range(WN):
            u=(i+1)/WN;j=len(sc)-WN+i;sc[j]=whip(sc[j],int(70*u**1.5)+1,int(90*u**2))
    frames+=sc
vig=np.ones((H,W),np.float32)
yy,xx=np.mgrid[0:H,0:W];r=np.sqrt(((xx-W/2)/(W/2))**2+((yy-H/2)/(H/2))**2)
vig=1-0.12*np.clip(r-0.5,0,1)**1.5
p=subprocess.Popen(['ffmpeg','-v','error','-y','-f','rawvideo','-pix_fmt','bgr24','-s',f'{W}x{H}','-r',str(FPS),'-i','-','-c:v','libx264','-qp','17','-bf','0','-pix_fmt','yuv420p','-movflags','+faststart','-an','final/snowman-reel-silent.mp4'],stdin=subprocess.PIPE)
for f in frames:
    g=np.clip(f.astype(np.float32)*vig[...,None]*np.array([0.98,1.0,1.02],np.float32),0,255).astype(np.uint8)
    p.stdin.write(g.tobytes())
p.stdin.close();p.wait();print(len(frames),len(frames)/FPS)
