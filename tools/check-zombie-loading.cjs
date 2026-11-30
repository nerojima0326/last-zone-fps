// v113 느린 모바일 로딩·전송 실패·재시도 중에도 메뉴 프레임을 실제로 실행한다.
require('./artifact-paths.cjs');
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),os=require('node:os'),fixture=require('./optimize/browser-fixture.cjs');
const root=path.resolve(__dirname,'..'),out=path.resolve(process.env.ZOMBIE_OUT||path.join(os.tmpdir(),'last-zone-zombie-loading-'+Date.now()));
if(out===root||out.startsWith(root+path.sep))throw Error('검사 산출물은 저장소 밖에 저장하세요');fs.mkdirSync(out,{recursive:true});
const rows=[],captures=[],check=(name,value,detail)=>{assert(value,name+(detail?' · '+JSON.stringify(detail):''));rows.push({name,status:'통과',...(detail?{detail}:{})});console.log('통과',name)};
const latch=()=>{let resolve;const promise=new Promise(r=>resolve=r);return{promise,resolve}};
const mobile={isMobile:true,hasTouch:true,userAgent:'Mozilla/5.0 (Linux; Android 14; SM-S721B) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36'};
async function open(options){const runtimeErrors=[],networkErrors=[],f=await fixture({...options,route:async p=>{
 p.on('console',m=>{if(m.type()!=='error')return;const text=m.text();if(/Failed to fetch dynamically imported module|error loading dynamically imported module|좀비 화면 스타일을 불러오지 못했습니다/i.test(text))networkErrors.push(text);else if(/TypeError|ReferenceError|RangeError|Cannot read properties/.test(text))runtimeErrors.push(text)});
 await p.addInitScript(()=>{window.zLoadingFrames=0;function tick(){zLoadingFrames++;requestAnimationFrame(tick)}requestAnimationFrame(tick)});await options.route(p);
 }});return{...f,runtimeErrors,networkErrors}}
async function frames(p){const start=await p.evaluate(()=>zLoadingFrames);await p.waitForFunction(start=>zLoadingFrames>=start+4,start,{timeout:15000});return p.evaluate(()=>({frames:zLoadingFrames,error:document.getElementById('errorBox').textContent,exposed:!!G.ZombieMode,preparing:G.preparing,mobile:document.documentElement.classList.contains('mobile')}))}
async function clean(f){const box=await f.page.locator('#errorBox').textContent();assert.equal(box,'','메뉴 오류 패널 없음');assert.deepEqual(f.errors,[]);assert.deepEqual(f.runtimeErrors,[])}
async function snapshot(p,name){const file=path.join(out,name+'.jpg');await p.screenshot({path:file,quality:80});captures.push(file)}
(async()=>{
 // v113 의존 코드를 보류한 상태에서도 휴대폰 메뉴가 여러 프레임 갱신돼야 한다.
 let gate=latch(),arrived=latch(),f;try{
  f=await open({viewport:{width:844,height:390},contextOptions:mobile,route:p=>p.route(/\/js\/zombies\/quarantine-map\.js(?:\?|$)/,async r=>{arrived.resolve();await gate.promise;await r.continue()})});const p=f.page;
  check('일반 첫 로딩에 좀비 파일 요청 없음',!f.requests.some(url=>url.includes('/zombies/')));
  await p.click('[data-family=zombie]');await arrived.promise;const slow=await frames(p);await snapshot(p,'slow-module-mobile-844x390');
  check('모바일 지연 로딩 중 미완성 모드 공개·반복 오류 없음',slow.mobile&&!slow.exposed&&!slow.preparing&&!slow.error,slow);await clean(f);
  await p.click('[data-family=battle]');gate.resolve();await p.evaluate(()=>G.zombieReady.then(()=>true));await frames(p);
  check('로딩 중 일반 선택을 늦게 끝난 좀비 요청이 덮어쓰지 않음',await p.evaluate(()=>G.UI.opts.mode==='battle'&&!!G.ZombieMode.modules.Map&&!G.World.missionMap&&!G.ZombieMode.modules.Map.active));
  const cache=await p.evaluate(async()=>{const a=G.loadZombieMode(),b=G.loadZombieMode(),[x,y]=await Promise.all([a,b]);return{same:a===b&&x===y,menus:document.querySelectorAll('#zombieMenu').length,huds:document.querySelectorAll('#zMission').length,styles:[...document.querySelectorAll('link[rel=stylesheet]')].filter(l=>l.href.includes('/zombies/zombie.css')).length}});
  check('중복 로딩 요청은 같은 모드·화면·스타일을 재사용',cache.same&&cache.menus===1&&cache.huds===1&&cache.styles===1,cache);
  await p.click('[data-family=zombie]');await p.waitForFunction(()=>G.ZombieMode.modules.Map.active&&!G.ZombieMode.modules.Map.changing&&!document.getElementById('startBtn').disabled,null,{timeout:180000});
  check('느린 로딩 후 전용 맵·난이도·시작 버튼 정상',await p.evaluate(()=>G.UI.opts.mode==='zombie'&&G.ZombieMode.modules.Map.active&&document.getElementById('zDifficulty').options.length===4&&document.getElementById('startBtn').textContent==='미션 시작'));
  await snapshot(p,'ready-mobile-844x390');await p.click('[data-family=battle]');await p.waitForFunction(()=>!G.World.missionMap);await clean(f);
 }finally{gate.resolve();if(f)await f.close()}
 // v113 CSS와 JS를 차례로 실패시켜 재선택이 실패한 모듈 캐시를 벗어나는지 확인한다.
 gate=latch();arrived=latch();f=null;const finished=new Set(),urls=[];try{
  f=await open({viewport:{width:960,height:540},route:async p=>{
   p.on('requestfinished',r=>{const u=new URL(r.url());if(/\/js\/zombies\/(mode|models|navigation|ai|mission|scene|audio|ui|quarantine-map|guidance)\.js$/.test(u.pathname))finished.add(u.pathname)});
   await p.route(/\/js\/zombies\/zombie\.css(?:\?|$)/,async r=>{const u=new URL(r.request().url());urls.push(u.href);if(!u.searchParams.has('retry')){arrived.resolve();await gate.promise;await r.fulfill({status:503,contentType:'text/css',body:''})}else await r.continue()});
   await p.route(/\/js\/zombies\/quarantine-map\.js(?:\?|$)/,async r=>{const u=new URL(r.request().url());urls.push(u.href);if(u.searchParams.get('retry')==='1')await r.fulfill({status:503,contentType:'application/javascript',body:''});else await r.continue()});
  }});const p=f.page;await p.click('[data-family=zombie]');await arrived.promise;
  const start=Date.now();while(finished.size<10&&Date.now()-start<15000)await new Promise(r=>setTimeout(r,50));check('스타일 지연 전에 제어 코드 10개 로딩 완료',finished.size===10,finished.size);
  const slow=await frames(p);await snapshot(p,'slow-style-desktop-960x540');check('코드가 먼저 도착해도 스타일 준비 전 모드 공개 없음',!slow.exposed&&!slow.error,slow);await clean(f);
  gate.resolve();await p.waitForFunction(()=>G.zombieReady===null&&G.zombieLoadRetry===1);
  const failed=()=>({global:!!G.ZombieMode,menus:document.querySelectorAll('#zombieMenu,#zMission').length,styles:[...document.querySelectorAll('link[rel=stylesheet]')].filter(l=>l.href.includes('/zombies/zombie.css')).length,error:document.getElementById('errorBox').textContent});
  let state=await p.evaluate(failed);check('스타일 전송 실패 뒤 미완성 객체·화면·스타일 정리',!state.global&&!state.menus&&!state.styles&&!state.error,state);await clean(f);
  await p.click('[data-family=zombie]');await p.waitForFunction(()=>G.zombieReady===null&&G.zombieLoadRetry===2);state=await p.evaluate(failed);
  check('의존 JS 전송 실패도 프레임 오류 없이 다시 선택 가능',!state.global&&!state.menus&&!state.styles&&!state.error,state);await clean(f);
  await p.click('[data-family=zombie]');await p.click('[data-family=battle]');await p.waitForFunction(()=>G.ZombieMode?.modules?.Map);await p.evaluate(()=>G.zombieReady.then(()=>true));await frames(p);
  const retry=await p.evaluate(()=>({mode:G.UI.opts.mode,active:!!G.World.missionMap,menus:document.querySelectorAll('#zombieMenu').length,huds:document.querySelectorAll('#zMission').length,styles:[...document.querySelectorAll('link[rel=stylesheet]')].filter(l=>l.href.includes('/zombies/zombie.css')).length,retries:G.zombieLoadRetry}));
  check('실패 캐시와 분리한 주소로 재시도 성공·중복 화면 없음',retry.mode==='battle'&&!retry.active&&retry.menus===1&&retry.huds===1&&retry.styles===1&&urls.some(url=>new URL(url).searchParams.get('retry')==='2'),retry);
  await snapshot(p,'retry-ready-desktop-960x540');await clean(f);
  check('의도한 스타일·JS 전송 실패만 처리',f.networkErrors.length===2,f.networkErrors);
  fs.writeFileSync(process.env.REPORT||path.join(out,'loading.json'),JSON.stringify({rows,captures,urls,networkErrors:f.networkErrors,runtimeErrors:f.runtimeErrors,errors:f.errors},null,2));
 }finally{gate.resolve();if(f)await f.close()}
 console.log('PASS 좀비 느린 로딩·실패·재시도 '+rows.length+'개');
})().catch(e=>{console.error(e);process.exitCode=1});
