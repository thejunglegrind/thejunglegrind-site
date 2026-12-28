from collage import *
import lib
def png64(p,q=90):
    return 'data:image/'+('png' if p.endswith('png') else 'jpeg')+';base64,'+base64.b64encode(open(p,'rb').read()).decode()
# fixes to figures
R=Image.open('mt/trio.png'); a=np.array(R.getchannel('A'))
cv2.fillPoly(a,[np.array([(0,0),(285,0),(285,330),(340,358),(352,372),(362,410),(395,465),(440,530),(452,536),(470,548),(490,580),(500,700),(440,760),(440,1350),(0,1350)],np.int32)],0); cv2.fillPoly(a,[np.array([(424,405),(485,385),(490,440),(442,452),(428,430)],np.int32)],0); cv2.fillPoly(a,[np.array([(395,320),(430,330),(440,430),(424,405),(408,365)],np.int32)],0)
a=smooth(a,1.8,.9); x0=270; paper(grade(R,1.05,1.1,lift=.06,gam=.85).crop((x0,180,1080,1350)),a[180:,x0:],'duo',6)
Z=Image.open('mt/zipb.png'); W0,H0=Z.size; a=np.array(Z.getchannel('A')); a[a>90]=255; a=smooth(a,2.4,1.1)
cut=np.zeros_like(a); u=lambda x,y:(int(x*W0),int(y*H0)); cv2.fillPoly(cut,[np.array([u(-.1,-.1),u(1.1,-.1),u(1.1,.70),u(.985,.72),u(.975,.80),u(.93,.90),u(.84,.965),u(.66,.995),u(.40,.99),u(.22,.95),u(.10,.88),u(.045,.79),u(.02,.70),u(-.1,.68)],np.int32)],255); a=np.minimum(a,cut)
paper(grade(Z,1.04,1.06),a,'zip',13)
P=Image.open('pc/splash.png'); a=np.array(P); a=a[:367]; Image.fromarray(a).save('pc/splash.png')
# ---------- land pieces, photo with a card rim
sk_blue=lambda x:(x[...,2]>x[...,1]+4)&(x.sum(2)>330)|(x.sum(2)>640)
def land(name,im,skyf,tone=None,k=0.,border=6,scale=None,sides=False,**g):
    a=fillbelow(nosky(im,skyf))
    if sides: hh,ww=a.shape; r=np.random.default_rng(len(name)+ww); L=[(int(ww*r.uniform(.012,.05)*(1 if v<.75 else .3)),int(hh*v)) for v in np.linspace(0,1,8)]; Q=[(ww-int(ww*r.uniform(.012,.05)*(1 if v<.75 else .3)),int(hh*v)) for v in np.linspace(1,0,8)]; a=np.minimum(a,poly((ww,hh),L+Q))
    im=grade(im,tone=tone,k=k,**g); o=paper(im,a,name,border,flat_bottom=True,pad=0)
    if scale: o=o.resize((round(o.width*scale),round(o.height*scale)),Image.LANCZOS); o.save(f'pc/{name}.png')
    return o
c=src('isl2'); land('mts',c.crop((0,300,1920,640)),lambda x:x.sum(2)>415,'#c65a6a',.62,con=1.25)
c=src('isl2'); land('mts2',c.crop((0,300,1920,640)),lambda x:x.sum(2)>415,'#2c8f98',.45,con=1.3)
c=src('house3.5'); land('hs1',c.crop((0,380,1080,1230)),sk_blue,'#7a5a4a',.12,scale=.62,sat=1.15)
c=fr(S+'scuts/s026.mp4',4.3).convert('RGB'); land('hs2',c.crop((0,520,1080,1230)),sk_blue,'#7a5a4a',.10,scale=.72,sat=1.15,sides=True)
c=src('palm'); land('plm',c.crop((0,150,700,1050)),sk_blue,'#7a5a4a',.10,scale=.6,sat=1.15,sides=True)
c=src('sand'); w,h=c.size; land('sand',c.crop((0,int(h*.262),w,int(h*.408))),lambda x:(x.sum(2)>430)&(x[...,2]>x[...,0]-18),'#d99a4a',.10,scale=1.12,sat=1.25,con=1.12,sides=True)
c=src('bank'); land('bnk',c.crop((0,540,1080,935)),lambda x:x.sum(2)>470,'#1c7f6a',.15,scale=1.0,sat=1.3,con=1.2)
c=src('lk'); land('hill',c.crop((0,250,1920,690)),lambda x:(x[...,2]>x[...,1]+6)&(x.sum(2)>400)|(x.sum(2)>560),'#3f8f4a',.28,con=1.2,sat=1.3,lift=.05)
c=src('fly'); land('trees',c.crop((0,180,1920,600)),lambda x:x.sum(2)>440,'#2f7a45',.40,con=1.25,sat=1.2,lift=.04)
c=src('sun1'); w,h=c.size; land('dusk',c.crop((0,int(h*.15),w,int(h*.275))),lambda x:x.sum(2)>330,'#5a1f4a',.45,scale=1.7,con=1.15,lift=.02)
# waterfall with its rock
wf=Image.open('/home/claude/site/assets/img/z/waterfall-1080.webp').convert('RGB') if os.path.exists('/home/claude/site/assets/img/z/waterfall-1080.webp') else Image.open('/home/claude/site/assets/img/z/waterfall-720.webp').convert('RGB')
w,h=wf.size; pw=poly((w,h),[(int(x*w),int(y*h)) for x,y in ((.02,.42),(.08,.33),(.2,.30),(.3,.24),(.42,.21),(.52,.235),(.6,.20),(.7,.27),(.74,.4),(.72,.5),(.66,.585),(.5,.62),(.3,.63),(.12,.60),(.03,.53))]); paper(grade(wf,1.1,1.15),pw,'fall',7)
# dock, straight from the dive clip
c=src('sun1'); w,h=c.size; print('sun1',c.size)
for n,im in (('road',src('road').crop((0,1180,1080,1500))),('water',src('sand').crop((0,1250,1080,1900))),('green',src('isl2').crop((300,760,1500,1080))),('forest',src('fly').crop((200,300,1500,540))),('canopy',src('isl').crop((620,640,1230,1060))),('duskwater',src('sun1').crop((0,600,1080,1050))),('leaftex',src('isl2').crop((900,800,1300,1060)))):
    if n=='water': im=grade(im,1.5,1.2,'#1f9fb4',.6,lift=.12)
    if n=='duskwater': im=grade(im,1.25,1.5,'#d8502c',.55,lift=-.06)
    if n=='road': im=grade(im,1.25,1.25,'#c8452c',.18)
    if n in('green','canopy','forest','leaftex'): im=grade(im,1.4,1.35,lift=.08)
    im.save(f'pc/t-{n}.jpg',quality=92)
from cs import sheet
q=[]
for n in ('duo','zip','splash','mts','hs1','hs2','plm','sand','bnk','hill','trees','dusk','fall'):
    i=Image.open(f'pc/{n}.png'); b=Image.new('RGB',i.size,'#e08070'); b.paste(i,(0,0),i); q.append((n+str(i.size),b))
sheet(q,'k1.jpg',340)
# the dock he dives from, planks and all
c=grade(src('sun1'),1.15,1.2,'#a8503a',.18,lift=.03).crop((0,1470,1080,1920)); w,h=c.size; a=np.zeros((h,w),np.uint8); cv2.fillPoly(a,[np.array([(0,22),(885,18),(900,60),(1062,450),(0,450)],np.int32)],255)
paper(c,a,'dockraw',7,flat_bottom=True,pad=0)
i=Image.open('pc/dockraw.png'); f=i.transpose(Image.FLIP_LEFT_RIGHT); W=Image.new('RGBA',(1840,450)); W.paste(f.crop((0,0,900,450)),(20,0)); W.paste(i.crop((180,0,1080,450)),(920,0)); W.resize((1720,404),Image.LANCZOS).save('pc/t-dock.png')
