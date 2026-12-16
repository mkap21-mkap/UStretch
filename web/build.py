"""Builds web/index.html, the single-page prototype. Run from this folder: python3 build.py"""
import re
a=open('app.html').read();st=open('stretches.txt').read();iss=open('issues.txt').read().strip()
ids={l.split('|')[0] for l in st.split('\n')};used=set()
for l in iss.split('\n'):
    for i in l.split('|')[-1].split(' ;')[0].split(): assert i in ids,(l[:40],i); used.add(i)
for m in re.finditer(r"^(\w+):'([a-z0-9 ]+)'",a,re.M):
    for i in m[2].split(): assert i in ids,(m[1],i)
print(len(ids),'stretches',len(iss.split('\n')),'issues; never suggested by guide:',sorted(ids-used))
iss=iss.replace('\\','\\\\')
out=a.replace('@@STEPS@@',open('steps.txt').read().strip()).replace('@@FIGURES@@',open('figures.js').read()).replace('@@STRETCHES@@',st).replace('@@ISSUES@@',iss)
open('index.html','w').write(out.replace('/*TEST*/\n',''))
