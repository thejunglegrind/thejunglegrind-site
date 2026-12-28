import sys,subprocess,os
from PIL import Image,ImageDraw
def sheet(items,out,h=360,W=2300):
    ims=[]
    for n,i in items:
        i=i.convert('RGB'); i=i.resize((max(1,int(i.width*h/i.height)),h)); ImageDraw.Draw(i).text((5,5),n,fill='yellow',stroke_width=2,stroke_fill='black',font_size=18); ims.append(i)
    x=y=0; pos=[]
    for i in ims:
        if x+i.width>W: x=0;y+=h
        pos.append((x,y)); x+=i.width
    S=Image.new('RGB',(W,y+h)); [S.paste(i,p) for i,p in zip(ims,pos)]; S.save(out,quality=82)
def fr(v,t):
    subprocess.run(['ffmpeg','-v','error','-y','-ss',str(t),'-i',v,'-frames:v','1','/tmp/f.png']); return Image.open('/tmp/f.png').copy()
def dur(v): return float(subprocess.run(['ffprobe','-v','error','-show_entries','format=duration','-of','csv=p=0',v],capture_output=True,text=True).stdout or 0)
