# v111 여섯 구역·실내 복도·상부 길·세 횡단로를 같은 자료로 만든다.
import json, math, random
from pathlib import Path
root=Path(__file__).resolve().parents[2];out=root/'assets/zombies/maps/quarantine';out.mkdir(parents=True,exist_ok=True)
items=[];boxes=[];buildings=[];rooms=[];floors=[];roads=[];ramps=[];platforms=[];rng=random.Random(111)
points=dict(start=[-370,-420],rally=[-370,-365],supply=[-230,-279],generator=[112,-110],fuel=[[-112,-205],[310,-210]],tower=[-210,200],harbor=[330,410])
districts=[dict(id='gate',name='검역·생활 구역',x=-340,z=-390,tint=[.93,.99,1.06]),dict(id='medical',name='의료·격리 구역',x=-210,z=-285,tint=[.9,1.05,.95]),dict(id='industry',name='생산·연료 구역',x=310,z=-280,tint=[1.08,.98,.89]),dict(id='power',name='중앙 설비 구역',x=140,z=-100,tint=[.96,1.01,1.05]),dict(id='research',name='통신·연구 구역',x=-200,z=220,tint=[.94,.99,1.08]),dict(id='cargo',name='화물·탈출 구역',x=290,z=350,tint=[1.04,.96,.89])]
def district(x,z):
 if z>0:return districts[4 if x<0 else 5]
 if z<-330:return districts[0 if x<0 else 2]
 return districts[1 if x<-80 else 2 if x>250 else 3]
def item(kind,x,z,y=8,yaw=0,scale=(1,1,1),tint=None):
 rec=dict(kind=kind,p=[round(x,4),round(y,4),round(z,4)],yaw=yaw,scale=list(scale))
 if tint:rec['tint']=tint
 items.append(rec)
def collider(x,z,w,d,y,h,mat='hard'):boxes.append(dict(minX=x-w/2,maxX=x+w/2,minZ=z-d/2,maxZ=z+d/2,minY=y,maxY=y+h,mat=mat))
def overlap(a,b,pad=0):return a[0]<b[1]+pad and a[1]>b[0]-pad and a[2]<b[3]+pad and a[3]>b[2]-pad
def rect(x,z,w,d):return(x-w/2,x+w/2,z-d/2,z+d/2)
def road(ax,az,bx,bz,w=12,kind='street'):roads.append(dict(ax=ax,az=az,bx=bx,bz=bz,w=w,type=kind))
for z in [-450,-330,-250,-160,-80,80,160,280,390,450]:road(-440,z,440,z,16 if z in [-450,-80,80,450] else 12)
for x in [-440,-370,-260,-80,140,300,440]:
 for a,b in [(-450,-80),(80,450)]:road(x,a,x,b,14 if x in [-440,140,440] else 12)
for x,w in [(140,14),(-300,8),(370,6)]:road(x,-80,x,-42,w,'service');road(x,42,x,80,w,'service')
for x in [-209.5,-184.5]:road(x,-315,x,-260,3,'walk')
for z in [-315,-260]:road(-260,z,-80,z,4,'walk')
road(-260,180,-160,180,4,'walk');road(-160,180,-160,242,4,'walk');road(-260,242,-160,242,4,'walk')
# v111 상부 길 아래는 닫힌 적재 구조여서 높이 격자와 실제 충돌이 일치한다.
def upper(name,x0,x1,z0,z1,height,kind,ramp_length):
 platforms.append(dict(name=name,x0=x0,x1=x1,z0=z0,z1=z1,height=height,base=8,type=kind))
 for a,b,lo,hi in [(x0-ramp_length,x0,8,height),(x1,x1+ramp_length,height,8)]:ramps.append(dict(name=name+' 진입로',x0=a,x1=b,z0=z0,z1=z1,axis='x',low=lo,high=hi))
upper('검역 창고 상부 길',-206,-157,-377,-372.12,10.73,'container',12)
upper('냉각 설비 정비로',330,390,-120,-112,10.4,'service',12)
upper('화물 적재장 상부 길',180,228,320,326.1,13.43,'stacked',24)
mazes=[dict(name='서측 화물 샛길',x0=-355,x1=-280,z0=325,z1=368),dict(name='의료동 적재 마당',x0=-216,x1=-155,z0=-229,z1=-174),dict(name='동측 하역장',x0=332,x1=408,z0=200,z1=268)]
reserves=[(p['x0']-3,p['x1']+3,p['z0']-3,p['z1']+3) for p in platforms+ramps]+[(p['x0']-2,p['x1']+2,p['z0']-2,p['z1']+2) for p in mazes]+[(-425,-408,-450,-96),(408,422,110,446)]
circles=[(*points['start'],18),(*points['rally'],10),(*points['generator'],25),(*points['tower'],40),(*points['harbor'],30)]+[(*p,6) for p in points['fuel']]
def air_clear(a,top):
 for i in range(41):
  k=i/40;x=points['harbor'][0]+(1-k)*65;z=points['harbor'][1]-(1-k)*90;y=8.025+(1-k)**2*24
  if a[0]-7<x<a[1]+7 and a[2]-7<z<a[3]+7 and top>y-.3:return False
 return True
def valid_building(x,z,w,d,h):
 a=rect(x,z,w,d)
 if a[0]<-469 or a[1]>469 or a[2]<-489 or a[3]>489:return False
 if any(overlap(a,rect(b['x'],b['z'],b['w'],b['d']),4) for b in buildings):return False
 if any(overlap(a,b) for b in reserves):return False
 for r in roads:
  pad=r['w']/2+(.3 if r['type']=='walk' else 2)
  if overlap(a,(min(r['ax'],r['bx'])-pad,max(r['ax'],r['bx'])+pad,min(r['az'],r['bz'])-pad,max(r['az'],r['bz'])+pad)):return False
 for cx,cz,rad in circles:
  dx=max(a[0]-cx,0,cx-a[1]);dz=max(a[2]-cz,0,cz-a[3])
  if dx*dx+dz*dz<rad*rad:return False
 return air_clear(a,8+h+.55)
def wall_line(x,z,length,yaw,door=False,stories=1,tint=None):
 spans=[]
 if door:
  remaining=(length-8)/2
  for sign in [-1,1]:
   n=max(1,math.ceil(remaining/8))
   for i in range(n):spans.append((sign*(4+remaining/n*(i+.5)),remaining/n,False))
  spans.append((0,8,True))
 else:
  n=math.ceil(length/8)
  for i in range(n):spans.append((-length/2+length/n*(i+.5),length/n,False))
 for offset,width,opening in spans:
  px=x+math.cos(yaw)*offset;pz=z-math.sin(yaw)*offset
  for floor in range(stories):item('door' if opening and floor==0 else 'window',px,pz,8+floor*4.8,yaw,(width/8,1,1),tint)
  if opening:
   for sign in [-1,1]:
    dx=sign*3*width/8;cx=px+math.cos(yaw)*dx;cz=pz-math.sin(yaw)*dx
    collider(cx,cz,abs(math.cos(yaw))*width/4+abs(math.sin(yaw))*.4,abs(math.sin(yaw))*width/4+abs(math.cos(yaw))*.4,8,4.8*stories)
   collider(px,pz,abs(math.cos(yaw))*width/2+abs(math.sin(yaw))*.4,abs(math.sin(yaw))*width/2+abs(math.cos(yaw))*.4,11.6,4.8*stories-3.6)
  else:collider(px,pz,abs(math.cos(yaw))*width+abs(math.sin(yaw))*.4,abs(math.sin(yaw))*width+abs(math.cos(yaw))*.4,8,4.8*stories)
def furniture(kind,x,z,w,d,h,yaw=0):
 item(kind,x,z,yaw=yaw);collider(x,z,d if yaw else w,w if yaw else d,8,h,'metal')
def building(name,x,z,w,d,stories=1,interior=False):
 tint=district(x,z)['tint'];b=dict(name=name,x=x,z=z,w=w,d=d,h=4.8*stories,district=district(x,z)['id'],interior=interior);buildings.append(b)
 wall_line(x,z+d/2,w,0,True,stories,tint);wall_line(x,z-d/2,w,math.pi,True,stories,tint)
 wall_line(x-w/2,z,d,math.pi/2,w>30,stories,tint);wall_line(x+w/2,z,d,-math.pi/2,w>30,stories,tint)
 item('roof',x,z,8+stories*4.8,0,(w/8,1,d/8),tint);collider(x,z,w,d,8+stories*4.8,.55)
 for dx in [-w*.24,w*.24]:item('vent',x+dx,z,8+stories*4.8+.55)
 floors.append(dict(x=x,z=z,w=w-.8,d=d-.8,district=b['district']))
 if not interior:return
 gates=[]
 for i,dz in enumerate([-d/6,d/6] if d>=28 else [0]):
  gate=x+(-1 if i%2 else 1)*min(w*.17,7);gz=z+dz;gates.append([gate,gz])
  for a,c in [(x-w/2+.4,gate-1.5),(gate+1.5,x+w/2-.4)]:
   if c-a>.2:item('partition',(a+c)/2,gz,8,0,((c-a)/8,1,1));collider((a+c)/2,gz,c-a,.22,8,3.6)
  item('partition',gate,gz,11.4,0,(3/8,.0556,1));collider(gate,gz,3,.22,11.4,.2)
 rooms.append(dict(building=name,x=x,z=z,w=w,d=d,entry=[x,z-d/2+2],exit=[x,z+d/2-2],gates=gates))
 for side in [-1,1]:
  fx=x+side*(w/2-1.5)
  if b['district']=='medical':furniture('bed',fx,z-d/2+3,.85,2,.8)
  else:furniture('shelving',fx,z-d/2+2.5,2.4,.65,2,yaw=math.pi/2)
  furniture('locker',fx,z+d/2-2,.85,.6,2)
 if w>32:furniture('console',x-w/2+2,z+2,1.6,.7,1.25,yaw=math.pi/2)
named=[('의무 보급동',-230,-288,36,24,2,True),('의료 기록실',-197,-288,20,20,1,False),('격리 병동',-160,-286,44,28,2,True),('약품 보관동',-305,-286,36,28,1,True),('배전 설비동',200,-120,48,32,2,True),('서측 연료 창고',-120,-224,32,24,1,True),('동측 연료 창고',355,-210,46,32,1,True),('통신 연구동',-210,260,64,24,2,True),('비상 격납고',210,420,64,32,2,True),('착륙장 통제실',272,422,30,24,1,True),('북측 경비실',-405,-474,24,20,1,False)]
for args in named:
 if not valid_building(*args[1:5],args[5]*4.8):raise ValueError('고정 건물 배치 충돌: '+args[0])
 building(*args)
prefixes={'gate':['교대 숙소','제염 검사동','경비 지원동','생활 지원동'],'medical':['검사실','간호동','의료 창고','격리 관리동'],'industry':['가공 공장','공구 창고','철도 관리동','자재 창고'],'power':['정비 공장','냉각 제어동','설비 창고','전력 관리동'],'research':['검체 보관동','분석 연구동','기록 보관동','통신 지원동'],'cargo':['화물 창고','하역 관리동','운송 숙소','적재 관리동']}
serial={k:0 for k in prefixes};xs=[-440,-370,-260,-80,140,300,440]
for za,zb in [(-450,-330),(-330,-250),(-250,-160),(-160,-80),(80,160),(160,280),(280,390),(390,450)]:
 for xa,xb in zip(xs[:-1],xs[1:]):
  wide=xb-xa-30;deep=zb-za-30;cols=2 if wide>130 else 1;rows=2 if deep>75 else 1
  for iz in range(rows):
   for ix in range(cols):
    x=xa+15+wide*(ix+.5)/cols;z=za+15+deep*(iz+.5)/rows;w=max(18,round(min(64,wide/cols-8)/2)*2);dep=max(18,round(min(36,deep/rows-6)/2)*2);stories=1+(rng.random()<.68)+(rng.random()<.08)
    for cx,cz in [(x,z),(x-7,z),(x+7,z),(x,z-5),(x,z+5)]:
     if not valid_building(cx,cz,w,dep,stories*4.8):continue
     k=district(cx,cz)['id'];serial[k]+=1;label=prefixes[k][(serial[k]-1)%4]+' '+str(serial[k]).zfill(2);inside=w>=24 and dep>=20 and serial[k]%3!=0
     building(label,cx,cz,w,dep,stories,inside);break
# v111 외곽 순환도로 뒤의 지원동도 탐색 길과 연결한다.
for z in [-476,476]:
 for i,x in enumerate([-320,-220,-120,-20,80,190,270,370]):
  if valid_building(x,z,30,20,4.8):building(('외곽 경비동' if i%2 else '정비 지원실')+' '+str(i+1),x,z,30,20,1,i%2==0)
# v111 상부 적재 길의 보이는 높이·충돌·경사로를 맞춘다.
for p in platforms:
 x=(p['x0']+p['x1'])/2;z=(p['z0']+p['z1'])/2;w=p['x1']-p['x0'];dep=p['z1']-p['z0'];h=p['height']
 if p['type']=='service':item('deck',x,z,8,scale=(w/8,(h-8)/.4,dep/8))
 else:
  count=math.ceil(w/6.1);layers=2 if p['type']=='stacked' else 1;rows=2 if dep<5 else 3
  for i in range(count):
   for j in range(rows):
    for level in range(layers):item('container',p['x0']+(i+.5)*w/count,p['z0']+(j+.5)*dep/rows,8+level*2.69,scale=(w/count/6.1,1,dep/rows/2.44))
  item('deck',x,z,h-.04,scale=(w/8,.1,dep/8))
 collider(x,z,w,dep,8,h-8)
 for zz in [p['z0'],p['z1']]:
  segments=math.ceil(w/8)
  for i in range(segments):item('railing',p['x0']+(i+.5)*w/segments,zz,h,scale=(w/segments/8,1,1));collider(p['x0']+(i+.5)*w/segments,zz,w/segments,.14,h,1.15,'metal')
# v111 높은 외벽과 내부 철망은 출입 간격을 남긴다.
for z in range(-496,497,8):
 for x in [-480,480]:item('perimeter',x,z,8,math.pi/2);collider(x,z,.65,8,8,6)
for x in range(-476,477,8):
 for z in [-500,500]:item('perimeter',x,z);collider(x,z,8,.65,8,6)
def fence_line(ax,az,bx,bz,gap=6):
 dx=bx-ax;dz=bz-az;length=math.hypot(dx,dz);ux=dx/length;uz=dz/length;yaw=math.atan2(-uz,ux)
 for a,b in [(0,(length-gap)/2),((length+gap)/2,length)]:
  num=max(1,math.ceil((b-a)/8))
  for i in range(num):
   span=(b-a)/num;v=a+(i+.5)*span;x=ax+ux*v;z=az+uz*v;item('fence',x,z,8,yaw,(span/8,1,1));collider(x,z,abs(ux)*span+abs(uz)*.12,abs(uz)*span+abs(ux)*.12,8,2.4,'metal')
for x,z,w,dep in [(370,-290,112,48),(-310,352,94,58),(370,234,92,78)]:
 a,b,c,e=rect(x,z,w,dep)
 for line in [(a,c,b,c),(a,e,b,e),(a,c,a,e),(b,c,b,e)]:fence_line(*line)
for zone in mazes:
 columns=int((zone['x1']-zone['x0'])//8)
 for j in range(3):
  for i in range(columns):
   if i==(2 if j%2==0 else columns-3):continue
   x=zone['x0']+5+i*8;z=zone['z0']+6+j*(zone['z1']-zone['z0']-12)/2;item('container',x,z);collider(x,z,6.1,2.5,8,2.7)
for x,z in [(-415,-420),(-415,-392),(-415,-364),(-415,-300),(-415,-272),(-415,-220),(415,145),(415,178),(415,212),(415,244),(415,290),(415,420)]:item('railcar',x,z);collider(x,z,3.1,8.5,8,3.6)
for x,z in [(398,-391),(417,-391),(397,-370),(417,-370),(-335,116),(-318,116),(370,310),(392,310)]:
 if air_clear(rect(x,z,4.2,4.2),16.5):item('tank',x,z);collider(x,z,4.2,4.2,8,8.5)
gate=[-370,-397];item('checkpoint',*gate)
for dx in [-8.4,8.4]:collider(gate[0]+dx,gate[1],1,2,8,6)
collider(gate[0],gate[1],18,2.2,13.6,.8)
for z in [-470,-340,-235,-90,90,168,294,440]:
 for x in [-450,-280,-100,160,320,450]:
  if air_clear(rect(x,z,.5,.5),15):item('lamp',x,z)
for z in range(-480,481,24):
 for x in [-467,467]:item('snowbank',x,z,8,math.pi/2,(1.1,.8,1.2))
for x in range(-454,455,24):
 for z in [-486,486]:item('snowbank',x,z,8,0,(1.4,.8,1))
# v111 네 곳의 복귀 경사로와 세 개의 실제 배수로 횡단로.
ditch=dict(z0=-28,z1=28,bottom=2,ground=8,rampXs=[-430,-80,260,430],rampWidth=14,rampFlat=8);intervals=[];at=-700
for x in ditch['rampXs']:intervals.append((at,x-7));at=x+7
intervals.append((at,700))
for z in [-28,28]:
 for a,b in intervals:collider((a+b)/2,z,b-a,.25,2,6)
crossings=[]
for x,w,name,kind in [(140,14,'차량 철교','main'),(-300,8,'서측 정비교','service'),(370,6,'동측 점검교','service')]:
 br=dict(x=x,z=0,y=8.2,ux=0,uz=1,half=42,w=w,name=name,type=kind);crossings.append(br);item('deck',x,0,7.4,0,(w/8,2,84/8));collider(x,0,w,84,7.4,.8);item('deck',x,0,2,0,(w/8,15,56/8));collider(x,0,w,56,2,6)
 for z in range(-38,39,8):
  for side in [-1,1]:item('railing',x+side*(w/2+.2),z,8.2,math.pi/2);collider(x+side*(w/2+.2),z,.14,8,8.2,1.15,'metal')
signs=[dict(title='백야 검역단지',sub='북서 제염 통제선 · 출입 금지',p=[gate[0],14,gate[1]],gate=True),dict(title='의무 보급동',sub='탄약 · 의료 / 남측 출입구',p=[-230,12.2,-275.7]),dict(title='배전 설비동',sub='서측 · 동측 연료 회수',p=[200,16.2,-103.7]),dict(title='배수로 철교',sub='차량 돌파 / 정비교 우회',p=[140,12.8,-49],posts=True),dict(title='통신 연구구역',sub='송신탑 · 제한 구역',p=[-210,16.2,272.3]),dict(title='남동 비상 헬기장',sub='구조 대기 · 착륙장 확보',p=[330,13.5,444],posts=True),dict(title='서측 정비교',sub='점검 통로 · 추락 주의',p=[-300,11.8,-49],posts=True),dict(title='동측 점검교',sub='화물 구역 / 우회 통로',p=[370,11.8,-49],posts=True)]
warnings=[[gate[0]-8.4,10.8,gate[1]-1.15],[gate[0]+8.4,10.8,gate[1]-1.15],[-230,11.55,-275.65],[112,11,-116],[-210,11.4,196],[330,11.5,443]]
layout=dict(id='whiteout-quarantine-expanded',title='백야 검역단지',version=111,size=1400,ground=8,bounds=dict(minX=-478,maxX=478,minZ=-498,maxZ=498),nav=dict(x0=-504,z0=-525,nx=1344,nz=1400,step=.75,cacheVersion=111,cacheFile='maps/quarantine/nav-grid.bin.gz'),bridge=crossings[0],crossings=crossings,ditch=ditch,points=points,districts=districts,roads=roads,buildings=buildings,rooms=rooms,floors=floors,platforms=platforms,ramps=ramps,mazes=mazes,railTracks=[dict(x=-415,z0=-450,z1=-96),dict(x=415,z0=110,z1=446)],gate=gate,signs=signs,warnings=warnings,items=items,colliders=boxes)
if len(buildings)<80:raise ValueError('건물 수가 확장 목표보다 적습니다: '+str(len(buildings)))
(out/'layout.json').write_text(json.dumps(layout,ensure_ascii=False,separators=(',',':'))+'\n')
for phase in range(6):
 props=[dict(kind='warning',offset=[-10,-9],yaw=.2,size=1)]
 if phase in [0,1,4]:props.append(dict(kind='barrier',offset=[-13,8],yaw=.3,size=1))
 if phase==2:props.append(dict(kind='barrier',offset=[18,10],yaw=.1,size=1))
 (out/('sector-'+str(phase)+'.json')).write_text(json.dumps(dict(stage=phase,props=props),separators=(',',':'))+'\n')
print('백야 확장:',len(buildings),'동, 실내',len(rooms),'곳, 배치',len(items),'개, 충돌',len(boxes),'개')
