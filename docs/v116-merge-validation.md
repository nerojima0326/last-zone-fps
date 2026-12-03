# v116 병합 검증

기준 main·gh-pages는 `b773b58`(v114)다. v115 좀비 길 안내·전투 목표 보정과 v116 총기 30종 장전 취소를 포함한다. BUILD와 version.txt는 116이다.

전체 69종과 CI 추가 8종이 통과했다. 초기 조준 검사에서 무작위 이동 표적이 100m 사격선을 가로막아 90건이 실패했다. 실제 사격 10·50·100m와 광축 검사는 통과했다. 실제 `Training.hitTest`로 60m 이동 표적의 간섭을 재현한 뒤, 거리별 정확도 검사 동안 이동 표적을 옆으로 옮기고 끝나면 원래 위치·자세를 복원하도록 검사 도구를 고쳤다. 1cm 허용 기준을 유지한 270건과 반동·장전 복귀 재검사가 통과했다.

수정은 `tools/shooting-checks.cjs`에 한정했다. 전체 검사 후보와 최종 후보의 js·css·게임 자원·index·version 내용이 같은지도 확인했다. 초기 실패와 재검사 기록을 [검사 JSON](validation/v116-merge-checks.json)에 함께 남겼다.

장전 관통은 작동 중 3mm·복귀 중 10mm 기준으로 180사례·32334프레임, 실패 0건이다. 최대 복귀 침범은 9.460mm다. 새 장전 취소 검사는 900건·손 복귀 360건·실제 사격 30종·모바일 30종을 확인했다.

좀비 미션을 실제로 19.01분 진행해 탈출했다. 여섯 구역의 실제 처치 수가 요구 수 이상인 것도 확인했다. 소프트웨어 GPU 측정은 평균 5.72FPS, 99백분위 299.9ms, 최대 JS 힙 464.63MiB다. 60FPS 목표 충족 여부는 `false`다. 실제 기기 성능을 뜻하지 않는다.

## 전체 검사

명령: `CHECK_OUT=/workspace/artifacts/v116-merge/full-checks npm run check`

| 검사 | 결과 | 초 |
|---|---|---:|
| check-aim.cjs | 통과 | 90 |
| check-air-hud.cjs | 통과 | 23.1 |
| check-air-visibility.cjs | 통과 | 28.5 |
| check-airdrop.cjs | 통과 | 44.4 |
| check-artifact-paths.cjs | 통과 | 0.1 |
| check-attachments.cjs | 통과 | 45.1 |
| check-auto-quality.cjs | 통과 | 35.1 |
| check-bundled-viewmodels.cjs | 통과 | 134.9 |
| check-cabin-instruments.cjs | 통과 | 31.8 |
| check-cabin-model.cjs | 통과 | 31.2 |
| check-cabin-mounts.cjs | 통과 | 31.5 |
| check-cabin-steering.cjs | 통과 | 29.3 |
| check-classic-hands.cjs | 통과 | 59.3 |
| check-clearance.cjs | 통과 | 8.1 |
| check-combat-environment.cjs | 통과 | 49.3 |
| check-combat.cjs | 통과 | 63.2 |
| check-driving-controls.cjs | 통과 | 31 |
| check-driving-input.cjs | 통과 | 29.2 |
| check-expanded-motion.cjs | 통과 | 35.1 |
| check-fire-flipbook.cjs | 통과 | 67.2 |
| check-gameplay-polish.cjs | 통과 | 51.1 |
| check-glock-import.mjs | 통과 | 0.6 |
| check-graphics-recovery.cjs | 통과 | 47 |
| check-hand-poses.cjs | 통과 | 145.1 |
| check-knife-motions.cjs | 통과 | 61.3 |
| check-knife-touch.cjs | 통과 | 27.7 |
| check-knives.cjs | 통과 | 61.9 |
| check-live-session.cjs | 통과 | 128.5 |
| check-m4-model.mjs | 통과 | 0.9 |
| check-map-drive.cjs | 통과 | 44.6 |
| check-map-hydrology.cjs | 통과 | 6.1 |
| check-mobile-models.cjs | 통과 | 0.2 |
| check-mobile-scene.cjs | 통과 | 132 |
| check-mobile-stability.cjs | 통과 | 173.5 |
| check-native-reticle.cjs | 통과 | 37.6 |
| check-original-weapon-audio.cjs | 통과 | 2.8 |
| check-patch-people.cjs | 통과 | 100.9 |
| check-plane-model.cjs | 통과 | 36.5 |
| check-primary-scopes.cjs | 통과 | 29.5 |
| check-quality-performance.cjs | 통과 | 61.9 |
| check-reload-cancel.cjs | 통과 | 96 |
| check-reloads.cjs | 통과 | 50.3 |
| check-render-clarity.cjs | 통과 | 140.6 |
| check-render-prep.cjs | 통과 | 69.1 |
| check-scope-models.mjs | 통과 | 1 |
| check-session-polish.cjs | 통과 | 48.9 |
| check-shot-hearing.cjs | 통과 | 30.9 |
| check-smoke-trail.cjs | 통과 | 29.3 |
| check-spectator-prep.cjs | 통과 | 31.1 |
| check-startup.cjs | 통과 | 48 |
| check-throwable-motion.cjs | 통과 | 36.1 |
| check-training-range.cjs | 통과 | 104.7 |
| check-validation-reports.cjs | 통과 | 0 |
| check-vehicle-cabin.cjs | 통과 | 35.9 |
| check-vehicle-physics.cjs | 통과 | 36.3 |
| check-vehicle-throwable-vfx.cjs | 통과 | 37.1 |
| check-vehicle-tuning.cjs | 통과 | 32.5 |
| check-vehicle-wheels.cjs | 통과 | 31.2 |
| check-weapon-audio.cjs | 통과 | 42.9 |
| check-weapon-catalog.cjs | 통과 | 74.5 |
| check-weapon-surface.cjs | 통과 | 43.9 |
| check-zombie-ai.cjs | 통과 | 38.5 |
| check-zombie-budget.cjs | 통과 | 78.6 |
| check-zombie-guidance.cjs | 통과 | 129.3 |
| check-zombie-loading.cjs | 통과 | 62.8 |
| check-zombie-map.cjs | 통과 | 41 |
| check-zombie-mode.cjs | 통과 | 91.3 |
| check-zombie-objectives.cjs | 통과 | 35.4 |
| check-zombie-perf.cjs | 통과 | 1174.3 |

## CI 추가 검사

| 검사 | 결과 | 초 |
|---|---|---:|
| expanded-motion-fallback | 통과 | 38.4 |
| throwable-motion-fallback | 통과 | 33.3 |
| knives-fallback | 통과 | 57.9 |
| training-range-fallback | 통과 | 86.1 |
| vehicle-physics-fallback | 통과 | 32.3 |
| driving-input-mobile | 통과 | 24.4 |
| vehicle-cabin-mobile | 통과 | 28.3 |
| skid-trails | 통과 | 30.2 |

새 이미지·영상과 원본 기록은 `/workspace/artifacts/v116-merge`에 저장했다. 기존 대용량 파일이나 Git 이력은 변경하지 않았다. 실행 코드 SHA-256: `409bbff206654ac8b5f7e2b1baa36b9f90c6756dd72be595ff1a75147c5bf2a3`.
