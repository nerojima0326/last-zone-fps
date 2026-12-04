// player.js — 플레이어 조작: 이동, 사격, 정조준, 재장전, 투척, 치료, 소생, 강하, 관전
(function () {
'use strict';
const THREE = window.THREE, G = window.G, U = G.U;
const V3 = THREE.Vector3;
const BASE_FOV = 80;
const _f = new V3(), _r = new V3(), _d = new V3(), _m = new V3(), _e = new V3(), _u = new V3(), _c = new V3(), _q = new V3();
const SLOT_ORDER = ['rifle', 'shotgun', 'pistol', 'throw', 'melee'];

const P = G.Player = {
  a: null, sens: 1, adsSens: 1, scopeSens: 1, fov: 80, invertY: false,
  init(actor) {
    if(this.reload||this.reloadCancel)this.cancelReload(true); // v116 이전 판의 장전음·복귀 예약 해제
    this.a = actor;
    G.PoseRecovery?.reset();
    G.WeaponObstruction?.reset(G.VM);
    this.ads = 0; this.nextFire = 0; this.lastShot = -9; this.recoilAcc = 0;
    this.reload = null; this.reloadCancel = null; this.autoReload = null; this.sw = null; this.raise = 1; this.pumpT = -1; this.punchT = -1; this.cycleT = -1;
    this.scopeView = 0; this.breath = 1; this.breathLock = false; this.swayT = 0; this._rl = {};
    this.throwSt = null; this.throwKind = 'frag';
    this.heal = null; this.revive = null;
    this.bloom = 0; this.fireMode = 'auto'; this.reloadSprintHeld = false;
    this.camY = 0; this.landDip = 0; this.stepPhase = 0; this.stepDist = 0; this.camKick = 0;
    this.flashAmt = 0; this.flashHold = 0;
    this.orbitYaw = 0; this.orbitPitch = -0.3; this.specIdx = 0; this.specTarget = null;
    this.dropT = 0; this.indoor = 0; this.indoorT = 0;
    this.melee = null; this.knifeSeen = null;
    this.prompt = ''; this.lootTarget = null; this.reviveTarget = null;
    this.lean = 0; this.vault = null; this.vehicle = null; this.killcam = null;
    this.vehicleView='third';this.vehicleLookYaw=0;this.vehicleLookPitch=-.12;
    this.camMode = 'plane';
    this.time = 0;
  },
  look(scale) {
    const I = G.Input, a = this.a;
    // 조준 감도: 배율 조준경이면 scopeSens, 그 외 정조준은 adsSens (설정)
    const m = this.scopeView > 0.5 ? this.scopeSens : U.lerp(1, this.adsSens, U.clamp(this.ads, 0, 1));
    const k = 0.0022 * this.sens * scale * m;
    a.yaw -= I.mdx * k;
    a.pitch = U.clamp(a.pitch - this.lookY() * k, -1.45, 1.45);
  },
  lookY() { return G.Input.mdy * (this.invertY ? -1 : 1); },
  update(dt) {
    const a = this.a;
    if(this.autoVehicle!==this.vehicle){if(this.vehicle)G.qualityTransition?.('차량 탑승',3);this.autoVehicle=this.vehicle;} // v108 초기 준비 제외
    this.time += dt;
    if (!a.alive || a.knocked || a.state !== 'ground' || this.vehicle) { this.melee = null; a.melee = null; this.knifeSeen = null; }
    G.lodZoom = 1;
    if (!a.alive) { this.updateSpectate(dt); this.updateFlash(dt); return; }
    if (a.state === 'plane') this.updatePlane(dt);
    else if (a.state === 'freefall' || a.state === 'chute') this.updateDrop(dt);
    else this.updateGround(dt);
    this.updateFlash(dt);
    G.Audio.setListener(G.camera.position, this.camMode === 'fp' ? a.yaw : this.orbitYaw);
  },

  /* ---------------- 비행기 ---------------- */
  updatePlane(dt) {
    const I = G.Input, cam = G.camera, pl = G.Game.plane;
    this.camMode = 'plane';
    this.orbitYaw -= I.mdx * 0.003 * this.sens; this.orbitPitch = U.clamp(this.orbitPitch - this.lookY() * 0.003 * this.sens, -1.2, 0.5);
    const dist = 44;
    _c.set(Math.sin(this.orbitYaw) * Math.cos(this.orbitPitch), -Math.sin(this.orbitPitch), Math.cos(this.orbitYaw) * Math.cos(this.orbitPitch)).multiplyScalar(dist);
    cam.position.copy(pl.pos).add(_c);
    cam.lookAt(pl.pos);
    cam.fov = U.damp(cam.fov, 70, 5, dt); cam.updateProjectionMatrix();
    G.VM.set(null);
    if (I.hit('KeyF') && G.Game.planeCanJump()) G.Game.jump(this.a);
    G.Audio.setLoop('plane', 0.5);
    G.Audio.setLoop('wind', 0.05);
  },

  /* ---------------- 강하 ---------------- */
  updateDrop(dt) {
    const I = G.Input, a = this.a, cam = G.camera, W = G.World;
    this.camMode = 'drop';
    this.dropT += dt;
    this.orbitYaw -= I.mdx * 0.0028 * this.sens;
    this.orbitPitch = U.clamp(this.orbitPitch - this.lookY() * 0.0028 * this.sens, -1.3, 0.6);
    a.yaw = this.orbitYaw; a.pitch = 0;
    const fwd = (I.down('KeyW') ? 1 : 0) - (I.down('KeyS') ? 1 : 0), str = (I.down('KeyD') ? 1 : 0) - (I.down('KeyA') ? 1 : 0);
    _f.set(-Math.sin(a.yaw), 0, -Math.cos(a.yaw)); _r.set(Math.cos(a.yaw), 0, -Math.sin(a.yaw));
    const gh = W.ground(a.pos.x, a.pos.z, a.pos.y, 0.3, 0.5);
    const agl = a.pos.y - Math.max(gh, W.waterAt(a.pos.x, a.pos.z));
    _u.copy(a.pos);
    if (a.state === 'freefall' && ((I.hit('KeyF') && agl < 260 && this.dropT > 1) || agl < 110)) G.Game.openChute(a);
    const fast = I.down('ShiftLeft') || I.down('ShiftRight');
    G.Airborne.tick(a, dt, fast, fwd, str);
    const dive = a.air?.dive || 0;
    let hs, vs;
    if (a.state === 'freefall') {
      hs = U.lerp(fwd > 0 ? 34 : fwd < 0 ? 5 : 15, fwd > 0 ? 38 : fwd < 0 ? 8 : 22, dive);
      vs = U.lerp(fwd > 0 ? -62 : fwd < 0 ? -40 : -48, -82, dive);
      G.Audio.setLoop('wind', U.clamp(-a.vel.y / 85, 0.2, 1));
    } else {
      hs = U.lerp(fwd > 0 ? 13 : fwd < 0 ? 3 : 8, fwd > 0 ? 18 : fwd < 0 ? 4 : 12, dive);
      vs = U.lerp(fwd > 0 ? -8.5 : -5.2, -14, dive);
      G.Audio.setLoop('wind', U.lerp(.15, .45, dive));
    }
    _d.copy(_f).multiplyScalar(hs).addScaledVector(_r, str * (a.state === 'freefall' ? 9 : 5));
    G.Airborne.velocity(a, dt, _d.x, _d.z, vs);
    a.pos.addScaledVector(a.vel, dt);
    const lim = W.HALF - 5; a.pos.x = U.clamp(a.pos.x, -lim, lim); a.pos.z = U.clamp(a.pos.z, -lim, lim);
    G.Audio.setLoop('plane', G.Game.plane && G.Game.plane.mesh.visible ? 0.4 * 120 / (120 + G.Game.plane.pos.distanceTo(a.pos)) : 0);
    const g2 = W.ground(a.pos.x, a.pos.z, a.pos.y + 0.5, 0.3, 0.6);
    if (a.pos.y <= g2 + 0.02 || (a.pos.y < W.waterAt(a.pos.x, a.pos.z) - 1.2)) { G.Game.land(a); this.onLand(); return; }
    // 3인칭 카메라
    const open = a.state === 'chute' ? (a.air?.open ?? 1) : 0;
    const framing = a.state === 'chute' ? U.smoothstep(0, .28, a.air?.deployT ?? 2) : 0;
    const dist = U.lerp(7 + dive * .7, 11, framing);
    _c.set(Math.sin(this.orbitYaw) * Math.cos(this.orbitPitch), -Math.sin(this.orbitPitch) + 0.15, Math.cos(this.orbitYaw) * Math.cos(this.orbitPitch)).multiplyScalar(dist);
    _e.copy(a.pos); _e.y += U.lerp(1, 2.6, framing);
    _c.add(_e);
    // 이동량은 즉시 따라가고 시점 간격만 보간해 급강하 때 몸이 작아지는 것을 막는다.
    const follow = 1 - Math.exp(-dt * 12);
    cam.position.add(a.pos).sub(_u);
    cam.position.lerp(_c, follow);
    cam.lookAt(_e);
    cam.fov = U.damp(cam.fov, U.lerp(85 + dive * 6, 75 + dive * 3, open), 4, dt); cam.updateProjectionMatrix();
    G.VM.set(null);
    this.altitude = agl;
  },
  onLand() {
    const a = this.a;
    G.qualityTransition?.('착지',3); // v108 착지 부하를 품질 하향 판단에서 제외
    a.pitch = 0; this.camY = a.pos.y + a.eyeH();
    a.cur = a.bestGun();
    this.raise = 0; this.sw = { t: 0.2, to: a.cur };
    G.Audio.setLoop('wind', 0); G.Audio.setLoop('plane', 0);
    G.Audio.click('land');
    this.landDip = 1;
  },

  /* ---------------- 지상 ---------------- */
  updateGround(dt) {
    const I = G.Input, a = this.a, cam = G.camera, W = G.World, now = this.time;
    if (this.vehicle) { G.Vehicles.drive(this, dt); return; }
    this.camMode = 'fp';
    const inst = a.weapons[a.cur], def = inst ? G.WEAPONS[inst.id] : G.WEAPONS[a.cur];
    const isGun = !!inst && def && def.pellets;
    // 시점
    this.look(cam.fov / this.fov);
    if (this.vault) { this.vaultLogic(dt); return; }
    if (now - this.lastShot > 0.14 && this.recoilAcc > 0) {
      const r = Math.min(this.recoilAcc, dt * 0.45);
      a.pitch -= r * 0.75; this.recoilAcc -= r;
    }
    // 이동
    const fwd = (I.down('KeyW') ? 1 : 0) - (I.down('KeyS') ? 1 : 0), str = (I.down('KeyD') ? 1 : 0) - (I.down('KeyA') ? 1 : 0);
    if (I.hit('KeyC') && !a.knocked) {
      if (a.prone) { if (G.Physics.canStand(a, 1.27)) { a.prone = false; a.crouch = true; } }
      else if (a.crouch) { if (G.Physics.canStand(a)) a.crouch = false; } else a.crouch = true;
    }
    // 엎드리기 (Z): 물속·공중에서는 불가
    if (I.hit('KeyZ') && !a.knocked) {
      if (a.prone) { if (G.Physics.canStand(a)) a.prone = false; else if (G.Physics.canStand(a, 1.27)) { a.prone = false; a.crouch = true; } }
      else if (a.onGround && !a.inWater) { a.prone = true; a.crouch = false; this.cancelHeal(); }
    }
    if (a.prone && (a.knocked || a.inWater)) a.prone = false;
    const sprint = I.down('ShiftLeft') && fwd > 0 && this.ads < 0.3 && !a.crouch && !a.prone && !a.knocked && !this.heal && !this.reload && !this.reloadCancel && !(I.lmb && isGun);
    this.sprinting = sprint;
    // 기울이기 (Q/E): 달리는 중·기절 중에는 풀린다
    const wantLean = sprint || a.knocked || !a.onGround ? 0 : (I.down('KeyE') ? 1 : 0) - (I.down('KeyQ') ? 1 : 0);
    this.lean = U.damp(this.lean, wantLean, 12, dt);
    let speed = a.knocked ? 1.1 : a.prone ? 0.95 : sprint ? 6.8 : a.crouch ? 2.3 : 4.6;
    if (Math.abs(this.lean) > 0.5) speed *= 0.8;
    if (this.ads > 0.5) speed *= 0.62;
    if (this.heal) speed = Math.min(speed, 1.6);
    if (this.revive) speed = 0;
    if(G.Game.zombie){if(G.ZombieMode.carry!==null)speed=Math.min(speed,3.2);if(G.ZombieMode.hold)speed=Math.min(speed,1);if(G.ZombieMode.grabbed)speed*=.25;}
    if (a.swimming) speed = sprint ? 3.6 : 2.6;
    else if (a.inWater) speed *= 0.75;
    _f.set(-Math.sin(a.yaw), 0, -Math.cos(a.yaw)); _r.set(Math.cos(a.yaw), 0, -Math.sin(a.yaw));
    _d.set(0, 0, 0).addScaledVector(_f, fwd).addScaledVector(_r, str);
    if (_d.lengthSq() > 0) _d.normalize().multiplyScalar(speed);
    const acc = a.onGround ? 48 : 7;
    a.vel.x = approach(a.vel.x, _d.x, acc * dt); a.vel.z = approach(a.vel.z, _d.z, acc * dt);
    if (I.hit('Space') && a.onGround && !a.knocked && !a.swimming) {
      if (a.prone) { if (G.Physics.canStand(a)) a.prone = false; else if (G.Physics.canStand(a, 1.27)) { a.prone = false; a.crouch = true; } }
      else if (a.crouch) { if (G.Physics.canStand(a)) a.crouch = false; }
      else if (this.tryVault()) { this.cancelHeal(); return; }
      else { a.vel.y = 7.2; this.cancelHeal(); }
    }
    G.Physics.move(a, dt);
    if (a.landV < -6) {
      this.landDip = U.clamp(-a.landV / 16, 0.3, 1);
      G.Audio.click('land');
      if (a.landV < -15) G.Game.damage(a, (-a.landV - 15) * 7, null, 'fall', false, a.pos, null);
    }
    // Contacts follow actual travel, not intended velocity against a wall.
    const gait = G.Locomotion?.tick(a, dt, sprint);
    if (gait) this.stepPhase = gait.phase;
    // 실내 판정 (뷰모델 조명용)
    this.indoorT -= dt;
    if (this.indoorT <= 0) { this.indoorT = 0.25; this.indoorTarget = W.covered(a.pos.x, a.pos.y + 2, a.pos.z) ? 1 : 0; }
    this.indoor = U.damp(this.indoor, this.indoorTarget || 0, 4, dt);

    if (!a.knocked) this.weaponsLogic(dt, now);
    else { this.ads = 0; this.scopeView = 0; this.cancelReload(true); this.abortThrow(); this.heal = null; this.cycleT = -1; }
    this.interact(dt);
    this.healLogic(dt);
    this.updateCamera(dt);
  },
  weaponsLogic(dt, now) {
    const I = G.Input, a = this.a;
    const reloading=this.reload,sprint=I.down('ShiftLeft')&&I.down('KeyW')&&!I.down('KeyS')&&!a.crouch&&!a.prone&&!a.knocked&&!this.heal;
    const sprintHit=sprint&&!this.reloadSprintHeld;this.reloadSprintHeld=sprint; // v117 모바일 스틱도 새 질주 입력만 장전을 끊는다
    const cancel=this.reloadCancel,cancelShot=this.reloadCancelLogic(dt); // v116 손·작동부 복귀 뒤 예약한 한 발만 허용
    // 슬롯
    if (I.hit('Digit1')) this.switchTo('rifle');
    if (I.hit('Digit2')) this.switchTo('shotgun');
    if (I.hit('Digit3')) this.switchTo('pistol');
    if (I.hit('Digit4') && !this.throwSt) { if (a.cur === 'throw') this.cycleThrow(); else this.switchTo('throw'); }
    if (I.hit('Digit5')) G.Knives.cycle(this);
    if (I.wheel !== 0 && !this.throwSt) {
      const avail = SLOT_ORDER.filter(s => s === 'melee' || (s === 'throw' ? a.throwCount() > 0 : !!a.weapons[s]));
      if (avail.length) {
        let i = avail.indexOf(this.sw ? this.sw.to : a.cur);
        i = (i + (I.wheel > 0 ? 1 : -1) + avail.length) % avail.length;
        this.switchTo(avail[i]);
      }
    }
    // v65 G: 누르고 있는 동안 들고 있다가 떼면 던진다 (총을 든 채 빠른 투척)
    if (I.hit('KeyG') && !this.throwSt && a.throwCount() > 0) {
      if (a.throwables[this.throwKind] <= 0) this.cycleThrow();
      this.startThrow(false, a.cur !== 'throw', 'KeyG');
    }
    if (I.hit('KeyB')) { const d = a.wdef(a.cur); if (d && d.auto) { this.fireMode = this.fireMode === 'auto' ? 'single' : 'auto'; G.Audio.click('switch'); } }
    if (I.hit('KeyV')) this.cycleScope();
    // v65 투척물을 들고 있으면 R = 안전핀 뽑기 (타이머 시작)
    if (I.hit('KeyR')) { if (this.throwSt) this.pullPin(); else if(this.reload)this.cancelReload(); else this.startReload(); }
    if (I.hit('KeyH')) this.startHeal();

    // 교체
    if (this.sw) {
      this.sw.t += dt;
      const t = this.sw.t;
      if(this.sw.returning){
        this.raise=U.lerp(this.sw.from,1,U.smoothstep(0,.12,t));
        if(t>=.12){this.sw=null;this.raise=1;}
      }else{
        if (t >= 0.2 && a.cur !== this.sw.to) { a.cur = this.sw.to; if (a.cur === 'throw') G.VM.setThrowKind(this.throwKind); }
        this.raise = t < 0.2 ? (this.sw.from ?? 1) * (1 - U.smoothstep(0, .2, t)) : U.smoothstep(.2, .46, t);
        if (t >= 0.46) { this.sw = null; this.raise = 1; }
      }
    }
    const inst = a.weapons[a.cur], def = inst ? G.WEAPONS[inst.id] : G.WEAPONS[a.cur];
    const isGun = !!inst && !!def && !!def.pellets;
    if (this.autoReload && now >= this.autoReload.at) {
      if (this.autoReload.weapon === inst && inst.mag === 0 && !this.heal) this.startReload();
      this.autoReload = null;
    }
    // 정조준. v46: 볼트를 당기는 동안에도 조준 버튼을 누르고 있으면 조준(배율)을 유지한다
    const wantAds = I.rmb && isGun && !this.sw && !this.reload && !this.reloadCancel && !this.sprinting && a.cur !== 'throw' && !G.WeaponObstruction?.blocked;
    const zoom = isGun ? this.zoomOf(inst, def) : 1;
    this.ads = approach(this.ads, wantAds ? 1 : 0, dt / ((isGun ? def.adsTime * (G.Attachments?.modifiers(inst).ads || 1) : 0.17) + (zoom > 1 ? 0.06 : 0)));
    this.scopeView = zoom > 1 ? U.smoothstep(0.8, 1, this.ads) : 0;
    // 숨 참기 (배율 조준 중 Shift): 흔들림이 줄어든다
    const hold = zoom > 1 && this.ads > 0.8 && I.down('ShiftLeft') && !this.breathLock && this.breath > 0;
    this.holding = hold;
    if (hold) { this.breath = Math.max(0, this.breath - dt / 5); if (this.breath <= 0) this.breathLock = true; }
    else { this.breath = Math.min(1, this.breath + dt / 4); if (this.breath > 0.6) this.breathLock = false; }
    this.bloom = Math.max(0, this.bloom - dt * 0.07);
    this.camKick = U.damp(this.camKick, 0, 12, dt);
    // 재장전
    if (this.reload) this.reloadLogic(dt);
    if(this.reload&&this.reload===reloading&&sprintHit)this.cancelReload(); // v117 새 질주 입력으로 삽입 뒤 후반 모션을 끊는다
    // 펌프
    if (this.pumpT >= 0) {
      const prev = this.pumpT;
      this.pumpT += dt;
      if(prev<0.18&&this.pumpT>=0.18)G.Audio.click('open',inst?.id);
      if(prev<0.50&&this.pumpT>=0.50)G.Audio.click('close',inst?.id);
      if (prev < 0.3 && this.pumpT >= 0.3) this.ejectShell(true);
      if (this.pumpT > 0.6) this.pumpT = -1;
    }
    // 볼트 조작 (볼트액션)
    if (this.cycleT >= 0) {
      const cyc = (isGun && def.cycle) || 0.9, c0 = this.cycleT / cyc;
      this.cycleT += dt;
      const c1 = this.cycleT / cyc;
      if(c0<0.24&&c1>=0.24)G.Audio.click('open',inst?.id);
      if(c0<0.58&&c1>=0.58)G.Audio.click('close',inst?.id);
      if (c0 < 0.4 && c1 >= 0.4) this.ejectShell(false);
      if (c1 >= 1) this.cycleT = -1;
    }
    // 사격
    if (isGun && !this.sw && !this.throwSt) {
      const trigger = (cancelShot&&cancel.weapon===inst&&!this.heal) || ((def.auto && this.fireMode === 'auto') ? I.lmb : I.lmbHit);
      if (trigger) {
        const R = this.reload;
        // v116 모든 총기의 사격 취소를 통일하고 누르고 있던 자동사격은 탄창 장전을 방해하지 않는다.
        if(R&&inst.mag>0&&(I.lmbHit||R.kind==='shell'))this.cancelReload();
        if(this.reloadCancel&&inst.mag>0)this.reloadCancel.fire=true;
        if (!this.reload && !this.reloadCancel && now+1e-6 >= this.nextFire && this.cycleT < 0) {
          if (inst.mag > 0) this.fire(def, inst, now);
          else if (I.lmbHit) { G.Audio.click('dry',inst.id); this.nextFire = now + 0.25; if (a.ammo[def.ammo] > 0) this.startReload(); }
        }
      }
    }
    G.Knives?.tick(this,dt);
    // 맨손
    if (a.cur === 'fists' && !this.sw) {
      if (I.lmbHit && now >= this.nextFire) { this.punchT = 0; this.nextFire = now + 0.55; G.Audio.click('punch'); this.punchHit = false; }
    }
    if (this.punchT >= 0) {
      this.punchT += dt;
      if (this.punchT > 0.12 && !this.punchHit) { this.punchHit = true; this.doPunch(); }
      if (this.punchT > 0.4) this.punchT = -1;
    }
    // 투척
    if (a.cur === 'throw' && !this.sw && !this.throwSt) {
      if (a.throwables[this.throwKind] <= 0) { if (!this.cycleThrow()) this.switchTo(a.bestGun()); }
      else if (I.lmbHit) this.startThrow(false, false, 'lmb');
      else if (I.rmbHit) this.startThrow(true, false, 'rmb');
    }
    if (this.throwSt) this.throwLogic(dt);
  },
  switchTo(slot) {
    const a = this.a;
    if(G.Game.zombie&&G.ZombieMode.carry!==null&&(slot==='rifle'||slot==='shotgun'))return;
    // 핀을 뽑기 전이면 들고 있던 투척물을 내리고 바꾼다 (뽑은 뒤에는 던져야 한다)
    if (this.throwSt) { if (this.throwSt.phase === 'hold' && this.throwSt.pinT < 0 && slot !== 'throw') this.throwSt = null; else return; }
    if (slot === 'throw') { if (a.throwCount() <= 0) return; if (a.throwables[this.throwKind] <= 0) this.cycleThrow(); }
    else if (slot !== 'fists' && slot !== 'melee' && !a.weapons[slot]) return;
    if ((this.sw ? this.sw.to : a.cur) === slot) return;
    if(this.sw?.reloadCancel&&this.sw.t<.2&&slot===a.cur){
      this.sw={t:0,from:this.raise,to:slot,returning:true,reloadCancel:true};return; // v117 총을 내리다 재선택하면 곧바로 들어 올린다
    }
    const reloadCancel=!!(this.reload||this.reloadCancel||this.sw?.reloadCancel);
    this.cancelReload(true); this.cycleT = -1; this.pumpT = -1;
    this.melee = null; a.melee = null; this.knifeSeen = null; this.punchT = -1;
    const next = a.weapons[slot];
    if (next) { G.VM.ensure(next.id); G.AssetVM?.request(next.id); }
    else if (slot === 'melee') G.VM.ensure(a.knife);
    this.sw = { t: 0, from: this.raise, to: slot, reloadCancel };
    G.SessionPerf?.mark('무기 교체');
    G.Audio.click('switch');
  },
  cycleThrow() {
    const a = this.a, order = G.THROW_ORDER;
    let i = order.indexOf(this.throwKind);
    for (let k = 1; k <= order.length; k++) {
      const n = order[(i + k) % order.length];
      if (a.throwables[n] > 0) { this.throwKind = n; G.VM.setThrowKind(n); if (k < order.length) G.Audio.click('switch'); return true; }
    }
    return false;
  },
  currentSpread(def) {
    const a = this.a;
    let s = U.lerp(def.spread, def.ads, this.ads) + this.bloom;
    s += U.clamp(a.hspeed / 4.6, 0, 1.5) * def.move * (1 - this.ads * 0.5);
    if (!a.onGround) s += 0.06;
    if (a.prone) s *= 0.6; else if (a.crouch) s *= 0.8;
    if (Math.abs(this.lean) > 0.3) s *= 1.1;
    const parts = a.weapons[a.cur]?.attachments || {};
    const mod=G.Attachments?.modifiers(a.weapons[a.cur]);
    if(mod) s *= mod.spread * U.lerp(mod.hip, 1, this.ads);
    return s;
  },
  fire(def, inst, now) {
    const a = this.a, cam = G.camera;
    if(G.Game.zombie&&(G.ZombieMode.hold||(G.ZombieMode.carry!==null&&['rifle','shotgun'].includes(def.cls))))return false;
    if (G.WeaponObstruction && !G.WeaponObstruction.canFire(inst.id)) { this.nextFire = now + .07; return false; }
    inst.mag--;
    G.SessionPerf?.mark('발사');
    const parts = inst.attachments || {}, suppressed = parts.muzzle === 'suppressor';
    G.Audio.shot(inst.id, a.pos, true, suppressed);
    this.nextFire = now + Math.max(60 / def.rpm, def.action === 'bolt' ? def.cycle : 0);
    this.lastShot = now;
    cam.getWorldDirection(_f);
    _r.set(1, 0, 0).applyQuaternion(cam.quaternion); _u.set(0, 1, 0).applyQuaternion(cam.quaternion);
    G.VM.muzzleWorld(cam, _m);
    // v70 영점: 총알은 중력으로 떨어지므로, 조준점까지의 거리에서 화면 가운데(가늠쇠)에 맞도록 낙차만큼 살짝 위로 쏜다
    //  조준 중에는 가운데에 걸린 것(지형·건물·사람·과녁)까지의 거리, 지향 사격은 50 m 영점
    const zd = this.zeroDist(def, cam.position, _f);
    _f.addScaledVector(_u, 9.8 * zd / (2 * def.vel * def.vel)).normalize();
    const spread = this.currentSpread(def);
    const shot = G.Game.zombie ? G.ZombieMode.recordShot(inst.id) : G.Game.training ? G.Training.onShot() : G.Stats.onShot();
    for (let k = 0; k < def.pellets; k++) {
      const rr = spread * Math.sqrt(Math.random()), th = Math.random() * Math.PI * 2;
      _d.copy(_f).addScaledVector(_r, Math.cos(th) * rr).addScaledVector(_u, Math.sin(th) * rr).normalize();
      G.Ballistics.fire(a, cam.position, _d, def, _m, def.pellets === 1 || k < 3, shot);
    }
    const mod=G.Attachments?.modifiers(inst)||{v:1,h:1};
    const rv = mod.v * def.recoilV * (this.ads > 0.5 ? 0.7 : 1) * (a.prone ? 0.62 : a.crouch ? 0.82 : 1) * U.rand(0.85, 1.15);
    a.pitch = Math.min(1.45, a.pitch + rv); this.recoilAcc += rv;
    a.yaw += mod.h * def.recoilH * U.rand(-1, 1.25);
    this.camKick += def.kick * (def.cls === 'shotgun' ? 0.019 : def.cls === 'pistol' ? 0.014 : 0.016);
    this.bloom = Math.min(def.bloomMax, this.bloom + def.bloom);
    const hideFlash = suppressed || parts.muzzle === 'flash';
    G.VM.fireKick(def.kick, hideFlash);
    if (!hideFlash) G.FX.light(_m, 0xffaa55, 22, 0.06, 12);
    G.Game.onShot(a, def);
    if (def.action === 'pump') this.pumpT = 0;
    else if (def.action === 'bolt') { if (inst.mag > 0) this.cycleT = 0; }
    else if (def.action !== 'break' && def.reloadType !== 'revolver') this.ejectShell(def.cls === 'shotgun');
    if (inst.mag === 0 && a.ammo[def.ammo] > 0) this.autoReload = { weapon: inst, at: this.time + 0.22 };
  },
  zeroDist(def, o, d) {
    const far = Math.min(def.range || 400, 600);
    if (this.ads < 0.5) return Math.min(50, far);
    let t = far;
    if (G.World.raycast(o, d, t)) t = G.World.hit.t;
    const Game = G.Game, me = this.a;
    for (const a of Game.actors) {
      if (a === me || !a.alive || a.state !== 'ground') continue;
      const dx = a.pos.x - o.x, dz = a.pos.z - o.z;
      if (dx * dx + dz * dz > (t + 3) * (t + 3)) continue;
      const h = G.Ballistics.hitActor(a, o, d, t); if (h) t = h.t;
    }
    if (Game.training && G.Training.active) { const th = G.Training.hitTest(o, d, t); if (th) t = th.t; }
    return Math.max(5, t);
  },
  ejectShell(red) {
    const cam = G.camera;
    _r.set(1, 0, 0).applyQuaternion(cam.quaternion); _u.set(0, 1, 0).applyQuaternion(cam.quaternion); cam.getWorldDirection(_f);
    _q.copy(cam.position).addScaledVector(_r, 0.12).addScaledVector(_u, -0.08).addScaledVector(_f, 0.35);
    _e.copy(_r).multiplyScalar(U.rand(2, 3)).addScaledVector(_u, U.rand(1.2, 2)).addScaledVector(_f, U.rand(-0.3, 0.3)).add(this.a.vel);
    G.FX.shell(_q, _e, red);
  },
  startReload() {
    const a = this.a, inst = a.weapons[a.cur], def = inst && G.WEAPONS[inst.id];
    if (!inst || !def || !def.pellets || this.reload || this.reloadCancel || this.sw || this.throwSt) return;
    if (inst.mag >= (G.Attachments?.capacity(inst,def) || def.mag) || a.ammo[def.ammo] <= 0) return;
    const empty = inst.mag === 0;
    G.SessionPerf?.mark('장전');
    if (def.reloadType === 'shell' || def.reloadType === 'break') {
      // 펌프·반자동 산탄총은 빈 총이면 먼저 배출구에 한 발을 넣어 약실을 채운다
      const st = G.Guns.rstyle(def.key);
      this.reload = { kind: def.reloadType, phase: 'start', t: 0, shellT: 0, empty, port: empty && (st.s === 'pump' || st.s === 'semi'), pair: st.s === 'pair' };
    }
    else this.reload = { kind: def.reloadType, t: 0, dur: G.Guns.reloadDuration(inst.id,empty) * (G.Attachments?.modifiers(inst).reload || 1), s: 0, empty };
    this.reload.weaponId=inst.id;
    this.reload.weapon=inst; // v116 교체·줍기 후 다른 총에 탄약이 들어가지 않게 고정
    this.cycleT = -1;
    this.cancelHeal();
  },
  // v117 삽입 전 중단은 기존 탄만, 삽입 후 캔슬은 채운 탄을 유지한다.
  cancelReload(stow=false) {
    const R=this.reload,C=this.reloadCancel,id=R?.weaponId||C?.weapon.id;
    this.reload=null;this.reloadCancel=null;this.autoReload=null;
    if(id)G.WeaponAudio?.cancelReload(id);
    if(R&&stow)G.PoseRecovery?.cancel(.12);
    if(!R||stow)return !!R;
    const inst=this.a.weapons[this.a.cur],def=inst&&G.WEAPONS[inst.id];
    if(!def||inst!==R.weapon)return false;
    let close=(R.kind==='break'||def.action==='bolt')&&(R.phase==='load'||R.phase==='end')?'close':null;
    const p=R.phase==='load'?R.shellT/R.cyc:R.phase?R.t/this.phaseDur(R,def):R.t/R.dur;
    // v116 원본 모션의 열기·닫기 시각으로 판단해 이미 닫힌 볼트의 조작음을 중복하지 않는다.
    const events=(!R.phase||R.eventPhase===R.phase)&&R.sounds||G.Guns.reloadEvents(inst.id,R.empty,R.phase,R.port);
    for(const [at,name]of events){if(at>p)break;if(name==='open'||name==='coveropen')close=name==='coveropen'?'coverclose':'close';else if(name==='close'||name==='coverclose')close=null;}
    const late=!!R.committed&&inst.mag>0;
    if(late)for(const [at,name]of events)if(at>p&&(name==='close'||name==='coverclose')){close=name;break;}
    if(this.pumpT>=0)close='close';
    const dur=late?(close?.16:.08):(close?.32:.16);
    this.reloadCancel={weapon:inst,t:0,dur,close,late,fire:false};this.pumpT=-1;
    this.nextFire=Math.max(this.nextFire,this.time+dur);
    return true;
  },
  reloadCancelLogic(dt) {
    const C=this.reloadCancel;if(!C)return false;
    if(this.a.weapons[this.a.cur]!==C.weapon||this.sw||this.throwSt||this.heal||this.vehicle||this.vault||!this.a.alive||this.a.knocked){this.cancelReload(true);return false;}
    C.t+=dt;
    if(C.close&&C.t>=C.dur*.55){G.Audio.click(C.close,C.weapon.id);C.close=null;}
    if(C.t+1e-6<C.dur||(C.fire&&this.time+1e-6<this.nextFire))return false;
    this.reloadCancel=null;return C.fire&&C.weapon.mag>0;
  },
  reloadSounds(R, p, events, key) {
    if (R.soundKey !== key) { R.soundKey = key; R.soundIndex = 0; }
    while (R.soundIndex < events.length && p >= events[R.soundIndex][0]) {
      G.Audio.click(events[R.soundIndex][1],R.weaponId); R.soundIndex++;
    }
  },
  // 산탄 장전 단계별 시간
  phaseDur(R, def) {
    const k = G.Guns.reloadFactor(R.empty) / (G.RELOAD_SPEED || 1), st = G.Guns.rstyle(def.key);
    // 볼트액션 내장 탄창: 볼트 열기 · 닫기
    if (st.startDur && R.phase === 'start') return st.startDur * k;
    if (st.endDur && R.phase === 'end') return st.endDur * k;
    if (R.phase === 'start') return (R.kind === 'break' ? 0.5 : R.port ? (G.Guns.rstyle(def.key).portDuration || 0.95) : 0.35) * k;
    if (R.phase === 'end') return (R.kind === 'break' ? 0.42 : (def.action === 'pump' && R.empty && !R.port ? 0.62 : 0.3)) * k;
    return G.Guns.reloadDuration(def.key,R.empty);
  },
  // v117 삽입 사건당 한 번만 옮겨 취소·재시도에도 탄약 총량을 보존한다.
  addReloadAmmo(R, inst, def, count) {
    const n=Math.max(0,Math.min(count,(G.Attachments?.capacity(inst,def)||def.mag)-inst.mag,this.a.ammo[def.ammo]));
    inst.mag+=n;this.a.ammo[def.ammo]-=n;R.committed=!!(R.committed||n);R.added=(R.added||0)+n;
  },
  reloadLogic(dt) {
    const a = this.a, inst = a.weapons[a.cur], def = inst && G.WEAPONS[inst.id], R = this.reload;
    if (!inst || !def || R.weapon!==inst) { this.cancelReload(true); return; }
    R.t += dt;
    if (R.kind === 'mag' || R.kind === 'revolver') {
      const p = R.t / R.dur;
      if (!R.sounds) R.sounds = G.Guns.reloadEvents(inst.id, R.empty);
      this.reloadSounds(R, p, R.sounds, 'mag');
      if(!R.loaded&&p>=G.Guns.reloadInsertAt(inst.id,R.empty,null,false,false,R.sounds)){
        this.addReloadAmmo(R,inst,def,Infinity);R.loaded=true;
      }
      if (p >= 1) this.reload = null;
    } else {
      const pd = this.phaseDur(R, def);
      // 한 번에 넣을 탄 수 (더블배럴은 두 발이 비면 두 발을 한꺼번에)
      // v63 클립 장전(KR-98): 탄창이 비어 있으면 클립 하나(5발)를 한 번에
      const cycle = () => {
        R.clip = !!def.clip && inst.mag === 0 && a.ammo[def.ammo] >= 2;
        R.per = R.clip ? def.clip : R.pair && def.mag - inst.mag >= 2 && a.ammo[def.ammo] >= 2 ? 2 : 1;
        R.rounds=Math.min(R.per,def.mag-inst.mag,a.ammo[def.ammo]);R.lastShell=def.mag-inst.mag<=R.per||a.ammo[def.ammo]<=R.per;R.loaded=false;
        R.cyc = R.clip ? def.clipReload * G.Guns.reloadFactor(R.empty) / (G.RELOAD_SPEED || 1) : G.Guns.reloadDuration(inst.id,R.empty) * (R.per === 2 ? 1.3 : 1);
        R.sounds=null;R.eventPhase=null;
      };
      const phaseP = R.phase === 'load' ? (R.shellT + dt) / R.cyc : R.t / pd;
      if (R.eventPhase !== R.phase) { R.eventPhase = R.phase; R.sounds = G.Guns.reloadEvents(inst.id, R.empty, R.phase, R.port); }
      this.reloadSounds(R, phaseP, R.sounds, R.phase + ':' + (R.cycle || 0));
      if (R.phase === 'start') {
        if (R.kind === 'break' && !R.ej && R.t >= pd * 0.52) { R.ej = true; for (let i = inst.mag; i < def.mag; i++) this.ejectShell(true); }
        if (R.port) {
          // 배출구 장전: 한 발 떨어뜨리고 → 펌프를 밀거나 노리쇠 멈치를 눌러 닫는다
          if (!R.ported && phaseP>=G.Guns.reloadInsertAt(inst.id,R.empty,'start',true,false,R.sounds)) { R.ported = true; this.addReloadAmmo(R,inst,def,1); }
        }
        if (R.t > pd) { R.t = 0; R.shellT = 0; if (inst.mag >= def.mag || a.ammo[def.ammo] <= 0) R.phase = 'end'; else { R.phase = 'load'; cycle(); } }
      } else if (R.phase === 'load') {
        R.shellT += dt;
        if(!R.loaded&&phaseP>=G.Guns.reloadInsertAt(inst.id,R.empty,'load',R.port,R.clip,R.sounds)){
          this.addReloadAmmo(R,inst,def,R.rounds);R.loaded=true;
        }
        if (R.shellT >= R.cyc) {
          R.shellT = 0; R.cycle = (R.cycle || 0) + 1;
          if (inst.mag >= def.mag || a.ammo[def.ammo] <= 0) { R.phase = 'end'; R.t = 0; } else cycle();
        }
      } else if (R.phase === 'end') {
        if (def.action === 'pump' && R.empty && !R.port && !R.pumped && R.t > 0.12 * G.Guns.reloadFactor(R.empty) / (G.RELOAD_SPEED || 1)) { R.pumped = true; this.pumpT = 0.05; }
        if (R.t > pd) this.reload = null;
      }
    }
  },
  // 현재 총의 조준경 배율
  zoomOf(inst, def) {
    const sc = G.Attachments ? G.Attachments.optic(inst,def) : (inst.scope || def.baseSight);
    return sc ? G.SCOPES[sc].zoom : 1;
  },
  // V: 가방의 조준경으로 바꿔 끼우기 (없음 → 가진 조준경 순서대로)
  cycleScope() {
    const a = this.a, inst = a.weapons[a.cur];
    if (!inst || this.reload) return;
    a.detachUnsupportedScope(inst);
    const def = G.WEAPONS[inst.id];
    const opts = ['iron'].concat(G.SCOPE_ORDER.filter(t=>def.scopes.includes(t)&&(t===def.baseSight||a.scopes[t]>0||inst.scope===t)));
    if(opts.length<=1){G.UI.toast('보유한 조준경이 없습니다');return;}
    const current=inst.iron?'iron':(inst.scope||def.baseSight||'iron');
    const next=opts[(opts.indexOf(current)+1)%opts.length];
    if(!G.Attachments.change(a,inst,'optic',next))return;
    G.Audio.click('switch');
    G.UI.toast(next==='iron'?'가늠쇠 사용':G.SCOPES[next].name+' 장착');
  },
  doPunch() {
    const a = this.a;
    a.lookDir(_f);
    a.eye(_e);
    for (const t of G.Game.actors) {
      if (!t.alive || t.team === a.team || t.state !== 'ground') continue;
      t.chest(_c);
      _d.copy(_c).sub(_e);
      const d = _d.length();
      if (d > 2.0) continue;
      _d.divideScalar(d);
      if (_d.dot(_f) < 0.7) continue;
      G.Game.damage(t, G.WEAPONS.fists.dmg, a, 'fists', false, _c, _f);
      G.FX.blood(_c, _f.x, _f.y, _f.z, 4);
      G.Audio.impact(_c, 'flesh');
      break;
    }
  },
  // v65 투척: 누르면 들고 있기(hold) → R 로 안전핀 뽑기(남은 시간이 흐른다) → 떼면 던지기(throw).
  //  핀을 안 뽑고 떼면 던질 때 뽑는다(기본 시간). 들고 있다 시간이 다 되면 손에서 터진다. 화염병은 핀·타이머 없음
  startThrow(under, quick, btn) {
    const a = this.a;
    if (a.throwables[this.throwKind] <= 0 && !this.cycleThrow()) return;
    this.cancelReload(true);
    this.throwSt = { phase: 'hold', t: 0, holdT: 0, pinT: -1, kind: this.throwKind, under, quick, btn: btn || null, prev: quick ? (this.sw ? this.sw.to : a.cur) : null, released: false };
    this.sw = null; this.raise = 1;
    a.cur = 'throw';
    G.VM.set('throw'); G.VM.setThrowKind(this.throwKind);
  },
  fuseOf(kind) { return G.Throwables.FUSE[kind] || 3; },
  hasPin(kind) { return kind === 'frag' || kind === 'smoke' || kind === 'flash'; },
  cookable(kind) { return kind === 'frag' || kind === 'flash'; },
  pullPin() {
    const T = this.throwSt;
    if (!T || T.phase !== 'hold' || T.pinT >= 0 || !this.hasPin(T.kind)) return;
    T.pinT = 0;T.cooked=true;
    G.Audio.click('pin');
  },
  // 남은 시간 (핀을 안 뽑았으면 전체)
  fuseLeft(T) { return this.fuseOf(T.kind) - (this.cookable(T.kind)&&T.cooked!==false?Math.max(0,T.pinT):0); },
  // 들고 있던 투척물을 놓친다 (기절·사망·탑승): 핀을 뽑았으면 발밑에 떨어뜨린다
  abortThrow() {
    const T = this.throwSt, a = this.a;
    if (T && !T.released && T.pinT >= 0 && this.hasPin(T.kind) && a && a.throwables[T.kind] > 0) {
      a.throwables[T.kind]--;
      _q.copy(a.pos); _q.y += 0.3;
      G.Throwables.throw(a, T.kind, _q, _d.set(0, 0.5, 0).addScaledVector(a.vel, 0.5), Math.max(0.05, this.fuseLeft(T)));
    }
    this.throwSt = null;
  },
  throwLogic(dt) {
    const a=this.a,T=this.throwSt,cam=G.camera,I=G.Input;
    if(T.phase==='hold')T.holdT+=dt;
    if(T.pinT>=0)T.pinT+=dt;
    // 수류탄·섬광탄의 수동 쿠킹은 유지한다. 연막은 안전핀을 뽑아도 손에서 터지지 않는다.
    if(!T.released&&T.pinT>=0&&this.cookable(T.kind)&&this.fuseLeft(T)<=0){
      if(a.throwables[T.kind]>0){a.throwables[T.kind]--;G.ThrowMotion.launchPoint(G.VM,cam,_q);G.Throwables.throw(a,T.kind,_q,_d.set(0,0,0),.01);}
      Object.assign(T,{phase:'throw',released:true,prep:0,t:.011,releaseAt:.01,duration:.51});return;
    }
    if(T.phase==='hold'){
      const held=T.btn==='lmb'?I.lmb:T.btn==='rmb'?I.rmb:T.btn?I.down(T.btn):false;
      if(held||T.holdT<.12)return;
      if(this.hasPin(T.kind)&&T.pinT<0){T.pinT=0;T.cooked=false;G.Audio.click('pin');}
      const timing=G.ThrowMotion.timing(T.kind,T.under),prep=this.hasPin(T.kind)?Math.max(0,.4-T.pinT):0;
      Object.assign(T,{phase:'throw',t:0,prep,releaseAt:prep+timing.release,duration:prep+timing.duration});
    }
    T.t+=dt;
    if(!T.released&&T.t>=T.releaseAt){
      T.released=true;
      if(a.throwables[T.kind]>0){
        a.throwables[T.kind]--;G.ThrowMotion.launchPoint(G.VM,cam,_q);
        // 손에서 벽 너머로 생성하지 않고, 시야와 손 사이의 실제 표면 바깥에 놓는다.
        _d.copy(_q).sub(cam.position);const distance=_d.length();_d.divideScalar(distance||1);
        if(G.World.raycast(cam.position,_d,distance))_q.copy(G.World.hit.point).addScaledVector(G.World.hit.normal,.08);
        cam.getWorldDirection(_f);if(T.under)_d.copy(_f).multiplyScalar(9).add(_e.set(0,2.2,0));else _d.copy(_f).multiplyScalar(21).add(_e.set(0,2.6,0));_d.addScaledVector(a.vel,.6);
        G.Throwables.throw(a,T.kind,_q,_d,this.cookable(T.kind)?Math.max(.05,this.fuseLeft(T)):undefined);if(a.model)a.model.throwT=.5;
      }
    }
    if(T.t>=T.duration){
      this.throwSt=null;
      if(T.quick&&T.prev&&T.prev!=='throw'){a.cur=T.prev;this.raise=0;this.sw={t:.2,to:T.prev};}
      else if(a.throwables[T.kind]<=0){if(!this.cycleThrow()){a.cur=a.bestGun();this.raise=0;this.sw={t:.2,to:a.cur};}else G.VM.setThrowKind(this.throwKind);}
      else G.VM.setThrowKind(this.throwKind);
    }
  },
  startHeal() {
    const a = this.a;
    if (this.heal) { this.cancelHeal(); return; }
    if (a.knocked) return;
    if (a.hp >= 100) { G.UI.toast('체력이 가득 찼습니다'); return; }
    let kind = null;
    if (a.meds.medkit > 0 && (a.hp < 60 || a.meds.bandage === 0 || a.hp >= 75)) kind = 'medkit';
    else if (a.meds.bandage > 0 && a.hp < 75) kind = 'bandage';
    if (!kind) { G.UI.toast(a.meds.bandage > 0 ? '붕대로는 체력 75까지만 회복됩니다' : '치료 아이템이 없습니다'); return; }
    this.heal = { kind, t: 0, dur: kind === 'medkit' ? 6 : 3.5, snd: 0 };
    this.cancelReload(true); this.ads = 0;
  },
  cancelHeal() { this.heal = null; },
  healLogic(dt) {
    const a = this.a, H = this.heal;
    if (!H) return;
    if (a.knocked || G.Input.lmbHit || this.sw || this.throwSt) { this.heal = null; return; }
    H.t += dt; H.snd -= dt;
    if (H.snd <= 0) { H.snd = 1.1; G.Audio.click('heal'); }
    if (H.t >= H.dur) {
      if (H.kind === 'medkit' && a.meds.medkit > 0) { a.meds.medkit--; a.hp = 100; }
      else if (H.kind === 'bandage' && a.meds.bandage > 0) { a.meds.bandage--; a.hp = Math.min(75, a.hp + 20); }
      G.Audio.click('healdone');
      this.heal = null;
    }
  },
  interact(dt) {
    const I = G.Input, a = this.a, Game = G.Game;
    this.prompt = ''; this.lootTarget = null; this.reviveTarget = null;
    if(Game.zombie&&G.ZombieMode.interact(dt))return;
    a.eye(_e);
    // 소생
    if (!a.knocked) {
      let best = null, bd = 2.3;
      for (const m of Game.teams[a.team].members) {
        if (m === a || !m.alive || !m.knocked) continue;
        const d = Math.hypot(m.pos.x - a.pos.x, m.pos.z - a.pos.z);
        if (d < bd && Math.abs(m.pos.y - a.pos.y) < 1.5) { bd = d; best = m; }
      }
      if (best) {
        this.reviveTarget = best;
        if (I.down('KeyF')) {
          if (!this.revive || this.revive.target !== best) this.revive = { target: best, t: 0 };
          this.revive.t += dt;
          if (this.revive.t >= 5) { Game.revive(best, a); this.revive = null; }
        } else this.revive = null;
        if (!this.revive) this.prompt = '<kbd>' + G.Settings.label('KeyF') + '</kbd> 길게 눌러 <b>' + esc(best.name) + '</b> 소생';
        return;
      }
    }
    this.revive = null;
    if (a.knocked) return;
    a.lookDir(_f);
    const it = Game.lootNear(_e, _f);
    if (!it) {
      const v = G.Vehicles.near(a);
      if (v) { this.prompt = '<kbd>' + G.Settings.label('KeyF') + '</kbd> <b>'+G.Vehicles.nameOf(v.kind)+'</b> 탑승'; if (I.hit('KeyF')) G.Vehicles.enter(this, v); return; }
    }
    if (it) {
      this.lootTarget = it;
      this.prompt = '<kbd>' + G.Settings.label('KeyF') + '</kbd> ' + Game.lootLabel(it);
      if (I.hit('KeyF')) {
        const hadGun = a.hasGun(), before = a.weapons[a.cur];
        const res = Game.pickup(a, it);
        if (a.weapons[a.cur] !== before && a.cur !== 'throw') { this.cancelReload(true); this.cycleT = -1; this.raise = 0; this.sw = { t: 0.2, to: a.cur }; }
        if (res) {
          if (it.airdrop) G.Stats.unlock('airdrop');
          G.UI.pickup(res);
          G.Audio.click('pickup');
          if (!hadGun && a.hasGun()) this.switchTo(a.bestGun());
          else if (a.cur === 'fists' && a.hasGun()) this.switchTo(a.bestGun());
        } else G.UI.toast('더 이상 가질 수 없습니다');
      }
    }
  },
  // 낮은 장애물 넘기 (Space): 앞을 가로막은 0.5~1.6m 높이의 벽·창틀·상자 위로 올라서거나 넘어간다
  tryVault() {
    const a = this.a, W = G.World;
    _f.set(-Math.sin(a.yaw), 0, -Math.cos(a.yaw));
    _e.set(a.pos.x, a.pos.y + 0.45, a.pos.z);
    if (!W.raycast(_e, _f, 1.1)) return false;
    const d = W.hit.t, feet = a.pos.y;
    const top = W.ground(a.pos.x + _f.x * (d + 0.2), a.pos.z + _f.z * (d + 0.2), feet + 1.6, 0.12, 0);
    const h = top - feet;
    if (h < 0.5 || h > 1.6) return false;
    // 넘어갈 공간이 비어 있어야 한다
    _e.set(a.pos.x, top + 0.35, a.pos.z);
    if (W.raycast(_e, _f, d + 1.2)) return false;
    _e.y = top + 1.0;
    if (W.raycast(_e, _f, d + 1.2)) return false;
    const tx = a.pos.x + _f.x * (d + 0.95), tz = a.pos.z + _f.z * (d + 0.95);
    const land = W.ground(tx, tz, top + 0.1, 0.25, 0);
    if (top - land > 3.2) return false;   // 너머가 낭떠러지면 넘지 않는다
    this.vault = { t: 0, dur: 0.42 + h * 0.12, x0: a.pos.x, y0: feet, z0: a.pos.z, x1: tx, y1: land, z1: tz, top: top + 0.12 };
    this.cancelReload(true); this.ads = 0; this.lean = 0; if (this.a) this.a.leanX = 0;
    G.Audio.click('land');
    return true;
  },
  vaultLogic(dt) {
    const a = this.a, V = this.vault;
    V.t += dt;
    const k = Math.min(1, V.t / V.dur), e = k * k * (3 - 2 * k);
    // 올라가는 구간(앞 55%)에 장애물 높이까지, 이후 착지 높이로
    const up = Math.min(1, k / 0.55), dn = Math.max(0, (k - 0.55) / 0.45);
    a.pos.set(U.lerp(V.x0, V.x1, e), dn > 0 ? U.lerp(V.top, V.y1, dn * dn) : U.lerp(V.y0, V.top, 1 - (1 - up) * (1 - up)), U.lerp(V.z0, V.z1, e));
    a.vel.set(0, 0, 0); a.onGround = true; a.hspeed = 0;
    this.ads = 0; this.sprinting = false;
    if (k >= 1) {
      this.vault = null;
      a.vel.set(-Math.sin(a.yaw) * 2.5, 0, -Math.cos(a.yaw) * 2.5);
      if (!G.Physics.canStand(a)) a.crouch = true;
      this.landDip = 0.5;
    }
    if (!this.sw) this.raise = 1 - Math.sin(k * Math.PI) * 0.8;
    this.prompt = '';
    this.updateCamera(dt);
  },
  updateCamera(dt) {
    const a = this.a, cam = G.camera;
    const target = a.pos.y + a.eyeH();
    if (Math.abs(this.camY - target) > 1.6) this.camY = target;
    else this.camY = U.damp(this.camY, target, a.onGround ? 16 : 40, dt);
    this.landDip = U.damp(this.landDip, 0, 6, dt);
    const bob = a.onGround ? Math.sin(this.stepPhase * 2) * 0.022 * U.clamp(a.hspeed / 5, 0, 1.3) * (1 - this.ads * 0.8) : 0;
    const sh = G.FX.shakeAmt;
    cam.position.set(a.pos.x + (Math.random() - 0.5) * sh * 0.06, this.camY + bob - this.landDip * 0.12 + (Math.random() - 0.5) * sh * 0.06, a.pos.z + (Math.random() - 0.5) * sh * 0.06);
    // 기울이기: 머리를 옆으로 내민다 (벽에 닿으면 그만큼만)
    let leanRoll = 0;
    a.leanX = 0;
    if (Math.abs(this.lean) > 0.01) {
      const side = this.lean > 0 ? 1 : -1, want = Math.abs(this.lean) * (a.prone ? 0.22 : 0.42);
      _r.set(Math.cos(a.yaw) * side, 0, -Math.sin(a.yaw) * side);
      const room = G.World.raycast(cam.position, _r, want + 0.18) ? Math.max(0, G.World.hit.t - 0.18) : want;
      cam.position.addScaledVector(_r, Math.min(want, room));
      a.leanX = Math.min(want, room) * side;
      cam.position.y -= Math.abs(this.lean) * 0.05;
      leanRoll = -this.lean * 0.16;
    }
    // 재장전 중 몸의 움직임에 따라 시야도 살짝 흔들린다 (G.VM.cam*)
    const VMc = G.VM;
    cam.rotation.set(a.pitch + this.camKick + VMc.camRX + (Math.random() - 0.5) * sh * 0.02, a.yaw + VMc.camRY + (Math.random() - 0.5) * sh * 0.02, VMc.camRZ + leanRoll + (Math.random() - 0.5) * sh * 0.015, 'YXZ');
    const inst = a.weapons[a.cur], def = inst ? G.WEAPONS[inst.id] : G.WEAPONS[a.cur];
    a.detachUnsupportedScope(inst);
    const scope = inst ? (G.Attachments ? G.Attachments.optic(inst,def) : (inst.scope || def.baseSight || null)) : null;
    if(inst&&G.Attachments)G.Attachments.update(G.VM.ensure(inst.id),inst);
    const zoom = scope ? G.SCOPES[scope].zoom : 1;
    // 배율 조준 중에는 먼 건물도 상세 모델로 (창문 너머가 보이게)
    G.lodZoom = zoom > 1 && this.ads > 0.6 ? Math.pow(zoom, 0.85) : 1;
    const baseFov = this.fov || BASE_FOV;
    let adsFov = def && def.adsFov ? Math.min(def.adsFov, baseFov) : baseFov;
    if (zoom > 1) adsFov = THREE.MathUtils.radToDeg(2 * Math.atan(Math.tan(THREE.MathUtils.degToRad(baseFov / 2)) / zoom));
    const fov = U.lerp(baseFov, adsFov, this.ads) + (this.sprinting ? 4 : 0);
    cam.fov = zoom > 1 && this.ads > 0.95 ? fov : U.damp(cam.fov, fov, 18, dt);
    cam.updateProjectionMatrix();
    // 배율 조준경 흔들림 (Shift 로 숨 참기)
    if (zoom >= 2 && this.ads > 0.5) {
      this.swayT += dt;
      const amp = (zoom >= 8 ? 0.0032 : zoom >= 4 ? 0.0022 : 0.0012) * (this.holding ? 0.12 : this.breathLock ? 1.7 : 1) * (a.prone ? 0.35 : a.crouch ? 0.6 : 1) * (1 + U.clamp(a.hspeed / 4, 0, 1.5)) * this.ads;
      const t = this.swayT;
      cam.rotation.x += (Math.sin(t * 0.9) * 0.6 + Math.sin(t * 2.3 + 1) * 0.25) * amp;
      cam.rotation.y += (Math.cos(t * 0.7) * 0.6 + Math.sin(t * 1.9) * 0.3) * amp;
    }
    G.vmCamera.fov = U.lerp(54, 46, this.ads); G.vmCamera.updateProjectionMatrix();
    cam.updateMatrixWorld(); // v108 현재 시점으로 총구·차폐를 계산한다
    // 뷰모델
    const showVM = !a.knocked && a.cur !== null;
    G.VM.set(showVM ? a.gunId(a.cur) : null);
    const R = this.reload;
    let rl = null;
    if (R && def) {
      rl = this._rl; rl.type = R.kind; rl.empty = R.empty;
      if (R.kind === 'mag' || R.kind === 'revolver') { rl.p = R.t / R.dur; rl.phase = null; rl.shellP = -1; }
      else { rl.phase = R.phase; rl.pp = R.phase === 'load' ? 0 : U.clamp(R.t / this.phaseDur(R, def), 0, 1); rl.shellP = R.phase === 'load' ? R.shellT / (R.cyc || def.reload) : -1; }
      rl.port = !!R.port; rl.per = R.per || 1;
      rl.last=R.lastShell;rl.rounds=R.rounds;rl.loaded=!!R.loaded; // v117 삽입 후에도 같은 개별탄 클립을 끝까지 재생한다
    }
    G.WeaponObstruction?.restore(G.VM);
    G.VM.update(dt, {
      ads: this.ads, sprint: this.sprinting && a.hspeed > 3, crouch: a.crouch,
      moving: a.onGround ? U.clamp(a.hspeed / 4.6, 0, 1.5) : 0, phase: this.stepPhase,
      lookDX: G.Input.mdx, lookDY: G.Input.mdy, landDip: this.landDip, raise: this.raise,
      reload: rl, reloadCancel:this.reloadCancel, pumpP: this.pumpT >= 0.08 ? (this.pumpT - 0.08) / 0.45 : -1,
      cycleP: this.cycleT >= 0 && def && def.cycle ? this.cycleT / def.cycle : -1,
      // v65 들고 있는 동안은 들어 올린 자세(0.37)에 멈춘다 · pinP: 왼손이 핀을 뽑는 진행 · cookP: 핀 뽑은 뒤 흐른 비율
      throwState: this.throwSt,
      throwP: this.throwSt ? (this.throwSt.phase === 'hold' ? 0.37 * Math.min(1, this.throwSt.holdT / 0.18) : this.throwSt.t / 0.68) : -1,
      pinP: this.throwSt ? (this.throwSt.pinT >= 0 ? Math.min(1, this.throwSt.pinT / 0.4) : this.throwSt.released ? 1 : 0) : 0,
      punchP: this.punchT >= 0 ? this.punchT / 0.4 : -1,
      melee: this.melee,
      empty: inst && inst.mag === 0 && !R, scope, hideVM: this.scopeView > 0.6
    });
    G.WeaponObstruction?.update(G.VM, dt);
    // 뷰모델 조명 (월드 태양 방향을 카메라 공간으로)
    _q.copy(G.World.sunDir).applyQuaternion(_qi.copy(cam.quaternion).invert());
    G.VM.dir.position.copy(_q);
    G.VM.dir.intensity = U.lerp(G.World.sun.intensity * 0.85, 0.35, this.indoor);
    G.VM.dir.color.copy(G.World.sun.color);
    const night = G.World.weather === 'night';
    G.VM.hemi.intensity = Math.max(night ? .28 : .55, U.lerp(G.World.hemi.intensity, G.World.hemi.intensity * .72, this.indoor));
    if (G.VM.fill) G.VM.fill.intensity = night ? .06 : U.lerp(.12, .18, this.indoor);
  },

  /* ---------------- 관전 ---------------- */
  updateSpectate(dt) {
    const Game = G.Game, cam = G.camera, I = G.Input;
    this.camMode = 'spectate';
    G.VM.set(null);
    // 팀원이 살아 있으면 팀원을, 없으면 남은 생존자 누구나 관전한다
    let mates = Game.teams[this.a.team].members.filter(m => m.alive && m !== this.a);
    if (!mates.length) mates = Game.actors.filter(m => m.alive && m !== this.a);
    let t = mates.length ? mates[this.specIdx % mates.length] : null;
    if (I.lmbHit && mates.length) { this.specIdx++; t = mates[this.specIdx % mates.length]; this.killcam = null; }
    // 킬캠: 죽은 직후 5초 동안은 나를 처치한 적
    const K = this.killcam;
    if (K) { K.t += dt; if (K.t > 5 || !K.killer.alive) this.killcam = null; else t = K.killer; }
    this.specTarget = t;
    if (!t) {
      // 시체 위에서 바라보기
      _e.copy(this.a.pos); _e.y += 1;
      this.orbitYaw += dt * 0.15;
      cam.position.set(_e.x + Math.sin(this.orbitYaw) * 8, _e.y + 5, _e.z + Math.cos(this.orbitYaw) * 8);
      cam.lookAt(_e);
      return;
    }
    if (t.state === 'ground') {
      t.eye(_e);
      _f.set(-Math.sin(t.yaw), 0, -Math.cos(t.yaw));
      _c.copy(_e).addScaledVector(_f, -3.2); _c.y += 0.7;
      _r.set(Math.cos(t.yaw), 0, -Math.sin(t.yaw)); _c.addScaledVector(_r, 0.6);
      // 벽 뚫림 방지
      _d.copy(_c).sub(_e); const L = _d.length(); _d.divideScalar(L);
      if (G.World.raycast(_e, _d, L)) _c.copy(_e).addScaledVector(_d, Math.max(0.3, G.World.hit.t - 0.3));
      cam.position.lerp(_c, 1 - Math.exp(-10 * dt));
      _q.copy(_e).addScaledVector(_f, 10); _q.y += Math.sin(t.pitch) * 10;
      cam.lookAt(_q);
    } else {
      _e.copy(t.state === 'plane' && Game.plane ? Game.plane.pos : t.pos);
      cam.position.lerp(_c.set(_e.x + 10, _e.y + 6, _e.z + 10), 1 - Math.exp(-4 * dt));
      cam.lookAt(_e);
    }
    cam.fov = U.damp(cam.fov, 75, 4, dt); cam.updateProjectionMatrix();
    G.Audio.setListener(cam.position, t.yaw);
  },
  onDeath(killcam) {
    this.abortThrow();
    this.cancelReload(true); this.heal = null; this.revive = null; this.throwSt = null; this.ads = 0; this.scopeView = 0; this.cycleT = -1;
    this.lean = 0; this.vault = null; if (this.a) this.a.leanX = 0;
    if (this.vehicle) G.Vehicles.exit(this, true);
    G.VM.set(null);
    this.specIdx = 0; this.killcam = killcam || null;
  },
  onKnock() { this.cancelReload(true); this.lean = 0; this.a.leanX = 0; this.vault = null; if (this.vehicle) G.Vehicles.exit(this, true); },
  flashed(amt) {
    if (amt <= 0.05) return;
    // 이미 하얗게 된 동안 또 맞으면 잔상은 처음 것을 그대로 둔다
    // 잔상(멈춘 화면)은 세게 맞았을 때만
    if (amt >= 0.5 && this.flashAmt < 0.3) this.freezeReq = true;
    this.flashAmt = Math.max(this.flashAmt, amt);
    // 하얗게 유지되는 시간도 세기에 따라 (가까이 최대 2.6 초, 20 m 약 0.8 초)
    this.flashHold = Math.max(this.flashHold, amt * amt * 2.6);
    G.Audio.ring(amt);
  },
  updateFlash(dt) {
    if (this.flashHold > 0) this.flashHold -= dt;
    else this.flashAmt = Math.max(0, this.flashAmt - dt * 0.55);
  }
};
const _qi = new THREE.Quaternion();
function approach(v, t, d) { return v < t ? Math.min(t, v + d) : Math.max(t, v - d); }
function esc(s) { return String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c])); }
G.esc = esc;

})();
