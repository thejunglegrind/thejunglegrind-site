import random, math
W,H=1800,1000
def hx(c): return tuple(int(c[i:i+2],16) for i in (1,3,5))
def mix(a,b,t): A,B=hx(a),hx(b); return '#%02x%02x%02x'%tuple(round(x+(y-x)*t) for x,y in zip(A,B))
def lt(c,t=.18): return mix(c,'#fff3dc',t)
def dk(c,t=.22): return mix(c,'#12060a',t)
DEFS='''<defs>
<filter id="rough" x="-5%" y="-5%" width="110%" height="110%"><feTurbulence type="fractalNoise" baseFrequency=".035" numOctaves="2" seed="4" result="n"/><feDisplacementMap in="SourceGraphic" in2="n" scale="5"/></filter>
<filter id="sh" x="-10%" y="-10%" width="120%" height="125%"><feDropShadow dx="0" dy="3" stdDeviation="2.5" flood-color="#0a0206" flood-opacity=".42" result="a"/><feDropShadow in="a" dx="0" dy="12" stdDeviation="14" flood-color="#0a0206" flood-opacity=".34"/></filter>
<filter id="shs" filterUnits="userSpaceOnUse" x="-900" y="-900" width="3600" height="2400"><feDropShadow dx="1" dy="3" stdDeviation="2" flood-color="#0a0206" flood-opacity=".45"/></filter>
<filter id="grain" filterUnits="userSpaceOnUse" x="0" y="0" width="1800" height="1000"><feTurbulence type="fractalNoise" baseFrequency=".55 .62" numOctaves="4" seed="9" result="t"/><feDiffuseLighting in="t" surfaceScale="1.15" diffuseConstant="1.02" lighting-color="#fff" result="l"><feDistantLight azimuth="235" elevation="62"/></feDiffuseLighting><feComposite in="l" in2="SourceGraphic" operator="in" result="m"/><feBlend in="SourceGraphic" in2="m" mode="multiply" result="b"/><feComponentTransfer in="b"><feFuncR type="linear" slope="1.1"/><feFuncG type="linear" slope="1.1"/><feFuncB type="linear" slope="1.1"/></feComponentTransfer></filter>
@@</defs>'''
def sheet(d,c,f='sh',edge=.32,off=4):
    "one cut sheet: pale paper core along the cut, then the face, then its shadow"
    return f'<g filter="url(#{f})"><g filter="url(#rough)"><path d="{d}" fill="{lt(c,edge)}"/><path d="{d}" fill="{c}" transform="translate(0,{off})"/></g></g>'
def ridge(seed,y,amp,step=150,rough=.5,w=W):
    r=random.Random(seed); pts=[(-60,y+r.uniform(-amp,amp))]; x=-60; up=True
    while x<w+60:
        x+=step*r.uniform(.6,1.4); pts.append((x,y+(-amp if up else amp)*r.uniform(rough,1))); up=not up
    return pts
def poly(pts,b=H+40): return 'M'+' L'.join(f'{x:.0f} {y:.0f}' for x,y in pts)+f' L{pts[-1][0]:.0f} {b} L{pts[0][0]:.0f} {b} Z'
def folded(seed,y,amp,c,step=220):
    "paper mountains, each peak folded: lit side and shaded side"
    p=ridge(seed,y,amp,step); s=sheet(poly(p),c); r=random.Random(seed+1); o=''
    for i in range(1,len(p)-1):
        if p[i][1]<p[i-1][1] and p[i][1]<p[i+1][1]:
            x,yy=p[i]; nx,ny=p[i+1]; dep=(ny-yy)*1.9+60
            o+=f'<path d="M{x:.0f} {yy+5:.0f} L{nx:.0f} {ny+5:.0f} L{nx+20:.0f} {ny+dep:.0f} L{x+r.uniform(10,50):.0f} {yy+dep*.95:.0f} L{x-r.uniform(5,25):.0f} {yy+dep*.45:.0f} Z" fill="{dk(c,.2)}" opacity=".62"/>'
    return s+f'<g filter="url(#rough)">{o}</g>'
def canopy(seed,yf,rmin,rmax,c,w=W,b=H+40,**k):
    r=random.Random(seed); x=-80; d=f'M-80 {b} L-80 {yf(-80):.0f}'
    while x<w+80:
        q=r.uniform(rmin,rmax); nx=x+q*1.5; d+=f' A{q:.0f} {q*r.uniform(.8,1.15):.0f} 0 0 1 {nx:.0f} {yf(nx)+r.uniform(-q*.35,q*.35):.0f}'; x=nx
    return sheet(d+f' L{x:.0f} {b} Z',c,**k)
def leaf(x,y,L,w,a,c,cut=True,seed=0):
    "banana leaf, folded on its midrib: one half light, one half dark"
    r=random.Random(seed+int(x+y)); up=f'M0 0 C{L*.25:.0f} {-w:.0f} {L*.7:.0f} {-w*.95:.0f} {L:.0f} 0'; dn=f'M0 0 C{L*.25:.0f} {w:.0f} {L*.7:.0f} {w*.95:.0f} {L:.0f} 0'
    s=''
    if cut:
        for i in range(3):
            t=r.uniform(.3,.85); s+=f'<path d="M{L*t:.0f} {-w*.1:.0f} L{L*(t+.13):.0f} {-w*1.05:.0f} L{L*(t+.17):.0f} {-w*1.05:.0f} Z" fill="#000"/><path d="M{L*(t-.1):.0f} {w*.1:.0f} L{L*(t+.05):.0f} {w*1.05:.0f} L{L*(t+.09):.0f} {w*1.05:.0f} Z" fill="#000"/>'
    i=f'l{int(x)}_{int(y)}_{int(a)}_{int(L)}'
    return f'<g transform="translate({x},{y}) rotate({a})" filter="url(#shs)"><mask id="{i}"><rect x="-20" y="{-w*2}" width="{L*1.2}" height="{w*4}" fill="#fff"/>{s}</mask><g mask="url(#{i})"><path d="{up}Z" fill="{lt(c,.14)}"/><path d="{dn}Z" fill="{dk(c,.16)}"/><path d="M0 0L{L} 0" stroke="{lt(c,.42)}" stroke-width="{max(2,w*.05):.1f}"/></g></g>'
def palm(x,y,h,c,t='#5a2b22',lean=30,s=1,seed=1):
    r=random.Random(seed); tx,ty=x+lean,y-h
    o=f'<g filter="url(#shs)"><path d="M{x-11*s} {y} Q{x+lean*.1} {y-h*.55} {tx-6*s} {ty} L{tx+6*s} {ty} Q{x+lean*.25+12*s} {y-h*.5} {x+13*s} {y} Z" fill="{t}"/></g>'
    for a in (200,168,232,-52,-12,18,-85,262,145): o+=frond(tx,ty,(135+r.uniform(-20,25))*s,a+r.uniform(-8,8),c if r.random()>.4 else dk(c,.18))
    return o+f'<circle cx="{tx-6*s}" cy="{ty+8*s}" r="{9*s}" fill="{dk(t,.2)}"/><circle cx="{tx+9*s}" cy="{ty+10*s}" r="{9*s}" fill="{t}"/>'
def frond(x,y,L,a,c):
    f=-1 if 90<a%360<270 else 1; n=9; top=[];bot=[]
    for i in range(n+1):
        t=i/n; px=L*t; py=L*.34*t*t-L*.16*math.sin(t*3.1); wd=L*.17*math.sin(min(1,t*1.15+.12)*3.0)+1
        top.append((px,py-wd*.55)); bot.append((px-L*.03,py+wd)); 
        if i<n: bot.append((px+L*.075,py+wd*.35))
    d='M'+' L'.join(f'{p:.1f} {q:.1f}' for p,q in top+bot[::-1])+' Z'
    rot=a if f==1 else a-180
    return f'<g transform="translate({x},{y}) rotate({rot*.55 if f==1 else rot*.55}) scale({f},1)" filter="url(#shs)"><path d="{d}" fill="{c}"/><path d="M0 0 '+' '.join(f'L{L*i/n:.1f} {L*.34*(i/n)**2-L*.16*math.sin(i/n*3.1):.1f}' for i in range(1,n-1))+f'" fill="none" stroke="{lt(c,.35)}" stroke-width="2"/></g>'
def grass(seed,y,c,n=60,h=70,w=W):
    r=random.Random(seed); d=''
    for i in range(n):
        x=r.uniform(-20,w+20); k=r.uniform(.5,1)*h; b=r.uniform(-.5,.5)*h; d+=f'M{x-7:.0f} {y+30} Q{x+b*.2:.0f} {y-k*.5:.0f} {x+b:.0f} {y-k:.0f} Q{x+b*.4+8:.0f} {y-k*.4:.0f} {x+8:.0f} {y+30} Z '
    return f'<g filter="url(#shs)"><path d="{d}" fill="{c}"/></g>'
def wave(y,a,L,ph=0,w=W,b=H+40):
    d=f'M-60 {b} L-60 {y}'; x=-60-ph
    d=f'M{x} {b} L{x} {y}'
    while x<w+60: d+=f' q{L/4:.0f} {-a} {L/2:.0f} 0 q{L/4:.0f} {a} {L/2:.0f} 0'; x+=L
    return d+f' L{x} {b} Z'
def glints(seed,x,y0,y1,c,n=16,w0=60,w1=420):
    r=random.Random(seed); s=''
    for i in range(n):
        t=i/n; y=y0+(y1-y0)*t; l=(w0+(w1-w0)*t)*r.uniform(.45,1); cx=x+r.uniform(-.35,.35)*l; h=4+8*t
        s+=f'<path d="M{cx-l/2:.0f} {y:.0f} Q{cx:.0f} {y-h:.0f} {cx+l/2:.0f} {y:.0f} Q{cx:.0f} {y+h:.0f} {cx-l/2:.0f} {y:.0f}Z" fill="{c}"/>'
    return f'<g filter="url(#shs)">{s}</g>'
def cloud(x,y,s,c):
    d=f'M{x} {y} a{40*s} {40*s} 0 0 1 {55*s} {-34*s} a{58*s} {58*s} 0 0 1 {104*s} {-8*s} a{44*s} {44*s} 0 0 1 {70*s} {42*s} Z'
    return sheet(d,c,'sh',.4,3)
def sun(x,y,r,cs):
    return ''.join(f'<g filter="url(#sh)"><circle cx="{x}" cy="{y}" r="{r*(1-i*.17):.0f}" fill="{c}"/></g>' for i,c in enumerate(cs))
def svg(body,w=W,h=H,defs=''): return f'<svg xmlns="http://www.w3.org/2000/svg" width="{w}" height="{h}" viewBox="0 0 {w} {h}">{DEFS.replace("@@",defs)}<g filter="url(#grain)">{body}</g></svg>'
def sky(stops): return '<linearGradient id="sky" x1="0" y1="0" x2="0" y2="1">'+''.join(f'<stop offset="{o}" stop-color="{c}"/>' for o,c in stops)+'</linearGradient>','<rect width="1800" height="1000" fill="url(#sky)"/>'
# puppets
def limb(pts,w,c): 
    d='M'+' L'.join(f'{x} {y}' for x,y in pts); return f'<g filter="url(#shs)"><path d="{d}" fill="none" stroke="{lt(c,.22)}" stroke-width="{w}" stroke-linecap="round" stroke-linejoin="round"/><path d="{d}" fill="none" stroke="{c}" stroke-width="{w-1.5}" stroke-linecap="round" stroke-linejoin="round" transform="translate(0,2)"/></g>'
def shape(d,c,f='shs'): return f'<g filter="url(#{f})"><path d="{d}" fill="{lt(c,.3)}"/><path d="{d}" fill="{c}" transform="translate(0,2.5)"/></g>'
def dot(x,y,r,c): return f'<g filter="url(#shs)"><circle cx="{x}" cy="{y}" r="{r}" fill="{c}"/></g>'
