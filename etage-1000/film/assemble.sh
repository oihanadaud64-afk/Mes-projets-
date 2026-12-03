#!/bin/bash
# Assemble les 14 clips dans l'ordre (C14 en dernier : il reboucle sur C1)
cd /home/user/Mes-projets-/etage-1000/film
: > scratch/list.txt
for c in c1 c2 c3 c4 c5 c6 c7 c8 c9 c10 c11 c12 c13 c14; do echo "file '$PWD/clips/$c.mp4'" >> scratch/list.txt; done
mkdir -p ../video
ffmpeg -y -loglevel error -f concat -safe 0 -i scratch/list.txt -c:v libx264 -preset slow -crf 16 -pix_fmt yuv420p -r 30 -movflags +faststart ../video/etage-1000_1080x1920.mp4
ffprobe -v error -show_entries format=duration:stream=width,height,r_frame_rate -of default=nw=1 ../video/etage-1000_1080x1920.mp4
