from PIL import Image, ImageDraw
S=2048;im=Image.new('RGB',(S,S),'#0b6b4a');d=ImageDraw.Draw(im);u=S/100
P=lambda *a:[(x*u,y*u) for x,y in a]
d.polygon(P((43,18),(57,18),(92,100),(8,100)),fill='#3b4043')
for a,b,w in((22,29,.7),(35,46,1.2),(54,70,1.9),(80,100,2.8)):d.polygon(P((50-w*.8,a),(50+w*.8,a),(50+w,b),(50-w,b)),fill='#fbf8ee')
d.polygon(P((36,46),(64,46),(69,58),(31,58)),fill='#27343e');d.polygon(P((37,43),(63,43),(65,47.5),(35,47.5)),fill='#ffc928')
d.rounded_rectangle([27*u,57*u,73*u,74*u],3*u,fill='#ffc928')
for x in(29,60):d.rectangle([x*u,61*u,(x+11)*u,66*u],fill='#d9372b');d.rounded_rectangle([x*u,72*u,(x+11)*u,79*u],1.5*u,fill='#17191b')
d.rectangle([43*u,63*u,57*u,68*u],fill='#fbf8ee')
for n in(180,192,512):im.resize((n,n),Image.LANCZOS).save(f'game/icon-{n}.png')
