# Music and sound for "Six", all synthesised (no samples, no licences). Run: blender -b -P audio.py
# Six beats to a bar. In year N the music box plays the first N notes of a six-note tune; at six it is whole.
import numpy as np,wave
SR=48000;DUR=54.4;N=int(SR*DUR);R=np.random.default_rng(6);bus={k:np.zeros((N+SR*6,2)) for k in('fx','fxr','mu','mur')};B=1.6;E=B/6
T=lambda d:np.arange(int(d*SR))/SR
f=lambda m:440*2**((m-69)/12)
def put(x,t,g=1,pan=0,rev=.2,b='fx'):
    i=int(t*SR);x=x[max(0,-i):];i=max(i,0);n=min(len(x),N+SR*6-i);s=np.stack([x[:n]*np.cos((pan+1)*np.pi/4),x[:n]*np.sin((pan+1)*np.pi/4)],1)*g*1.3;bus[b][i:i+n]+=s;bus[b+'r'][i:i+n]+=s*rev
def band(x,lo,hi):
    F=np.fft.rfft(x);q=np.fft.rfftfreq(len(x),1/SR);return np.fft.irfft(F/(1+(q/hi)**4)*(1-1/(1+(q/max(lo,1))**4)),len(x))
def nz(d,lo,hi):
    x=band(R.standard_normal(int(d*SR)),lo,hi);return x/np.abs(x).max()
def box(m,d=1.8):   # music box
    t=T(d);w=2*np.pi*f(m);x=np.sin(w*t)*np.exp(-t*2.6)+.35*np.sin(3.01*w*t)*np.exp(-t*7)+.14*np.sin(6.2*w*t)*np.exp(-t*18);return x*np.minimum(1,t/.002)*np.minimum(1,(d-t)*12)
def mar(m,d=.7):
    t=T(d);w=2*np.pi*f(m);return (np.sin(w*t)*np.exp(-t*7)+.25*np.sin(4*w*t)*np.exp(-t*22))*np.minimum(1,t/.003)
def pad(m,d):
    t=T(d);x=sum(np.sin(2*np.pi*f(m+q)*h*t+R.random()*6)/h**2 for q in(-.05,.05) for h in range(1,6));return x*np.minimum(1,t/.4)*np.minimum(1,(d-t)/.5)
def bass(m,d=.5):
    t=T(d);w=2*np.pi*f(m);return (np.sin(w*t)+.4*np.sin(2*w*t)+.15*np.sin(3*w*t))*np.minimum(1,t/.006)*np.exp(-t*4)*np.minimum(1,(d-t)/.05)
def kick():
    t=T(.32);return np.sin(2*np.pi*(46*t+2.6*(1-np.exp(-t*36))))*np.exp(-t*11)
def snap():
    t=T(.16);return nz(.16,1200,6500)*(np.exp(-t*42)+.6*np.exp(-np.abs(t-.012)*320))
def shk():
    t=T(.08);return nz(.08,6000,14000)*np.exp(-((t-.02)/.018)**2)
def whoosh(d=.6,lo=250,hi=3500):
    t=T(d);return nz(d,lo,hi)*np.sin(np.pi*t/d)**2.5
def thud(p=80):
    t=T(.3);return np.sin(2*np.pi*(p*t+1.5*(1-np.exp(-t*40))))*np.exp(-t*15)+.25*nz(.3,200,1500)*np.exp(-t*60)
def boing(a,b,d=.35):
    t=T(d);p=a+(b-a)*(t/d);return np.sin(2*np.pi*np.cumsum(p)/SR)*np.exp(-t*7)*np.minimum(1,t/.004)
def beep(p=1960,d=.11):
    t=T(d);return (np.sin(2*np.pi*p*t)+.2*np.sin(6*np.pi*p*t))*np.minimum(1,t/.003)*np.minimum(1,(d-t)/.01)
# F, Dm, Bb, C : chord notes and the six-note tune over each
CH={'F':(41,[53,57,60,65],[77,81,84,81,79,77]),'D':(38,[50,57,62,65],[77,81,84,86,84,81]),'B':(34,[50,53,58,65],[74,77,82,81,79,77]),'C':(36,[52,55,60,64],[76,79,84,82,79,76])}
TT=[3.2,9.6,16,22.4,28.8,35.2];BLOW=40.8;EMB=43.2;SNAP=48
box_=lambda m,t,g=.2,p=0:put(box(m),t,g,p,.5,'mu')
box_(77,.55,.2);box_(77,1.6,.13);box_(81,2.4,.16)
for y in range(6):
    for b,c in enumerate('FDBC'):
        t0=TT[y]+b*B
        if t0>=BLOW-.1: continue
        lo,ch,tune=CH[c];n=y+1;dim=y==5 and b>=2
        for i in range(n): box_(tune[i],t0+i*E,.19 if i==0 else .15,(-.4+i*.16))
        for m in ch: put(pad(m,B+.3),t0,.012+.0045*y,0,.5,'mu')
        if y>=1:
            put(bass(lo),t0,.24,0,.05,'mu')
            if not dim: put(bass(lo+12 if y<3 else lo+7),t0+3*E,.17,0,.05,'mu')
        if y>=2 and not dim:
            for i in range(6): put(shk(),t0+i*E,.075 if i%3 else .12,.3,.1,'mu')
        if y>=3 and not dim:
            put(kick(),t0,.42,0,.03,'mu');put(snap(),t0+3*E,.16,.05,.2,'mu')
            if y>=4: put(kick(),t0+5*E,.22,0,.03,'mu')
        if y>=4 and not dim:
            for i in range(6): put(mar(ch[[0,2,1,3,2,1][i]]+12),t0+i*E,.12,-.35,.25,'mu')
# landings: one plink a ray, plus a soft thump
for k,t in enumerate(TT):
    put(whoosh(.55),t-.55,.13,-.2);put(thud(),t,.3)
    for j in range(k+1): put(boing(260+j*60,520+j*70,.2),t-.5+j*.03,.05,(-.3+j*.12))
for t in(.55,1.6,2.4): put(thud(110),t,.2)
# 1 night
put(nz(6,120,500)*np.sin(np.pi*T(6)/6)**.4,3.4,.012);put(nz(.05,1500,6000)*np.exp(-T(.05)*120),4.8,.35);put(boing(90,95,.4),4.8,.05)
for i in range(2):put(nz(1.3,300,1100)*np.sin(np.pi*T(1.3)/1.3)**3,5.6+i*1.9,.03,.3)
# 2 shop, boots, rain
amb=nz(3.6,150,900)*np.sin(np.pi*T(3.6)/3.6)**.5
put(amb,9.4,.03);put(amb,15.7,.03);put(amb,22.2,.03)
for i in range(5): put(thud(130),9.6+.9+(i+1)*E,.13,(-.2 if i%2 else .2))
rain=nz(2.75,1500,9000)*np.minimum(1,T(2.75)/.4)*np.minimum(1,(2.75-T(2.75))/.6);put(rain,12.3,.055)
for i in range(3):
    t=9.6+3.2+(i+1)*E;put(thud(120),t,.18);put(nz(.18,500,3000)*np.exp(-T(.18)*24),t,.12,.1)
put(boing(220,700,.4),13.85,.13);put(whoosh(.5,300,2500),13.85,.08)
t=T(1.1);put(nz(1.1,300,6500)*(np.exp(-t*5)*np.minimum(1,t/.006)),14.4,.5);put(thud(65),14.4,.5)
for i in range(16): put(boing(700+R.random()*900,1300+R.random()*900,.06),14.5+R.random()*.8,.035,R.random()*1.4-.7,.4)
for q in(0,.09): put(np.sign(np.sin(2*np.pi*82*T(.12)))*np.sin(2*np.pi*410*T(.12))*np.exp(-T(.12)*14),14.46+q,.07,-.5)
# 3 cart, bell, trike
t=T(2.3);put(nz(2.3,400,4200)*np.sin(np.pi*t/2.3)**.7*(.6+.4*np.sin(2*np.pi*13*t)),16.1,.075)
for i in range(6): put(thud(170+i*25),16.72+i*.2667,.17,.2);put(nz(.08,2500,8000)*np.exp(-T(.08)*50),16.72+i*.2667,.1,.2)
for i in range(3): put(thud(150),18.9+i*.04,.2,.1)
put(thud(75),19.47,.42);put(nz(.2,2000,7000)*np.exp(-T(.2)*26),19.47,.12)
def bell():
    t=T(1);return sum(np.sin(2*np.pi*p*t)*g for p,g in((2093,1),(4210,.5),(5680,.3)))*np.exp(-t*5)
for q in(19.95,20.17,21.0): put(bell(),q,.075,.2,.4)
t=T(1.6);put(nz(1.6,300,1800)*np.sin(np.pi*t/1.6),19.8,.06)
# 4 scanner, printer, blanket, switch
for x in[TT[3]+(.9+i*1.25+.35)/3.35 for i in range(3)]+[TT[3]+(5.15+i*1.05)/3.35 for i in range(4)]: put(beep(),x,.085,.1,.15)
t=T(1.9);put(nz(1.9,1800,6000)*(.5+.5*np.sign(np.sin(2*np.pi*22*t)))*np.minimum(1,(1.9-t)/.1),23.1,.03,-.4)
for i in range(4): put(mar(65+[0,4,7,12][i],.5),25.62+i*.03,.16,(-.2+i*.15))
t=T(.9);put(nz(.9,120,1400)*np.sin(np.pi*np.minimum(1,t/.9))**2,25.95,.22);put(thud(60),26.7,.26)
put(nz(.05,1500,6000)*np.exp(-T(.05)*120),26.72,.35)
for i in range(6): put(box(89+[0,2,4,7,9,12][i],1),26.75+i*.06,.05,(-.5+i*.2),.6)
# 5 drone, knock, pencils
t=T(3.1);v=np.minimum(1,t/.4)*np.minimum(1,(3.1-t)/.5)*(1-.35*np.sin(np.pi*t/3.1));p=np.cumsum(118+22*np.sin(np.pi*np.minimum(t/1.2,1)))/SR;put(sum(np.sin(2*np.pi*p*h*q)/h for h in range(1,8) for q in(1,1.013))*v,28.9,.022,.1);put(nz(3.1,900,5000)*v,28.9,.022)
for i in range(5): put(whoosh(.35,300,1500),28.45+i*.05,.035)
put(thud(95),29.1,.3);put(thud(70),31.18,.38);put(nz(.2,400,2500)*np.exp(-T(.2)*20),31.28,.17)
for i in range(5): put(boing(330+i*70,880+i*90,.25),31.56+i*.04,.075,(-.4+i*.2))
t=T(1.35);put(nz(1.35,2200,7500)*(.35+.65*np.abs(np.sin(2*np.pi*5.2*t))**1.5)*np.minimum(1,(1.35-t)/.1),32.6,.075);put(nz(1.35,1500,5200)*(.35+.65*np.abs(np.sin(2*np.pi*3.9*t+1))**1.5)*np.minimum(1,(1.35-t)/.1),32.6,.05,.4)
# 6 party popper, claps, flames, the blow
t=T(.5);put(nz(.5,500,8000)*np.exp(-t*13),36.8,.34);put(thud(120),36.8,.3)
for i in range(6): put(whoosh(.22,600,4000),36.2+i*.06,.075,(-.3+i*.12))
for i in range(3):
    for j in range(4): put(snap(),36.8+i*.5333+R.random()*.03,.065,R.random()*1.4-.7,.3)
t=T(.9);put(nz(.9,700,3800)*(t/.9)**2*np.minimum(1,(.9-t)/.05),39.75,.05)
t=T(.75);put(nz(.75,350,3000)*np.minimum(1,t/.06)*np.exp(-t*3.6),40.32,.32)
t=T(1.6);put(nz(1.6,3000,9000)*np.exp(-t*3),40.95,.03)
# dark, receipt, six notes in full, then the spark
for m in(41,53,60): put(pad(m,6.4),41.8,.016,0,.7,'mu')
SIX=[77,79,81,84,86,89]
for i,m in enumerate(SIX):
    q=EMB+i*.5333;box_(m,q,.23,-.4+i*.16);put(mar(m-24,.6),q,.11,0,.3,'mu')
    t=T(.36);put(nz(.36,1800,6000)*(.5+.5*np.sign(np.sin(2*np.pi*26*t)))*np.minimum(1,(.36-t)/.05),q-.05,.028,.4)
t=T(1.3);put(nz(1.3,300,7000)*(t/1.3)**3,SNAP-1.3,.2);put(np.sin(2*np.pi*np.cumsum(180+500*(t/1.3)**2)/SR)*(t/1.3)**2,SNAP-1.3,.05)
put(thud(52),SNAP,.7);put(kick(),SNAP,.6);t=T(1.6);put(nz(1.6,3500,12000)*np.exp(-t*3.2),SNAP,.11,0,.5)
for m in(29,41,53,57,60,65,69,72): put(pad(m,5.6)*np.exp(-T(5.6)*.25),SNAP,.03,0,.6,'mu')
for i,m in enumerate(SIX): box_(m,SNAP+i*.012,.12,-.5+i*.2)
for i,m in enumerate(SIX): box_(m,SNAP+1.6+i*E/1.0,.2,-.4+i*.16);put(mar(m-12,.7),SNAP+1.6+i*E,.09,0,.3,'mu')
for m in(65,69,72,77,89): box_(m,SNAP+3.2,.13)
def verb(x,d=1.9):
    n=int(d*SR);t=np.arange(n)/SR;o=np.zeros_like(x);L=len(x)+n
    for c in(0,1):
        h=band(R.standard_normal(n),200,6500)*np.exp(-t*3.2);h/=np.sqrt((h**2).sum());o[:,c]=np.fft.irfft(np.fft.rfft(x[:,c],L)*np.fft.rfft(h,L),L)[:len(x)]
    return o
y=(bus['mu']+verb(bus['mur'])*.7)*.9+bus['fx']*.9+verb(bus['fxr'])*.6;y=y[:N];y[-int(.8*SR):]*=np.linspace(1,0,int(.8*SR))[:,None]**1.5;y=np.tanh(y*1.1);y*=.9/np.abs(y).max()
w=wave.open(__file__.rsplit('/',1)[0]+'/out/audio.wav','wb') if '/' in __file__ else wave.open('out/audio.wav','wb');w.setnchannels(2);w.setsampwidth(2);w.setframerate(SR);w.writeframes((y*32767).astype(np.int16).tobytes());w.close();print('ok',y.shape)
