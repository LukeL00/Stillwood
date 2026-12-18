#!/usr/bin/env bash
# Assembles src/ into the single-file app at ./index.html
set -e
cd "$(dirname "$0")"
python3 - <<'P'
s=open('src/shell.html').read()
s=s.replace('/*CSS*/',open('src/style.css').read()).replace('/*JS*/',open('src/trees.js').read()+'\n'+open('src/app.js').read().replace('/*ENGAGE*/',open('src/engage.js').read()))
open('index.html','w').write(s)
P
echo "Built index.html"
