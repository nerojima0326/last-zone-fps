// v117 장전캔슬은 삽입된 탄을 유지하며 실제 첫 사격을 앞당겨야 한다.
require('./artifact-paths.cjs');
const fs=require('fs'),path=require('path'),assert=require('assert'),fixture=require('./expanded-motion-fixture.cjs');
const report=path.resolve(process.env.REPORT||'/tmp/lz-reload-timing.json');
(async()=>{
 const fallback=process.env.MOTION_FALLBACK==='1',f=await fixture({base:process.env.BASE,fallback}),result={base:process.env.BASE||'수정본',fallback};
 try{
  result.logic=await f.page.evaluate(()=>{
   const P=G.Player,I=G.Input,a=P.a,originalFire=P.fire,originalClick=G.Audio.click,rows=[],failures=[];let fired=0;
   const fail=(ok,msg)=>{if(!ok)throw Error(msg)};
   const equip=(id,empty,reserve=100)=>{
    P.init(a);I.reset();const d=G.WEAPONS[id];a.alive=true;a.knocked=false;a.cur=d.cls;a.weapons[a.cur]={id,mag:empty?0:Math.max(1,Math.floor(d.mag/2)),attachments:{}};a.ammo[d.ammo]=reserve;fired=0;P.startReload();return a.weapons[a.cur];
   };
   const tick=dt=>{P.time+=dt;P.weaponsLogic(dt,P.time);I.endFrame();};
   const loaded=(w,initial,dt)=>{for(let n=0;P.reload&&w.mag===initial&&n<40/dt;n++){P.time+=dt;P.reloadLogic(dt);}return P.time;};
   P.fire=(d,w)=>{fail(!P.reload&&!P.reloadCancel&&!P.sw,'복귀 전 사격');w.mag--;fired++;};G.Audio.click=()=>{};
   try{
    for(const id of G.GUN_IDS)for(const empty of [false,true])for(const fps of [30,60,144]){
     const dt=1/fps,d=G.WEAPONS[id];equip(id,empty);let full=0;
     while(P.reload&&full<40){P.reloadLogic(dt);full+=dt;}fail(!P.reload,id+' 정상 장전 종료');
     for(const action of ['sprint','swap'])try{
      const w=equip(id,empty),initial=w.mag,total=w.mag+a.ammo[d.ammo],insert=loaded(w,initial,dt);
      fail(w.mag>initial&&!!P.reload,id+' 삽입 뒤 후반 모션 중 탄약 반영 안 됨');
      const inserted=w.mag;
      if(action==='sprint')I.keys.KeyW=I.keys.ShiftLeft=true;
      else P.switchTo('melee');
      tick(dt);I.lmb=false;
      fail(!P.reload,id+' '+action+' 입력으로 후반 모션 취소 안 됨');
      fail(w.mag===inserted,id+' '+action+' 삽입 탄 소실');
      if(action==='swap'){P.switchTo(d.cls);fail(P.sw?.returning,id+' 빠른 재선택 복귀');}
      for(let n=0;!fired&&n<fps*3;n++){
       if(!P.reloadCancel&&!P.sw){I.keys.KeyW=I.keys.ShiftLeft=false;I.lmb=I.lmbHit=true;}
       tick(dt);I.lmb=false;
      }
      fail(fired===1,id+' '+action+' 캔슬 뒤 한 발 사격');
      fail(w.mag+a.ammo[d.ammo]===total-1,id+' '+action+' 탄약 총량 보존');
      fail(P.time<full,id+' '+action+' 캔슬이 정상 장전보다 빠르지 않음');
      rows.push({id,empty,fps,action,initial,inserted,insertMs:Math.round(insert*1000),normalMs:Math.round(full*1000),shotMs:Math.round(P.time*1000),savedMs:Math.round((full-P.time)*1000)});
     }catch(e){failures.push({id,empty,fps,action,error:e.message});}
    }
    if(failures.length)return {rows,failures};
    const edges=[];
    for(const id of G.GUN_IDS)for(const empty of [false,true]){
     const d=G.WEAPONS[id],w=equip(id,empty,2),initial=w.mag,total=initial+2;
     P.reloadLogic(1/240);P.cancelReload();fail(w.mag===initial&&w.mag+a.ammo[d.ammo]===total,id+' 삽입 전 중단 탄약 지급 금지');
     while(P.reloadCancel)tick(1/144);P.startReload();loaded(w,initial,1/144);
     fail(P.reload&&w.mag>initial,id+' 부족한 예비탄 삽입');const inserted=w.mag;
     P.cancelReload();while(P.reloadCancel)tick(1/144);
     for(let n=0;n<5;n++){P.switchTo('melee');tick(1/144);P.switchTo(d.cls);while(P.sw)tick(1/144);}
     fail(w.mag===inserted&&w.mag+a.ammo[d.ammo]===total,id+' 반복 재선택 탄 복제 금지');
     P.startReload();for(let n=0;P.reload&&n<6000;n++)P.reloadLogic(1/144);
     fail(w.mag+a.ammo[d.ammo]===total,id+' 중단 후 재장전 탄 보존');edges.push({id,empty,reserve:2});
    }
    for(const held of ['ads','sprint']){
     const w=equip('ar7',true);P.cancelReload(true);
     if(held==='ads')I.rmb=true;else I.keys.KeyW=I.keys.ShiftLeft=true;
     tick(1/60);P.startReload();for(let n=0;n<10;n++)tick(1/60);
     fail(P.reload&&w.mag===0,'이미 누르던 '+held+' 입력으로 새 장전 취소 금지');edges.push({held});
    }
    return {rows,failures,edges};
   }finally{P.fire=originalFire;G.Audio.click=originalClick;P.init(a);I.reset();}
  });
  result.errors=f.errors;fs.mkdirSync(path.dirname(report),{recursive:true});fs.writeFileSync(report,JSON.stringify(result,null,2)+'\n');
  assert.deepEqual(result.logic.failures,[],result.logic.failures.slice(0,6).map(x=>x.error).join('\n'));
  assert.deepEqual(f.errors,[]);
  console.log('PASS 30종 삽입 후 캔슬 '+result.logic.rows.length+'건, 탄약·입력 예외 '+result.logic.edges.length+'건 — '+report);
 }finally{await f.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
