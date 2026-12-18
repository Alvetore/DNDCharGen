"""Title comparisons for the pinned PF2R dictionary and the offline index."""
import re
import unicodedata


def normalized(text):
    text = unicodedata.normalize('NFC', text.casefold()).replace('ё', 'е')
    return ''.join(c for c in text if c.isalnum())


# Keep the distinctions that would be lost if a misleading title were shown
# as an alternative translation. Keys are stable across spelling changes.
excluded = {
    'db/zAE9QOrE4DzEFS1Y': 'Опечатка в слове «антрополог»',
    'db/i6y4DiKvqitdE0PW': 'В Гебе Quick означает живого жителя',
    'db/22X8QMu7Z1mJzNWC': 'В Гебе Quick означает живого жителя',
    'db/fqVYXvfhHIclVnu2': 'Опечатка в слове «карта»',
    'db/3twiNkpDG862fnnY': 'Опечатка в слове «карта»',
    'db/BbWTlbl43SmPNIdo': 'Опечатка в слове «поддержка»',
    'db/ZFWmfZezeJDWSMFA': 'Урок клятв ошибочно назван уроном',
    'db/MoZX4RTMYe8HelV0': 'Нарушено согласование с «укрытие»',
    'db/5DuBTf37u88IrphJ': 'Базовый вампир и веталаран имеют разные правила',
    'db/SEzkqVJxr2eJDsuJ': 'Гаст и гуль имеют разные правила',
    'db/20eTy6lRpCnMymTp': 'Опечатка в слове «каково»',
    'h323': 'Работа с дымом не означает курение',
    'talent5135': 'В скобках указана книга',
    'talent5167': 'Расшифровка и шифрование имеют разный смысл',
    'feat1424': 'Ошибка в слове «дёрганый»',
    'feat3351': 'Кукла учится лазать',
    'feat3352': 'Черта даёт завораживающее представление',
    'feat4400': 'Путешествие сквозь камень, профессии нет',
    'feat5293': 'Опечатка в слове «скакун»',
    'feat5349': 'Ошибка в падеже слова «ведьма»',
    'feat5754': 'Черта помогает обезвреживать духов',
    'feat6955': 'Опечатка в слове «растворение»',
    'db/9s5tqqXNzcoKamWx': 'Web отмечено как Remaster в Player Core 2',
}

# These spellings can help a reader locate the right article, but must never
# become display names or link targets. Do not equate distinct rules or actors.
searchable = {
    'db/zAE9QOrE4DzEFS1Y', 'db/fqVYXvfhHIclVnu2', 'db/3twiNkpDG862fnnY',
    'db/BbWTlbl43SmPNIdo', 'db/ZFWmfZezeJDWSMFA', 'db/20eTy6lRpCnMymTp',
    'talent5135', 'feat1424', 'feat5293', 'feat5349', 'feat6955', 'db/9s5tqqXNzcoKamWx',
}

# The Animal Companions dictionary is a separate module. Its titles include
# labels such as "Преимущество поддержки (Акула)" and nonliteral translations.
companion_excluded = {
    'ac/IoWvKP6WDijlkrin': 'Knock Aside отталкивает, сбивает с ног другой манёвр',
    'ac/xssFjTXqGlsaddvl': 'Takedown сбивает с ног, захвата нет',
    'ac/HzGLDKNJJBs7fsYN': 'Snatch позволяет унести добычу, это не Рывок',
    'ac/H1ElYt6KovGYGzLD': 'Lumbering Knockdown применяется после движения с разбега',
    'ac/IOD6OoDYcncviidf': 'Swimming Snap даёт укус во время плавания',
    'ac/Sb8e7jIDTGghYvEk': 'Wildfire Scorcher связан с огненным уроном',
    'ac/lm4QlSITABQKhx5K': 'Shade означает теневого спутника',
}


def alternate(key, title, name):
    if not name or not re.search('[а-яё]', name, re.I) or normalized(title) == normalized(name):
        return None
    if key in companion_excluded or (key in excluded and key not in searchable):
        return None
    if re.search(r'[<>@{}\r\n]', name) or (key not in searchable and re.search(r'[\[\]]', name)):
        raise ValueError(f'Unexpected title markup for {key}')
    return name.strip()
