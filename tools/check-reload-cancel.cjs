// v117 삽입 전 중단·삽입 후 캔슬의 탄약 보존과 실제 입력을 검사한다.
require('./artifact-paths.cjs');
const fs=require('fs'),path=require('path'),assert=require('assert'),fixture=require('./expanded-motion-fixture.cjs');
const report=path.resolve(process.env.REPORT||'/tmp/lz-reload-cancel.json'),shots=process.env.SHOTS;
(async()=>{
 const result={},f=await fixture(),p=f.page;
 try{
  result.logic=await p.evaluate(()=>{
   const P=G.Player,I=G.Input,a=P.a,click=G.Audio.click,fire=P.fire,rows=[];let events=[],shots=0;
   const fail=(ok,msg)=>{if(!ok)throw Error(msg)};
   G.Audio.click=(type,id)=>events.push({type,id});P.fire=(d,w)=>{fail(!P.reload&&!P.reloadCancel,'복귀 전 사격');w.mag--;shots++;};
   const equip=(id,empty,reserve=100)=>{
    P.init(a);I.reset();const d=G.WEAPONS[id];a.alive=true;a.knocked=false;a.cur=d.cls;a.weapons[a.cur]={id,mag:empty?0:Math.max(1,Math.floor(d.mag/2)),attachments:{}};a.ammo[d.ammo]=reserve;events=[];shots=0;
    P.startReload();fail(!!P.reload,id+' 장전 시작');return a.weapons[a.cur];
   };
   const tick=dt=>{P.time+=dt;P.weaponsLogic(dt,P.time);I.endFrame();};
   const release=()=>{I.lmb=I.rmb=false;I.endFrame();};
   const advance=(seconds,dt)=>{for(let t=0;t+dt<seconds;t+=dt){P.time+=dt;P.reloadLogic(dt);}};
   try{
    for(const id of G.GUN_IDS)for(const empty of [false,true]){
     const d=G.WEAPONS[id];equip(id,empty);let duration=0;
     while(P.reload&&duration<40){P.reloadLogic(1/240);duration+=1/240;}fail(!P.reload,id+' 장전 시간 측정');
     for(const fps of [30,60,144])for(const fraction of [.05,.24,.52,.8,.98]){
      const w=equip(id,empty),initial=w.mag,total=w.mag+a.ammo[d.ammo],dt=1/fps;advance(duration*fraction,dt);
      fail(!!P.reload,id+' 취소 전 장전 유지');const inserted=w.mag,phase=P.reload.phase,loaded=P.reload.loaded;
      I.hits.KeyR=true;tick(dt);fail(!P.reload&&P.reloadCancel,id+' R 재입력 취소');
      fail(w.mag===inserted&&w.mag+a.ammo[d.ammo]===total,id+' 취소 순간 탄약 보존');
      if(['mag','revolver'].includes(d.reloadType))fail(inserted===(loaded?Math.min(d.mag,total):initial),id+' 삽입 사건 전후 탄창 반영');
      P.startReload();fail(!P.reload,id+' 복귀 중 재장전 금지');events=[];
      for(let k=0;P.reloadCancel&&k<fps*2;k++)tick(dt);
      fail(!P.reloadCancel&&!P.reload&&!P.autoReload,id+' 복귀 종료·자동 장전 재시작 금지');
      fail(w.mag===inserted&&w.mag+a.ammo[d.ammo]===total,id+' 취소 뒤 탄약 보존');
      fail(events.every(e=>['close','coverclose'].includes(e.type)),id+' 취소된 삽탄음 중지');
      P.startReload();for(let k=0;P.reload&&k<fps*40;k++)P.reloadLogic(dt);
      fail(!P.reload&&w.mag===Math.min(d.mag,total)&&w.mag+a.ammo[d.ammo]===total,id+' 재장전 재시도');
      rows.push({id,empty,fps,fraction,phase,inserted,seconds:+duration.toFixed(3)});
     }
    }
    const firing=[],switching=[];
    for(const id of G.GUN_IDS){
     const d=G.WEAPONS[id],w=equip(id,false);advance(.2,1/60);const before=w.mag+a.ammo[d.ammo];
     I.lmb=I.lmbHit=true;tick(1/60);fail(!P.reload&&P.reloadCancel?.fire&&shots===0,id+' 사격 취소·복귀 대기');release();
     const delay=P.reloadCancel.dur;for(let n=0;n<90;n++)tick(1/60);
     fail(shots===1&&w.mag+a.ammo[d.ammo]===before-1,id+' 짧은 클릭 한 발만 사격');firing.push({id,delay});
     equip(id,false);advance(.2,1/60);I.lmb=I.lmbHit=true;tick(1/60);release();const ammo=a.weapons[a.cur].mag;
     P.switchTo('melee');fail(!P.reload&&!P.reloadCancel&&!P.autoReload,id+' 교체 취소');for(let n=0;n<60;n++)tick(1/60);
     fail(shots===0&&a.weapons[d.cls].mag===ammo,id+' 교체 후 이전 총 예약 사격 금지');switching.push(id);
    }
    for(const id of ['ar7','r45','s12','db2','kr98','sr25'])for(const reserve of [1,2]){
     const d=G.WEAPONS[id],w=equip(id,true,reserve),total=reserve;advance(.25,1/60);I.hits.KeyR=true;tick(1/60);I.reset();
     for(let n=0;n<40;n++)tick(1/60);P.startReload();for(let n=0;P.reload&&n<5000;n++)P.reloadLogic(1/60);
     fail(w.mag===Math.min(d.mag,total)&&w.mag+a.ammo[d.ammo]===total,id+' 부족한 예비탄 보존');
    }
    equip('ar7',false);I.lmb=true;tick(1/60);fail(!!P.reload,'누르고 있던 자동사격이 새 장전을 취소하지 않음');I.reset();
    equip('ar7',true);I.lmb=I.lmbHit=true;tick(1/60);fail(!!P.reload&&!P.reloadCancel,'빈 탄창 사격은 장전 유지');I.reset();
    equip('ar7',false);const stolen=a.weapons.rifle={id:'ar7',mag:1};P.reloadLogic(10);fail(!P.reload&&stolen.mag===1,'같은 종류의 교체 총에 탄약 지급 금지');
    equip('kr98',false);while(P.reload.phase!=='end')P.reloadLogic(1/240);
    const closed=G.Guns.reloadEvents('kr98',false,'end').find(e=>e[1]==='close')[0]+.03;
    while(P.reload.t/P.phaseDur(P.reload,G.WEAPONS.kr98)<closed)P.reloadLogic(1/240);
    fail(events.some(e=>e.type==='close'),'원본 볼트 닫기 실행');P.cancelReload();fail(!P.reloadCancel.close,'이미 닫힌 볼트 조작음 중복 금지');
    equip('ar7',false);I.lmb=I.lmbHit=true;tick(1/60);fail(P.reloadCancel?.fire,'입력 초기화 전 예약 사격');I.reset();
    for(let n=0;n<90;n++)tick(1/60);fail(shots===0&&!P.reloadCancel,'일시정지·창 전환 뒤 예약 사격 금지');
    for(const action of ['heal','throw','knock','death']){
     equip('ar7',false);I.lmb=I.lmbHit=true;tick(1/60);release();
     if(action==='heal'){a.hp=50;a.meds.medkit=1;P.startHeal();}
     else if(action==='throw'){a.throwables.frag=1;P.throwKind='frag';P.startThrow(false,true,'KeyG');}
     else if(action==='knock')P.onKnock();else P.onDeath();
     fail(!P.reload&&!P.reloadCancel&&!P.autoReload,action+' 예약 해제');
    }
    return {guns:G.GUN_IDS.length,cases:rows.length,rows,firing,switching,edgeCases:21};
   }finally{G.Audio.click=click;P.fire=fire;P.init(a);I.reset();}
  });
  console.log('통과: 총기 '+result.logic.guns+'종, 취소 시점 '+result.logic.cases+'건, 사격·교체 각 '+result.logic.firing.length+'건');
  result.audio=await p.evaluate(async()=>{
   gunStudio.select('ar7',false);const P=G.Player,A=G.Audio,W=G.WeaponAudio;A.init();
   if(!await W.load(A.ctx))throw Error('장전음 은행 준비 실패');
   const sp={g:1,pan:0,lp:20000,rev:0},old=new Set(W.voices),bank=W.bank('ar7');
   W.handle(A,'ar7','magout',2);W.handle(A,'p92','magout',2);
   W.play(A,bank.fx,'magout',sp,{delay:2,weaponId:'ar7',own:false});
   W.play(A,bank.shot,'own0',sp,{delay:2,weaponId:'ar7',role:'shot',own:true});
   const created=W.voices.filter(v=>!old.has(v)),target=created.filter(v=>v.own&&v.role==='handling'&&v.weaponId==='ar7'),others=created.filter(v=>!target.includes(v));
   if(target.length!==1||others.length!==3)throw Error('취소음·보존음 검사 준비 실패');
   P.startReload();P.cancelReload();
   const ok=target.every(v=>!W.voices.includes(v))&&others.every(v=>W.voices.includes(v));
   for(const v of created)if(W.voices.includes(v))W.kill(v);P.cancelReload(true);
   if(!ok)throw Error('장전음 취소가 총성·다른 총·다른 사람에게 영향');
   return {cancelled:target.length,preserved:others.length};
  });
  result.motion=await p.evaluate(()=>{
   const P=G.Player,I=G.Input,rows=[],failures=[],active=new Set(['handle','slide','bolt','pinch','button','buttonThumb','loader','shell','cylinder','cover']),returning=new Set(['support','reach','shellReach','grip']);
   for(const id of G.GUN_IDS)for(const empty of [false,true])for(const fraction of [.24,.65])for(const fps of [30,60,144])for(const method of ['manual','sprint','swap']){
    const dt=1/fps;
    gunStudio.select(id,empty);const d=G.WEAPONS[id],m=G.VM.models[id],idleGap=Math.max(m.armL.contactError,m.armR.contactError);P.startReload();
    const time=G.Guns.reloadDuration(id,empty)*fraction;
    for(let t=0;P.reload&&t<time;t+=dt){P.time+=dt;P.reloadLogic(dt);P.updateCamera(dt);}
    if(method!=='manual')for(let n=0;P.reload&&!P.reload.committed&&n<fps*30;n++){P.time+=dt;P.reloadLogic(dt);P.updateCamera(dt);}
    if(!P.reload)throw Error(id+' 복귀 검사 전 장전 종료');
    const before=P.a.weapons[P.a.cur].mag+P.a.ammo[d.ammo];
    if(method==='manual')I.hits.KeyR=true;else if(method==='sprint')I.keys.KeyW=I.keys.ShiftLeft=true;else P.switchTo('melee');
    P.weaponsLogic(dt,P.time);I.endFrame();if(method==='swap')P.switchTo(d.cls);
    let maxActive=0,maxReturn=0,maxGap=0,worst=null;
    for(let n=0;n<fps*.75;n++){
     P.time+=dt;P.weaponsLogic(dt,P.time);I.endFrame();P.updateCamera(dt);G.vmScene.updateMatrixWorld(true);
     const recovery=G.PoseRecovery;
     if(recovery.active&&recovery.cancelled&&recovery.source.loaded&&['mag','revolver'].includes(recovery.source.type)&&recovery.visual.p+1e-6<recovery.progress)throw Error(id+' 삽입 뒤 캔슬 중 탄창을 다시 빼는 모션');
     for(const [side,arm]of [['L',m.armL],['R',m.armR]]){
      const depth=G.Guns.armOverlap(arm,arm.bE.position,arm.bW.position,36)*1000;
      if((active.has(arm.contactMode)||returning.has(arm.contactMode))&&depth>(worst?.depth||0))worst={side,mode:arm.contactMode,depth,elbowDepth:G.Guns.armOverlap(arm,arm.bE.position,arm.bW.position,36,true)*1000,frame:n,cur:arm.cur.toArray(),wrist:arm.bW.position.toArray()};
      // v116 기존 check-clearance와 같은 접촉 분류·3mm/10mm 기준을 사용한다.
      if(active.has(arm.contactMode))maxActive=Math.max(maxActive,depth);else if(returning.has(arm.contactMode))maxReturn=Math.max(maxReturn,depth);
      maxGap=Math.max(maxGap,arm.contactError);
     }
     m.root.traverse(o=>{if(!o.matrixWorld.elements.every(Number.isFinite))throw Error(id+' 취소 뒤 변환 오류');});
    }
    if(P.reload||P.reloadCancel||G.PoseRecovery.active||G.PoseRecovery.wasReload)throw Error(id+' 취소 복귀 미완료');
    if(P.a.weapons[P.a.cur].mag+P.a.ammo[d.ammo]!==before)throw Error(id+' 복귀 중 탄약 변화');
    const row={id,empty,fraction,fps,method,maxActive,maxReturn,maxGap,idleGap,worst};
    if(maxActive>3||maxReturn>10||maxGap>.025)failures.push(row);
    rows.push(row);
   }return {rows,failures};
  });
  fs.writeFileSync(report,JSON.stringify(result,null,2)+'\n');
  console.log('손·작동부 취소 복귀 '+result.motion.rows.length+'건, 실패 '+result.motion.failures.length+'건');
  assert.deepEqual(result.motion.failures,[],'취소 복귀 접촉 오류 — '+report);
  result.liveFire=await p.evaluate(()=>{
   const P=G.Player,I=G.Input,rows=[];
   for(const id of G.GUN_IDS)for(const when of ['early','inserted']){
    gunStudio.select(id,false);const w=P.a.weapons[P.a.cur],d=G.WEAPONS[id];P.startReload();
    for(let n=0;n<12;n++){P.time+=1/60;P.reloadLogic(1/60);P.updateCamera(1/60);}
    if(when==='inserted')for(let n=0;P.reload&&!P.reload.committed&&n<2400;n++){P.time+=1/144;P.reloadLogic(1/144);P.updateCamera(1/144);}
    P.a.ammo[d.ammo]=0;const before=w.mag;I.lmb=I.lmbHit=true;P.weaponsLogic(1/60,P.time);I.lmb=false;I.endFrame();
    for(let n=0;n<45;n++){P.time+=1/60;P.weaponsLogic(1/60,P.time);I.endFrame();P.updateCamera(1/60);}
    if(w.mag!==before-1||P.reload||P.reloadCancel)throw Error(id+' '+when+' 실제 사격·반동 연결 실패');rows.push({id,when});
   }return rows;
  });
  // v116 키 재지정과 키 반복 입력은 실제 브라우저 이벤트로 확인한다.
  await p.evaluate(()=>{gunStudio.select('ar7',false);G.paused=false;G.Input.locked=true;document.activeElement?.blur?.();});
  await p.keyboard.down('r');await p.evaluate(()=>{G.Player.weaponsLogic(1/60,G.Player.time);G.Input.endFrame();});
  await p.keyboard.down('r');await p.evaluate(()=>{G.Player.weaponsLogic(1/60,G.Player.time);G.Input.endFrame();if(!G.Player.reload)throw Error('누른 채 반복 입력으로 취소됨');});
  await p.keyboard.up('r');await p.keyboard.press('r');
  result.keyboard=await p.evaluate(()=>{G.Player.weaponsLogic(1/60,G.Player.time);G.Input.endFrame();if(G.Player.reload||!G.Player.reloadCancel)throw Error('실제 R 재입력 취소 실패');return true;});
  await p.evaluate(()=>{gunStudio.select('ar7',false);G.Settings.setBind('KeyR','KeyU');});
  for(let n=0;n<2;n++){await p.keyboard.press('u');await p.evaluate(()=>{G.Player.weaponsLogic(1/60,G.Player.time);G.Input.endFrame();});}
  result.remapped=await p.evaluate(()=>{const P=G.Player,ok=!P.reload&&!!P.reloadCancel&&G.Settings.label('KeyR')==='U';G.Settings.setBind('KeyR','KeyR');if(!ok)throw Error('재지정한 장전 키로 취소 실패');return true;});
  if(shots){fs.mkdirSync(shots,{recursive:true});for(const id of ['ar7','sr25','r45','s12','db2','mg60']){
   const frames=await p.evaluate(id=>{
    gunStudio.select(id,false);const P=G.Player,I=G.Input;P.startReload();
    for(let n=0;n<35;n++){P.time+=1/60;P.reloadLogic(1/60);P.updateCamera(1/60);}
    const before=gunStudio.image();I.hits.KeyR=true;P.weaponsLogic(1/60,P.time);I.endFrame();
    for(let n=0;n<30;n++){P.time+=1/60;P.weaponsLogic(1/60,P.time);I.endFrame();P.updateCamera(1/60);}
    return {before,after:gunStudio.image()};
   },id);for(const [name,body]of Object.entries(frames))fs.writeFileSync(path.join(shots,id+'-'+name+'.png'),Buffer.from(body,'base64'));
  }}
  result.errors=f.errors;assert.deepEqual(f.errors,[]);
 }finally{await f.close();}
 const mobile=await fixture({viewport:{width:844,height:390},contextOptions:{hasTouch:true,isMobile:true,userAgent:'Mozilla/5.0 (Linux; Android 14; SM-S721B) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0.0.0 Mobile Safari/537.36'}});
 try{
  const p=mobile.page;await p.evaluate(()=>{G.paused=false;G.Input.locked=true;});await p.waitForSelector('#touchUI.show');
  result.mobile=[];
  for(const id of await p.evaluate(()=>G.GUN_IDS)){
   await p.evaluate(id=>gunStudio.select(id,false),id);const button=p.locator('#touchUI [data-id="reload"]');
   await button.tap();await p.waitForFunction(()=>G.Input.hit('KeyR'));
   await p.evaluate(()=>{const P=G.Player;for(let n=0;n<12;n++){P.time+=1/60;P.weaponsLogic(1/60,P.time);G.Input.endFrame();P.updateCamera(1/60);}});await p.waitForFunction(()=>document.querySelector('#touchUI [data-id="reload"] span').textContent==='중단');
   await button.tap();await p.waitForFunction(()=>G.Input.hit('KeyR'));
   const row=await p.evaluate(()=>{const P=G.Player;P.weaponsLogic(1/60,P.time);G.Input.endFrame();if(P.reload||!P.reloadCancel)throw Error('터치 재입력 취소 실패');for(let n=0;n<30;n++){P.time+=1/60;P.weaponsLogic(1/60,P.time);G.Input.endFrame();P.updateCamera(1/60);}return {id:P.a.weapons[P.a.cur].id,mag:P.a.weapons[P.a.cur].mag,done:!P.reloadCancel};});
   assert(row.done);result.mobile.push(row);
  }
  // v117 실제 조이스틱을 끝까지 밀어 삽입된 탄을 유지한 채 모션을 끊고 발사한다.
  result.mobileSprint=[];const cdp=await p.context().newCDPSession(p);
  for(const id of await p.evaluate(()=>G.GUN_IDS)){
   const before=await p.evaluate(id=>{
    gunStudio.select(id,true);const P=G.Player,I=G.Input,w=P.a.weapons[P.a.cur],d=G.WEAPONS[id];P.startReload();
    for(let n=0;P.reload&&!P.reload.committed&&n<2400;n++){P.time+=1/144;P.reloadLogic(1/144);P.updateCamera(1/144);}
    if(!P.reload||w.mag<=0)throw Error(id+' 터치 삽입 후 캔슬 준비 실패');I.endFrame();
    return {mag:w.mag,total:w.mag+P.a.ammo[d.ammo]};
   },id);
   const box=await p.locator('#tStick').boundingBox(),x=box.x+box.width/2,y=box.y+box.height/2;
   await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x,y}]});
   await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x,y:y-box.height*.49}]});
   await p.evaluate(()=>{
    const P=G.Player,I=G.Input;if(!I.down('KeyW')||!I.down('ShiftLeft'))throw Error('실제 조이스틱 질주 입력 실패');
    P.time+=1/60;P.weaponsLogic(1/60,P.time);I.endFrame();
    if(P.reload||!P.reloadCancel?.late)throw Error('실제 조이스틱 삽입 후 캔슬 실패');
   });
   await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
   await p.evaluate(()=>{const P=G.Player;for(let n=0;n<30;n++){P.time+=1/60;P.weaponsLogic(1/60,P.time);G.Input.endFrame();P.updateCamera(1/60);}});
   const fireBox=await p.locator('#touchUI [data-id="fire"]').boundingBox();
   await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:fireBox.x+fireBox.width/2,y:fireBox.y+fireBox.height/2}]});
   const row=await p.evaluate(before=>{
    const P=G.Player,I=G.Input,w=P.a.weapons[P.a.cur],d=G.WEAPONS[w.id];if(!I.lmbHit)throw Error('실제 발사 터치 입력 실패');
    P.time+=1/60;P.weaponsLogic(1/60,P.time);I.endFrame();
    if(w.mag!==before.mag-1||w.mag+P.a.ammo[d.ammo]!==before.total-1)throw Error(w.id+' 터치 캔슬 뒤 실제 사격·탄약 보존 실패 '+JSON.stringify({before,mag:w.mag,reserve:P.a.ammo[d.ammo],time:P.time,nextFire:P.nextFire,cycle:P.cycleT}));
    return {id:w.id,inserted:before.mag,afterShot:w.mag};
   },before);await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});result.mobileSprint.push(row);
  }
  await cdp.detach();
  await p.waitForFunction(()=>document.querySelector('#touchUI [data-id="reload"] span').textContent==='장전');assert.deepEqual(mobile.errors,[]);result.mobileErrors=mobile.errors;
 }finally{await mobile.close();fs.writeFileSync(report,JSON.stringify(result,null,2)+'\n');}
 console.log('통과: R 재입력·키 반복·모바일 30종 터치 취소');console.log('PASS 모든 총기 장전 취소 — '+report);
})().catch(e=>{console.error(e);process.exitCode=1;});
