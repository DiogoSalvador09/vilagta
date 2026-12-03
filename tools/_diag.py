import json,sys,math
l=json.load(open(sys.argv[1]))
geo=next(s['geo'] for s in l if s.get('geo'))
S,F=geo['S'],geo['F']; R=(-F[1],F[0])
def loc(p):
    dx,dz=p[0]-S[0],p[2]-S[2]
    return (dx*F[0]+dz*F[1]-geo['dh'], p[1]-geo['top'], dx*R[0]+dz*R[1])
print('top-g',round(geo['top']-geo['g'],2),'D',geo['D'],'gE-top',round(geo['gE']-geo['top'],2))
names=sys.argv[2].split(',')
for i,s in enumerate(l):
    if s['p']<-0.5 and not (i+1<len(l) and l[i+1]['p']>-0.5): continue
    row=f"{s['p']:5.2f} "
    for n in names:
        b='Bip01_'+n
        if b in s['pos']:
            u,y,r=loc(s['pos'][b]); row+=f"{n}({u:5.2f},{y:5.2f},{r:5.2f}) "
    if s.get('hands'): row+=' h'+','.join(f"{h['w']:.1f}/{h['d']:.2f}" for h in s['hands'])
    if s['inside']: row+=' IN:'+','.join(x.replace('Bip01_','') for x in s['inside'])
    print(row)
