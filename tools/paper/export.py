from PIL import Image
import os,glob
D='../../public/img/camp/paper'; os.makedirs(D,exist_ok=True); t=0
for f in glob.glob('png/*.png'):
    k=os.path.basename(f)[:-4]; i=Image.open(f).convert('RGBA'); 
    if k.endswith('-sky'): i.convert('RGB').resize((1200,667),Image.LANCZOS).save(f'{D}/{k}.webp',quality=72,method=6)
    else: i.save(f'{D}/{k}.webp',quality=74,alpha_quality=82,method=6)
    n=os.path.getsize(f'{D}/{k}.webp'); t+=n; print(k,n//1024,end=' | ')
print('\ntotal KB',t//1024)
