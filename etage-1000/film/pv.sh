#!/bin/bash
# Usage : ./pv.sh clip t1,t2,...  → aperçus + planche contact scratch/sheet.jpg
cd /home/user/Mes-projets-/etage-1000/film
node render.mjs $1 --preview $2 | grep -v aperçu
files=""; for t in ${2//,/ }; do files="$files scratch/preview/${1}_${t}.jpg"; done
python3 sheet.py scratch/sheet.jpg $files
