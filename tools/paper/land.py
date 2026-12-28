import base64
def png64(p):
    return 'data:image/'+('png' if p.endswith('png') else 'jpeg')+';base64,'+base64.b64encode(open(p,'rb').read()).decode()
