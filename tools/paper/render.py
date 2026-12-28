import sys,glob,os,re
from playwright.sync_api import sync_playwright
os.makedirs('png',exist_ok=True); want=sys.argv[1:]
with sync_playwright() as p:
    try: b=p.chromium.launch(channel='chrome')
    except Exception: b=p.chromium.launch()
    g=b.new_page()
    for f in sorted(glob.glob('svg/*.svg')):
        k=os.path.basename(f)[:-4]
        if want and not any(k.startswith(w) for w in want): continue
        s=open(f).read(); w,h=map(int,re.search(r'width="(\d+)" height="(\d+)"',s).groups()); g.set_viewport_size({'width':w,'height':h})
        g.set_content(f'<style>body{{margin:0}}svg{{display:block}}</style>{s}'); g.screenshot(path=f'png/{k}.png',omit_background=True)
