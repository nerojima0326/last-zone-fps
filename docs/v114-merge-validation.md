# v114 전체 변경 병합 검사

기준 main·gh-pages는 `a6ff5b1`(v112)이다. 남은 `fix/zombie-mobile-loading-v113`와 `perf/mobile-scene-v114`의 5개 커밋을 합쳤다. v114가 v113을 포함하며, 원격 브랜치를 모두 조회했을 때 다른 미병합 변경은 없었다. 충돌 없이 병합 후보를 준비한 뒤 아래 검사를 새로 실행했다. BUILD와 version.txt는 114다.

`npm run check` **67/67 통과**, CI 워크플로의 대체 자원·모바일·타이어 자국 검사 **8/8 통과**다. 장전 관통은 작동 중 3mm·복귀 중 10mm 기준을 유지했으며 180사례·32,334프레임에서 실패 0건이다. 최대 복귀 침범은 9.974mm다.

전체 좀비 미션은 19.81분 동안 실제로 진행해 탈출했으며 부분 실행이 아니다. 검사 기본 허용 한도 2회 안에서 체크포인트 재시작 1회가 포함됐다. 평균 5.23FPS, 99백분위 316.7ms, 최대 JS 힙 459.76MiB였다. **SwiftShader 소프트웨어 GPU**의 측정으로 실제 기기 FPS가 아니다. 60FPS·99백분위 33ms·50ms 초과 0개 목표 충족 여부는 `false`이며, 기능 검사 통과와 구분한다. 훈련장과 40명 경기 실시간 검사도 일시정지 없이 실행해 기존 상태 전환을 확인했다.

시작 비용과 전후 모델 제출량 비교는 [최적화 검증](v114-optimization-validation.md)에 있다. 이번 병합 검사는 같은 실행 코드에서 전체 회귀를 추가 확인한 기록이다.

## 전체 검사

명령: `CHECK_OUT=/workspace/artifacts/v114-merge/full-checks npm run check`

| 검사 | 결과 | 초 |
|---|---|---:|
| check-aim.cjs | 통과 | 102 |
| check-air-hud.cjs | 통과 | 24.1 |
| check-air-visibility.cjs | 통과 | 27.2 |
| check-airdrop.cjs | 통과 | 50.1 |
| check-artifact-paths.cjs | 통과 | 0.1 |
| check-attachments.cjs | 통과 | 45 |
| check-auto-quality.cjs | 통과 | 37.1 |
| check-bundled-viewmodels.cjs | 통과 | 150.6 |
| check-cabin-instruments.cjs | 통과 | 33 |
| check-cabin-model.cjs | 통과 | 32.7 |
| check-cabin-mounts.cjs | 통과 | 32 |
| check-cabin-steering.cjs | 통과 | 32.7 |
| check-classic-hands.cjs | 통과 | 64.9 |
| check-clearance.cjs | 통과 | 8 |
| check-combat-environment.cjs | 통과 | 48.8 |
| check-combat.cjs | 통과 | 64.3 |
| check-driving-controls.cjs | 통과 | 31 |
| check-driving-input.cjs | 통과 | 29.5 |
| check-expanded-motion.cjs | 통과 | 38.8 |
| check-fire-flipbook.cjs | 통과 | 68.4 |
| check-gameplay-polish.cjs | 통과 | 53.1 |
| check-glock-import.mjs | 통과 | 0.6 |
| check-graphics-recovery.cjs | 통과 | 50.5 |
| check-hand-poses.cjs | 통과 | 149.7 |
| check-knife-motions.cjs | 통과 | 63.4 |
| check-knife-touch.cjs | 통과 | 29.5 |
| check-knives.cjs | 통과 | 65.1 |
| check-live-session.cjs | 통과 | 132.8 |
| check-m4-model.mjs | 통과 | 1.4 |
| check-map-drive.cjs | 통과 | 47.2 |
| check-map-hydrology.cjs | 통과 | 6.4 |
| check-mobile-models.cjs | 통과 | 0.2 |
| check-mobile-scene.cjs | 통과 | 139.1 |
| check-mobile-stability.cjs | 통과 | 178.8 |
| check-native-reticle.cjs | 통과 | 46.2 |
| check-original-weapon-audio.cjs | 통과 | 3.1 |
| check-patch-people.cjs | 통과 | 109.6 |
| check-plane-model.cjs | 통과 | 36 |
| check-primary-scopes.cjs | 통과 | 29.2 |
| check-quality-performance.cjs | 통과 | 63 |
| check-reloads.cjs | 통과 | 49.5 |
| check-render-clarity.cjs | 통과 | 139 |
| check-render-prep.cjs | 통과 | 69 |
| check-scope-models.mjs | 통과 | 1 |
| check-session-polish.cjs | 통과 | 47.6 |
| check-shot-hearing.cjs | 통과 | 31.3 |
| check-smoke-trail.cjs | 통과 | 28.7 |
| check-spectator-prep.cjs | 통과 | 29.3 |
| check-startup.cjs | 통과 | 49.1 |
| check-throwable-motion.cjs | 통과 | 35.3 |
| check-training-range.cjs | 통과 | 109.8 |
| check-validation-reports.cjs | 통과 | 0.1 |
| check-vehicle-cabin.cjs | 통과 | 36.4 |
| check-vehicle-physics.cjs | 통과 | 34.9 |
| check-vehicle-throwable-vfx.cjs | 통과 | 34.8 |
| check-vehicle-tuning.cjs | 통과 | 31.3 |
| check-vehicle-wheels.cjs | 통과 | 29 |
| check-weapon-audio.cjs | 통과 | 43.5 |
| check-weapon-catalog.cjs | 통과 | 78.8 |
| check-weapon-surface.cjs | 통과 | 50.4 |
| check-zombie-ai.cjs | 통과 | 41.5 |
| check-zombie-budget.cjs | 통과 | 79 |
| check-zombie-guidance.cjs | 통과 | 128.2 |
| check-zombie-loading.cjs | 통과 | 64.9 |
| check-zombie-map.cjs | 통과 | 42.5 |
| check-zombie-mode.cjs | 통과 | 92.3 |
| check-zombie-perf.cjs | 통과 | 1223.5 |

## CI 추가 검사

`.github/workflows/game-regressions.yml`의 대체 자원·모바일 검사를 같은 환경으로 순차 실행했다. 환경 변수·실제 명령은 [검사 JSON](validation/v114-merge-checks.json)에 담았다.

| 검사 | 결과 | 초 |
|---|---|---:|
| expanded-motion-fallback | 통과 | 41.3 |
| throwable-motion-fallback | 통과 | 33.0 |
| knives-fallback | 통과 | 61.5 |
| training-range-fallback | 통과 | 86.3 |
| vehicle-physics-fallback | 통과 | 33.4 |
| driving-input-mobile | 통과 | 25.4 |
| vehicle-cabin-mobile | 통과 | 28.7 |
| skid-trails | 통과 | 30.4 |

모든 새 이미지·영상·원본 로그는 `/workspace/artifacts/v114-merge`에 보관했다. 기존 대용량 검증 파일·Git 이력은 변경하지 않았다. 병합 후보 트리: `cbb39e1a0c36028ef9c318d7d6eed5d1a36d419b`. 실행 코드 SHA-256: `87cc81bbccfb6ef93ffffaef446e0eab0533b9af1ad01883988c7fb2d064808f`. 검사 후 추가한 이 보고서와 JSON은 실행 코드를 바꾸지 않는다.
