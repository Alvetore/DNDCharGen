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
}


def alternate(key, title, name):
    if not name or not re.search('[а-яё]', name, re.I) or normalized(title) == normalized(name):
        return None
    if key in excluded:
        return None
    if re.search(r'[<>@\[\]{}\r\n]', name):
        raise ValueError(f'Unexpected title markup for {key}')
    return name.strip()
