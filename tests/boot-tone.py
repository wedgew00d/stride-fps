"""STRIDE v0.8.0 — relative display tone of three matched patches (read-only JPEG samples)."""
from PIL import Image
from pathlib import Path
from statistics import median
d=Path('media/v080')
def tone(version,view,regions):
    with Image.open(d/f'STRIDE-{version}-{view}.jpg') as pic:
        assert pic.size==(1280,720) and pic.mode=='RGB'
        values=[]
        for x0,y0,x1,y1 in regions:
            for y in range(y0,y1):
                for x in range(x0,x1):
                    r,g,b=pic.getpixel((x,y))
                    values.append(.2126*r+.7152*g+.0722*b)
        return round(median(values),1)
print("sRGB 8-bit weighted display values, median (not linear luminance).")
for version in ['v072','v080']:
    # Same camera within each pair of captures. Exclude the marks on the shin.
    toe=tone(version,'Boot',[(349,226,402,241),(876,241,919,253)])
    trouser=tone(version,'Feet',[(552,647,575,685),(702,648,729,685)])
    plate=tone(version,'Boot',[(363,482,382,505)])
    print(version,'toe',toe,'trouser',trouser,'shin inlay',plate)
    if version=='v072':before=(toe,trouser,plate)
    else:
        assert abs(toe-trouser)<abs(before[0]-before[1])
        assert max(abs(trouser-before[1]),abs(plate-before[2]))<1

