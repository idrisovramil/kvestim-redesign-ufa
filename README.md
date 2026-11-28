# Квестим (Уфа) — Редизайн сайта (Zero-Slop Edition)

Современный статический сайт для ивент-агентства **«Квестим»** (г. Уфа, https://kvestim.ru).
Вся фактура, названия программ, цены, цифры опыта и фотографии строго верифицированы по действующему сайту и зафиксированы в `docs/verified_facts.json`.

## Структура проекта

- `index.html` — семантическая разметка (Header, Hero, Каталог направлений Bento-grid, 4-шаговый Конфигуратор брифа, Этапы организации, Контакты и модальное окно программ).
- `css/styles.css` — светлая архитектурная дизайн-система (`#F6F4EF` / `#FFFFFF` / `#141414` / `#C21F13`), типографика `Unbounded` + `Golos Text`, адаптивность и поддержка `prefers-reduced-motion`.
- `js/data.js` — структурированные проверенные данные с `kvestim.ru`.
- `js/app.js` — фильтрация направлений, модальные описания, 4-шаговый конфигуратор с маской телефона `+7 (9__) ___-__-__` и превью заявки для владельца (`?demo=1` или переключатель в футере).
- `assets/images/` — проверенные реальные фотографии мероприятий с `kvestim.ru`.
- `docs/verified_facts.json` — реестр подтвержденных фактов.

## Локальный запуск

```bash
python -m http.server 8096 --directory kvestim-redesign
```
Открыть в браузере:
- Основной вид: `http://localhost:8096/`
- С превью заявки для владельца: `http://localhost:8096/?demo=1`

## Публикация на GitHub Pages

### PowerShell (Windows с установленными `git` и `gh`)
```powershell
cd kvestim-redesign; New-Item .nojekyll -Force | Out-Null; git init -b main; git add .; git commit -m "Deploy Kvestim Ufa redesign"; gh repo create kvestim-redesign-ufa --public --source=. --remote=origin --push; $u = gh api user -q ".login"; gh api -X POST "repos/$u/kvestim-redesign-ufa/pages" -f "source[branch]=main" -f "source[path]=/"; Write-Host "https://$u.github.io/kvestim-redesign-ufa/?demo=1"
```

### Bash (Linux / macOS / Git Bash)
```bash
chmod +x deploy_gh_pages.sh && ./deploy_gh_pages.sh kvestim-redesign-ufa
```
