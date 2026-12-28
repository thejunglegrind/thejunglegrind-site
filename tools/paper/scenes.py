import os,random,math
from lib import *
from land import png64
from PIL import Image
os.makedirs('pc/r',exist_ok=True); N=[0]
def IM(n,x,y,w,flip=False,rot=0,clip=None,op=1,f='sh'):
    "a photo piece laid on the table, at world size"
    i=Image.open(f'pc/{n}.png'); h=w*i.height/i.width; p=f'pc/r/{n}-{int(w)}.png'
    if not os.path.exists(p): i.resize((round(w),round(h)),Image.LANCZOS).save(p)
    t=f'translate({x},{y}) rotate({rot})'+(f' translate({w},0) scale(-1,1)' if flip else '')
    return f'<g filter="url(#{f})" opacity="{op}"><image href="{png64(p)}" width="{w}" height="{h:.0f}" transform="{t}"/></g>'
def tex(n,w,h): return f'<pattern id="{n}" patternUnits="userSpaceOnUse" width="{w}" height="{h}"><image href="{png64(f"pc/t-{n}.jpg")}" width="{w+1}" height="{h+1}" preserveAspectRatio="none"/></pattern>'
def ph(d,t,tint=None,k=.0,f='sh',off=5,rim='#fff3dc'):
    "a cut sheet printed with a photo"
    s=f'<path d="{d}" fill="{rim}"/><path d="{d}" fill="url(#{t})" transform="translate(0,{off})"/>'
    if tint: s+=f'<path d="{d}" fill="{tint}" opacity="{k}" transform="translate(0,{off})"/>'
    return f'<g filter="url(#{f})"><g filter="url(#rough)">{s}</g></g>'
def can(seed,yf,a,b,t,tint=None,k=0,**q):
    r=random.Random(seed); x=-80; d=f'M-80 1040 L-80 {yf(-80):.0f}'
    while x<1880:
        z=r.uniform(a,b); nx=x+z*1.5; d+=f' A{z:.0f} {z*r.uniform(.8,1.15):.0f} 0 0 1 {nx:.0f} {yf(nx)+r.uniform(-z*.35,z*.35):.0f}'; x=nx
    return ph(d+f' L{x:.0f} 1040 Z',t,tint,k,**q)
def lf(x,y,L,w,a,tint,k,seed=0):
    up=f'M0 0 C{L*.25:.0f} {-w:.0f} {L*.7:.0f} {-w*.95:.0f} {L:.0f} 0'; dn=f'M0 0 C{L*.25:.0f} {w:.0f} {L*.7:.0f} {w*.95:.0f} {L:.0f} 0'
    return f'<g transform="translate({x},{y}) rotate({a})" filter="url(#shs)"><path d="{up}Z M0 0 {dn[4:]}Z" fill="#fff3dc" stroke="#fff3dc" stroke-width="7" stroke-linejoin="round"/><path d="{up}Z" fill="url(#leaftex)"/><path d="{up}Z" fill="{lt(tint,.12)}" opacity="{k-.12}"/><path d="{dn}Z" fill="url(#leaftex)"/><path d="{dn}Z" fill="{dk(tint,.3)}" opacity="{k}"/><path d="M0 0L{L} 0" stroke="{lt(tint,.45)}" stroke-width="3"/></g>'
def crn(seed,tint,k,flip=False,n=5,y=1015,big=1):
    r=random.Random(seed); s=''.join(lf(-30+i*24,y-r.uniform(0,30),(320-i*20+r.uniform(-30,30))*big,(50+r.uniform(-8,10))*big,-80+i*(78/n)+r.uniform(-6,6),tint,k) for i in range(n))
    return f'<g transform="translate(1800,0) scale(-1,1)">{s}</g>' if flip else s
def hng(seed,tint,k,flip=False):
    r=random.Random(seed); s=''.join(lf(-20+i*46,-20,290-i*22,48,78-i*11+r.uniform(-6,6),tint,k) for i in range(6))
    return f'<g transform="translate(1800,0) scale(-1,1)">{s}</g>' if flip else s
TX=tex('road',1800,420)+tex('water',1800,700)+tex('green',900,240)+tex('forest',900,170)+tex('canopy',700,480)+tex('duskwater',1800,560)+tex('leaftex',300,200)
out={}
# dawn road
out['road-far']=svg(IM('mts',-60,520,1920)+IM('trees',-40,640,1200,flip=True),defs=TX)
road='M-60 800 C400 740 800 815 1200 780 S1700 760 1860 790 L1860 1040 L-60 1040 Z'
out['road-mid']=svg(IM('plm',-30,395,430)+IM('hs2',1020,470,620)+can(6,lambda x:752-26*math.cos((x-900)/900*3),24,48,'green','#3a5a2a',.18)+ph(road,'road',None,0),defs=TX)
out['road-front']=svg(grass(2,935,'#2c5a2c',90,85)+crn(1,'#1c5a33',.5)+crn(2,'#1c5a33',.5,True)+can(9,lambda x:962+8*math.sin(x/90),22,44,'green','#0b2b1e',.92,rim='#4d7a55'),defs=TX)
# noon river
out['river-far']=svg(IM('mts2',-60,490,1920),defs=TX)
isl=IM('sand',560,548,720)
out['river-mid']=svg(IM('bnk',-120,520,820)+IM('bnk',1130,540,820,flip=True)+isl+IM('duo',800,425,215,f='shs')+ph(wave(738,12,230),'water')+ph(wave(815,14,280,90),'water','#0d5f7a',.28),defs=TX)
out['river-front']=svg(ph(wave(868,16,330,40),'water','#0a4a63',.45)+ph(wave(928,14,300,120),'water','#073a50',.68)+grass(12,985,'#0e4a40',60,150)+crn(3,'#125c45',.5)+crn(4,'#125c45',.5,True)+can(29,lambda x:980,18,34,'green','#07303a',.93,rim='#3f7d86'),defs=TX)
# afternoon zipline
out['zip-far']=svg(IM('hill',-160,470,2120)+IM('fall',440,250,520),defs=TX)
out['zip-mid']=svg(IM('trees',-60,650,1920)+can(43,lambda x:845+30*math.sin(x/240+2),44,82,'canopy','#1d5a35',.25),defs=TX)
out['zip-front']=svg(hng(1,'#175236',.5)+hng(5,'#175236',.5,True)+can(47,lambda x:893+16*math.sin(x/200),40,74,'canopy','#0f3f2a',.5)+crn(7,'#175236',.5,n=5)+crn(8,'#175236',.5,True,n=5)+can(48,lambda x:975,24,44,'green','#08251a',.93,rim='#3f6e55'),defs=TX)
# sunset lake
dock='M420 1040 L540 838 L1270 838 L1395 1040 Z'
out['lake-far']=svg(IM('dusk',-20,440,1840),defs=TX)
out['lake-mid']=svg(ph(wave(728,7,260),'duskwater')+ph(wave(792,10,300,70),'duskwater','#7a2350',.3),defs=TX)
dk64=png64('pc/t-dock.png')
out['lake-front']=svg(ph(wave(862,13,340,30),'duskwater','#4a1740',.55)+f'<g filter="url(#sh)"><image href="{dk64}" x="470" y="838" width="860" height="202"/></g>'+grass(31,1000,'#2a1030',50,130)+crn(9,'#3a1a3c',.72)+crn(12,'#3a1a3c',.72,True,n=5)+can(69,lambda x:984,18,34,'green','#1a0b22',.95,rim='#6a3a5e'),defs=TX)
for k,v in out.items(): open(f'svg/{k}.svg','w').write(v)
print({k:len(v)//1024 for k,v in out.items()})
