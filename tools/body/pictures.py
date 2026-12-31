"""Cuts the pictures down to the small files that the app and the landing page show."""
import sys; from PIL import Image, ImageChops
WORK,APP,PAGE=sys.argv[1:4]
load=lambda name: Image.open(f'{WORK}/{name}.png').convert('RGBa')
def save(im,file,quality,alpha=80): im.convert('RGBA').save(file,quality=quality,alpha_quality=alpha,method=6)
# Front and back in one picture: neutral, and with every muscle lit.
for name,suffix in (('plain',''),('lit','-lit')):
    out=Image.new('RGBA',(720,900))
    for i,side in enumerate(('front','back')): out.paste(load(side+suffix).resize((360,900),Image.LANCZOS).convert('RGBA'),(i*360,0))
    save(out,f'{APP}/{name}.webp',62)
save(load('aside').resize((240,600),Image.LANCZOS),f'{APP}/aside.webp',70)
# The card on the Today screen, from the head to the waist.
save(load('card').crop((60,67,1140,1507)).resize((216,288),Image.LANCZOS),f'{APP}/thumb.webp',78)
# The landing page: both figures from the head to the waist, fading out below.
W,H,S=1200,784,.6
def cut(name): im=load(name); l,t,r,_=im.getbbox(); im=im.crop((l,t,r,t+round(H/S))); return im.resize((round(im.width*S),H),Image.LANCZOS).convert('RGBA')
one,two=cut('one'),cut('two'); pair=Image.new('RGBA',(W,H)); pair.alpha_composite(two,(W-two.width,0)); pair.alpha_composite(one)
fade=Image.new('L',(1,H)); fade.putdata([round(255*min(1,max(0,(H-y)/(H*.26)))**1.4) for y in range(H)])
*rgb,a=pair.split(); save(Image.merge('RGBA',(*rgb,ImageChops.multiply(a,fade.resize((W,H))))),f'{PAGE}/body.webp',72,85)
