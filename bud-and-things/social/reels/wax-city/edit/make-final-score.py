import numpy as np,wave
SR=44100;D=12.83;n=int(SR*D);t=np.arange(n)/SR
rng=np.random.RandomState(3)
def hz(m):return 440*2**((m-69)/12)
def bell(f,dur,vel=1.0):
    tt=np.arange(int(SR*dur))/SR
    s=np.sin(2*np.pi*f*tt)*np.exp(-tt*4.2)+0.35*np.sin(2*np.pi*f*2.76*tt)*np.exp(-tt*7)+0.2*np.sin(2*np.pi*f*5.4*tt)*np.exp(-tt*11)
    a=np.minimum(1,tt/0.004);return s*a*vel
def put(buf,s,at):
    i=int(at*SR);e=min(len(buf),i+len(s))
    if i<len(buf):buf[i:e]+=s[:e-i]
music=np.zeros(n);sfx=np.zeros(n)
# pad: D major -> Bm -> G -> A, 3 s each
chords=[(62,66,69),(59,62,66),(55,59,62),(57,61,64)]
pad=np.zeros(n)
for k in range(5):
    ch=chords[k%4];st=k*3.2
    for m in ch:
        f=hz(m-12)
        seg=np.arange(int(SR*4.4))/SR
        env=np.minimum(1,seg/1.2)*np.exp(-np.maximum(0,seg-2.6)*1.4)
        s=(np.sin(2*np.pi*f*seg)+0.4*np.sin(2*np.pi*f*2*seg)+0.15*np.sin(2*np.pi*f*3*seg))*env*0.05
        put(pad,s,st)
fade=np.minimum(1,t/1.5);pad*=fade
music+=pad
# music-box arpeggio: eighth notes at 96bpm
step=60/96/2
scale=[74,76,78,81,83,86,88,90,93]  # D major pentatonic-ish high
pat=[0,2,4,2,1,3,5,3,2,4,6,4,3,5,7,5]
tt0=0.4;i=0
while tt0<10.6:
    dens=1.0 if tt0>2 else 0.7
    if rng.rand()<dens:
        idx=pat[i%len(pat)]+int((tt0>5)*1)+int((tt0>8.5)*1)
        idx=min(idx,len(scale)-1)
        v=0.12+0.10*min(1,tt0/9)
        put(music,bell(hz(scale[idx]),1.6,v),tt0)
    tt0+=step;i+=1
# bass notes under chords
for k,ch in enumerate(chords*2):
    st=k*1.6
    if st<11.5:put(music,bell(hz(ch[0]-24),1.8,0.18),st)
# reveal: rising chime run + final chord
run=[74,78,81,86,90,93]
for j,m in enumerate(run):
    put(sfx,bell(hz(m),2.2,0.22),10.0+j*0.09)
for m in (62,66,69,74,78,81):
    put(music,bell(hz(m),3.0,0.18),11.5)
# sfx: lights wave sparkles (1.4-3.2s), soft whoosh at turn (8.0), shimmer at reveal
for tt in np.arange(1.4,3.4,0.045):
    f=hz(96+rng.randint(0,7)*2)
    put(sfx,bell(f,0.5,0.05+0.04*(tt-1.4)/2),tt+rng.rand()*0.02)
def whoosh(at,dur,vol):
    nn=int(SR*dur);ns=rng.randn(nn);k=np.ones(260)/260;ns=np.convolve(ns,k,'same')
    e=np.sin(np.pi*np.arange(nn)/nn)**2;put(sfx,ns*e*vol,at)
whoosh(7.7,1.6,0.9);whoosh(9.9,1.4,0.7)
for tt in np.arange(10.3,12.3,0.06):
    put(sfx,bell(hz(100+rng.randint(0,6)*2),0.6,0.04),tt)
# collar bell tinkle while turning
for tt in (7.0,7.4,7.9,8.3):put(sfx,bell(hz(93),0.9,0.06),tt)
def fin(x):
    x=x.copy();x[-int(SR*0.8):]*=np.linspace(1,0,int(SR*0.8))
    return x
def wav(name,x):
    x=fin(x);x=x/np.max(np.abs(x))*0.89
    w=wave.open(name,'wb');w.setnchannels(1);w.setsampwidth(2);w.setframerate(SR)
    w.writeframes((x*32767).astype(np.int16).tobytes());w.close()
wav('/tmp/claude-0/s/498091627373/scratchpad/wc-score.wav',music+sfx)
wav('/tmp/claude-0/s/498091627373/scratchpad/wc-sfx.wav',sfx)
