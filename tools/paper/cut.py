import os,sys,numpy as np,cv2
from PIL import Image
from cs import fr
from rembg import new_session,remove
S='/mnt/user-data/uploads/Movies/Jungle Grind Shorts (work)/'; D='/mnt/user-data/uploads/Downloads/'; T='/mnt/user-data/uploads/Movies/Zac Channel Trailer (work)/clips/'
ses=new_session('isnet-general-use'); os.makedirs('mt',exist_ok=True)
def m(name,v,t,box=None):
    i=(fr(v,t) if isinstance(v,str) else v).convert('RGB')
    if i.width>2000: i=i.resize((1440,2560),Image.LANCZOS)
    if box: i=i.crop([int(a*b) for a,b in zip(box,(i.width,i.height)*2)])
    a=remove(i,session=ses,only_mask=True); o=i.convert('RGBA'); o.putalpha(a); o.save(f'mt/{name}.png'); return name,o
def show(P,out,h=520):
    from cs import sheet
    q=[]
    for n,o in P:
        b=Image.new('RGB',o.size,(255,0,200)); b.paste(o,(0,0),o); q.append((n,b))
    sheet(q,out,h)
if __name__=='__main__':
    P=[m('bike',S+'scuts2/s012.mp4',10.3,(0,.25,1,.85)),m('bike2',S+'scuts2/s012.mp4',10.2,(0,.25,1,.85))]
    P+=[m(f'kb{t}',S+'camp/kay2.mp4',t,(0,.3,.8,1)) for t in (10.4,10.6,10.9)]
    P+=[m('zip',D+'IMG_1683.MOV',41.4),m('zipb',D+'IMG_1683.MOV',44.3),m('trio',Image.open('/home/claude/site/assets/img/z/cc-island-1080.webp') if os.path.exists('/home/claude/site/assets/img/z/cc-island-1080.webp') else Image.open('/home/claude/site/assets/img/z/cc-island-720.webp'),0)]
    show(P,'k1.jpg')
    F=[8.6,8.92,9.04,9.12,9.2,9.28,9.36,9.44,9.52,9.6,9.68,9.76,9.84,9.92]
    show([m(f'fl{k:02d}',T+'dive.mp4',t,(.15,.12,.9,.85)) for k,t in enumerate(F)],'k2.jpg',420)
