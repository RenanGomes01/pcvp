"""
Gera a pincelada do slogan do hero ("De suor e areia / Levantamos gigantes").

Fios de pincel que afinam nas pontas, unidos em camadas (laranja, preto, fios) e
respingos, com semente fixa: rodar de novo produz exatamente os mesmos arquivos.
Saída: public/slogan/pincel-*.svg e components/site/slogan-brush.ts.
Uso (na raiz do projeto): python3 scripts/slogan-pincel.py
"""
import random, math, json
SLOPE=-0.075
def cy(x): return 220+SLOPE*(x-500)
def fmt(v): return f"{v:.0f}"
def streak(rng, xa, xb, off, th, step=55):
    """Fio de pincel: afina nas pontas (ponta aguda), espessura e eixo ondulam de leve."""
    n=max(3,int((xb-xa)/step)); ph=rng.uniform(0,6.28); ph2=rng.uniform(0,6.28)
    top=[];bot=[]
    for i in range(n+1):
        t=i/n; x=xa+(xb-xa)*t
        env=(math.sin(math.pi*t))**0.45
        # cerda seca: um lado afina mais que o outro e a espessura oscila
        wob=1+0.25*math.sin(ph+t*9)+0.15*math.sin(ph2+t*23)
        h=th/2*env*wob
        y=cy(x)+off+3*math.sin(ph2+t*5)
        top.append((x, y-h*(0.8+0.4*rng.random())))
        bot.append((x, y+h*(0.8+0.4*rng.random())))
    pts=top+bot[::-1]
    # curva suave pelos pontos médios (Q)
    mids=[((pts[i][0]+pts[(i+1)%len(pts)][0])/2,(pts[i][1]+pts[(i+1)%len(pts)][1])/2) for i in range(len(pts))]
    d=f"M{fmt(mids[-1][0])} {fmt(mids[-1][1])}"
    for i in range(len(pts)):
        d+=f"Q{fmt(pts[i][0])} {fmt(pts[i][1])} {fmt(mids[i][0])} {fmt(mids[i][1])}"
    return d+"Z"
def layer(seed, count, off_lo, off_hi, x_lo, x_hi, th_lo, th_hi, spread, edge_short=1.0):
    rng=random.Random(seed); d=[]
    for k in range(count):
        u=rng.random(); off=off_lo+(off_hi-off_lo)*u
        edge=abs(u-0.5)*2
        xa=x_lo+rng.uniform(0,spread)*(0.25+edge*edge_short)
        xb=x_hi-rng.uniform(0,spread)*(0.25+edge*edge_short)
        if rng.random()<0.3: xa+=rng.uniform(0,spread)
        if rng.random()<0.3: xb-=rng.uniform(0,spread)
        d.append(streak(rng,xa,xb,off,rng.uniform(th_lo,th_hi)))
    return "".join(d)
def wisps(seed,count,off_lo,off_hi,x_lo,x_hi,lmin,lmax,th_lo,th_hi):
    rng=random.Random(seed); d=[]
    for _ in range(count):
        L=rng.uniform(lmin,lmax); xa=rng.uniform(x_lo,x_hi-L)
        d.append(streak(rng,xa,xa+L,rng.uniform(off_lo,off_hi),rng.uniform(th_lo,th_hi),45))
    return "".join(d)
def dots(seed,boxes):
    rng=random.Random(seed); out=[]
    for (x0,x1,o0,o1,n,r0,r1) in boxes:
        for _ in range(n):
            x=rng.uniform(x0,x1); out.append([round(x),round(cy(x)+rng.uniform(o0,o1)),round(rng.uniform(r0,r1),1)])
    return out
res={
 # laranja de fundo: mais larga que o preto, fios longos passando das pontas
 "orange": layer(1,44,-124,128,0,1000,14,34,120,1.6),
 # laranja escuro/queimado entre o laranja e o preto (profundidade)
 "ember": layer(2,16,-112,116,40,975,8,18,140,1.4),
 # brilhos amarelados finos nas bordas
 "glow": wisps(3,14,-122,-96,20,960,120,420,4,9)+wisps(4,12,98,124,30,980,120,460,4,9),
 # núcleo preto: fios com pontas desfiadas
 "ink": layer(5,58,-98,104,26,985,16,32,90,1.8),
 # fios laranja/amarelos por cima do preto, rasgando a borda de baixo e as pontas
 "streaksLow": wisps(6,9,84,104,60,940,160,520,4,10)+wisps(7,7,-98,-80,40,760,120,360,3,8),
 "dotsOrange": dots(8,[(0,70,-110,120,10,2,8),(930,1000,-150,90,10,2,8),(120,880,128,160,10,2,6)]),
 "dotsInk": dots(9,[(5,60,-70,80,4,2,6),(945,995,-80,60,4,2,6)]),
}
p=res
def svg(title, body):
    return (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1000 440">\n<!-- {title} — pincelada do slogan PCVP (gerada por scripts/slogan-pincel.py) -->\n'
            '<filter id="r" x="-2%" y="-10%" width="104%" height="120%"><feTurbulence type="fractalNoise" baseFrequency="0.03 0.08" numOctaves="2" seed="3"/>'
            '<feDisplacementMap in="SourceGraphic" scale="8"/></filter>\n'
            f'<g filter="url(#r)">{body}</g>\n</svg>\n')
open('public/slogan/pincel-laranja.svg','w').write(svg('moldura laranja, laranja queimado e brilhos', f'<path fill="#ff6a00" d="{p["orange"]}"/><path fill="#e04e00" d="{p["ember"]}"/><path fill="#ffb21a" d="{p["glow"]}"/>'))
open('public/slogan/pincel-preto.svg','w').write(svg('núcleo preto', f'<path fill="#0a0a0a" d="{p["ink"]}"/>'))
open('public/slogan/pincel-fios.svg','w').write(svg('fios laranja sobre o preto', f'<path fill="#ff7a00" d="{p["streaksLow"]}"/>'))
out=['/**',
' * Respingos da pincelada do slogan (`[x, y, raio]` no viewBox 1000×440 das',
' * camadas em `public/slogan/`). Ficam inline para cada um "estourar" na entrada.',
' * Gerados com semente fixa por `scripts/slogan-pincel.py`.',
' */',
f'export const dotsOrange: [number, number, number][] = {json.dumps(p["dotsOrange"])};',
f'export const dotsInk: [number, number, number][] = {json.dumps(p["dotsInk"])};']
open('components/site/slogan-brush.ts','w').write("\n".join(out)+"\n")
