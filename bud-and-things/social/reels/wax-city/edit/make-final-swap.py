import cv2,numpy as np,subprocess,sys
V='edit/wax-city-draft-v7.mp4'
S='/tmp/claude-0/s/498091627373/scratchpad/'
c=cv2.VideoCapture(V);F=[]
while 1:
    r,f=c.read()
    if not r:break
    F.append(f)
N=len(F);print(N)
# candle cutout via grabcut
im=cv2.imread('refs/tree-candle-photo.webp')
mask=np.zeros(im.shape[:2],np.uint8)
mask[:]=cv2.GC_PR_BGD
mask[90:1180,240:1000]=cv2.GC_PR_FGD
mask[:60,:]=cv2.GC_BGD;mask[1200:,:]=cv2.GC_BGD;mask[:,:200]=cv2.GC_BGD;mask[:,1040:]=cv2.GC_BGD
b=np.zeros((1,65));fg=np.zeros((1,65))
cv2.grabCut(im,mask,None,b,fg,6,cv2.GC_INIT_WITH_MASK)
m=((mask==1)|(mask==3)).astype(np.uint8)
m=cv2.morphologyEx(m,cv2.MORPH_CLOSE,np.ones((9,9),np.uint8))
n,lab,st,_=cv2.connectedComponentsWithStats(m);k=1+np.argmax(st[1:,4]);m=(lab==k).astype(np.uint8)
cord=im.copy()
for yy_ in range(98,205):
    for xx_ in range(594,620):
        v=int(((xx_+yy_*0.9)//5)%2);cord[yy_,xx_]=(150,180,205) if v else (190,215,232)
m[98:205,594:620]=1
im=np.where(m[...,None]>0,np.where(np.arange(im.shape[0])[:,None,None]<205,cord,im),im)
ys,xs=np.where(m);x0,x1,y0,y1=xs.min(),xs.max(),ys.min(),ys.max();print('bbox',x0,x1,y0,y1)
cv2.imwrite(S+'cutmask.png',m*255)
crop=im[y0:y1+1,x0:x1+1];cm=m[y0:y1+1,x0:x1+1]
# place in last-frame coords: width 440, base at y=648, centre x=362
W=420;H=int(W*crop.shape[0]/crop.shape[1])
cr=cv2.resize(crop,(W,H),interpolation=cv2.INTER_AREA).astype(np.float32)
mk=cv2.resize(cm.astype(np.float32),(W,H),interpolation=cv2.INTER_AREA)
mk=cv2.GaussianBlur(mk,(0,0),1.1)
# grade to night scene: warm gold light, slightly darker
# colour/light match to the AI tower in the last frame (LAB transfer, partial)
lastf=F[-1]
tw=lastf[150:620,170:560]
twm=np.ones(tw.shape[:2],bool)
tl=cv2.cvtColor(tw,cv2.COLOR_BGR2LAB).reshape(-1,3).astype(np.float32)
cl=cv2.cvtColor(np.clip(cr,0,255).astype(np.uint8),cv2.COLOR_BGR2LAB).astype(np.float32)
mm=mk>0.5
for ch in range(3):
    mu,sd=cl[...,ch][mm].mean(),cl[...,ch][mm].std()+1e-3
    tmu,tsd=tl[:,ch].mean(),tl[:,ch].std()+1e-3
    tgt=(cl[...,ch]-mu)*(tsd/sd)*0.85+tmu
    cl[...,ch]=cl[...,ch]*0.3+tgt*0.7
cr=cv2.cvtColor(np.clip(cl,0,255).astype(np.uint8),cv2.COLOR_LAB2BGR).astype(np.float32)
# gentle softness like the miniature depth of field, grain, warm rim from the right
cr=cv2.GaussianBlur(cr,(0,0),0.9)
xx=np.linspace(0,1,W)[None,:,None];yy=np.linspace(0,1,H)[:,None,None]
cr=cr*(1+0.22*np.clip((xx-0.55)/0.45,0,1)*np.array([0.35,0.7,1.0]))      # warm light from the right
cr=cr*(1-0.40*np.clip((yy-0.70)/0.30,0,1))                              # base in shade
cr=cr*(0.93+0.07*np.clip(1-yy,0,1))
cr=np.clip(cr+np.random.RandomState(2).randn(H,W,1)*3.0,0,255)
cx,base=362,648
L=np.zeros((1280,720,3),np.float32);A=np.zeros((1280,720),np.float32)
ox=cx-W//2;oy=base-H
print('top',oy)
L[oy:oy+H,ox:ox+W]=cr;A[oy:oy+H,ox:ox+W]=mk
rng=np.random.RandomState(5)
D=np.zeros((1280,720),np.float32);PH=[]
ys_,xs_=np.where(mk>0.9)
for j in rng.choice(len(ys_),46,replace=False):
    y,x=ys_[j]+oy,xs_[j]+ox
    if y>base-20:continue
    PH.append((x,y,rng.rand()*6.28))
SH=np.zeros((1280,720),np.float32)
cv2.ellipse(SH,(cx,base+2),(int(W*0.50),22),0,0,360,1.0,-1)
SH=cv2.GaussianBlur(SH,(0,0),14)
# warm glow behind candle
glow=cv2.GaussianBlur(A,(0,0),28)
last=F[-1]
# tracking: SIFT frame i -> last
sift=cv2.SIFT_create(3000)
roi=np.zeros((1280,720),np.uint8);roi[150:900,:]=255
gl=cv2.cvtColor(last,6);kl,dl=sift.detectAndCompute(gl,roi)
bf=cv2.BFMatcher()
def M_of(i):
    g=cv2.cvtColor(F[i],6);k,d=sift.detectAndCompute(g,roi)
    m=[x for x,y in bf.knnMatch(d,dl,k=2) if x.distance<.75*y.distance]
    P=np.float32([k[x.queryIdx].pt for x in m]);Q=np.float32([kl[x.trainIdx].pt for x in m])
    M,inl=cv2.estimateAffinePartial2D(P,Q,ransacReprojThreshold=4)
    return M,(0 if inl is None else int(inl.sum()))
R=40;HOLD=30
ms={}
for i in range(N-R,N):
    M,n=M_of(i)
    if M is None or n<8:M=ms.get(i-1,np.float32([[1,0,0],[0,1,0]]))
    ms[i]=M
    if i%8==0:print(i,n)
# smooth translation/scale via moving avg
keys=sorted(ms);arr=np.array([ms[k].flatten() for k in keys])
from numpy.lib.stride_tricks import sliding_window_view
sm=arr.copy()
for j in range(arr.shape[1]):
    pad=np.pad(arr[:,j],(2,2),mode='edge');sm[:,j]=np.convolve(pad,np.ones(5)/5,mode='valid')
for j,k in enumerate(keys):ms[k]=sm[j].reshape(2,3).astype(np.float32)
p=subprocess.Popen(['ffmpeg','-v','error','-y','-f','rawvideo','-pix_fmt','bgr24','-s','720x1280','-r','24','-i','-','-c:v','libx264','-crf','12','-pix_fmt','yuv420p',S+'swapped.mp4'],stdin=subprocess.PIPE)
def comp(f,i):
    t=(i-(N-R))/(R-4.0)
    t=min(1,max(0,t));al=t*t*(3-2*t)
    if al<=0:return f
    M=ms.get(i,np.float32([[1,0,0],[0,1,0]]))
    Mi=cv2.invertAffineTransform(M)
    La=cv2.warpAffine(L,Mi,(720,1280),flags=cv2.INTER_CUBIC)
    Aa=cv2.warpAffine(A,Mi,(720,1280),flags=cv2.INTER_LINEAR)[...,None]*al
    Ga=cv2.warpAffine(glow,Mi,(720,1280))[...,None]*al*0.35
    out=f.astype(np.float32)
    out=out+Ga*np.array([40,120,200],np.float32)*0.35   # warm bloom BGR
    Sa=cv2.warpAffine(SH,Mi,(720,1280))[...,None]*al*0.55
    out=out*(1-Sa)
    out=out*(1-Aa)+La*Aa
    dl=np.zeros((1280,720),np.float32)
    for (x,y,ph) in PH:
        a=0.55+0.45*np.sin(i*0.5+ph);cv2.circle(dl,(int(x),int(y)),3,float(a),-1)
    dl=cv2.GaussianBlur(dl,(0,0),2.2)*3.0
    dl=cv2.warpAffine(dl,Mi,(720,1280))[...,None]*al
    out=out+dl*np.array([60,170,255],np.float32)
    return np.clip(out,0,255).astype(np.uint8)
outs=[]
for i in range(N):
    p.stdin.write(comp(F[i],i).tobytes())
fin=comp(F[-1],N-1)
for h in range(HOLD):
    z=1+0.03*(h/(HOLD-1))**0.7
    M=np.float32([[z,0,(1-z)*362],[0,z,(1-z)*500]])
    g=cv2.warpAffine(fin,M,(720,1280),flags=cv2.INTER_CUBIC,borderMode=cv2.BORDER_REFLECT)
    p.stdin.write(g.tobytes())
p.stdin.close();p.wait()
cv2.imwrite(S+'swap_last.png',fin)
