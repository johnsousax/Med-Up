from fontTools.ttLib import TTFont
from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.pens.transformPen import TransformPen
FD='/home/claude/brand/node_modules/@fontsource/plus-jakarta-sans/files/plus-jakarta-sans-latin-%s-normal.woff2'
def text_path(txt, weight=800, size=100, track=-0.03, x0=0, y0=0):
    f=TTFont(FD%weight); gs=f.getGlyphSet(); cmap=f.getBestCmap(); upm=f['head'].unitsPerEm; sc=size/upm
    out=[]; x=x0
    for ch in txt:
        g=cmap[ord(ch)]; pen=SVGPathPen(gs)
        gs[g].draw(TransformPen(pen,(sc,0,0,-sc,x,y0)))
        out.append(pen.getCommands()); x+=gs[g].width*sc+track*size
    return out, x-track*size
