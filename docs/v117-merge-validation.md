# v117 장전캔슬 병합 검사

탄창 삽입 후 질주·빠른 무기 재선택으로 남은 모션을 끊고 채운 탄으로 사격하는 30종 장전캔슬을 PR #59에서 병합했다.

병합 커밋: `fb12d2bb11e38706cde90b7c8f4f558ad71d4d49`. version.txt와 BUILD는 모두 v117이다.

## 전체 검사 확인

- 기존 전체 CI `47272589806`은 `npm run check` 70종을 모두 실행해 69종이 통과했다. 수송기 비교 검사는 CI의 얕은 체크아웃으로 과거 커밋 `635986c`가 없어 실패했다.
- `fetch-depth: 0`으로 수정한 CI `47744464445`에서 수송기·손 관통·신규 총기 모션·장전캔슬·사격 시간 5종이 모두 통과했다.
- 두 실행과 병합 대상의 게임·에셋·검사·의존성 파일은 동일하다. `docs/`와 `.github/`를 제외한 Git 트리 해시는 `704991901eea9e02f7956256d98e85a08b0a3fb5c046910bab02501587f4be90`다.
- 위 실행들을 통합해 검사 70종의 통과를 확인했으며, 대체 에셋·모바일 경로 8종도 추가 통과했다. 추가 전체 CI `47744965541`은 보고서 작성 시 재실행 중이다. 그 실행 전체가 완료됐다고 표시하지 않는다.
- 필수 `node tools/check-clearance.cjs`는 작동 중 3mm·복귀 중 10mm 기준을 그대로 유지해 통과했다.

## 원인과 수정

`tools/check-plane-model.cjs`가 과거 수송기를 `git show 635986c:js/plane.js`로 읽지만 CI 기본 체크아웃은 커밋 하나만 받았다. Git 이력을 받아 전후 비교를 실행하도록 수정했다. 이전 결과표와 실패 로그를 별도 진단 작업의 API 주석으로 확인할 수 있게 했고, 이 진단·선택 검사는 전체 검사와 서로 다른 상태 이름을 쓴다. 자동 PR 검사는 계속 전체 검사를 실행한다.

## 검사 결과

| 검사 | 결과 | 시간(초) | 근거 실행 |
|---|---|---:|---|
| `check-aim.cjs` | 통과 | 131.1 | 47272589806 |
| `check-air-hud.cjs` | 통과 | 30.9 | 47272589806 |
| `check-air-visibility.cjs` | 통과 | 32.7 | 47272589806 |
| `check-airdrop.cjs` | 통과 | 54.8 | 47272589806 |
| `check-artifact-paths.cjs` | 통과 | 0.1 | 47272589806 |
| `check-attachments.cjs` | 통과 | 56.4 | 47272589806 |
| `check-auto-quality.cjs` | 통과 | 43.2 | 47272589806 |
| `check-bundled-viewmodels.cjs` | 통과 | 180.4 | 47272589806 |
| `check-cabin-instruments.cjs` | 통과 | 36 | 47272589806 |
| `check-cabin-model.cjs` | 통과 | 33.8 | 47272589806 |
| `check-cabin-mounts.cjs` | 통과 | 34.6 | 47272589806 |
| `check-cabin-steering.cjs` | 통과 | 35.3 | 47272589806 |
| `check-classic-hands.cjs` | 통과 | 74.7 | 47272589806 |
| `check-clearance.cjs` | 통과 | 10.8 | 47744464445 |
| `check-combat-environment.cjs` | 통과 | 54.6 | 47272589806 |
| `check-combat.cjs` | 통과 | 83.9 | 47272589806 |
| `check-driving-controls.cjs` | 통과 | 35.4 | 47272589806 |
| `check-driving-input.cjs` | 통과 | 33.9 | 47272589806 |
| `check-expanded-motion.cjs` | 통과 | 44.9 | 47744464445 |
| `check-fire-flipbook.cjs` | 통과 | 78.4 | 47272589806 |
| `check-gameplay-polish.cjs` | 통과 | 60.5 | 47272589806 |
| `check-glock-import.mjs` | 통과 | 0.7 | 47272589806 |
| `check-graphics-recovery.cjs` | 통과 | 55.5 | 47272589806 |
| `check-hand-poses.cjs` | 통과 | 169.1 | 47272589806 |
| `check-knife-motions.cjs` | 통과 | 73.5 | 47272589806 |
| `check-knife-touch.cjs` | 통과 | 32.9 | 47272589806 |
| `check-knives.cjs` | 통과 | 81 | 47272589806 |
| `check-live-session.cjs` | 통과 | 166.9 | 47272589806 |
| `check-m4-model.mjs` | 통과 | 1.2 | 47272589806 |
| `check-map-drive.cjs` | 통과 | 53.8 | 47272589806 |
| `check-map-hydrology.cjs` | 통과 | 7 | 47272589806 |
| `check-mobile-models.cjs` | 통과 | 0.2 | 47272589806 |
| `check-mobile-scene.cjs` | 통과 | 194 | 47272589806 |
| `check-mobile-stability.cjs` | 통과 | 240.5 | 47272589806 |
| `check-native-reticle.cjs` | 통과 | 48.2 | 47272589806 |
| `check-original-weapon-audio.cjs` | 통과 | 3.2 | 47272589806 |
| `check-patch-people.cjs` | 통과 | 141.5 | 47272589806 |
| `check-plane-model.cjs` | 통과 | 45.4 | 47744464445 |
| `check-primary-scopes.cjs` | 통과 | 33.2 | 47272589806 |
| `check-quality-performance.cjs` | 통과 | 76.4 | 47272589806 |
| `check-reload-cancel.cjs` | 통과 | 195.4 | 47744464445 |
| `check-reload-timing.cjs` | 통과 | 38.8 | 47744464445 |
| `check-reloads.cjs` | 통과 | 54.2 | 47272589806 |
| `check-render-clarity.cjs` | 통과 | 172.2 | 47272589806 |
| `check-render-prep.cjs` | 통과 | 75.9 | 47272589806 |
| `check-scope-models.mjs` | 통과 | 1.2 | 47272589806 |
| `check-session-polish.cjs` | 통과 | 56 | 47272589806 |
| `check-shot-hearing.cjs` | 통과 | 35.3 | 47272589806 |
| `check-smoke-trail.cjs` | 통과 | 34.2 | 47272589806 |
| `check-spectator-prep.cjs` | 통과 | 33 | 47272589806 |
| `check-startup.cjs` | 통과 | 55.1 | 47272589806 |
| `check-throwable-motion.cjs` | 통과 | 39.7 | 47272589806 |
| `check-training-range.cjs` | 통과 | 152.6 | 47272589806 |
| `check-validation-reports.cjs` | 통과 | 0 | 47272589806 |
| `check-vehicle-cabin.cjs` | 통과 | 44.1 | 47272589806 |
| `check-vehicle-physics.cjs` | 통과 | 41.9 | 47272589806 |
| `check-vehicle-throwable-vfx.cjs` | 통과 | 45.3 | 47272589806 |
| `check-vehicle-tuning.cjs` | 통과 | 37.3 | 47272589806 |
| `check-vehicle-wheels.cjs` | 통과 | 39.8 | 47272589806 |
| `check-weapon-audio.cjs` | 통과 | 54.1 | 47272589806 |
| `check-weapon-catalog.cjs` | 통과 | 113.9 | 47272589806 |
| `check-weapon-surface.cjs` | 통과 | 51.4 | 47272589806 |
| `check-zombie-ai.cjs` | 통과 | 46.2 | 47272589806 |
| `check-zombie-budget.cjs` | 통과 | 95.2 | 47272589806 |
| `check-zombie-guidance.cjs` | 통과 | 172.4 | 47272589806 |
| `check-zombie-loading.cjs` | 통과 | 87.6 | 47272589806 |
| `check-zombie-map.cjs` | 통과 | 55.1 | 47272589806 |
| `check-zombie-mode.cjs` | 통과 | 124.7 | 47272589806 |
| `check-zombie-objectives.cjs` | 통과 | 45.2 | 47272589806 |
| `check-zombie-perf.cjs` | 통과 | 1554.8 | 47272589806 |

## 대체 에셋·모바일 검사

| 명령 | 결과 | 시간(초) |
|---|---|---:|
| `MOTION_FALLBACK=1 node tools/check-expanded-motion.cjs` | 통과 | 40.7 |
| `THROW_FALLBACK=1 node tools/check-throwable-motion.cjs` | 통과 | 31.9 |
| `KNIFE_FALLBACK=1 node tools/check-knives.cjs` | 통과 | 59.3 |
| `RANGE_FALLBACK=1 node tools/check-training-range.cjs` | 통과 | 95.7 |
| `VEHICLE_FALLBACK=1 node tools/check-vehicle-physics.cjs` | 통과 | 32.9 |
| `DRIVE_MOBILE=1 node tools/check-driving-input.cjs` | 통과 | 24.7 |
| `CABIN_MOBILE=1 node tools/check-vehicle-cabin.cjs` | 통과 | 29.1 |
| `SHOTS=/workspace/artifacts/v117-merge/fallbacks/capture-skid-trails/skid-trails.png node tools/capture-skid-trails.cjs after` | 통과 | 29.3 |

## 산출물과 배포

큰 이미지·영상과 원본 로그는 `/workspace/artifacts/v117-merge` 및 `/workspace/artifacts/v117-reload-cancel`에 보관한다. 기존 검증 파일·Git 이력은 삭제하거나 수정하지 않았다. main과 GitHub Pages가 사용하는 gh-pages를 동일한 v117 커밋으로 맞춘 뒤 Pages 빌드 커밋을 확인한다. 검사별 명령·통과 결과·이전 실패와 해결 근거는 [병합 검사 JSON](validation/v117-merge-checks.json)에 기록했다.
