# Makes every picture of the house again. It takes about 40 minutes on an Apple M2. Then run: sh cut.sh, which removes the grain.
mkdir -p out
V='"fov":13.6,"target":[191,112,-90]'
P(){ [ -f "out/$1.png" ] && return; node run.mjs "out/$1.png" house "$2" "$3" "$4" "$5" 2>&1 | tail -1; }
P winter 1960 1400 120 "{\"season\":\"winter\",$V}"
P summer 1960 1400 130 "{\"season\":\"summer\",$V}"
P spring 1960 1400 130 "{\"season\":\"mild\",$V}"
P autumn 1960 1400 130 "{\"season\":\"autumn\",$V}"
# Exact enlargements of parts of the four pictures above. src/content/year.ts holds the same numbers.
P winter-basement 1540 1100 150 "{\"season\":\"winter\",$V,\"full\":1.4,\"crop\":[0.2,0.62,0.34,0.34]}"
P spring-outdoor 1540 1100 110 "{\"season\":\"mild\",$V,\"full\":1.4,\"crop\":[0.64,0.5,0.34,0.34]}"
P summer-bedrooms 1540 1100 130 "{\"season\":\"summer\",$V,\"full\":1.4,\"crop\":[0.215,0.27,0.46,0.46]}"
P autumn-attic 1540 1100 120 "{\"season\":\"autumn\",$V,\"full\":1.4,\"crop\":[0.2,0.03,0.48,0.48]}"
# Pictures for the service pages and the articles.
P furnace 1500 1072 130 '{"season":"winter","fov":3.2,"target":[106,-52,-74],"yaw":0.2,"down":0.08}'
P heat-pump 1500 1072 100 '{"season":"summer","fov":3.4,"target":[424,30,-60],"yaw":0.42,"down":0.2}'
P thermostat 1500 1072 80 '{"season":"winter","fov":2.2,"target":[206,46,-46],"yaw":-0.7,"down":0.12}'
P kitchen 1500 1072 75 '{"season":"winter","fov":4.4,"target":[290,40,-70],"yaw":-0.3,"down":0.16}'
P attic 1500 1072 70 '{"season":"autumn","fov":5.4,"target":[130,216,-60],"yaw":0.12,"down":0.2}'
P snowed-in 1500 1072 70 '{"season":"winter","fov":3.6,"target":[424,30,-60],"yaw":0.42,"down":0.2}'
P bedroom 1500 1072 75 '{"season":"summer","fov":3.9,"target":[296,134,-90],"yaw":-0.16,"down":0.14}'
P other-side 1500 1072 70 '{"season":"mild","fov":13,"target":[191,100,-90],"yaw":-0.5,"down":0.24}'
for w in ines marcus dot sam; do [ -f "out/person-$w.png" ] || node run.mjs "out/person-$w.png" portrait 960 1200 75 "{\"who\":\"$w\"}" 2>&1 | tail -1; done
echo DONE
