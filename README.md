# Шушмор: Змеиное сердце

Карточная игра по повести Олега Амброзиева. Клиент на HTML/CSS/JS, сервер прогресса на Python + SQLite.
Прогресс, колода, очки, достижения и состояние похода хранятся на сервере и привязаны к аккаунту ВКонтакте.

## Структура

- `web/` — клиент игры: `index.html`, скрипты, стили, арт, звук и лендинг в `web/landing/`.
- `server/` — API прогресса: `server.py` (стандартная библиотека Python + SQLite), `restart.sh`, `watchdog.sh`.
- `deploy/` — конфиг nginx и unit systemd для продакшена.

## Как это работает

1. Клиент получает `vk_user_id` из параметров VK Mini App (или создаёт гостевой id).
2. Игрок получает идентификатор `vk:<id>` и все запросы идут в `/api/...`.
3. Сервер хранит экономику, колоду, достижения, прогресс по кругам и состояние похода (`run_state`).
4. Кнопка «Продолжить поход» и обычный старт боя берут круг с сервера: игра продолжается с того босса, на котором игрок остановился.

## API

Все ответы в JSON. Идентификатор игрока передаётся как `playerId`.

| Метод | Путь | Назначение |
| --- | --- | --- |
| GET | `/api/health` | Проверка сервиса |
| GET | `/api/economy?playerId=...` | Очки, квесты, инвентарь, колода, достижения, состояние похода |
| POST | `/api/economy/run` | Сохранить состояние похода (круг, карты, реликвии) |
| POST | `/api/economy/quest-progress` | Прогресс ежедневного задания |
| POST | `/api/economy/claim` | Забрать награду за задание |
| POST | `/api/economy/buy` | Купить карту |
| POST | `/api/economy/deck` | Сохранить колоду |
| POST | `/api/economy/boss-reward` | Награда за босса |
| GET | `/api/progress?playerId=...&difficulty=normal` | Прогресс по кругам |
| POST | `/api/progress/complete` | Отметить круг пройденным |
| POST | `/api/progress/profile` | Имя и аватар игрока |
| GET | `/api/leaderboard` | Таблица лидеров |

## Локальный запуск

Клиент — статика, ему нужен любой веб-сервер:

```bash
cd web
python3 -m http.server 8080
```

Сервер прогресса:

```bash
export SHUSHMOR_PROGRESS_DB=$PWD/progress.sqlite3
export SHUSHMOR_PROGRESS_PORT=8787
python3 server/server.py
```

Клиент ждёт API по тому же домену в `/api/`. Для локальной разработки проксируйте `/api/` на `127.0.0.1:8787` (пример есть в `deploy/nginx-app-snippet.conf`).

## Деплой на сервер

```bash
# код
rsync -a web/ /var/www/shushmor/
install -d /opt/shushmor-progress /var/lib/shushmor
install -m 644 server/server.py /opt/shushmor-progress/server.py
install -m 755 server/restart.sh server/watchdog.sh /opt/shushmor-progress/

# сервис
install -m 644 deploy/shushmor-progress.service /etc/systemd/system/
systemctl daemon-reload
systemctl enable --now shushmor-progress

# nginx
install -m 644 deploy/nginx-site.conf /etc/nginx/sites-available/shushmor
install -m 644 deploy/nginx-app-snippet.conf /etc/nginx/snippets/shushmor-app.conf
ln -sf /etc/nginx/sites-available/shushmor /etc/nginx/sites-enabled/shushmor
nginx -t && systemctl reload nginx
```

База по умолчанию: `/var/lib/shushmor/progress.sqlite3` (путь задаётся переменной `SHUSHMOR_PROGRESS_DB`).
Порт: `SHUSHMOR_PROGRESS_PORT`, по умолчанию `8787`, слушает только `127.0.0.1`.

## Контент

- 5 кругов похода: Кикимора, Болотник, Баба-Яга, Кощей, УР.
- Две сложности: обычная и «Хтонь».
- Арт карт: тёмное славянское фэнтези, приглушённая палитра, туман, фотореалистичная живопись.
