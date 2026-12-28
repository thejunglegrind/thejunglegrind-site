from PIL import Image,ImageFilter
import os,glob
D='/home/claude/thejunglegrind-site/public/img/camp/paper'; os.makedirs(D,exist_ok=True); t=0
def sv(i,k,q=70):
    global t; i.save(f'{D}/{k}.webp',quality=q,alpha_quality=85,method=6); n=os.path.getsize(f'{D}/{k}.webp'); t+=n; print(k,i.size,n//1024,end=' | ')
for f in glob.glob(D+'/s-*.webp'): os.remove(f)
for n in ('road','river','zip','lake'):
    for l in ('far','mid','front'): sv(Image.open(f'png/{n}-{l}.png').convert('RGBA'),f'{n}-{l}',66)
def shadow(i,b=9,dy=9,o=.42,pad=24):
    W=Image.new('RGBA',(i.width+2*pad,i.height+2*pad)); a=Image.new('L',W.size); a.paste(i.getchannel('A'),(pad,pad+dy)); a=a.filter(ImageFilter.GaussianBlur(b)).point(lambda v:int(v*o)); s=Image.new('RGBA',W.size,(12,2,8,0)); s.putalpha(a); W=Image.alpha_composite(W,s); T=Image.new('RGBA',W.size); T.paste(i,(pad,pad),i); return Image.alpha_composite(W,T)
for n,w in (('bike',860),('kayak',820),('zip',760),('splash',760)):
    i=Image.open(f'pc/{n}.png').convert('RGBA'); i=i.crop(i.getbbox()); i=i.crop((0,int(i.height*.165) if n=='zip' else 0,i.width,i.height)); i=i.resize((w,round(w*i.height/i.width)),Image.LANCZOS); sv(shadow(i) if n!='splash' else i,'s-'+n,76)
sv(Image.open('pc/flip.png'),'s-flip',74); print('\nKB',t//1024)
