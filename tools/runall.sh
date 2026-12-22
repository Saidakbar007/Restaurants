cd /tmp/w/b; P=../v/bin/python
sh1(){ $P bake.py $1 $2 3072 24 2 > out/log_$1_$2.txt 2>&1; echo "shell $1 $2 $?" >> out/done.txt; }
vx(){ $P vbake.py $1 $2 96 2 > out/vlog_$1_$2.txt 2>&1; echo "v $1 $2 $?" >> out/done.txt; }
: > out/done.txt
( vx ember lamp; vx ember day; vx maroon lamp; sh1 maroon lamp; vx sette lamp; sh1 sette lamp; vx city lamp; sh1 city lamp ) &
( while pgrep -f "bake.py ember day" >/dev/null; do sleep 3; done; vx maroon day; sh1 maroon day; vx sette day; sh1 sette day; vx city day; sh1 city day ) &
wait; echo ALL >> out/done.txt
