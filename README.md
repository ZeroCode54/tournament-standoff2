# CLAN WAR — STANDOFF 2

Сайт для одной клановой битвы Standoff 2.

## Возможности

- Два клана 5 на 5.
- Четыре карты в пуле.
- Формат BO3.
- Автоматический подсчёт выигранных карт.
- Отображение состава команд.
- Панель администратора с паролем.
- Google Sheets для хранения результатов.
- Автоматическое обновление сайта каждые 15 секунд.
- Адаптация под телефон и компьютер.

## 1. GitHub Pages

Открой репозиторий:

https://github.com/ZeroCode54/tournament-standoff2

Загрузи все файлы проекта в корень репозитория.

Затем открой:

Settings → Pages

Настройки:

- Source: Deploy from a branch
- Branch: main
- Folder: / (root)

Нажми Save.

Адрес сайта после публикации:

https://zerocode54.github.io/tournament-standoff2/

## 2. Создание Google Таблицы

Создай новую Google Таблицу.

Назови её:

CLAN WAR — DATABASE

Открой:

Extensions → Apps Script

В редакторе создай два файла:

1. Code.gs
2. Admin.html

Вставь соответствующие коды из проекта.

## 3. Первоначальная настройка

В редакторе Apps Script выбери функцию:

setup

Нажми Run.

Разреши доступ к Google Таблицам.

После успешного выполнения появятся три листа:

- Матч
- Карты
- Составы

## 4. Пароль администратора

Открой:

Project Settings → Script Properties

Добавь свойство:

Property:
ADMIN_TOKEN

Value:
ТВОЙ_СЕКРЕТНЫЙ_ПАРОЛЬ

Используй длинный уникальный пароль.

Не добавляй его в файлы GitHub.

## 5. Публикация Google Apps Script

Открой:

Deploy → New deployment

Выбери тип:

Web app

Настройки:

Execute as:
Me

Who has access:
Anyone

Нажми Deploy.

Скопируй Web App URL.

Он должен выглядеть примерно так:

https://script.google.com/macros/s/XXXXXXXX/exec

## 6. Подключение сайта

Открой config.js.

Вставь URL:

window.APP_CONFIG = {
    API_URL: "ТВОЯ_ССЫЛКА_WEB_APP"
};

Сохрани файл и загрузи обновление на GitHub.

## 7. Использование

Главная страница:

https://zerocode54.github.io/tournament-standoff2/

Панель администратора:

https://zerocode54.github.io/tournament-standoff2/admin.html

В панели можно:

- Менять названия кланов.
- Указывать инициалы команд.
- Заполнять составы игроков.
- Добавлять названия карт.
- Записывать счёт по раундам.
- Выбирать статус карт.
- Менять статус встречи.
- Публиковать результаты.

После публикации данные сохраняются в Google Таблице.

Публичный сайт обновляется автоматически.
