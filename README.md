# GitHub Dashboard (Minimal)

이 프로젝트는 GitHub API 데이터를 주기적으로 수집해 정적 대시보드로 보여주는 최소 구조입니다.

## 구성

- `index.html`: 대시보드 UI
- `data/dashboard.json`: 집계 데이터 파일
- `scripts/fetch-github-data.mjs`: GitHub API 수집 스크립트
- `.github/workflows/update-dashboard.yml`: 매일 자동 갱신 + 수동 실행

## 1) GitHub Secret 설정

리포지토리 Settings > Secrets and variables > Actions > New repository secret:

- `GH_TOKEN`: GitHub Personal Access Token (Classic 또는 Fine-grained)

권장 권한:

- Public repo만 보면 `public_repo` 또는 read-only 범위
- Private repo 포함 시 `repo` read 권한

## 2) 타겟 조직/사용자 설정

워크플로에서 기본 타겟은 리포지토리 소유자입니다.

- `OWNER`를 직접 지정하려면 workflow 파일의 `env.OWNER`를 변경하세요.

## 3) 실행

- 수동 실행: GitHub Actions > `Update GitHub Dashboard Data` > Run workflow
- 자동 실행: 매일 00:00 UTC

## 4) GitHub Pages 배포

1. Repository Settings > Pages
2. Source를 `Deploy from a branch`로 선택
3. Branch를 `main` + `/ (root)`로 지정

이후 `index.html`과 `data/dashboard.json`이 그대로 서비스됩니다.

