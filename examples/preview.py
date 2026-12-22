"""Create README visual using the actual negative report's embedded stills."""
import re,base64,io,json
from pathlib import Path
from PIL import Image,ImageDraw,ImageFont
here=Path(__file__).resolve().parent
p=(here/'negative-report/report.html').read_text()
r=json.loads((here/'negative-report/report.json').read_text())
assert r['frame_count']==72 and r['unauthorized']==[[60,65]] and r['changed_allowed']==[[24,48]]
imgs=re.findall(r'data:image/png;base64,([^"]+)',p)
assert len(imgs)==6
im=Image.new('RGB',(1220,1020),'#101817')
draw=ImageDraw.Draw(im)
def ft(s,b=False):
    return ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans'+('-Bold' if b else '')+'.ttf',s)
def txt(x,y,s,size,color='#e2eee9',b=False):draw.text((x,y),s,font=ft(size,b),fill=color)
txt(40,25,'CUTRANGE PROOF / ACTUAL FRAME EVIDENCE',15,'#a8bdb5',True)
txt(40,62,'Control the change.',54,b=True);txt(40,128,'Prove what stayed.',54,b=True)
draw.rounded_rectangle((870,35,1180,176),15,fill='#263b35')
txt(890,50,'NEGATIVE DEMO',16,'#a8bdb5',True);txt(890,79,'FAIL',45,'#ff958c',True);txt(890,137,'5 unauthorized frames',16)
draw.rounded_rectangle((40,220,1180,263),5,fill='#315e51')
draw.rectangle((420,220,800,263),fill='#4c6271');draw.rectangle((420,242,800,263),fill='#a7ccd7');draw.rectangle((990,242,1069,263),fill='#ec766d')
for x,label,color in [(40,'0','#a8bdb5'),(412,'24','#a8bdb5'),(792,'48','#a8bdb5'),(971,'60–64','#ff958c'),(1158,'72','#a8bdb5')]:txt(x,273,label,14,color)
for j,label in [(0,'LOCK VIOLATION / frame 60'),(1,'ALLOWED CHANGE / frame 24')]:
    oy=315+j*330
    txt(40,oy,label,15,'#ff958c' if j==0 else '#a7ccd7',True)
    for k,cap in enumerate(['BASELINE','REVISION']):
        img=Image.open(io.BytesIO(base64.b64decode(imgs[j*2+k]))).convert('RGB')
        img.thumbnail((520,280))
        x=40+k*575
        txt(x,oy+30,cap,12,'#a8bdb5');im.paste(img,(x,oy+48))
txt(40,990,'72 frames · 24 allowed changes · 5 lock violations · synthetic source / exact decoded RGBA',14,'#a8bdb5')
im.save(here/'proof-preview.png')
