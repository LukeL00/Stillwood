#!/usr/bin/env bash
# Assembles src/ into the single-file app at ./index.html
set -e
cd "$(dirname "$0")"
python3 - <<'P'
s=open('src/shell.html').read()
s=s.replace('/*CSS*/',open('src/style.css').read()+open('src/fx.css').read()).replace('/*JS*/',open('src/fx.js').read()+'\n'+open('src/trees.js').read()+'\n'+open('src/app.js').read().replace('/*EXPORT*/',open('src/export.js').read()).replace('/*WRAPPED*/',open('src/wrapped.js').read()).replace('/*TAGGOALS*/',open('src/taggoals.js').read()).replace('/*SCREENFREE*/',open('src/screenfree.js').read()).replace('/*ENGAGE*/',open('src/engage.js').read()))
open('index.html','w').write(s)
import hashlib,re
w=open('sw.js').read()
open('sw.js','w').write(re.sub(r"const VERSION = '[^']*'","const VERSION = 'stillwood-"+hashlib.sha256((s+re.sub(r"const VERSION = .*",'',w)).encode()).hexdigest()[:10]+"'",w))
P
echo "Built index.html"
