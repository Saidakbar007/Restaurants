import base64,json,sys
O='/tmp/w/site/data/'
for n in sys.argv[1:]: json.dump({'b':base64.b64encode(open(O+n+'.bin','rb').read()).decode()},open(O+n+'_geo.json','w'))
