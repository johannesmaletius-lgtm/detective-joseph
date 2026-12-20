#!/bin/bash
# usage: shot.sh name px py pz tx ty tz fov
cd /home/user/detective-joseph/midnight-express
./out/preview $2 $3 $4 $5 $6 $7 $8 2>/dev/null && python3 -c "
from PIL import Image; Image.open('out/preview.ppm').save('out/$1.png')"
