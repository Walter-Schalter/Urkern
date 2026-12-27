# Übersichtsbild aus mehreren Bildern: sheet.py ziel spalten breite bilder…
import sys; from PIL import Image
out,cols,w=sys.argv[1],int(sys.argv[2]),int(sys.argv[3]); ims=[Image.open(f).convert('RGB') for f in sys.argv[4:]]
ims=[i.resize((w,int(i.height*w/i.width))) for i in ims]; h=max(i.height for i in ims); rows=-(-len(ims)//cols)
s=Image.new('RGB',(cols*w,rows*h))
for n,i in enumerate(ims): s.paste(i,((n%cols)*w,(n//cols)*h))
s.save(out)
