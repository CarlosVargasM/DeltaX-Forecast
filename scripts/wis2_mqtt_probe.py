import json, threading, ssl, os
from collections import Counter
import paho.mqtt.client as mqtt
ids={'urn:wmo:md:pa-imhpa:imhpa_mech_synop','urn:wmo:md:pa-imhpa:imhpa_synop','urn:wmo:md:pa-imhpa:cap-avisos'}
syn='a/wis2/pa-imhpa/data/core/weather/surface-based-observations/synop'
topics=['origin/'+syn+'/#','cache/'+syn+'/#','origin/a/wis2/pa-imhpa/data/recommended/weather/advisories-warnings/#']
ready=threading.Event()
counts=Counter()
seen=set()
def connect(c,u,f,reason,props):
 print('CONNACK',reason,flush=True)
 if not reason.is_failure:c.subscribe([(t,1) for t in topics])
def subscribed(c,u,mid,reasons,props):
 print('SUBACK',str(reasons),flush=True)
 if all(not r.is_failure for r in reasons):ready.set()
def message(c,u,m):
 try:
  p=json.loads(m.payload);a=p['properties'];mid=a.get('metadata_id')
  if mid not in ids:return
  key=(mid,a.get('data_id') or p.get('id'),m.topic.split('/')[0])
  if key in seen:return
  seen.add(key);counts[mid]+=1
  print(json.dumps({'topic':m.topic,'metadata_id':mid,'data_id':a.get('data_id'),'pubtime':a.get('pubtime'),'links':[l.get('href') for l in p.get('links',[]) if l.get('rel')=='canonical']}),flush=True)
 except (ValueError,KeyError,TypeError):pass
c=mqtt.Client(mqtt.CallbackAPIVersion.VERSION2,protocol=mqtt.MQTTv5)
c.username_pw_set('everyone','everyone');c.tls_set_context(ssl.create_default_context())
c.on_connect=connect;c.on_subscribe=subscribed;c.on_message=message
c.connect('globalbroker.meteo.fr',8883,60);c.loop_start()
try:
 if not ready.wait(30):raise RuntimeError('Subscription not confirmed')
 threading.Event().wait(int(os.environ.get('WIS2_LISTEN_SECONDS','3600')))
finally:c.disconnect();c.loop_stop()
print('COUNTS',json.dumps({i:counts[i] for i in sorted(ids)}),flush=True)
