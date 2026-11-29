# v112 좀비 맵·길 안내 병합 검사

v109 main에서 v110 전용 맵, v111 확장 맵, v112 길 안내의 20개 커밋을 충돌 없이 병합했다. BUILD와 version.txt는 112다.

전체 65개 검사와 CI의 대체 자원·모바일·타이어 자국 검사 8개를 이번 병합 후보에서 새로 실행해 통과했다. 필수 장전 관통 기준은 작동 중 3mm·복귀 중 10mm로 유지했다.

640×360의 PC 창에서 상단 보조 안내가 기존 목표 패널과 2019.19px² 겹치는 것을 확인했다. 700px 이하 PC 창에서는 중복 안내만 접고 목표 패널·배지·바닥 경로를 유지한다. 640×360 회귀 검사를 추가했다. 모바일 배치는 유지한다.

| 검사 | 결과 | 초 |
|---|---|---:|
| check-aim.cjs | 통과 | 90.4 |
| check-air-hud.cjs | 통과 | 21.5 |
| check-air-visibility.cjs | 통과 | 26.8 |
| check-airdrop.cjs | 통과 | 41.9 |
| check-artifact-paths.cjs | 통과 | 0.1 |
| check-attachments.cjs | 통과 | 42 |
| check-auto-quality.cjs | 통과 | 34.2 |
| check-bundled-viewmodels.cjs | 통과 | 127.8 |
| check-cabin-instruments.cjs | 통과 | 31.7 |
| check-cabin-model.cjs | 통과 | 30.2 |
| check-cabin-mounts.cjs | 통과 | 32.3 |
| check-cabin-steering.cjs | 통과 | 32.1 |
| check-classic-hands.cjs | 통과 | 63.1 |
| check-clearance.cjs | 통과 | 6.8 |
| check-combat-environment.cjs | 통과 | 48.6 |
| check-combat.cjs | 통과 | 60.7 |
| check-driving-controls.cjs | 통과 | 29.8 |
| check-driving-input.cjs | 통과 | 28.5 |
| check-expanded-motion.cjs | 통과 | 36.2 |
| check-fire-flipbook.cjs | 통과 | 64.5 |
| check-gameplay-polish.cjs | 통과 | 49.8 |
| check-glock-import.mjs | 통과 | 1.2 |
| check-graphics-recovery.cjs | 통과 | 45.5 |
| check-hand-poses.cjs | 통과 | 143.3 |
| check-knife-motions.cjs | 통과 | 57.9 |
| check-knife-touch.cjs | 통과 | 26.7 |
| check-knives.cjs | 통과 | 58.7 |
| check-live-session.cjs | 통과 | 121 |
| check-m4-model.mjs | 통과 | 1.1 |
| check-map-drive.cjs | 통과 | 41 |
| check-map-hydrology.cjs | 통과 | 6 |
| check-mobile-models.cjs | 통과 | 0.2 |
| check-mobile-scene.cjs | 통과 | 130.2 |
| check-mobile-stability.cjs | 통과 | 156.1 |
| check-native-reticle.cjs | 통과 | 36.5 |
| check-original-weapon-audio.cjs | 통과 | 2.8 |
| check-patch-people.cjs | 통과 | 96.4 |
| check-plane-model.cjs | 통과 | 33.5 |
| check-primary-scopes.cjs | 통과 | 26.7 |
| check-quality-performance.cjs | 통과 | 58.8 |
| check-reloads.cjs | 통과 | 45.7 |
| check-render-clarity.cjs | 통과 | 133.3 |
| check-render-prep.cjs | 통과 | 67.1 |
| check-scope-models.mjs | 통과 | 0.9 |
| check-session-polish.cjs | 통과 | 46 |
| check-shot-hearing.cjs | 통과 | 28.7 |
| check-smoke-trail.cjs | 통과 | 28 |
| check-spectator-prep.cjs | 통과 | 29.4 |
| check-startup.cjs | 통과 | 50.7 |
| check-throwable-motion.cjs | 통과 | 32.1 |
| check-training-range.cjs | 통과 | 102.1 |
| check-validation-reports.cjs | 통과 | 0 |
| check-vehicle-cabin.cjs | 통과 | 34.7 |
| check-vehicle-physics.cjs | 통과 | 32.7 |
| check-vehicle-throwable-vfx.cjs | 통과 | 34.1 |
| check-vehicle-tuning.cjs | 통과 | 29.7 |
| check-vehicle-wheels.cjs | 통과 | 27 |
| check-weapon-audio.cjs | 통과 | 40.7 |
| check-weapon-catalog.cjs | 통과 | 77.1 |
| check-weapon-surface.cjs | 통과 | 41.4 |
| check-zombie-ai.cjs | 통과 | 44.7 |
| check-zombie-guidance.cjs | 통과 | 137.6 |
| check-zombie-map.cjs | 통과 | 55.2 |
| check-zombie-mode.cjs | 통과 | 114.6 |
| check-zombie-perf.cjs | 통과 | 1044.5 |

| CI 추가 검사 | 결과 | 초 |
|---|---|---:|
| expanded-motion-fallback | 통과 | 39.4 |
| throwable-motion-fallback | 통과 | 32.2 |
| knives-fallback | 통과 | 57.6 |
| training-range-fallback | 통과 | 103.5 |
| vehicle-physics-fallback | 통과 | 31.9 |
| driving-input-mobile | 통과 | 24.3 |
| vehicle-cabin-mobile | 통과 | 30.1 |
| skid-trails | 통과 | 31 |

좀비 전체 미션 자동 조작 결과: 1003.77초, 5.40FPS, p99 333.40ms, 50ms 초과 5358프레임. 실제 하드웨어 GPU가 없는 SwiftShader 기록이므로 PC·휴대폰 60FPS 달성으로 해석하지 않는다.

검증 실행 파일 지문: `c95cc7a0b29025eeb70ff79ad22f218302f22402ddd85c1c3c810284df882e76`.

원본 로그·스크린샷·단계별 실측은 저장소 밖 `/workspace/artifacts/v112-merge`에 보관한다. 이전 검증 미디어와 Git 히스토리는 변경하지 않았다. 자세한 명령·결과·성능 수치는 [병합 검사 JSON](validation/v112-merge-checks.json)에 기록했다.

## 전체 미션 실측

보통 난이도 실제 조작은 게임 시간 1003.77초 / 벽시계 1005.40초, 체크포인트 재시도 0회로 탈출했다. 원본 화면 29장을 저장소 밖에 남겼다.

| 단계 | 게임 시간(초) |
|---|---:|
| 프롤로그 · 검역 정문 | 23.02 |
| 목표 1 · 보급소 확보 | 64.49 |
| 목표 2 · 발전기 재가동 | 361.41 |
| 목표 3 · 다리 돌파 | 51.57 |
| 목표 4 · 무전탑 신호 | 186.30 |
| 최종 목표 · 비상 헬기장 | 316.99 |

| 측정 | 결과 |
|---|---:|
| FPS | 5.40 |
| p99 프레임 시간 | 333.40ms |
| 50ms 초과 | 5358프레임 |
| JS 힙 최대 | 526.0MiB |
| 렌더러 RSS 최대 | 1670.5MiB |
| 소프트웨어 GPU RSS 최대 | 2059.5MiB |
| 동시 좀비 최대 | 44마리 |

이 환경의 소프트웨어 GPU 측정은 60FPS·p99 33ms·50ms 초과 0개 목표에 미달했다. 실제 PC·휴대폰 하드웨어 성능 검증이 남아 있다. 모든 난이도의 신규 전체 완주나 초보자 소요 시간 시험도 이번 검사 범위에 포함되지 않는다.
