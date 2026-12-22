cd /tmp/w/b
q(){ for a in "$@"; do set -- $a; ../v/bin/python bake.py $1 $2 2048 32 2 > out/log_$1_$2.txt 2>&1; echo "$1 $2 $?" >> out/done.txt; done; }
rm -f out/done.txt
q "city day" "ember lamp" "maroon day" "sette lamp" & q "city lamp" "ember day" "maroon lamp" "sette day" & wait; echo ALL >> out/done.txt
