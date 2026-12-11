#!/usr/bin/env python3
import json
import os
import re
import sqlite3
import threading
import time
from collections import Counter
from datetime import datetime, timezone
from zoneinfo import ZoneInfo
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from urllib.parse import parse_qs, urlparse

DB_PATH = os.environ.get("SHUSHMOR_PROGRESS_DB", "/var/lib/shushmor/progress.sqlite3")
HOST = "127.0.0.1"
PORT = int(os.environ.get("SHUSHMOR_PROGRESS_PORT", "8787"))
MAX_BODY = 16384
RATE_LOCK = threading.Lock()
RATE_HITS = {}


def rate_ok(ip, is_post):
    """Simple per-IP limit: 60 writes and 240 reads per minute."""
    limit = 60 if is_post else 240
    key = (ip, bool(is_post))
    stamp = time.time()
    with RATE_LOCK:
        hits = [item for item in RATE_HITS.get(key, []) if stamp - item < 60]
        if len(hits) >= limit:
            RATE_HITS[key] = hits
            return False
        hits.append(stamp)
        RATE_HITS[key] = hits
        if len(RATE_HITS) > 4000:
            RATE_HITS.clear()
    return True
ID_RE = re.compile(r"^[A-Za-z0-9:_-]{1,100}$")
LEVELS = {1, 2, 3, 4, 5}

BASE_CARD_IDS = {
    "tina", "drowned", "brod", "pamyat", "kostigla", "trikarty", "igla", "krug",
    "cheshuya", "ukus", "domovoi", "bannik", "znahar", "alyosha", "kikimora",
    "volkolak", "bolotnik", "kotbayun", "vedma", "sadko", "vodyanoy", "baba",
    "dobrynya", "ilya", "marya", "leshy", "koshchey", "chudo", "zmey", "milava",
    "gordey", "vsevolod", "vedana", "lights", "megalith", "poloz", "priest",
    "sglaz", "obrereg", "porcha", "stuzha", "zhivaya", "nagovor", "morok", "grom",
    "snakeheart", "iznan", "sanctuary", "blackriver",
    "slovoootvod", "zmeinyklyk", "vetroduy", "kalinovogon",
    "bezmolvie", "kostyanayarat", "gnilayalikhoradka", "prakh",
}

DEFAULT_DECK = [
    "znahar", "znahar", "volkolak", "volkolak", "bolotnik", "bolotnik", "sadko",
    "vedma", "vodyanoy", "dobrynya", "baba", "porcha", "marya", "ilya",
    "grom", "nagovor", "zhivaya", "milava", "gordey", "vsevolod", "vedana",
    "snakeheart", "iznan", "sanctuary", "slovoootvod", "kalinovogon",
    "zmeinyklyk", "zmeinyklyk", "vetroduy", "vetroduy",
]

# Complete collectible pool: 5 existing cards plus 25 new story cards.
SHOP_CARDS = {'firebird': 120, 'livingwater': 90, 'candle': 130, 'mirror': 150, 'swamphost': 180, 'zarnitsa': 85, 'lesnoydozorny': 85, 'rybakperekat': 90, 'lunapryakha': 120, 'zmeyosemen': 80, 'toplyak': 95, 'chugunnyvedun': 125, 'rusalkakolokol': 120, 'morokobor': 125, 'bereginya': 165, 'volkdruzhinnik': 90, 'vetrogon': 85, 'kolodeznik': 125, 'klenovik': 90, 'sokolperuna': 130, 'krovyanyzmey': 165, 'smorodinka': 80, 'letnica': 125, 'chernayamater': 170, 'perepoloh': 85, 'raskatperuna': 170, 'zovkolodtsa': 120, 'pelenadomovogo': 115, 'solnechnydvor': 165, 'ognennyobrok': 125}

DAILY_QUESTS = [{'id': 'daily_01', 'event': 'win', 'title': 'Тропа к рассвету', 'text': 'Победите в одном бою.', 'target': 1, 'reward': 30}, {'id': 'daily_02', 'event': 'win', 'title': 'Первый оберег', 'text': 'Одержите победу над Шушмором.', 'target': 1, 'reward': 30}, {'id': 'daily_03', 'event': 'win', 'title': 'Змеиный след', 'text': 'Выиграйте бой до того, как туман сомкнётся.', 'target': 1, 'reward': 32}, {'id': 'daily_04', 'event': 'win', 'title': 'Слово охотника', 'text': 'Завершите бой победой.', 'target': 1, 'reward': 28}, {'id': 'daily_05', 'event': 'win', 'title': 'Тихий перевал', 'text': 'Победите противника на лесной тропе.', 'target': 1, 'reward': 30}, {'id': 'daily_06', 'event': 'win', 'title': 'Костяной долг', 'text': 'Выиграйте одну схватку у нежити.', 'target': 1, 'reward': 32}, {'id': 'daily_07', 'event': 'win', 'title': 'Не отступать', 'text': 'Одержите победу в сегодняшнем походе.', 'target': 1, 'reward': 30}, {'id': 'daily_08', 'event': 'win', 'title': 'Свет в чаще', 'text': 'Принесите весть о победе из леса.', 'target': 1, 'reward': 28}, {'id': 'daily_09', 'event': 'win', 'title': 'Холодное золото', 'text': 'Победите, не испугавшись болотного шёпота.', 'target': 1, 'reward': 32}, {'id': 'daily_10', 'event': 'win', 'title': 'Соль на пороге', 'text': 'Выиграйте бой и удержите дорогу.', 'target': 1, 'reward': 30}, {'id': 'daily_11', 'event': 'win', 'title': 'Ночная охота', 'text': 'Одержите одну победу до полуночи.', 'target': 1, 'reward': 30}, {'id': 'daily_12', 'event': 'win', 'title': 'Клык и сталь', 'text': 'Победите в схватке с нечистью.', 'target': 1, 'reward': 32}, {'id': 'daily_13', 'event': 'win', 'title': 'Старая тропа', 'text': 'Пройдите одно испытание победителем.', 'target': 1, 'reward': 28}, {'id': 'daily_14', 'event': 'win', 'title': 'Пепел костра', 'text': 'Выиграйте бой у угасающего костра.', 'target': 1, 'reward': 30}, {'id': 'daily_15', 'event': 'win', 'title': 'Круг оберега', 'text': 'Одержите победу над тёмной силой.', 'target': 1, 'reward': 32}, {'id': 'daily_16', 'event': 'win', 'title': 'Рассвет над топью', 'text': 'Завершите поход одной победой.', 'target': 1, 'reward': 30}, {'id': 'daily_17', 'event': 'win', 'title': 'Плата за победу', 'text': 'Выиграйте один бой и заберите награду.', 'target': 1, 'reward': 28}, {'id': 'daily_18', 'event': 'play', 'title': 'Карты на стол', 'text': 'Разыграйте 5 карт за бой.', 'target': 5, 'reward': 24}, {'id': 'daily_19', 'event': 'play', 'title': 'Плетение судьбы', 'text': 'Разыграйте 6 карт в сражениях.', 'target': 6, 'reward': 26}, {'id': 'daily_20', 'event': 'play', 'title': 'Набить руку', 'text': 'Сыграйте 4 карты из колоды.', 'target': 4, 'reward': 22}, {'id': 'daily_21', 'event': 'play', 'title': 'Знаки на бересте', 'text': 'Разыграйте 7 карт за бой.', 'target': 7, 'reward': 28}, {'id': 'daily_22', 'event': 'play', 'title': 'Огонь и руны', 'text': 'Сыграйте 5 карт в бою.', 'target': 5, 'reward': 24}, {'id': 'daily_23', 'event': 'play', 'title': 'Припасённый ход', 'text': 'Разыграйте 8 карт против нечисти.', 'target': 8, 'reward': 30}, {'id': 'daily_24', 'event': 'play', 'title': 'Слово за словом', 'text': 'Сыграйте 4 карты в сражениях.', 'target': 4, 'reward': 22}, {'id': 'daily_25', 'event': 'play', 'title': 'Долгий путь', 'text': 'Разыграйте 6 карт за поход.', 'target': 6, 'reward': 26}, {'id': 'daily_26', 'event': 'play', 'title': 'Узор из следов', 'text': 'Сыграйте 7 карт за бой.', 'target': 7, 'reward': 28}, {'id': 'daily_27', 'event': 'play', 'title': 'Сила ладони', 'text': 'Разыграйте 5 карт из своей колоды.', 'target': 5, 'reward': 24}, {'id': 'daily_28', 'event': 'play', 'title': 'Трижды три', 'text': 'Сыграйте 9 карт в сегодняшних боях.', 'target': 9, 'reward': 32}, {'id': 'daily_29', 'event': 'play', 'title': 'Снадобья в суме', 'text': 'Разыграйте 4 карты против врага.', 'target': 4, 'reward': 22}, {'id': 'daily_30', 'event': 'play', 'title': 'Голос колоды', 'text': 'Сыграйте 6 карт за бой.', 'target': 6, 'reward': 26}, {'id': 'daily_31', 'event': 'play', 'title': 'Пыльный свиток', 'text': 'Разыграйте 8 карт в сражениях.', 'target': 8, 'reward': 30}, {'id': 'daily_32', 'event': 'play', 'title': 'Последний припас', 'text': 'Сыграйте 5 карт до конца боя.', 'target': 5, 'reward': 24}, {'id': 'daily_33', 'event': 'play', 'title': 'Стол охотника', 'text': 'Разыграйте 7 карт за поход.', 'target': 7, 'reward': 28}, {'id': 'daily_34', 'event': 'play', 'title': 'Круг силы', 'text': 'Сыграйте 9 карт из своей колоды.', 'target': 9, 'reward': 32}, {'id': 'daily_35', 'event': 'kill', 'title': 'Первый трофей', 'text': 'Уничтожьте 2 вражеских слуг.', 'target': 2, 'reward': 24}, {'id': 'daily_36', 'event': 'kill', 'title': 'Сломать клык', 'text': 'Уничтожьте 3 слуг Шушмора.', 'target': 3, 'reward': 28}, {'id': 'daily_37', 'event': 'kill', 'title': 'Кости в пыли', 'text': 'Победите 2 вражеских слуг.', 'target': 2, 'reward': 24}, {'id': 'daily_38', 'event': 'kill', 'title': 'Чистая тропа', 'text': 'Уничтожьте 4 вражеских слуг.', 'target': 4, 'reward': 32}, {'id': 'daily_39', 'event': 'kill', 'title': 'Без пощады', 'text': 'Уничтожьте 3 слуг в бою.', 'target': 3, 'reward': 28}, {'id': 'daily_40', 'event': 'kill', 'title': 'Засада в камышах', 'text': 'Победите 2 слуг противника.', 'target': 2, 'reward': 24}, {'id': 'daily_41', 'event': 'kill', 'title': 'Счёт костям', 'text': 'Уничтожьте 5 вражеских слуг.', 'target': 5, 'reward': 36}, {'id': 'daily_42', 'event': 'kill', 'title': 'Стальная воля', 'text': 'Победите 3 слуг Шушмора.', 'target': 3, 'reward': 28}, {'id': 'daily_43', 'event': 'kill', 'title': 'Пепел нечисти', 'text': 'Уничтожьте 4 слуг за поход.', 'target': 4, 'reward': 32}, {'id': 'daily_44', 'event': 'kill', 'title': 'Лесная расправа', 'text': 'Победите 2 противников на столе.', 'target': 2, 'reward': 24}, {'id': 'daily_45', 'event': 'kill', 'title': 'Плата болотнику', 'text': 'Уничтожьте 3 вражеских существа.', 'target': 3, 'reward': 28}, {'id': 'daily_46', 'event': 'kill', 'title': 'Серебро против тьмы', 'text': 'Уничтожьте 4 слуг нечисти.', 'target': 4, 'reward': 32}, {'id': 'daily_47', 'event': 'kill', 'title': 'Короткий бой', 'text': 'Победите 2 вражеских слуг.', 'target': 2, 'reward': 24}, {'id': 'daily_48', 'event': 'kill', 'title': 'Корни и кости', 'text': 'Уничтожьте 5 слуг за поход.', 'target': 5, 'reward': 36}, {'id': 'daily_49', 'event': 'kill', 'title': 'Последний страж', 'text': 'Победите 3 вражеских существ.', 'target': 3, 'reward': 28}, {'id': 'daily_50', 'event': 'kill', 'title': 'Трофейная связка', 'text': 'Уничтожьте 4 слуг противника.', 'target': 4, 'reward': 32},
 {'id': 'daily_51', 'event': 'spell', 'title': 'Слово и сила', 'text': 'Разыграйте 4 заклинания.', 'target': 4, 'reward': 28},
 {'id': 'daily_52', 'event': 'spell', 'title': 'Знак на воде', 'text': 'Разыграйте 3 заклинания за бой.', 'target': 3, 'reward': 26},
 {'id': 'daily_53', 'event': 'spell', 'title': 'Шёпот трав', 'text': 'Разыграйте 5 заклинаний.', 'target': 5, 'reward': 30},
 {'id': 'daily_54', 'event': 'spell', 'title': 'Печать на бересте', 'text': 'Разыграйте 2 заклинания.', 'target': 2, 'reward': 24},
 {'id': 'daily_55', 'event': 'spell', 'title': 'Голос предков', 'text': 'Разыграйте 6 заклинаний в походе.', 'target': 6, 'reward': 32},
 {'id': 'daily_56', 'event': 'flawless', 'title': 'Без единой царапины', 'text': 'Победите, не потеряв здоровья героя.', 'target': 1, 'reward': 36},
 {'id': 'daily_57', 'event': 'flawless', 'title': 'Чистый круг', 'text': 'Выиграйте бой без урона герою.', 'target': 1, 'reward': 36},
 {'id': 'daily_58', 'event': 'flawless', 'title': 'Светлый оберег', 'text': 'Одержите победу без потерь здоровья.', 'target': 1, 'reward': 34},
 {'id': 'daily_59', 'event': 'fast', 'title': 'Скорый суд', 'text': 'Победите за 8 ходов или раньше.', 'target': 1, 'reward': 34},
 {'id': 'daily_60', 'event': 'fast', 'title': 'Короткая тропа', 'text': 'Выиграйте бой за 10 ходов.', 'target': 1, 'reward': 32},
 {'id': 'daily_61', 'event': 'fast', 'title': 'Удар до рассвета', 'text': 'Завершите бой победой за 9 ходов.', 'target': 1, 'reward': 34}]

WEEKLY_QUEST = {
    'id': 'weekly_obet',
    'event': 'win',
    'title': 'Недельный обет',
    'text': 'Одержите 7 побед за неделю.',
    'target': 7,
    'reward': 150,
}

QUEST_EVENTS = {'win', 'play', 'kill', 'spell', 'flawless', 'fast', 'chthonwin'}

ACHIEVEMENTS = [
    {'id': 'a_first', 'title': 'Первый круг', 'text': 'Пройдите первый круг Шушмора.', 'icon': 'a-first', 'points': 50},
    {'id': 'a_five', 'title': 'Пять кругов', 'text': 'Пройдите всех пять боссов.', 'icon': 'a-five', 'points': 150},
    {'id': 'a_heart', 'title': 'Змеиное сердце', 'text': 'Победите УР! в последнем круге.', 'icon': 'a-heart', 'points': 100},
    {'id': 'a_chthon', 'title': 'Ступень во тьму', 'text': 'Победите любого босса на сложности «Хтонь».', 'icon': 'a-chthon', 'points': 100},
    {'id': 'a_chthon_all', 'title': 'Вся Хтонь', 'text': 'Пройдите все пять кругов на «Хтони».', 'icon': 'a-chthon-all', 'points': 300},
    {'id': 'a_collector', 'title': 'Собиратель', 'text': 'Соберите 8 карт в рюкзаке.', 'icon': 'a-collector', 'points': 80},
    {'id': 'a_hunter', 'title': 'Охотник', 'text': 'Одержите 15 побед.', 'icon': 'a-hunter', 'points': 100},
    {'id': 'a_flawless', 'title': 'Без потерь', 'text': 'Победите, не потеряв здоровья героя.', 'icon': 'a-flawless', 'points': 80},
    {'id': 'a_worker', 'title': 'Костёр не гаснет', 'text': 'Заберите награду за 10 заданий.', 'icon': 'a-worker', 'points': 100},
    {'id': 'a_spells', 'title': 'Мастер слова', 'text': 'Разыграйте 30 заклинаний.', 'icon': 'a-spells', 'points': 80},
    {'id': 'a_fast', 'title': 'Скорый суд', 'text': 'Победите за 8 ходов или раньше.', 'icon': 'a-fast', 'points': 80},
]

ACHIEVEMENT_BY_ID = {item['id']: item for item in ACHIEVEMENTS}

QUEST_BY_EVENT = {}
QUEST_BY_ID = {quest["id"]: quest for quest in DAILY_QUESTS}

def daily_pool(pool, purpose, day, count=3):
    import hashlib
    ranked = sorted(pool, key=lambda item: hashlib.sha256(("shushmor-v2|" + purpose + "|" + day + "|" + item["id"] if isinstance(item, dict) else "shushmor-v2|" + purpose + "|" + day + "|" + item).encode("utf-8")).digest())
    return ranked[:count]

def active_quests(day=None):
    day = day or today_key()
    groups = [
        [q for q in DAILY_QUESTS if q["event"] == "win"],
        [q for q in DAILY_QUESTS if q["event"] in ("play", "kill")],
        [q for q in DAILY_QUESTS if q["event"] in ("spell", "flawless", "fast")],
    ]
    picked = []
    for index, group in enumerate(groups):
        if group:
            picked.extend(daily_pool(group, "quests-%d" % index, day, 1))
    return picked

def active_shop(day=None):
    return daily_pool(list(SHOP_CARDS), "shop", day or today_key())


class EconomyError(Exception):
    def __init__(self, code):
        super().__init__(code)
        self.code = code


def now():
    return datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")


def today_key():
    return datetime.now(ZoneInfo("Europe/Moscow")).strftime("%Y-%m-%d")


def week_key():
    iso = datetime.now(ZoneInfo("Europe/Moscow")).isocalendar()
    return "%04d-W%02d" % (iso[0], iso[1])


def db():
    conn = sqlite3.connect(DB_PATH, timeout=10, isolation_level=None)
    conn.row_factory = sqlite3.Row
    conn.execute("PRAGMA busy_timeout=5000")
    return conn


def init_db():
    os.makedirs(os.path.dirname(DB_PATH), exist_ok=True)
    conn = db()
    try:
        conn.execute("PRAGMA journal_mode=WAL")
        conn.execute(
            """
            CREATE TABLE IF NOT EXISTS players (
                player_id TEXT PRIMARY KEY,
                name TEXT NOT NULL,
                avatar_url TEXT NOT NULL DEFAULT '',
                max_level INTEGER NOT NULL DEFAULT 0,
                updated_at TEXT NOT NULL
            )
            """
        )
        player_columns = {row[1] for row in conn.execute("PRAGMA table_info(players)")}
        if "avatar_url" not in player_columns:
            conn.execute("ALTER TABLE players ADD COLUMN avatar_url TEXT NOT NULL DEFAULT ''")
        conn.execute(
            """
            CREATE TABLE IF NOT EXISTS completions (
                player_id TEXT NOT NULL,
                level INTEGER NOT NULL,
                completed_at TEXT NOT NULL,
                PRIMARY KEY (player_id, level)
            )
            """
        )
        conn.execute(
            """
            CREATE TABLE IF NOT EXISTS economy (
                player_id TEXT PRIMARY KEY,
                points INTEGER NOT NULL DEFAULT 0,
                quest_day TEXT NOT NULL DEFAULT '',
                quest_progress TEXT NOT NULL DEFAULT '{}',
                quest_claimed TEXT NOT NULL DEFAULT '[]',
                inventory TEXT NOT NULL DEFAULT '{}',
                deck_cards TEXT NOT NULL DEFAULT '[]',
                updated_at TEXT NOT NULL
            )
            """
        )
        economy_columns = {row[1] for row in conn.execute("PRAGMA table_info(economy)")}
        for column, ddl in (
            ("achievements", "TEXT NOT NULL DEFAULT '[]'"),
            ("stats", "TEXT NOT NULL DEFAULT '{}'"),
            ("week_key", "TEXT NOT NULL DEFAULT ''"),
            ("week_progress", "TEXT NOT NULL DEFAULT '{}'"),
            ("week_claimed", "TEXT NOT NULL DEFAULT '[]'"),
            ("run_state", "TEXT NOT NULL DEFAULT '{}'"),
        ):
            if column not in economy_columns:
                conn.execute("ALTER TABLE economy ADD COLUMN " + column + " " + ddl)
        conn.execute(
            """
            CREATE TABLE IF NOT EXISTS chthon_completions (
                player_id TEXT NOT NULL,
                level INTEGER NOT NULL,
                completed_at TEXT NOT NULL,
                PRIMARY KEY (player_id, level)
            )
            """
        )
        conn.execute(
            """
            CREATE TABLE IF NOT EXISTS settings (
                player_id TEXT PRIMARY KEY,
                audio TEXT NOT NULL DEFAULT '{}',
                difficulty TEXT NOT NULL DEFAULT 'normal',
                updated_at TEXT NOT NULL
            )
            """
        )
    finally:
        conn.close()


def clean_avatar(value):
    if not isinstance(value, str):
        return ""
    value = value.strip()
    if len(value) > 2048:
        return ""
    try:
        parsed = urlparse(value)
        host = (parsed.hostname or "").lower()
        allowed = host == "vk.com" or host.endswith(".vk.com") or host == "vk.ru" or host.endswith(".vk.ru") or host.endswith(".userapi.com") or host.endswith(".vkuserphoto.ru")
        return value if parsed.scheme == "https" and allowed else ""
    except Exception:
        return ""


def clean_id(value):
    if not isinstance(value, str):
        return None
    value = value.strip()
    return value if ID_RE.fullmatch(value) else None


def clean_name(value):
    if not isinstance(value, str):
        return ""
    value = " ".join(value.split())
    value = "".join(ch for ch in value if ch.isprintable())[:40]
    if value.casefold() in {"игрок", "player", "guest", "гость", "вольный гость"}:
        return ""
    return value


def fallback_player_name(player_id):
    suffix = (player_id or "").split(":", 1)[-1][-4:] or "0000"
    if (player_id or "").startswith("vk:"):
        return "ВК •" + suffix
    return "Гость •" + suffix


def json_obj(raw):
    try:
        value = json.loads(raw or "{}")
        return value if isinstance(value, dict) else {}
    except Exception:
        return {}


def json_list(raw):
    try:
        value = json.loads(raw or "[]")
        return value if isinstance(value, list) else []
    except Exception:
        return []


def stat_key(event):
    return {
        'win': 'wins',
        'play': 'plays',
        'kill': 'kills',
        'spell': 'spells',
        'flawless': 'flawless',
        'fast': 'fast',
        'chthonwin': 'chthon_wins',
    }.get(event)


def achievement_conditions(points, inventory, stats, normal, chthon, claimed_count):
    def n(key):
        try:
            return int(stats.get(key, 0))
        except (TypeError, ValueError):
            return 0
    return {
        'a_first': len(normal) >= 1,
        'a_five': len(normal) >= 5,
        'a_heart': 5 in normal,
        'a_chthon': len(chthon) >= 1,
        'a_chthon_all': len(chthon) >= 5,
        'a_collector': len(inventory) >= 8,
        'a_hunter': n('wins') >= 15,
        'a_flawless': n('flawless') >= 1,
        'a_worker': claimed_count >= 10,
        'a_spells': n('spells') >= 30,
        'a_fast': n('fast') >= 1,
    }


def refresh_achievements(conn, player_id):
    row = conn.execute(
        "SELECT points, inventory, achievements, stats, quest_claimed, week_claimed FROM economy WHERE player_id=?",
        (player_id,),
    ).fetchone()
    if row is None:
        return
    stats = json_obj(row['stats'])
    claimed = len(json_list(row['quest_claimed'])) + len(json_list(row['week_claimed']))
    normal = {int(r[0]) for r in conn.execute("SELECT level FROM completions WHERE player_id=?", (player_id,))}
    chthon = {int(r[0]) for r in conn.execute("SELECT level FROM chthon_completions WHERE player_id=?", (player_id,))}
    unlocked = set(json_list(row['achievements']))
    conditions = achievement_conditions(int(row['points']), json_obj(row['inventory']), stats, normal, chthon, claimed)
    gained = [item for item in ACHIEVEMENTS if conditions.get(item['id']) and item['id'] not in unlocked]
    if not gained:
        return
    for item in gained:
        unlocked.add(item['id'])
    bonus = sum(int(item['points']) for item in gained)
    conn.execute(
        "UPDATE economy SET achievements=?, points=points+?, updated_at=? WHERE player_id=?",
        (json.dumps(sorted(unlocked)), bonus, now(), player_id),
    )


def ensure_economy(player_id):
    conn = db()
    try:
        conn.execute("BEGIN IMMEDIATE")
        row = conn.execute(
            "SELECT quest_day, week_key FROM economy WHERE player_id=?", (player_id,)
        ).fetchone()
        day = today_key()
        week = week_key()
        if row is None:
            conn.execute(
                """
                INSERT INTO economy(
                    player_id, points, quest_day, quest_progress, quest_claimed,
                    inventory, deck_cards, updated_at, week_key
                ) VALUES(?, 0, ?, '{}', '[]', '{}', ?, ?, ?)
                """,
                (player_id, day, json.dumps(DEFAULT_DECK), now(), week),
            )
        else:
            if row["quest_day"] != day:
                conn.execute(
                    """
                    UPDATE economy
                    SET quest_day=?, quest_progress='{}', quest_claimed='[]', updated_at=?
                    WHERE player_id=?
                    """,
                    (day, now(), player_id),
                )
            if row["week_key"] != week:
                conn.execute(
                    """
                    UPDATE economy
                    SET week_key=?, week_progress='{}', week_claimed='[]', updated_at=?
                    WHERE player_id=?
                    """,
                    (week, now(), player_id),
                )
        conn.execute("COMMIT")
    except Exception:
        conn.execute("ROLLBACK")
        raise
    finally:
        conn.close()


def load_economy(player_id):
    ensure_economy(player_id)
    conn = db()
    try:
        row = conn.execute(
            """
            SELECT points, quest_day, quest_progress, quest_claimed,
                   week_key, week_progress, week_claimed,
                   inventory, deck_cards, achievements, stats, run_state
            FROM economy WHERE player_id=?
            """,
            (player_id,),
        ).fetchone()
    finally:
        conn.close()
    if row is None:
        raise EconomyError("server_error")
    return row


def economy_payload(player_id):
    row = load_economy(player_id)
    progress = json_obj(row["quest_progress"])
    claimed = set(json_list(row["quest_claimed"]))
    week_progress = json_obj(row["week_progress"])
    week_claimed = set(json_list(row["week_claimed"]))
    inventory = json_obj(row["inventory"])
    inventory = {
        key: int(value)
        for key, value in inventory.items()
        if key in (set(SHOP_CARDS) | {"domovoi"}) and isinstance(value, (int, float)) and value > 0
    }
    owned = set(BASE_CARD_IDS) | set(inventory)
    deck = json_list(row["deck_cards"])
    if len(deck) != 30 or any(card not in owned for card in deck):
        deck = list(DEFAULT_DECK)

    quests = []
    for quest in active_quests(row["quest_day"]):
        value = progress.get(quest["id"], 0)
        try:
            value = max(0, int(value))
        except (TypeError, ValueError):
            value = 0
        value = min(value, quest["target"])
        quests.append(
            {
                "id": quest["id"],
                "event": quest["event"],
                "title": quest["title"],
                "text": quest["text"],
                "target": quest["target"],
                "progress": value,
                "reward": quest["reward"],
                "complete": value >= quest["target"],
                "claimed": quest["id"] in claimed,
            }
        )

    weekly_value = week_progress.get(WEEKLY_QUEST["id"], 0)
    try:
        weekly_value = max(0, int(weekly_value))
    except (TypeError, ValueError):
        weekly_value = 0
    weekly_value = min(weekly_value, WEEKLY_QUEST["target"])
    weekly = {
        "id": WEEKLY_QUEST["id"],
        "title": WEEKLY_QUEST["title"],
        "text": WEEKLY_QUEST["text"],
        "target": WEEKLY_QUEST["target"],
        "progress": weekly_value,
        "reward": WEEKLY_QUEST["reward"],
        "complete": weekly_value >= WEEKLY_QUEST["target"],
        "claimed": WEEKLY_QUEST["id"] in week_claimed,
    }

    unlocked = set(json_list(row["achievements"]))
    achievements = [
        {
            "id": item["id"],
            "title": item["title"],
            "text": item["text"],
            "icon": item["icon"],
            "points": item["points"],
            "unlocked": item["id"] in unlocked,
        }
        for item in ACHIEVEMENTS
    ]

    return {
        "playerId": player_id,
        "points": int(row["points"]),
        "day": row["quest_day"],
        "quests": quests,
        "weekly": weekly,
        "achievements": achievements,
        "stats": json_obj(row["stats"]),
        "shop": [
            {
                "id": card,
                "price": price,
                "owned": card in inventory,
            }
            for card in active_shop(row["quest_day"])
            for price in [SHOP_CARDS[card]]
        ],
        "inventory": inventory,
        "owned": sorted(owned),
        "deck": deck,
        "defaultDeck": list(DEFAULT_DECK),
        "run": json_obj(row["run_state"]),
        "settings": load_settings(player_id),
    }


REWARD_CARDS = {
    "tina", "drowned", "vodyanoy",
    "brod", "blackriver", "pamyat",
    "baba", "kostigla", "vedma",
    "koshchey", "igla", "krug",
    "zmey", "snakeheart", "cheshuya",
}


def save_boss_reward(player_id, card_id, level, difficulty="normal"):
    if card_id not in REWARD_CARDS or isinstance(level, bool) or not isinstance(level, int) or level not in LEVELS:
        raise EconomyError("invalid_reward")
    ensure_economy(player_id)
    conn = db()
    try:
        conn.execute("BEGIN IMMEDIATE")
        table = "chthon_completions" if difficulty == "chthon" else "completions"
        completed = conn.execute("SELECT 1 FROM " + table + " WHERE player_id=? AND level=?", (player_id, level)).fetchone()
        if not completed:
            raise EconomyError("boss_not_completed")
        row = conn.execute("SELECT inventory FROM economy WHERE player_id=?", (player_id,)).fetchone()
        inventory = json_obj(row["inventory"])
        inventory[card_id] = 1
        conn.execute("UPDATE economy SET inventory=?, updated_at=? WHERE player_id=?", (json.dumps(inventory), now(), player_id))
        refresh_achievements(conn, player_id)
        conn.execute("COMMIT")
    except Exception:
        conn.execute("ROLLBACK")
        raise
    finally:
        conn.close()
    return economy_payload(player_id)


def advance_quest(player_id, event, amount):
    if event not in QUEST_EVENTS:
        raise EconomyError("invalid_event")
    if isinstance(amount, bool) or not isinstance(amount, int) or amount < 1 or amount > 20:
        raise EconomyError("invalid_amount")

    ensure_economy(player_id)
    conn = db()
    try:
        conn.execute("BEGIN IMMEDIATE")
        row = conn.execute(
            "SELECT quest_progress, quest_claimed, week_progress, week_claimed, stats FROM economy WHERE player_id=?",
            (player_id,),
        ).fetchone()
        progress = json_obj(row["quest_progress"])
        claimed = set(json_list(row["quest_claimed"]))
        week_progress = json_obj(row["week_progress"])
        week_claimed = set(json_list(row["week_claimed"]))
        stats = json_obj(row["stats"])
        changed = False
        active_ids = {q["id"] for q in active_quests() if q["event"] == event}
        for quest in active_quests():
            if quest["event"] != event or quest["id"] in claimed or quest["id"] not in active_ids:
                continue
            try:
                current = max(0, int(progress.get(quest["id"], 0)))
            except (TypeError, ValueError):
                current = 0
            progress[quest["id"]] = min(quest["target"], current + amount)
            changed = True
        if event == WEEKLY_QUEST["event"] and WEEKLY_QUEST["id"] not in week_claimed:
            try:
                weekly_current = max(0, int(week_progress.get(WEEKLY_QUEST["id"], 0)))
            except (TypeError, ValueError):
                weekly_current = 0
            week_progress[WEEKLY_QUEST["id"]] = min(WEEKLY_QUEST["target"], weekly_current + amount)
            changed = True
        key = stat_key(event)
        if key:
            try:
                stats[key] = max(0, int(stats.get(key, 0))) + amount
            except (TypeError, ValueError):
                stats[key] = amount
            changed = True
        if changed:
            conn.execute(
                """UPDATE economy SET quest_progress=?, week_progress=?, stats=?, updated_at=?
                   WHERE player_id=?""",
                (json.dumps(progress), json.dumps(week_progress), json.dumps(stats), now(), player_id),
            )
        refresh_achievements(conn, player_id)
        conn.execute("COMMIT")
    except Exception:
        conn.execute("ROLLBACK")
        raise
    finally:
        conn.close()
    return economy_payload(player_id)


def claim_quest(player_id, quest_id):
    day = today_key()
    weekly = quest_id == WEEKLY_QUEST["id"]
    quest = WEEKLY_QUEST if weekly else next((q for q in active_quests(day) if q["id"] == quest_id), None)
    if not quest:
        raise EconomyError("invalid_quest")

    ensure_economy(player_id)
    conn = db()
    try:
        conn.execute("BEGIN IMMEDIATE")
        row = conn.execute(
            "SELECT points, quest_progress, quest_claimed, week_progress, week_claimed FROM economy WHERE player_id=?",
            (player_id,),
        ).fetchone()
        progress = json_obj(row["week_progress"] if weekly else row["quest_progress"])
        claimed = json_list(row["week_claimed"] if weekly else row["quest_claimed"])
        try:
            current = int(progress.get(quest["id"], 0))
        except (TypeError, ValueError):
            current = 0
        if quest["id"] in claimed:
            raise EconomyError("already_claimed")
        if current < quest["target"]:
            raise EconomyError("quest_incomplete")
        claimed.append(quest["id"])
        if weekly:
            conn.execute(
                "UPDATE economy SET points=points+?, week_claimed=?, updated_at=? WHERE player_id=?",
                (quest["reward"], json.dumps(claimed), now(), player_id),
            )
        else:
            conn.execute(
                "UPDATE economy SET points=points+?, quest_claimed=?, updated_at=? WHERE player_id=?",
                (quest["reward"], json.dumps(claimed), now(), player_id),
            )
        refresh_achievements(conn, player_id)
        conn.execute("COMMIT")
    except Exception:
        conn.execute("ROLLBACK")
        raise
    finally:
        conn.close()
    return economy_payload(player_id)


def buy_card(player_id, card_id):
    price = SHOP_CARDS.get(card_id)
    if price is None or card_id not in active_shop():
        raise EconomyError("invalid_card")

    ensure_economy(player_id)
    conn = db()
    try:
        conn.execute("BEGIN IMMEDIATE")
        row = conn.execute(
            "SELECT points, inventory FROM economy WHERE player_id=?",
            (player_id,),
        ).fetchone()
        inventory = json_obj(row["inventory"])
        if inventory.get(card_id):
            raise EconomyError("already_owned")
        if int(row["points"]) < price:
            raise EconomyError("not_enough_points")
        inventory[card_id] = 1
        conn.execute(
            """
            UPDATE economy
            SET points=points-?, inventory=?, updated_at=?
            WHERE player_id=?
            """,
            (price, json.dumps(inventory), now(), player_id),
        )
        refresh_achievements(conn, player_id)
        conn.execute("COMMIT")
    except Exception:
        conn.execute("ROLLBACK")
        raise
    finally:
        conn.close()
    return economy_payload(player_id)


def save_run(player_id, run):
    if not isinstance(run, dict):
        raise EconomyError("invalid_run")
    level = run.get("level", 0)
    diff = "chthon" if run.get("difficulty") == "chthon" else "normal"
    relics = run.get("relics", [])
    cards = run.get("cards", [])
    max_mana = run.get("maxManaBonus", 0)
    if isinstance(level, bool) or not isinstance(level, int) or level < 0 or level > 10:
        raise EconomyError("invalid_run")
    if not isinstance(relics, list) or not all(isinstance(x, str) for x in relics):
        raise EconomyError("invalid_run")
    if not isinstance(cards, list) or not all(isinstance(x, str) for x in cards):
        raise EconomyError("invalid_run")
    if isinstance(max_mana, bool) or not isinstance(max_mana, int) or max_mana < 0 or max_mana > 10:
        raise EconomyError("invalid_run")
    ensure_economy(player_id)
    conn = db()
    try:
        conn.execute("BEGIN IMMEDIATE")
        conn.execute(
            "UPDATE economy SET run_state=?, updated_at=? WHERE player_id=?",
            (json.dumps({"level": level, "difficulty": diff, "relics": relics, "cards": cards, "maxManaBonus": max_mana}), now(), player_id),
        )
        conn.execute("COMMIT")
    except Exception:
        conn.execute("ROLLBACK")
        raise
    finally:
        conn.close()
    return economy_payload(player_id)


AUDIO_DEFAULTS = {"music": 100, "fx": 100, "muted": False}


def clean_audio(raw):
    if not isinstance(raw, dict):
        return dict(AUDIO_DEFAULTS)

    def number(key):
        try:
            value = int(raw.get(key, AUDIO_DEFAULTS[key]))
        except (TypeError, ValueError):
            value = AUDIO_DEFAULTS[key]
        return max(0, min(100, value))

    return {"music": number("music"), "fx": number("fx"), "muted": bool(raw.get("muted", False))}


def load_settings(player_id):
    ensure_economy(player_id)
    conn = db()
    try:
        row = conn.execute("SELECT audio, difficulty, updated_at FROM settings WHERE player_id=?", (player_id,)).fetchone()
    finally:
        conn.close()
    audio = clean_audio(json_obj(row["audio"]) if row else {})
    difficulty = row["difficulty"] if row and row["difficulty"] in ("normal", "chthon") else "normal"
    return {"audio": audio, "difficulty": difficulty, "updatedAt": row["updated_at"] if row else ""}


def save_settings(player_id, audio=None, difficulty=None):
    ensure_economy(player_id)
    current = load_settings(player_id)
    next_audio = clean_audio(audio) if audio is not None else current["audio"]
    conn = db()
    try:
        conn.execute("BEGIN IMMEDIATE")
        if difficulty == "chthon":
            normal_done = conn.execute(
                "SELECT COUNT(*) FROM completions WHERE player_id=?", (player_id,)
            ).fetchone()[0]
            next_difficulty = "chthon" if normal_done >= 5 else current["difficulty"]
        elif difficulty == "normal":
            next_difficulty = "normal"
        else:
            next_difficulty = current["difficulty"]
        stamp = now()
        conn.execute(
            """INSERT INTO settings(player_id, audio, difficulty, updated_at) VALUES(?, ?, ?, ?)
               ON CONFLICT(player_id) DO UPDATE SET audio=excluded.audio, difficulty=excluded.difficulty, updated_at=excluded.updated_at""",
            (player_id, json.dumps(next_audio), next_difficulty, stamp),
        )
        conn.execute("COMMIT")
    except Exception:
        conn.execute("ROLLBACK")
        raise
    finally:
        conn.close()
    return {"audio": next_audio, "difficulty": next_difficulty, "updatedAt": stamp}


def save_deck(player_id, cards):
    if not isinstance(cards, list) or len(cards) != 30:
        raise EconomyError("invalid_deck_size")
    cleaned = []
    for card in cards:
        if not isinstance(card, str) or not ID_RE.fullmatch(card):
            raise EconomyError("invalid_deck")
        cleaned.append(card)
    counts = Counter(cleaned)
    if any(value > 2 for value in counts.values()):
        raise EconomyError("too_many_copies")

    ensure_economy(player_id)
    conn = db()
    try:
        conn.execute("BEGIN IMMEDIATE")
        row = conn.execute(
            "SELECT inventory FROM economy WHERE player_id=?",
            (player_id,),
        ).fetchone()
        inventory = json_obj(row["inventory"])
        owned = set(BASE_CARD_IDS) | {
            key for key, value in inventory.items() if key in SHOP_CARDS and value
        }
        if any(card not in owned for card in cleaned):
            raise EconomyError("card_not_owned")
        conn.execute(
            "UPDATE economy SET deck_cards=?, updated_at=? WHERE player_id=?",
            (json.dumps(cleaned), now(), player_id),
        )
        conn.execute("COMMIT")
    except Exception:
        conn.execute("ROLLBACK")
        raise
    finally:
        conn.close()
    return economy_payload(player_id)


def progress_payload(player_id, difficulty="normal"):
    difficulty = "chthon" if difficulty == "chthon" else "normal"
    conn = db()
    try:
        player = conn.execute(
            "SELECT name, avatar_url, max_level FROM players WHERE player_id=?", (player_id,)
        ).fetchone()
        normal_rows = conn.execute(
            "SELECT level FROM completions WHERE player_id=? ORDER BY level", (player_id,)
        ).fetchall()
        chthon_rows = conn.execute(
            "SELECT level FROM chthon_completions WHERE player_id=? ORDER BY level", (player_id,)
        ).fetchall()
    finally:
        conn.close()
    normal = sorted({int(row["level"]) for row in normal_rows})
    chthon = sorted({int(row["level"]) for row in chthon_rows})
    levels = chthon if difficulty == "chthon" else normal
    return {
        "playerId": player_id,
        "name": player["name"] if player else fallback_player_name(player_id),
        "avatarUrl": player["avatar_url"] if player else "",
        "maxLevel": int(player["max_level"]) if player else 0,
        "completed": levels,
        "normal": normal,
        "chthon": chthon,
        "chthonUnlocked": len(normal) >= 5,
        "chthonCompleted": len(chthon) >= 5,
        "chthonMax": max(chthon) if chthon else 0,
        "difficulty": difficulty,
    }


def leaderboard_payload(player_id=None):
    conn = db()
    try:
        rows = conn.execute(
            """
            SELECT p.player_id, p.name, p.avatar_url, p.max_level, p.updated_at,
                   COUNT(DISTINCT c.level) AS completed_count,
                   GROUP_CONCAT(DISTINCT c.level) AS levels,
                   (SELECT COUNT(*) FROM chthon_completions x WHERE x.player_id = p.player_id) AS chthon_count
            FROM players p
            LEFT JOIN completions c ON c.player_id = p.player_id
            GROUP BY p.player_id
            ORDER BY completed_count DESC, p.max_level DESC, p.updated_at ASC
            """
        ).fetchall()
    finally:
        conn.close()
    entries = []
    you = None
    for index, row in enumerate(rows, 1):
        levels = sorted(int(x) for x in (row["levels"] or "").split(",") if x)
        item = {
            "rank": index,
            "name": row["name"],
            "avatarUrl": row["avatar_url"],
            "maxLevel": int(row["max_level"]),
            "completed": int(row["completed_count"]),
            "levels": levels,
            "chthon": int(row["chthon_count"] or 0),
            "chthonCompleted": int(row["chthon_count"] or 0) >= 5,
            "updatedAt": row["updated_at"],
            "isYou": bool(player_id and row["player_id"] == player_id),
        }
        if player_id and row["player_id"] == player_id:
            you = {key: value for key, value in item.items() if key != "isYou"}
        if len(entries) < 50:
            entries.append(item)
    return {"entries": entries, "you": you, "total": len(rows)}


class RuleError(Exception):
    pass


def complete_level(player_id, name, level, avatar_url="", difficulty="normal"):
    valid_name = clean_name(name)
    avatar_url = clean_avatar(avatar_url)
    difficulty = "chthon" if difficulty == "chthon" else "normal"
    table = "chthon_completions" if difficulty == "chthon" else "completions"
    fallback_name = fallback_player_name(player_id)
    ensure_economy(player_id)
    conn = db()
    try:
        conn.execute("BEGIN IMMEDIATE")
        existing = conn.execute(
            "SELECT name, max_level, updated_at FROM players WHERE player_id=?", (player_id,)
        ).fetchone()
        stored_name = valid_name or (clean_name(existing["name"]) if existing else "") or fallback_name
        if difficulty == "chthon":
            normal_done = conn.execute(
                "SELECT COUNT(*) FROM completions WHERE player_id=?", (player_id,)
            ).fetchone()[0]
            if normal_done < 5:
                raise RuleError("chthon_locked")
            chthon_max = conn.execute(
                "SELECT COALESCE(MAX(level), 0) FROM chthon_completions WHERE player_id=?", (player_id,)
            ).fetchone()[0]
            if level > chthon_max + 1:
                raise RuleError("level_locked")
        else:
            max_level = existing["max_level"] if existing else 0
            if level > max_level + 1:
                raise RuleError("level_locked")
        has_completion = conn.execute(
            "SELECT 1 FROM " + table + " WHERE player_id=? AND level=?", (player_id, level)
        ).fetchone() is not None
        updated_at = existing["updated_at"] if existing and has_completion else now()
        conn.execute(
            """
            INSERT INTO players(player_id, name, avatar_url, max_level, updated_at)
            VALUES(?, ?, ?, ?, ?)
            ON CONFLICT(player_id) DO UPDATE SET
                name=excluded.name,
                avatar_url=CASE WHEN excluded.avatar_url!='' THEN excluded.avatar_url ELSE players.avatar_url END,
                max_level=MAX(players.max_level, excluded.max_level),
                updated_at=excluded.updated_at
            """,
            (player_id, stored_name, avatar_url, level if difficulty == "normal" else 0, updated_at),
        )
        conn.execute(
            "INSERT OR IGNORE INTO " + table + "(player_id, level, completed_at) VALUES(?, ?, ?)",
            (player_id, level, now()),
        )
        refresh_achievements(conn, player_id)
        conn.execute("COMMIT")
    except Exception:
        conn.execute("ROLLBACK")
        raise
    finally:
        conn.close()
    return progress_payload(player_id, difficulty)

class Handler(BaseHTTPRequestHandler):
    server_version = "ShushmorProgress/2.0"

    def log_message(self, fmt, *args):
        return

    def send_json(self, payload, status=200):
        body = json.dumps(payload, ensure_ascii=False).encode("utf-8")
        try:
            self.send_response(status)
            self.send_header("Content-Type", "application/json; charset=utf-8")
            self.send_header("Content-Length", str(len(body)))
            self.send_header("Cache-Control", "no-store")
            self.send_header("X-Content-Type-Options", "nosniff")
            self.end_headers()
            self.wfile.write(body)
        except (BrokenPipeError, ConnectionResetError):
            # The player closed the page before the answer was written.
            self.close_connection = True

    def rate_limited(self, is_post):
        ip = (self.headers.get("X-Real-IP") or "").strip()
        if not ip:
            return False
        return not rate_ok(ip, is_post)

    def do_OPTIONS(self):
        self.send_response(204)
        self.send_header("Allow", "GET, POST, OPTIONS")
        self.end_headers()

    def do_GET(self):
        parsed = urlparse(self.path)
        if self.rate_limited(False):
            self.send_json({"error": "rate_limited"}, 429)
            return
        if parsed.path == "/api/health":
            self.send_json({"ok": True})
            return
        if parsed.path == "/api/leaderboard":
            raw_id = (parse_qs(parsed.query).get("playerId") or [""])[0]
            player_id = clean_id(raw_id) if raw_id else None
            if raw_id and not player_id:
                self.send_json({"error": "invalid_player"}, 400)
                return
            self.send_json(leaderboard_payload(player_id))
            return
        if parsed.path == "/api/economy/settings":
            player_id = clean_id((parse_qs(parsed.query).get("playerId") or [""])[0])
            if not player_id:
                self.send_json({"error": "invalid_player"}, 400)
                return
            try:
                self.send_json(load_settings(player_id))
            except Exception:
                self.send_json({"error": "server_error"}, 500)
            return
        if parsed.path == "/api/economy":
            player_id = clean_id((parse_qs(parsed.query).get("playerId") or [""])[0])
            if not player_id:
                self.send_json({"error": "invalid_player"}, 400)
                return
            try:
                self.send_json(economy_payload(player_id))
            except EconomyError as exc:
                self.send_json({"error": exc.code}, 400)
            except Exception:
                self.send_json({"error": "server_error"}, 500)
            return
        if parsed.path != "/api/progress":
            self.send_json({"error": "not_found"}, 404)
            return
        query = parse_qs(parsed.query)
        player_id = clean_id((query.get("playerId") or [""])[0])
        if not player_id:
            self.send_json({"error": "invalid_player"}, 400)
            return
        difficulty = "chthon" if (query.get("difficulty") or ["normal"])[0] == "chthon" else "normal"
        self.send_json(progress_payload(player_id, difficulty))

    def read_body(self):
        try:
            length = int(self.headers.get("Content-Length", "0"))
        except ValueError:
            raise EconomyError("invalid_body")
        if length <= 0 or length > MAX_BODY:
            raise EconomyError("invalid_body")
        try:
            data = json.loads(self.rfile.read(length).decode("utf-8"))
        except Exception:
            raise EconomyError("invalid_json")
        if not isinstance(data, dict):
            raise EconomyError("invalid_body")
        return data

    def do_POST(self):
        parsed = urlparse(self.path)
        if self.rate_limited(True):
            self.send_json({"error": "rate_limited"}, 429)
            return
        if parsed.path in {"/api/progress/complete", "/api/progress/profile"}:
            try:
                data = self.read_body()
            except EconomyError as exc:
                self.send_json({"error": exc.code}, 400)
                return
            player_id = clean_id(data.get("playerId"))
            level = data.get("level")
            if not player_id:
                self.send_json({"error": "invalid_player"}, 400)
                return
            name = clean_name(data.get("name"))
            avatar_url = clean_avatar(data.get("avatarUrl"))
            try:
                if parsed.path == "/api/progress/profile":
                    conn = db()
                    try:
                        conn.execute("BEGIN IMMEDIATE")
                        player = conn.execute("SELECT name, avatar_url FROM players WHERE player_id=?", (player_id,)).fetchone()
                        stored_name = name or (clean_name(player["name"]) if player else "") or fallback_player_name(player_id)
                        stored_avatar = avatar_url or (player["avatar_url"] if player else "") or ""
                        if player:
                            conn.execute("UPDATE players SET name=?, avatar_url=? WHERE player_id=?", (stored_name, stored_avatar, player_id))
                        else:
                            conn.execute("INSERT INTO players(player_id, name, avatar_url, max_level, updated_at) VALUES(?, ?, ?, 0, ?)", (player_id, stored_name, stored_avatar, now()))
                        conn.execute("COMMIT")
                    except Exception:
                        conn.execute("ROLLBACK")
                        raise
                    finally:
                        conn.close()
                    self.send_json({"ok": True})
                    return
                if isinstance(level, bool) or not isinstance(level, int) or level not in LEVELS:
                    self.send_json({"error": "invalid_level"}, 400)
                    return
                self.send_json(complete_level(player_id, name, level, avatar_url, data.get("difficulty", "normal")))
            except RuleError as exc:
                self.send_json({"error": str(exc)}, 409)
            except Exception:
                self.send_json({"error": "server_error"}, 500)
            return

        if parsed.path not in {
            "/api/economy/quest-progress",
            "/api/economy/claim",
            "/api/economy/buy",
            "/api/economy/deck",
            "/api/economy/boss-reward",
            "/api/economy/run",
            "/api/economy/settings",
        }:
            self.send_json({"error": "not_found"}, 404)
            return

        try:
            data = self.read_body()
            player_id = clean_id(data.get("playerId"))
            if not player_id:
                raise EconomyError("invalid_player")
            if parsed.path == "/api/economy/quest-progress":
                payload = advance_quest(
                    player_id, data.get("event"), data.get("amount", 1)
                )
            elif parsed.path == "/api/economy/claim":
                payload = claim_quest(player_id, data.get("questId"))
            elif parsed.path == "/api/economy/buy":
                payload = buy_card(player_id, data.get("cardId"))
            elif parsed.path == "/api/economy/boss-reward":
                payload = save_boss_reward(player_id, data.get("cardId"), data.get("level"), data.get("difficulty", "normal"))
            elif parsed.path == "/api/economy/run":
                payload = save_run(player_id, data.get("run"))
            elif parsed.path == "/api/economy/settings":
                payload = save_settings(
                    player_id,
                    data.get("audio") if "audio" in data else None,
                    data.get("difficulty") if "difficulty" in data else None,
                )
            else:
                payload = save_deck(player_id, data.get("cards"))
            self.send_json(payload)
        except EconomyError as exc:
            status = 409 if exc.code in {"already_claimed", "not_enough_points", "already_owned"} else 400
            self.send_json({"error": exc.code}, status)
        except Exception:
            self.send_json({"error": "server_error"}, 500)


if __name__ == "__main__":
    init_db()
    ThreadingHTTPServer((HOST, PORT), Handler).serve_forever()
