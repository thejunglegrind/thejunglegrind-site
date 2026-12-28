from lib import *
out={}
# ---------- 1 dawn, red dirt road
d,b=sky([(0,'#d9455a'),(.45,'#f0744f'),(.8,'#ffb765')])
out['road-sky']=svg(b+sun(980,560,330,['#f7935a','#fba962','#ffc06e','#ffd98c','#fff0bf'])+cloud(170,250,1.25,'#f58d66')+cloud(1370,190,1.0,'#f28163')+cloud(1150,330,.7,'#f9a06f'),defs=d)
out['road-far']=svg(folded(3,560,95,'#b5445c')+folded(8,660,70,'#8a3355',180))
yf=lambda x:640-60*math.cos((x-900)/900*3)+24*math.sin(x/130)
road='M-60 800 C400 740 800 815 1200 780 S1700 760 1860 790 L1860 1040 L-60 1040 Z'
hut='<g filter="url(#shs)"><path d="M1165 690 L1165 610 L1310 610 L1310 690 Z" fill="#7a3a2a"/><path d="M1145 618 L1190 545 L1290 545 L1332 618 Z" fill="#c8703c"/><path d="M1190 545 L1240 545 L1240 618 L1145 618Z" fill="#dd8748"/><path d="M1175 690 V750 M1235 690 V750 M1300 690 V750" stroke="#4a2020" stroke-width="9"/><rect x="1215" y="630" width="38" height="60" fill="#ffcf73"/></g>'
out['road-mid']=svg(canopy(5,yf,42,84,'#4b2a49')+palm(420,760,300,'#3f5a3c',lean=-50,s=1.15,seed=3)+palm(560,770,220,'#4d6b42',lean=40,s=.95,seed=5)+canopy(6,lambda x:yf(x)+75,30,60,'#33482f')+hut+palm(1420,780,320,'#3d5a38',lean=55,s=1.2,seed=8)+sheet(road,'#c8452c','sh',.35,5)+f'<g filter="url(#rough)"><path d="M-60 868 C400 812 800 880 1200 850 S1700 836 1860 860 L1860 884 C1650 858 1500 868 1200 874 S400 838 -60 896Z" fill="#a83524"/></g>')
def corner(seed,cs,flip=False,n=6,y=1010,x0=0,big=1):
    r=random.Random(seed); s=''
    for i in range(n):
        a=-80+i*(78/n)+r.uniform(-6,6); s+=leaf(x0-30+i*22,y-r.uniform(0,30),(330-i*18+r.uniform(-30,30))*big,(52+r.uniform(-8,10))*big,a,r.choice(cs),seed=seed+i)
    return f'<g transform="translate(1800,0) scale(-1,1)">{s}</g>' if flip else s
g=['#14452c','#1b5a37','#0f3a26','#2a6d3c']
out['road-front']=svg(grass(2,935,'#1d5434',90,85)+corner(1,g)+corner(2,g,True)+canopy(9,lambda x:962+8*math.sin(x/90),22,44,'#0b2b1e'))
# ---------- 2 noon, the river
d,b=sky([(0,'#0f6f93'),(.55,'#2aa0b4'),(1,'#9fdcc4')])
out['river-sky']=svg(b+sun(1330,520,200,['#5fbfc0','#9ad9c4','#ffe9a8','#fff6d6'])+cloud(980,240,1.5,'#4fb0b8')+cloud(1400,330,1.1,'#5fbbbd')+cloud(620,370,.9,'#58b5ba'),defs=d)
out['river-far']=svg(folded(12,560,110,'#1c7f8a',230)+folded(15,655,60,'#14686b',170))
isl='M560 730 C660 660 800 640 930 652 S1240 690 1330 732 Z'
out['river-mid']=svg(canopy(21,lambda x:640+30*math.sin(x/210)+(70 if 560<x<1330 else 0),34,66,'#0f5a4c')+canopy(22,lambda x:690+18*math.sin(x/160),24,48,'#177052')+sheet(isl,'#f0c779','sh',.4,5)+palm(800,672,235,'#1f8a55',lean=-45,s=1.05,seed=2)+palm(1010,668,190,'#2b9a5b',lean=40,s=.85,seed=9)+f'<g filter="url(#shs)"><path d="M905 655 l0 -78" stroke="#5a2b22" stroke-width="6"/><path d="M907 578 l62 20 l-62 22Z" fill="#ff5a2b"/></g>'+sheet(wave(738,12,230),'#1f93a8')+glints(4,900,765,800,'#d6f3e4',9,90,360)+sheet(wave(806,14,280,90),'#17809b'))
out['river-front']=svg(sheet(wave(0+862,16,330,40),'#106a88')+glints(6,850,892,930,'#8fd8d4',8,200,520)+sheet(wave(925,14,300,120),'#0b5270')+grass(12,985,'#0e4a40',70,150)+corner(3,['#0f5a43','#17704d','#0c4536','#2a8a57'])+corner(4,['#0f5a43','#17704d','#0c4536','#2a8a57'],True)+canopy(29,lambda x:980,18,34,'#07303a'))
# ---------- 3 afternoon, the zipline
d,b=sky([(0,'#1c6b52'),(.5,'#63a55a'),(1,'#f3d774')])
out['zip-sky']=svg(b+sun(1240,470,260,['#8fbf62','#b9d068','#e4df7c','#fff0a8'])+cloud(280,260,1.2,'#a9cf80')+cloud(1500,230,.9,'#8fc174'),defs=d)
fall='<g filter="url(#sh)"><path d="M640 520 L770 520 L800 1000 L600 1000Z" fill="#dff4ea"/></g><g filter="url(#shs)"><path d="M660 520 L690 520 L680 1000 L640 1000Z" fill="#a9dcd4"/><path d="M722 520 L742 520 L760 1000 L725 1000Z" fill="#bfe6dc"/></g>'
out['zip-far']=svg(folded(31,470,120,'#3d8a58',250)+canopy(33,lambda x:560+50*math.sin(x/260+1),40,76,'#2c7850')+fall)
out['zip-mid']=svg(canopy(41,lambda x:700+150*math.exp(-((x-700)/200)**2)-40*math.sin(x/300),48,90,'#1d6645')+canopy(43,lambda x:800+60*math.exp(-((x-820)/260)**2)-30*math.sin(x/240+2),44,82,'#174f3a')+palm(300,900,270,'#2b8a4e',lean=60,s=1.2,seed=11)+palm(1530,900,330,'#2b8a4e',lean=-60,s=1.25,seed=12))
def hang(seed,cs):
    r=random.Random(seed); return ''.join(leaf(-20+i*46,-20,(280-i*22)*1.05,50,78-i*11+r.uniform(-6,6),r.choice(cs),seed=seed+i) for i in range(6))
g3=['#0f3f2c','#185539','#0c3425','#236a41']
out['zip-front']=svg(hang(1,g3)+f'<g transform="translate(1800,0) scale(-1,1)">{hang(5,g3)}</g>'+canopy(47,lambda x:905+20*math.sin(x/200),46,84,'#103c2b')+corner(7,g3,n=5)+corner(8,g3,True,n=5)+canopy(48,lambda x:972,24,44,'#08251a'))
# ---------- 4 sunset, the lake
d,b=sky([(0,'#3b1746'),(.35,'#a12a55'),(.65,'#f0562f'),(.85,'#ffa53a')])
out['lake-sky']=svg(b+sun(900,600,360,['#e8503a','#f26f33','#fb8f35','#ffb443','#ffdc7a'])+cloud(180,300,1.4,'#8c2a58')+cloud(1330,250,1.2,'#7c2553')+cloud(1100,400,.7,'#c93d4c'),defs=d)
out['lake-far']=svg(folded(52,640,60,'#7a2350',200)+folded(55,690,36,'#55194a',150))
dock='<g filter="url(#sh)"><path d="M1190 806 L1860 790 L1860 826 L1186 830Z" fill="#7b3b2c"/><path d="M1190 806 L1860 790 L1860 799 L1190 814Z" fill="#c26a43"/><path d="M1235 828 V930 M1420 826 V950 M1640 824 V960" stroke="#3c1828" stroke-width="22"/></g>'
out['lake-mid']=svg(canopy(61,lambda x:690+16*math.sin(x/140)+40*math.exp(-((x-900)/330)**2),26,54,'#3a1440')+sheet(wave(742,8,260),'#c23c3f','sh',.4,4)+glints(9,900,755,800,'#ffd27a',10,120,420)+sheet(wave(806,11,300,70),'#8e2b50')+glints(10,900,822,870,'#ffb055',8,180,520)+dock)
out['lake-front']=svg(sheet(wave(876,14,340,30),'#5d1f4c')+glints(11,900,900,940,'#f58a4a',7,200,460)+sheet(wave(935,12,300,120),'#38143c')+grass(31,990,'#2a1030',60,160)+corner(9,['#2c1433','#3a1a3c','#211029','#46203f'])+corner(12,['#2c1433','#3a1a3c','#211029'],True,n=4,big=.7)+canopy(69,lambda x:982,18,34,'#1a0b22'))
# ---------- puppets
SK,SK2='#a9643c','#8a4c2e'
def wheel():
    s=dot(75,75,68,'#2a2226')+dot(75,75,52,'#e9d7b8')+dot(75,75,46,'#5a4a4a')
    for i in range(6):
        a=i*math.pi/6; s+=f'<path d="M{75-46*math.cos(a):.1f} {75-46*math.sin(a):.1f} L{75+46*math.cos(a):.1f} {75+46*math.sin(a):.1f}" stroke="#e9d7b8" stroke-width="4"/>'
    return svg(s+dot(75,75,13,'#ff8a00'),150,150)
out['s-wheel']=wheel()
bike=''.join([
 limb([(352,150),(392,312)],13,'#cdbfae'), limb([(120,312),(225,300)],14,'#8c8080'), limb([(205,328),(70,322)],17,'#b9aca0'),
 shape('M205 262 h78 l10 52 h-84 Z','#6b5f63'),
 shape('M62 214 C90 188 250 192 272 206 L300 262 L250 292 L190 268 L120 262 C96 250 70 238 62 214Z','#d92a34'),
 shape('M262 224 L300 262 C318 262 326 236 334 150 L366 146 C372 210 356 284 312 298 L262 292Z','#ef3b38'),
 shape('M88 180 C130 168 240 176 268 188 C276 200 262 208 246 208 L98 204 C82 200 80 186 88 180Z','#33262c'),
 shape('M330 262 C346 232 440 226 462 292 L444 296 C424 258 372 254 346 284Z','#d92a34'),
 shape('M338 118 L382 128 L392 172 L336 176Z','#ef3b38'), dot(384,152,15,'#ffe9a8'), limb([(350,124),(318,116)],9,'#33262c'), shape('M52 214 l24 -6 l4 20 l-22 6Z','#ffc23d')])
def helmet(x,y,c,r=33): return dot(x,y+6,r-8,SK)+shape(f'M{x-r} {y+6} A{r} {r} 0 0 1 {x+r} {y+2} L{x+r+10} {y+8} L{x-r+4} {y+12}Z',c)
pas=limb([(150,176),(212,222),(200,296)],27,'#2a5d8c')+limb([(200,296),(222,300)],16,'#f3e3c4')+limb([(152,170),(158,96)],46,'#fff0d0')+helmet(170,46,'#2bb8ff')+limb([(158,96),(196,138),(240,140)],17,SK2)
rid=limb([(212,176),(292,204),(282,284)],29,'#2b2a3c')+limb([(282,284),(308,290)],17,'#ffc23d')+limb([(214,170),(236,92)],50,'#ff7a1f')+helmet(258,42,'#ffc23d',35)+limb([(238,94),(276,142),(326,120)],19,SK)
out['s-bike']=svg(bike+pas+rid,480,400)
hull=shape('M14 168 C60 196 120 200 350 200 S640 194 688 160 C670 232 600 254 350 254 S40 240 14 168Z','#1f7fe0')+shape('M60 196 C160 214 540 214 646 188 C600 206 520 218 350 218 S120 214 60 196Z','#ffc23d')+shape('M282 200 C300 184 400 184 420 200 C400 210 300 210 282 200Z','#0b3f86')
pad=limb([(338,196),(410,182),(470,198)],26,'#2b2a3c')+limb([(336,190),(350,104)],50,'#ff5a2b')+shape('M318 120 L372 112 L376 176 L322 182Z','#ffc23d')+dot(362,56,27,SK)+shape('M318 48 C330 14 392 12 404 46 L424 52 L316 58Z','#f3e3c4')+limb([(352,106),(392,146),(432,128)],18,SK)+limb([(346,108),(380,128),(402,104)],18,SK2)
out['s-kayak']=svg(pad+hull,700,270)
out['s-paddle']=svg(limb([(40,60),(460,60)],9,'#f3e3c4')+shape('M8 60 C10 36 60 34 84 54 L84 66 C60 86 10 84 8 60Z','#ff8a00')+shape('M492 60 C490 36 440 34 416 54 L416 66 C440 86 490 84 492 60Z','#ff8a00'),500,120)
zp=limb([(196,34),(200,214)],8,'#f3e3c4')+shape('M150 14 h92 l-8 30 h-76Z','#33262c')+dot(172,16,13,'#ffc23d')+dot(222,16,13,'#ffc23d')
fig=limb([(136,152),(74,122),(22,84)],19,SK2)+limb([(196,226),(268,206),(338,232)],27,SK2)+limb([(196,226),(262,204)],33,'#1c4fa0')+limb([(192,224),(140,156)],52,'#ff5a2b')+limb([(198,226),(274,222),(348,190)],27,SK)+limb([(198,226),(266,222)],34,'#2263c4')+limb([(338,232),(352,222)],17,'#f3e3c4')+limb([(348,190),(362,176)],17,'#f3e3c4')
har=limb([(176,208),(214,232)],9,'#33262c')+helmet(112,96,'#ffc23d',34)+f'<path d="M116 112 q12 10 22 -2" stroke="#4a1f14" stroke-width="4" fill="none"/>'+limb([(144,156),(178,150),(199,104)],19,SK)
out['s-zip']=svg(fig+zp+har,380,290)
out['s-dive']=svg(limb([(120,96),(62,108),(10,104)],22,SK2)+limb([(120,98),(60,92),(8,84)],22,SK)+limb([(124,96),(92,98)],32,'#2bb8ff')+limb([(130,94),(196,78)],42,SK)+dot(232,70,22,SK)+shape('M212 62 C214 40 252 40 254 62 L240 56Z','#2a1a1a')+limb([(200,74),(256,50),(306,40)],16,SK)+limb([(202,84),(258,86),(308,72)],16,SK2),320,140)
out['s-stand']=svg(limb([(66,190),(60,256),(58,318)],23,SK2)+limb([(80,190),(88,256),(90,318)],23,SK)+limb([(74,172),(74,108)],50,SK)+shape('M46 166 L102 166 L110 230 L78 230 L74 208 L70 230 L38 230Z','#2bb8ff')+dot(74,58,23,SK)+shape('M52 54 C52 28 96 28 97 54 L84 46Z','#2a1a1a')+limb([(56,104),(24,60),(36,14)],16,SK2)+limb([(92,104),(126,62),(116,14)],16,SK),150,335)
out['s-sit']=svg(shape('M30 110 C24 60 50 48 66 52 C90 54 92 92 88 118Z','#ffc23d')+dot(60,30,20,SK2)+shape('M38 30 C36 4 82 2 82 30 L92 62 C86 50 80 36 74 24 L46 26 L40 58Z','#2a1a1a')+limb([(62,112),(112,116),(116,176)],20,SK2)+limb([(84,70),(100,98),(112,112)],13,SK2),140,200)
out['s-splash']=svg(shape('M20 150 C60 130 70 90 60 40 C90 80 100 100 110 20 C128 70 130 90 150 10 C160 70 170 90 196 30 C196 80 200 90 240 50 C224 100 240 134 280 150 C200 166 100 166 20 150Z','#ffe9dc')+shape('M60 152 C100 138 104 110 104 80 C124 110 130 110 150 66 C164 110 176 110 200 84 C196 116 210 140 240 152 C190 160 110 160 60 152Z','#d9577a'),300,170)
import os
os.makedirs('svg',exist_ok=True)
for k,v in out.items(): open(f'svg/{k}.svg','w').write(v)
print(len(out))
