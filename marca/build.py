import cairosvg, os, shutil
from mark import plus_bubble, DOT
from word import text_path, FD
from fontTools.ttLib import TTFont
OUT='/home/claude/med-up/app/brand'; APP='/home/claude/med-up/app'
os.makedirs(OUT,exist_ok=True)
B,B2,N,G,G2,A,W='#1A4FF0','#7C9BFF','#0B1533','#12B886','#2EE6A6','#F7F4EF','#FFFFFF'
P=plus_bubble(); cx,cy,r=DOT
def mark(fill,dot,t=''):
    return f'<g{(" transform=%s" % chr(34)+t+chr(34)) if t else ""}><path d="{P}" fill="{fill}"/><circle cx="{cx}" cy="{cy}" r="{r}" fill="{dot}"/></g>'
def icon(bg=B,fg=W,dot=G2,rx=28,k=.84):   # ícone do app: símbolo um pouco menor dentro do quadrado
    c=60*(1-k)
    return f'<rect width="120" height="120" rx="{rx}" fill="{bg}"/>'+mark(fg,dot,f'translate({c+2},{c}) scale({k})')
def svg(w,h,body,bg=None): return f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {w} {h}" width="{w}" height="{h}">'+(f'<rect width="{w}" height="{h}" fill="{bg}"/>' if bg else '')+body+'</svg>'
def save(name,s):
    open(f'{OUT}/{name}','w').write(s); return s
# métrica: altura do "d" para alinhar o símbolo
f=TTFont(FD%800); gs=f.getGlyphSet(); upm=f['head'].unitsPerEm
from fontTools.pens.boundsPen import BoundsPen
bp=BoundsPen(gs); gs[f.getBestCmap()[ord('d')]].draw(bp); dtop=bp.bounds[3]/upm
def lockup(cmed,cup,cm,cdot,size=100):
    base=size*1.0; asc=dtop*size
    k=asc/(102-18)                        # braços do + = altura do "d"
    mx=0; my=base-102*k
    gl,wid=text_path('medup',800,size,-0.035,0,0)
    tx=(104)*k+size*0.16
    body=mark(cm,cdot,f'translate({mx:.2f},{my:.2f}) scale({k:.4f})')
    body+=f'<g transform="translate({tx:.2f},{base:.2f})">'+''.join(f'<path d="{d}" fill="{c}"/>' for d,c in zip(gl,[cmed]*3+[cup]*2))+'</g>'
    top=my+18*k-1; bottom=base+size*0.25   # descendente do "p"
    return body, tx+wid, top, bottom
def save_lockup(name,cols,pad=0):
    body,w,top,bot=lockup(*cols); h=bot-top
    s=f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="{-pad:.1f} {top-pad:.1f} {w+2*pad:.1f} {h+2*pad:.1f}" width="{w+2*pad:.0f}" height="{h+2*pad:.0f}">{body}</svg>'
    return save(name,s)
save_lockup('logo.svg',(N,B,B,G))
save_lockup('logo-branco.svg',(W,B2,W,G2))
save_lockup('logo-mono-escuro.svg',(N,N,N,N))
save_lockup('logo-mono-branco.svg',(W,W,W,W))
save('simbolo.svg',svg(120,120,mark(B,G)))
save('simbolo-branco.svg',svg(120,120,mark(W,G2)))
save('icone-app.svg',svg(120,120,icon()))
save('icone-app-noite.svg',svg(120,120,icon(bg=N)))
open(f'{APP}/favicon.svg','w').write(svg(120,120,icon(rx=30,k=.88)))
# vertical
body,w,top,bot=lockup(N,B,B,G,100)
gl,wid=text_path('medup',800,100,-0.035,0,0)
vs=f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {wid+20:.0f} 330" width="{wid+20:.0f}" height="330">'+mark(B,G,f'translate({(wid+20)/2-70*1.4+4:.1f},0) scale(1.4)')+f'<g transform="translate(10,268)">'+''.join(f'<path d="{d}" fill="{c}"/>' for d,c in zip(gl,[N]*3+[B]*2))+'</g></svg>'
save('logo-vertical.svg',vs)
# PNGs do app
def png(s,path,size): cairosvg.svg2png(bytestring=s.encode(),write_to=path,output_width=size,output_height=size)
png(svg(120,120,icon(rx=0)),f'{APP}/icon-512.png',512)   # o sistema arredonda os cantos
png(svg(120,120,icon(rx=0)),f'{APP}/icon-192.png',192)
png(svg(120,120,icon(rx=0)),f'{APP}/apple-touch-icon.png',180)
png(svg(120,120,icon(rx=0,k=.62)),f'{APP}/icon-maskable.png',512)   # zona segura de 80%
png(svg(120,120,icon()),f'{OUT}/icone-app.png',1024)
cairosvg.svg2png(bytestring=open(f'{OUT}/logo.svg').read().encode(),write_to=f'{OUT}/logo.png',output_width=1600)
cairosvg.svg2png(bytestring=open(f'{OUT}/logo-branco.svg').read().encode(),write_to=f'{OUT}/logo-branco.png',output_width=1600)
# imagem de compartilhamento 1200x630
lb,lw,lt,lbot=lockup(W,B2,W,G2,120)
tg,tw=text_path('Seu médico, a qualquer hora.',600,46,-0.01,0,0)
sub,sw=text_path('Médico de referência · Plantão 24h · Visita em casa',500,26,0,0,0)
og=(f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 630" width="1200" height="630">'
    f'<defs><radialGradient id="g" cx="85%" cy="10%" r="90%"><stop offset="0" stop-color="#2A5CFF"/><stop offset=".55" stop-color="#14286E"/><stop offset="1" stop-color="{N}"/></radialGradient></defs>'
    f'<rect width="1200" height="630" fill="url(#g)"/>'
    + '<g opacity=".07">'+mark('#ffffff','#ffffff','translate(780,110) scale(4.6)')+'</g>' +
    f'<g transform="translate(90,{200-lt:.0f})">{lb}</g>'
    f'<g transform="translate(92,400)">'+''.join(f'<path d="{d}" fill="#fff"/>' for d in tg)+'</g>'
    f'<g transform="translate(92,470)">'+''.join(f'<path d="{d}" fill="#B9C6F2"/>' for d in sub)+'</g>'
    f'<circle cx="104" cy="551" r="7" fill="{G2}"/>'
    + ''.join(f'<path d="{d}" fill="#DDE5FF" transform="translate(122,560)"/>' for d in text_path('Consulta por vídeo e chat',600,22,0,0,0)[0]) +
    '</svg>')
open(f'{OUT}/og.svg','w').write(og)
cairosvg.svg2png(bytestring=og.encode(),write_to=f'{APP}/og.png',output_width=1200,output_height=630)
# fontes locais
os.makedirs(f'{APP}/fonts',exist_ok=True)
for w in (400,500,600,700,800):
    for sub_ in ('latin','latin-ext'):
        shutil.copy(f'/home/claude/brand/node_modules/@fontsource/plus-jakarta-sans/files/plus-jakarta-sans-{sub_}-{w}-normal.woff2',f'{APP}/fonts/pjs-{sub_}-{w}.woff2')
print('ok', P[:40])
