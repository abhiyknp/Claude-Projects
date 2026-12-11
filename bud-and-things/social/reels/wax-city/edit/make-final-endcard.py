import cv2,numpy as np,subprocess
S='/tmp/claude-0/s/498091627373/scratchpad/'
c=cv2.VideoCapture('edit/wax-city-draft-v7.mp4');F=[]
while 1:
    r,f=c.read()
    if not r:break
    F.append(f)
N=len(F);H0,W0=1280,720
# --- real candle cut-out (photo untouched except edge clean-up) ---
im=cv2.imread('refs/tree-candle-photo.webp')
mask=np.full(im.shape[:2],cv2.GC_PR_BGD,np.uint8);mask[90:1180,240:1000]=cv2.GC_PR_FGD
mask[:60,:]=0;mask[1200:,:]=0;mask[:,:200]=0;mask[:,1040:]=0
b=np.zeros((1,65));g=np.zeros((1,65));cv2.grabCut(im,mask,None,b,g,6,cv2.GC_INIT_WITH_MASK)
m=((mask==1)|(mask==3)).astype(np.uint8);m=cv2.morphologyEx(m,cv2.MORPH_CLOSE,np.ones((9,9),np.uint8))
n,lab,st,_=cv2.connectedComponentsWithStats(m);k=1+np.argmax(st[1:,4]);m=(lab==k).astype(np.uint8)
# wick as a plain cord (the photo's wick is too faint to cut out)
cord=im.copy()
for y in range(98,205):
    for x in range(594,620):cord[y,x]=(150,180,205) if int(((x+y*0.9)//5)%2) else (190,215,232)
m[98:205,594:620]=1
im=np.where((m[...,None]>0)&(np.arange(im.shape[0])[:,None,None]<205),cord,im)
core=cv2.erode(m,np.ones((5,5),np.uint8))   # drop the peach fringe
ys,xs=np.where(core);x0,x1,y0,y1=xs.min(),xs.max(),ys.min(),ys.max()
crop=im[y0:y1+1,x0:x1+1];cm=core[y0:y1+1,x0:x1+1].astype(np.float32)
Wc=480;Hc=int(Wc*crop.shape[0]/crop.shape[1])
cr=cv2.resize(crop,(Wc,Hc),interpolation=cv2.INTER_AREA).astype(np.float32)
al=cv2.GaussianBlur(cv2.resize(cm,(Wc,Hc),interpolation=cv2.INTER_AREA),(0,0),1.0)
CX,BASE=360,930
# --- card background: maroon -> ink, gold glow, floor ---
yy,xx=np.mgrid[0:H0,0:W0].astype(np.float32)
d=np.sqrt(((xx-CX)/520)**2+((yy-620)/760)**2)
t=np.clip(d,0,1)[...,None]
bg=(1-t)*np.array([60,26,150],np.float32)+t*np.array([8,3,24],np.float32)      # BGR maroon -> ink
glow=np.exp(-(((xx-CX)/260)**2+((yy-640)/330)**2))[...,None]
bg=bg+glow*np.array([30,85,120],np.float32)*0.55
floor=np.clip((yy-BASE+30)/200,0,1)[...,None]
bg=bg*(1-0.35*floor)
rng=np.random.RandomState(7)
pts=[(rng.rand()*W0,rng.rand()*H0,rng.rand()*6.28,rng.rand()*0.5+0.2,rng.randint(2,6)) for _ in range(90)]
photo=cv2.imread('refs/tree-candle-photo.webp')        # untouched real photo
ph=cv2.resize(photo,(720,720),interpolation=cv2.INTER_AREA)
top=300;bot=1280-720-top
pad=cv2.copyMakeBorder(ph,top,bot,0,0,cv2.BORDER_REPLICATE)
sm=cv2.GaussianBlur(pad,(0,0),40)
wgt=np.ones((1280,1),np.float32)
ramp=np.clip(np.arange(1280)[:,None],0,None)
r_=np.arange(1280,dtype=np.float32)[:,None]
inside=(np.clip((r_-top)/26.0,0,1)*np.clip((top+720-r_)/26.0,0,1))[...,None]
base_img=(pad.astype(np.float32)*inside+sm.astype(np.float32)*(1-inside))
rng=np.random.RandomState(7)
pts=[(rng.rand()*W0,rng.rand()*H0,rng.rand()*6.28,rng.rand()*0.5+0.2,rng.randint(2,6)) for _ in range(60)]
def card(k):
    z=1+0.035*min(1,k/60.0)**0.8
    f=base_img.copy()
    dl=np.zeros((H0,W0),np.float32)
    for (x,y,ph_,sp,r) in pts:
        yy_=(y-k*sp*3)%H0;a=0.5+0.5*np.sin(k*0.2+ph_)
        cv2.circle(dl,(int(x),int(yy_)),r//2+1,float(a),-1)
    dl=cv2.GaussianBlur(dl,(0,0),1.6)*1.1
    f=f+dl[...,None]*np.array([20,90,170],np.float32)*0.55
    f=np.clip(f,0,255).astype(np.uint8)
    M=np.float32([[z,0,(1-z)*360],[0,z,(1-z)*640]])
    return cv2.warpAffine(f,M,(W0,H0),flags=cv2.INTER_CUBIC,borderMode=cv2.BORDER_REFLECT)
X=22;HOLD=40
out=[]
for i in range(N-X):out.append(F[i])
for j in range(X):
    t=(j+1)/(X+1.0);s=t*t*(3-2*t)
    a=F[N-X+j].astype(np.float32);bb=card(j).astype(np.float32)
    flash=np.exp(-((t-0.5)/0.22)**2)*0.22
    o=a*(1-s)+bb*s;o=o+flash*np.array([60,150,230],np.float32)
    out.append(np.clip(o,0,255).astype(np.uint8))
for j in range(HOLD):out.append(card(X+j))
p=subprocess.Popen(['ffmpeg','-v','error','-y','-f','rawvideo','-pix_fmt','bgr24','-s','720x1280','-r','24','-i','-','-c:v','libx264','-crf','12','-pix_fmt','yuv420p',S+'swapped.mp4'],stdin=subprocess.PIPE)
for f in out:p.stdin.write(f.tobytes())
p.stdin.close();p.wait();print(len(out))
cv2.imwrite(S+'card.png',card(40))
