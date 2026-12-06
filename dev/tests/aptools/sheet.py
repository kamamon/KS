# usage: sheet.py out.jpg POS/motion [POS/motion ...]   （各動作10コマを 5×2 に並べ、縦に積む）
import sys
from PIL import Image,ImageDraw
out=sys.argv[1];rows=[]
for pm in sys.argv[2:]:
    ims=[Image.open(f'/tmp/allpos_x/frames/{pm}/{i:02d}.jpg').convert('RGB').crop((64,0,704,640)).resize((300,300)) for i in range(1,11)]
    c=Image.new('RGB',(1500,600),'white')
    for i,m in enumerate(ims):c.paste(m,((i%5)*300,(i//5)*300))
    ImageDraw.Draw(c).text((6,4),pm,fill=(255,255,0));rows.append(c)
S=Image.new('RGB',(1500,600*len(rows)));[S.paste(r,(0,600*i)) for i,r in enumerate(rows)];S.save(out,quality=80);print(out,S.size)
