from collage import *
TS=[8.6,8.8,8.95,9.07,9.15,9.22,9.3,9.37,9.44,9.56,9.64,9.72,9.8,9.88]; fs=[]
from rembg import remove
from cut import ses
for k,t in enumerate(TS):
    i=fr(T+'dive.mp4',t).convert('RGB').crop((60,200,960,1528)); a=np.array(remove(i,session=ses,only_mask=True)); a[a>70]=255
    n,l,st,_=cv2.connectedComponentsWithStats((a>127).astype(np.uint8)); a[l!=1+np.argmax(st[1:,4])]=0
    fs.append(paper(grade(i,1.15,1.0,'#a8502c',.45,lift=-.02,gam=.85),smooth(a,1.6,.9),f'f{k}',7,pad=0))
w=380; h=561; st=Image.new('RGBA',(w*14,h)); [st.paste(f.resize((w,h),Image.LANCZOS),(w*k,0)) for k,f in enumerate(fs)]; st.save('pc/flip.png')
