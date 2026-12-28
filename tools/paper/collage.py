import numpy as np,cv2,os,base64,io
from PIL import Image
from cs import fr
from cut import m,S,D,T
os.makedirs('pc',exist_ok=True)
RNG=np.random.default_rng(3)
def smooth(a,s=2.2,eps=1.1,minarea=.01,keep=None):
    "scissor cut: soft matte to one clean outline"
    a=cv2.GaussianBlur(a.astype(np.float32),(0,0),s); b=(a>127).astype(np.uint8)
    cs,h=cv2.findContours(b,cv2.RETR_CCOMP,cv2.CHAIN_APPROX_NONE); 
    if not cs: return b*255
    big=max(cv2.contourArea(c) for c in cs); o=np.zeros((b.shape[0]*2,b.shape[1]*2),np.uint8)
    for lv,col in ((0,255),(1,0)):
        for c,hh in zip(cs,h[0]):
            if (hh[3]<0)!=(lv==0): continue
            ar=cv2.contourArea(c)
            if ar<big*minarea or (lv and ar<900): continue
            cv2.fillPoly(o,[cv2.approxPolyDP(c,eps,True)*2],col)
    return cv2.resize(o,(b.shape[1],b.shape[0]),interpolation=cv2.INTER_AREA)
def grade(rgb,con=1.08,sat=1.12,tone=None,k=0.,lift=0,gam=1.):
    x=np.asarray(rgb.convert('RGB')).astype(np.float32)/255; x=x**gam; g=x.mean(2,keepdims=True); x=g+(x-g)*sat; x=(x-.5)*con+.5+lift
    if tone: 
        c=np.array([int(tone[i:i+2],16) for i in (1,3,5)],np.float32)/255; g=np.clip(x.mean(2,keepdims=True),0,1); duo=np.where(g<.5,c*g*2,c+(1-c)*(g-.5)*1.5); x=x*(1-k)+duo*k
    return Image.fromarray((np.clip(x,0,1)*255).astype(np.uint8))
def paper(rgb,a,name,border=7,col=(255,246,226),pad=20,flat_bottom=False,q=None):
    "photo cut out with a rim of white card"
    a=np.pad(np.asarray(a),((pad,0 if flat_bottom else pad),(pad,pad))); im=np.pad(np.asarray(rgb.convert('RGB')),((pad,0 if flat_bottom else pad),(pad,pad),(0,0)),mode='edge')
    n=cv2.resize(RNG.normal(0,1,(max(2,a.shape[0]//26),max(2,a.shape[1]//26))).astype(np.float32),(a.shape[1],a.shape[0]),interpolation=cv2.INTER_CUBIC)
    if border:
        d=cv2.distanceTransform((a<128).astype(np.uint8),cv2.DIST_L2,5); rim=np.clip(border+n*1.1-d+.5,0,1)*255; rim=np.maximum(cv2.GaussianBlur(rim.astype(np.float32),(0,0),.8),a)
    else: rim=a.astype(np.float32)
    w=(a.astype(np.float32)/255)[...,None]; out=im*w+np.array(col,np.float32)*(1-w)
    o=Image.fromarray(np.dstack([np.clip(out,0,255),rim]).astype(np.uint8),'RGBA'); o.save(f'pc/{name}.png'); return o
def poly(size,pts): b=np.zeros((size[1],size[0]),np.uint8); cv2.fillPoly(b,[np.array(pts,np.int32)],255,cv2.LINE_AA); return b
def nosky(im,f): return smooth((~f(np.asarray(im.convert('RGB')).astype(int))).astype(np.uint8)*255,2,1.,.02)
src=lambda n:Image.open(f'src/{n}.png').convert('RGB')
def fillbelow(a):
    "land: from the first solid pixel down, all land"
    b=a>127; idx=np.argmax(b,0); has=b.any(0); r=np.arange(a.shape[0])[:,None]; return (((r>=idx)&has)*255).astype(np.uint8)
if __name__=='__main__':
    # --- figures
    B=Image.open('mt/bike.png'); rgb=B.convert('RGB'); a=np.array(B.getchannel('A')); W,H=B.size
    rgb=np.array(rgb); s=W/490*1.0
    plate=np.array([[402,303],[430,297],[443,341],[418,356]])*(H/520); cv2.fillPoly(rgb,[plate.astype(np.int32)],(236,232,222),cv2.LINE_AA)
    paper(grade(Image.fromarray(rgb),1.05,1.1,lift=.03),smooth(a,2,1),'bike',9)
    f1=fr(S+'camp/kay2.mp4',10.2).convert('RGB'); f2=fr(S+'camp/kay2.mp4',10.47).convert('RGB'); c=np.array(f1); c2=np.array(f2)
    mk=np.zeros(c.shape[:2],np.float32); mk[1000:,604:]=1; mk=cv2.GaussianBlur(mk,(0,0),4)[...,None]; c=(c*(1-mk)+c2*mk).astype(np.uint8)
    _,o=m('kbx',Image.fromarray(c[650:1300,150:640]),0); body=np.zeros(c.shape[:2],np.uint8); body[650:1300,150:640]=np.array(o.getchannel('A')); body[:,606:]=0; body[1140:]=0; body[990:,590:]=0
    hull=poly((1080,1920),[(0,1316),(100,1266),(200,1216),(300,1158),(345,1100),(420,1075),(590,1040),(598,1003),(622,1012),(650,1035),(690,1080),(720,1140),(738,1205),(746,1290),(745,1370),(733,1470),(0,1470)])
    a=np.maximum(smooth(body,1.6,.8),hull)[700:1440,0:800]; paper(grade(Image.fromarray(c[700:1440,0:800]),1.05,1.08),a,'kayak',8,flat_bottom=True)
    Z=Image.open('mt/zipb.png'); a=np.array(Z.getchannel('A')); a[a>90]=255; paper(grade(Z,1.04,1.06),smooth(a,2.4,1.1),'zip',13,flat_bottom=True)
    R=Image.open('mt/trio.png'); print('trio',R.size); a=np.array(R.getchannel('A')); h,w=a.shape; a[:int(h*.4),:int(w*.15)]=0; a[int(h*.30):int(h*.355),int(w*.225):int(w*.345)]=0
    paper(grade(R,1.05,1.1,lift=.05,gam=.88),smooth(a,1.8,.9),'trio',6)
    # --- flip, on one shared canvas
    TS=[8.6,8.8,8.95,9.07,9.15,9.22,9.3,9.37,9.44,9.56,9.64,9.72,9.8,9.88]; fs=[]
    for k,t in enumerate(TS):
        i=fr(T+'dive.mp4',t).convert('RGB'); i=i.crop((60,200,960,1528)); _,o=m(f'f{k}',i,0); a=np.array(o.getchannel('A')); a[a>70]=255
        n,l,st,_=cv2.connectedComponentsWithStats((a>127).astype(np.uint8)); a[l!=1+np.argmax(st[1:,4])]=0
        fs.append(paper(grade(i,1.05,1.05,lift=.05,gam=.72),smooth(a,1.6,.9),f'f{k}',7,pad=0))
    w=380; h=round(w*fs[0].height/fs[0].width); st=Image.new('RGBA',(w*len(fs),h)); [st.paste(f.resize((w,h),Image.LANCZOS),(w*k,0)) for k,f in enumerate(fs)]; st.save('pc/flip.png'); print('flip',st.size)
    # splash: difference from the same still view without anyone in it
    p=np.asarray(fr(S+'camp/dive2.mp4',7.9).convert('RGB')).astype(np.float32); q=np.asarray(fr(S+'camp/dive2.mp4',5.7).convert('RGB')).astype(np.float32)
    d=np.clip((p-q).max(2)*3.2-40,0,255); d=cv2.GaussianBlur(d,(0,0),2.2); d[:900]=0; d[1420:]=0; y0,y1=930,1400
    paper(Image.fromarray(np.clip(p*1.05+18,0,255).astype(np.uint8)).crop((0,y0,1080,y1)),smooth(d[y0:y1],2.5,1,.04),'splash',6)
