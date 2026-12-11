import cv2,numpy as np,subprocess
S='/tmp/claude-0/s/498091627373/scratchpad/'
def rd(p):
    c=cv2.VideoCapture(p);F=[]
    while 1:
        r,f=c.read()
        if not r:break
        F.append(f)
    return F
A=rd('clips/clip1b-take1.mp4');B=rd('clips/clip2b-take-a.mp4');C=rd('clips/clip3b-take2.mp4')
H,W=1280,720
# ---- 1. lighting/colour match for clip 3 (it brightens and oversaturates in its 2nd half) ----
def lab_match(f,tm,ts,strength):
    l=cv2.cvtColor(f,cv2.COLOR_BGR2LAB).astype(np.float32)
    for ch in range(3):
        m,s=l[...,ch].mean(),l[...,ch].std()+1e-3
        tgt=(l[...,ch]-m)*(ts[ch]/s)+tm[ch]
        l[...,ch]=l[...,ch]*(1-strength)+tgt*strength
    return cv2.cvtColor(np.clip(l,0,255).astype(np.uint8),cv2.COLOR_LAB2BGR)
def _sharp(g):return float(cv2.Laplacian(g,cv2.CV_32F).var())
def deflicker(Fr,name):
    """Flow's generator makes every 4th frame sharper (and a touch darker): a 6 Hz shimmer.
    Every frame is softened down to the sharpness level of its quietest neighbours (25th percentile, +-3 frames)."""
    gs=[cv2.cvtColor(f,6).astype(np.float32) for f in Fr]
    sh=np.array([_sharp(g) for g in gs]);lm=np.array([g.mean() for g in gs])
    n=len(Fr);out=[];nb=0
    for i in range(n):
        lo,hi=max(0,i-3),min(n,i+4)
        tgt=np.percentile(sh[lo:hi],25)
        f=Fr[i]
        if sh[i]>tgt:
            l,h=0.05,3.0
            for _ in range(11):
                m=(l+h)/2
                if _sharp(cv2.GaussianBlur(gs[i],(0,0),m))>tgt:l=m
                else:h=m
            f=cv2.GaussianBlur(Fr[i],(0,0),(l+h)/2);nb+=1
        gain=np.median(lm[lo:hi])/max(lm[i],1.0)
        if abs(gain-1)>0.0005:f=np.clip(f.astype(np.float32)*gain,0,255).astype(np.uint8)
        out.append(f)
    print(name,'softened',nb,'of',n)
    return out
A=deflicker(A,'clip1');B=deflicker(B,'clip2');C=deflicker(C,'clip3')
n3=len(C)
for i in range(n3):
    u=i/(n3-1.0)
    Lm=80+9*u                       # gentle, intentional brighten into the reveal (was 112)
    C[i]=lab_match(C[i],(Lm,137.5+1.5*u,145.5+2.5*u),(53+4*u,6.9+0.8*u,13+1.5*u),0.85)
# ---- 2. flow tools ----
dis=cv2.DISOpticalFlow_create(cv2.DISOPTICAL_FLOW_PRESET_MEDIUM)
gx,gy=np.meshgrid(np.arange(W,dtype=np.float32),np.arange(H,dtype=np.float32))
def wp(img,fl,s):return cv2.remap(img,gx+fl[...,0]*s,gy+fl[...,1]*s,cv2.INTER_LINEAR,borderMode=cv2.BORDER_REPLICATE)
def morph(a,b,t):
    ga=cv2.cvtColor(a,6);gb=cv2.cvtColor(b,6)
    f=dis.calc(ga,gb,None);fb=dis.calc(gb,ga,None)
    return cv2.addWeighted(wp(a,fb,t),1-t,wp(b,f,1-t),t,0)
def align_to(ref,img):
    """ECC affine: warp img onto ref (returns warp matrix, score)."""
    g1=cv2.cvtColor(cv2.resize(ref,(180,320),interpolation=cv2.INTER_AREA),6).astype(np.float32)/255
    g2=cv2.cvtColor(cv2.resize(img,(180,320),interpolation=cv2.INTER_AREA),6).astype(np.float32)/255
    M=np.eye(2,3,dtype=np.float32)
    try:
        cc,M=cv2.findTransformECC(g1,g2,M,cv2.MOTION_AFFINE,(cv2.TERM_CRITERIA_EPS|cv2.TERM_CRITERIA_COUNT,80,1e-6),None,5)
    except cv2.error:
        return np.eye(2,3,dtype=np.float32),0.0
    M=M.copy();M[:,2]*=4.0       # back to full resolution
    return M,cc
def join(X,Y,n,glow=0.0):
    M,cc=align_to(X[-1],Y[0]);print('join align score',round(float(cc),3),'warp',np.round(M,3).tolist())
    ok=cc>0.80
    out=X[:-n]
    for k in range(n):
        t=(k+1)/(n+1);t=t*t*(3-2*t)
        y=Y[k]
        if ok:
            w=(1-(k+1)/(n+1.0))               # full alignment at the start, fading to none by the end
            Mk=np.eye(2,3,dtype=np.float32)*(1-w)+M*w
            y=cv2.warpAffine(y,Mk,(W,H),flags=cv2.INTER_CUBIC,borderMode=cv2.BORDER_REFLECT)
        out.append(cv2.addWeighted(X[-n+k],1-t,y,t,0))
    return out+Y[n:]
# ---- 3. clip 3: drop Flow's ghosted double-exposure (frames 47-57) and bridge with a morph + warm light ----
C=C[:47]+C[58:]
C=C[:40]+join(C[40:],[],0)[:0]+C[40:] if False else C
# bridge 46 -> (old 58) : use join over a 12 frame window around the cut
def hblur(img,L):
    if L<2:return img
    k=np.zeros((1,L),np.float32);k[0,:]=1.0/L
    return cv2.filter2D(img,-1,k,borderType=cv2.BORDER_REFLECT)
def bridge(Cl,cut,n):
    pre=Cl[:cut-n];a=Cl[cut-n:cut];b=Cl[cut:cut+n]
    mid=[]
    for k in range(n):
        t=(k+1)/(n+1);t=t*t*(3-2*t)
        amt=int(64*np.sin(np.pi*t)**1.2)           # camera whip: blur peaks mid-turn, hides the redraw
        sh=int(34*np.sin(np.pi*t)*(1 if t<0.5 else -1))   # tiny sideways slide along the whip
        fa=hblur(a[k],amt);fb=hblur(b[k],amt)
        M=np.float32([[1,0,-sh],[0,1,0]])
        fa=cv2.warpAffine(fa,M,(W,H),borderMode=cv2.BORDER_REFLECT);fb=cv2.warpAffine(fb,M,(W,H),borderMode=cv2.BORDER_REFLECT)
        mid.append(cv2.addWeighted(fa,1-t,fb,t,0))
    return pre+mid+Cl[cut+n:]
C=bridge(C,47,10)
# ---- 4. joins ----
V=join(A,B,6)
V=join(V,C,6)
N=len(V);print('frames',N)
# ---- 5. global grade for one consistent look ----
yy,xx=np.mgrid[0:H,0:W].astype(np.float32)
vig=1-0.16*np.clip((((xx-360)/430)**2+((yy-640)/760)**2),0,1.2)
rng=np.random.RandomState(1)
def grade(f):
    x=f.astype(np.float32)/255
    x=x**0.97                                      # tiny lift
    x=0.5+(x-0.5)*1.06                              # gentle contrast
    x=x*np.array([0.97,1.0,1.03],np.float32)        # warm
    x=x*vig[...,None]
    return np.clip(x*255,0,255).astype(np.uint8)
HOLD=30
p=subprocess.Popen(['ffmpeg','-v','error','-y','-f','rawvideo','-pix_fmt','bgr24','-s','720x1280','-r','24','-i','-','-c:v','libx264','-qp','8','-bf','0','-pix_fmt','yuv420p',S+'prod.mp4'],stdin=subprocess.PIPE)
for f in V:p.stdin.write(grade(f).tobytes())
last=grade(V[-1])
for h in range(1,HOLD+1):
    z=1+0.03*(h/float(HOLD))**0.7
    M=np.float32([[z,0,(1-z)*360],[0,z,(1-z)*640]])
    p.stdin.write(cv2.warpAffine(last,M,(W,H),flags=cv2.INTER_CUBIC,borderMode=cv2.BORDER_REFLECT).tobytes())
p.stdin.close();p.wait();print('done',N+HOLD)
