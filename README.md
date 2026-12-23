# CV

Astro + Tailwind проект для резюме с несколькими вариантами оформления.

## Данные

Основной контент резюме хранится в:

```txt
src/data/info.md
```

Шаблоны редактируются в:

```txt
src/components/ResumeDocument.astro
```

Список доступных стилей:

```txt
src/data/resumeStyles.ts
```

## Команды

Через Makefile:

```sh
make install
make dev
make build
make preview
make resume STYLE=engen
make resume-classic
make resume-compact
make resume-editorial
make resume-default
make resume-engen
make clean
```

Напрямую через pnpm:

```sh
pnpm dev
```

Запускает локальный сервер.

```sh
pnpm build
```

Собирает главную страницу и все варианты резюме в `dist/`.

```sh
pnpm build:resume -- engen
```

Собирает выбранный шаблон как корневой `dist/index.html`, все страницы `/resume/<style>/` и PDF для каждой страницы. Доступные id:

```txt
classic
compact
editorial
default
engen
minimal-mono
minimal-sheet
```

## Маршруты

```txt
/                  список шаблонов
/resume/classic/   конкретный шаблон
/resume/engen/     конкретный шаблон
```

Кнопка `Скачать PDF` на каждом шаблоне скачивает его `resume.pdf` из соответствующего каталога под именем из `titleName` и `title` в `src/data/info.md` (например, `Artyom Gorushkin - Senior Frontend Engineer.pdf`). Во время сборки скрипт `scripts/generate-pdfs.mjs` открывает собранные страницы в Chrome и сохраняет PDF рядом с ними в `dist/`. Для локальной сборки нужен Google Chrome или Chromium; путь к браузеру можно передать через `CHROME_BIN`. Скачивание можно проверить через `pnpm build` и `pnpm preview` (режим `pnpm dev` не создает PDF).

## Деплой

При push в `master` GitHub Actions собирает выбранный шаблон на главной странице и все варианты по отдельным маршрутам командой:

```sh
pnpm build:resume -- default
```

Результат из `dist/`, включая PDF каждого шаблона, публикуется в ветку `deploy`. Шаблон главной страницы задается в `.github/workflows/deploy-resume.yml` через `RESUME_STYLE`, ветка публикации - через `DEPLOY_BRANCH`.

Workflow также можно запустить вручную из GitHub Actions и выбрать другой шаблон.

В настройках GitHub Pages нужно выбрать:

```txt
Build and deployment: GitHub Actions
```

Workflow также кладет собранный `dist/` в ветку `deploy` и добавляет файл `.nojekyll`, чтобы GitHub Pages не пытался собирать Astro-файлы через Jekyll.
