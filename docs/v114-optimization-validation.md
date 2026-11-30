# v114 좀비 모드 자원 비용 최적화

기준은 모바일 메뉴 로딩 오류를 고친 v113 `d45e5f4`다. 이 수정을 유지한 `perf/mobile-scene-v114`에서 좀비 모드의 시작 장비와 작은 감염자 모델 비용을 줄였다. BUILD와 version.txt는 114다. 일반 모드의 시작·렌더링 코드는 변경하지 않았다.

## 확인한 원인과 변경

`Mode.prepare()`가 새 좀비 게임마다 30종 총과 6종 칼을 모두 생성·준비했다. 핵심 모델까지 총 38개가 남았다. 시작 총 AR-7·P-92, 즉시 전환하는 칼 6종, 계속하기에 필요한 저장 장비만 준비한다. 새 게임은 11개이며 저장된 SR-25가 있으면 12개다. 다른 총은 장비 선택 화면에서 준비를 마치고 플레이를 재개한다. 준비한 모델은 그래픽 복구 세대별 WeakMap으로 재사용한다.

기존 좀비 LOD는 14m·38m 거리만 사용했다. 낮은 해상도에서는 수십 픽셀인 적에도 중간 모델이 쓰였다. 최저·낮음의 비확대 화면에서는 실제 장면 픽셀 크기도 사용하며, 거리·픽셀 경계에 여유 구간을 두었다. 8m 이내 근접, 중간·높음, 확대 조준과 RT 선택은 기존 거리 기준을 유지한다. 일찍 경량화된 38m 이내 모델은 동작을 보간하고, 더 먼 모델은 기존 10Hz 자세를 유지한다. 머리·팔다리 접촉점과 AI는 그대로다.

## 전후 측정

브라우저 하나씩 순서대로 실행했다. CSS 892×412, DPR 2.625, 고정 렌더 해상도 67%, 같은 카메라·42마리 배치다. 출력 캔버스는 양쪽 2341×1081, 장면 타깃은 1568×724다. Chromium은 **SwiftShader 소프트웨어 GPU**이므로 아래 시간은 실제 S24 FE 성능이 아니다.

| 새 게임 시작 비용 | v113 | 최종 v114 |
|---|---:|---:|
| 준비된 무기 모델 | 38 | 11 |
| 시작 호출부터 준비 완료 | 19.95초 | 13.74초 |
| 시작 후 강제 GC한 JS 힙 | 448.50MiB | 377.75MiB |
| 렌더러 지오메트리 수 | 583 | 254 |
| 렌더러 텍스처 수 | 377 | 319 |
| 시작 로딩 중 가장 긴 메인 스레드 작업 | 1379ms | 1426ms |

이 조건에서 시작 시간은 31.1%, 잔류 JS 힙은 약 70.76MiB·15.8% 줄었다. 최대 단일 작업 시간까지 줄어든 것은 아니다. 정리 후 별도 시작 측정도 20.86초 → 13.53초였으며, 최종 보간 전 중간 코드는 13.27초였다. 절감분은 선택하지 않은 총을 미리 만드는 작업을 덜어낸 결과다. 해당 총의 최초 준비 비용은 장비 선택 화면에 남는다.

42마리의 모델 삼각형은 **125,979 → 53,979(57.2% 감소)**다. 혼합 LOD 때문에 이 장면의 호출 수는 2개 늘었다. 다음 렌더 시간은 GPU 완료를 기다린 3프레임 평균이며 실시간 FPS가 아니다.

| 품질 | 전 렌더(ms) | 후 렌더(ms) | 전체 호출 | 전체 삼각형 |
|---|---:|---:|---:|---:|
| potato | 1185.7 | 1196.4 | 132 → 134 | 477669 → 405669 |
| low | 3395.1 | 3075.2 | 158 → 160 | 865796 → 793796 |

앞선 독립 측정에서는 최저 1337 → 1182ms, 다음에는 1186 → 1533ms였다. **렌더 시간 개선은 일관되지 않아 FPS 향상을 주장하지 않는다.** 일반 모드 나뭇잎 제출 순서도 같은 행렬·바람·픽셀로 측정했지만 이득이 재현되지 않아 적용하지 않았다. 해상도·AA·맵 배치를 낮춰 얻은 수치가 아니다.

## 관련 검사

| 검사 | 결과 | 초 |
|---|---|---:|
| check-clearance.cjs | 통과 | 8.5 |
| check-graphics-recovery.cjs | 통과 | 48.7 |
| check-live-session.cjs | 통과 | 126.2 |
| check-mobile-scene.cjs | 통과 | 128.2 |
| check-native-reticle.cjs | 통과 | 38.1 |
| check-quality-performance.cjs | 통과 | 59.2 |
| check-render-prep.cjs | 통과 | 66 |
| check-zombie-ai.cjs | 통과 | 40.4 |
| check-zombie-budget.cjs | 통과 | 75.4 |
| check-zombie-loading.cjs | 통과 | 63.1 |
| check-zombie-mode.cjs | 통과 | 97.5 |

회귀 10종을 실행한 뒤 마지막 모델 셰이더 변경에 맞춰 AI·모드와 신규 예산 검사를 최종 코드에서 다시 실행했다. 중복을 제외한 11종 통과다. 신규 예산 검사의 11개 세부 항목에는 장비 선택·저장·재접속, 근접/확대/RT 선택의 상세도, 경계 깜빡임, 접촉점 유지가 들어간다. RT 항목은 선택 로직 검사이며 실제 RT 하드웨어 렌더 검사가 아니다. GPU 이미지 비교에서는 원래 10Hz 자세의 중간 픽셀 변화가 0개인 구간에서 새 보간은 482개였다.

장전 관통은 기존 **작동 중 3mm·복귀 중 10mm** 기준으로 180사례·32,334프레임, 실패 0건이다. 최대 복귀 침범은 9.974mm다. 전체 67개 검사나 전체 좀비 미션은 이번 작업에서 재실행하지 않았다.

## 실제 갱신 부하 검사

844×390·DPR 2.625·터치/Android Chrome 모사, 최저·자동 DRS로 발전기 방어를 **게임 시간 60.323초 / 벽시계 74.30초** 실행했다. 일시정지·무적 없이 40~44마리를 보충했고 체크포인트 재시도 0회, 런타임 오류 0건이었다. 미션 전체 탈출 검사는 아니다.

| 지표 | 결과 |
|---|---:|
| 평균 FPS | 0.97 |
| 99백분위 프레임 시간 | 2966.6ms |
| 50ms 초과 프레임 | 66 |
| 최대 JS 힙 | 437.57MiB |
| 렌더러 프로세스 최대 RSS | 1315.61MiB |
| GPU 프로세스 최대 RSS | 1280.14MiB |

**60FPS·99백분위 33ms·50ms 초과 0개 목표는 미달이다.** 소프트웨어 GPU이며 실제 휴대폰 FPS로 환산할 수 없다. 이 검사는 전후 성능 비교도 아니다. 일반 모드 실시간 회귀는 훈련장 벽시계 31.39초, 경기 43.52초 동안 일시정지 없이 실행했고 수송기→낙하→착지를 확인했다. 소프트웨어 GPU로 게임 진행 시간은 각각 8.00초·11.82초였다.

## 재현과 산출물

기본 의존성을 설치한 저장소 루트에서 실행한다. 각 브라우저 명령은 순차 실행한다.

```sh
CHECK_ONLY=check-clearance.cjs,check-graphics-recovery.cjs,check-live-session.cjs,check-mobile-scene.cjs,check-native-reticle.cjs,check-quality-performance.cjs,check-render-prep.cjs,check-zombie-ai.cjs,check-zombie-loading.cjs,check-zombie-mode.cjs CHECK_OUT=/tmp/lz-v114-regressions npm run check
CHECK_ONLY=check-zombie-ai.cjs,check-zombie-budget.cjs,check-zombie-mode.cjs CHECK_OUT=/tmp/lz-v114-models npm run check
ZOMBIE_BASE_REF=d45e5f455a7c9b5cccc09a0a45aa7094dbde4a32 ZOMBIE_OUT=/tmp/lz-v114-before FRAMES=3 SCENES=horde node tools/bench-zombie-scene.cjs
ZOMBIE_OUT=/tmp/lz-v114-after FRAMES=3 SCENES=horde node tools/bench-zombie-scene.cjs
ZOMBIE_MOBILE=1 ZOMBIE_STRESS=1 ZOMBIE_SECONDS=60 ZOMBIE_OUT=/tmp/lz-v114-live REPORT=/tmp/lz-v114-live.json node tools/check-zombie-perf.cjs
```

Chromium을 찾지 못하면 `CHROME_BIN=/usr/bin/chromium`, Three를 찾지 못하면 `THREE_DIR=./node_modules/three`를 지정한다. 원본 로그·이미지는 `/workspace/artifacts/v114-optimization`에 있다. 최저 전후 화면은 `zombie-before-final/horde-potato.jpg`, `zombie-release/horde-potato.jpg`, 낮음은 같은 폴더의 `horde-low.jpg`다. 최종 화면에서 총·손·HUD와 같은 적 배치를 직접 확인했다. 새 이미지나 영상은 저장소에 추가하지 않았다.

초기 프로파일 콜백의 직렬화 실패 뒤 전용 브라우저가 남아 계측을 방해했다. 해당 프로세스를 확인·정리한 후 재측정했고 fixture의 실패 정리 경로도 수정했다. 초기 결과는 최종 속도 비교에서 제외했다. 예산 검사의 첫 재접속 대기도 G 정의 전에 접근해 실패했고 안전한 대기로 수정한 뒤 통과했다. 실패·중간 실험 자료 경로도 [검사 JSON](validation/v114-optimization-checks.json)에 기록했다.

최종 실행 코드 SHA-256: `87cc81bbccfb6ef93ffffaef446e0eab0533b9af1ad01883988c7fb2d064808f`. JSON은 선택 검사 결과와 부분 부하 결과만 담으며 병합 보고서가 아니다. 실제 하드웨어 GPU 성능과 전체 미션·전체 검사 결과는 별도 확인이 필요하다.
