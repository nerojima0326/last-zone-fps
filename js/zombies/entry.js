// v109 선택한 모드의 코드·화면만 늦게 연결한다.
export async function load() {
  const css=document.createElement('link');css.rel='stylesheet';css.href=new URL('./zombie.css'+new URL(import.meta.url).search,import.meta.url).href;const style=new Promise((resolve,reject)=>{css.onload=resolve;css.onerror=()=>reject(Error('좀비 화면 스타일을 불러오지 못했습니다'));document.head.appendChild(css)});
  const url=new URL('./mode.js',import.meta.url);url.search=new URL(import.meta.url).search;
  let mode;
  try {
    // v113 코드·스타일이 모두 준비된 뒤에만 메뉴 프레임에 모드를 공개한다.
    const [{Mode},parts]=await Promise.all([import(url.href),Promise.all(['models','navigation','ai','mission','scene','audio','ui','quarantine-map','guidance'].map(name=>import(new URL('./'+name+'.js'+url.search,import.meta.url).href))),style]);
    mode=Mode;Mode.modules={Models:parts[0].Models,Nav:parts[1].Nav,Brain:parts[2].Brain,TYPES:parts[2].TYPES,Combat:parts[2].Combat,Crowd:parts[2].Crowd,DIFFICULTIES:parts[3].DIFFICULTIES,STAGES:parts[3].STAGES,layout:parts[3].layout,Scene:parts[4].Scene,Sound:parts[5].Sound,HUD:parts[6].HUD,Map:parts[7].WorldMap,Guidance:parts[8].Guidance};
    window.G.ZombieMode=Mode;await Mode.mount();return Mode;
  } catch(error) {
    css.remove();if(mode&&window.G.ZombieMode===mode)delete window.G.ZombieMode;throw error;
  }
}
