"""Original abstract kinetic type demo; Pillow required only to generate."""
from PIL import Image,ImageDraw,ImageFont
from pathlib import Path
import subprocess,math,tempfile
here=Path(__file__).resolve().parent
fontroot=Path('/usr/share/fonts/truetype/dejavu')
try:
    def font(size,bold=False): return ImageFont.truetype(str(fontroot/('DejaVuSans-Bold.ttf' if bold else 'DejaVuSans.ttf')),size)
    font(10)
except OSError:
    def font(size,bold=False): return ImageFont.load_default(size)
def frame(i,kind):
    w,h=720,405;im=Image.new('RGB',(w,h),'#101a27');d=ImageDraw.Draw(im);t=i/24
    for x in range(0,w,36):d.line((x,0,x,h),fill='#202c38')
    for y in range(0,h,36):d.line((0,y,w,y),fill='#202c38')
    d.text((32,25),'F O R M   /   M O T I O N',font=font(12),fill='#a0c6c7')
    d.text((32,70),'Designed',font=font(45,True),fill='#e1f1ec');d.text((32,129),'to evolve.',font=font(45,True),fill='#e1f1ec')
    active=24<=i<48 and kind!='baseline';color='#efa473' if active else '#67cdb8'
    cx=500+int(16*math.sin(t*2));cy=192
    for radius in (88,70,52):
        d.ellipse((cx-radius,cy-radius,cx+radius,cy+radius),outline='#52707c',width=2)
    d.rounded_rectangle((cx-46,cy-46,cx+46,cy+46),radius=22,fill=color)
    d.line((cx-20,cy,cx+20,cy),fill='#172823',width=4);d.line((cx,cy-20,cx,cy+20),fill='#172823',width=4)
    d.rounded_rectangle((32,245,258,295),radius=7,fill=color);d.text((47,260),'Explore the form' if active else 'Discover the form',font=font(16,True),fill='#172823')
    d.text((32,360),'ORIGINAL SYNTHETIC DEMO / 024 FPS',font=font(12),fill='#a0c6c7')
    if kind=='negative' and 60<=i<65:d.rectangle((32,70,330,180),fill='#c6403f');d.text((42,100),'Wrong edit',font=font(32,True),fill='white')
    return im
def clips():
    for kind in ('baseline','positive','negative'):
        out=here/(kind+'.mkv')
        p=subprocess.Popen(['ffmpeg','-v','error','-y','-f','rawvideo','-pix_fmt','rgb24','-s','720x405','-r','24','-i','-','-an','-c:v','ffv1','-pix_fmt','bgr0',str(out)],stdin=subprocess.PIPE)
        for i in range(72):p.stdin.write(frame(i,kind).tobytes())
        p.stdin.close();assert p.wait()==0
if __name__=='__main__':clips()
