import sys
from PIL import Image
files=sys.argv[2:]; out=sys.argv[1]
w,h=360,640
im=Image.new('RGB',(w*min(4,len(files)),h*((len(files)+3)//4)))
for i,f in enumerate(files):
    im.paste(Image.open(f).resize((w,h)),((i%4)*w,(i//4)*h))
im.save(out,quality=88)
