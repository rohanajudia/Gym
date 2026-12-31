"""Joins the front and back pictures into the two small files the app shows: neutral, and with every muscle lit."""
import sys; from PIL import Image
WORK,APP=sys.argv[1],sys.argv[2]
for name,suffix in (('plain',''),('lit','-lit')):
    out=Image.new('RGBA',(720,900))
    for i,side in enumerate(('front','back')): out.paste(Image.open(f'{WORK}/{side}{suffix}.png').convert('RGBa').resize((360,900),Image.LANCZOS).convert('RGBA'),(i*360,0))
    out.save(f'{APP}/{name}.webp',quality=62,alpha_quality=80,method=6)
