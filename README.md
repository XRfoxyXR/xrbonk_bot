# XRBonk

**XRBonk** — лёгкий Telegram-бот для ролевого взаимодействия между участниками групповых чатов.

Бот позволяет выполнять различные действия по отношению к другим участникам беседы: обнимать, целовать, гладить, кусать и многое другое.

**Telegram:** [@xrbonk_bot](https://t.me/xrbonk_bot)

## Возможности

- Поддержка групп, супергрупп и форумных тем Telegram.
- Выполнение действий через ответ на сообщение или упоминание пользователя.
- RP-команды без префиксов и символа `/`.
- Поддержка синонимов команд.
- Случайный выбор ответных фраз.
- Независимость команд от регистра.
- Автоматическое формирование списка доступных команд.
- Простое добавление новых действий через JSON.
- Работа без базы данных и сторонних зависимостей времени выполнения.

## Использование

Добавьте [@xrbonk_bot](https://t.me/xrbonk_bot) в групповой чат Telegram.

Для выполнения действия ответьте на сообщение участника, написав команду:

```text
обнять
```

Также можно указать получателя непосредственно в сообщении:

```text
обнять @username
```

Если получатель действия не указан, бот проигнорирует команду.

### Список команд

Для получения актуального списка доступных действий отправьте одну из следующих команд:

```text
/help
```

```text
команды
```

Список автоматически формируется из файла `src/actions.json`.

## Технологии

- TypeScript
- Cloudflare Workers
- Telegram Bot API
- Wrangler
- Node.js
- Vitest

## Самостоятельное развёртывание

### Требования

- Node.js 24 или совместимая версия.
- npm.
- Git.
- Аккаунт Cloudflare.
- Токен Telegram-бота.

### 1. Клонирование репозитория

```bash
git clone https://github.com/XRfoxyXR/xrbonk_bot.git
cd xrbonk_bot
npm ci
```

### 2. Создание Telegram-бота

Создайте нового бота через [@BotFather](https://t.me/BotFather) с помощью команды `/newbot` и получите токен.

Отключите Privacy Mode с помощью команды `/setprivacy`, чтобы бот мог обрабатывать обычные сообщения в групповых чатах.

Если бот уже добавлен в группу, может потребоваться удалить его и добавить повторно.

### 3. Развёртывание Cloudflare Worker

Авторизуйтесь в Cloudflare:

```bash
npx wrangler login
```

Разверните проект:

```bash
npx wrangler deploy
```

После развёртывания Cloudflare предоставит адрес Worker.

### 4. Настройка секретов

Сгенерируйте случайный секрет для проверки подлинности webhook-запросов:

```bash
openssl rand -hex 32
```

Добавьте токен Telegram-бота:

```bash
npx wrangler secret put TELEGRAM_BOT_TOKEN
```

Добавьте сгенерированный секрет:

```bash
npx wrangler secret put TELEGRAM_WEBHOOK_SECRET
```

| Переменная | Назначение |
|---|---|
| `TELEGRAM_BOT_TOKEN` | Токен Telegram-бота |
| `TELEGRAM_WEBHOOK_SECRET` | Секрет для проверки подлинности webhook-запросов |

Не храните секреты непосредственно в исходном коде или конфигурационных файлах репозитория.

### 5. Регистрация Webhook

Введите токен и ранее сгенерированный секрет:

```bash
read -rs -p "Telegram bot token: " TELEGRAM_BOT_TOKEN
echo
read -rs -p "Webhook secret: " TELEGRAM_WEBHOOK_SECRET
echo
```

Укажите адрес своего Worker:

```bash
WORKER_URL="https://YOUR-WORKER.workers.dev"
```

Зарегистрируйте webhook:

```bash
curl -X POST \
  "https://api.telegram.org/bot${TELEGRAM_BOT_TOKEN}/setWebhook" \
  -H "Content-Type: application/json" \
  -d "{
    \"url\": \"${WORKER_URL}/webhook\",
    \"secret_token\": \"${TELEGRAM_WEBHOOK_SECRET}\",
    \"allowed_updates\": [\"message\"]
  }"
```

Проверьте состояние webhook:

```bash
curl "https://api.telegram.org/bot${TELEGRAM_BOT_TOKEN}/getWebhookInfo"
```

После завершения настройки очистите переменные:

```bash
unset TELEGRAM_BOT_TOKEN
unset TELEGRAM_WEBHOOK_SECRET
unset WORKER_URL
```

Бот готов к использованию.

## Добавление новых действий

Все RP-действия находятся в файле `src/actions.json`.

Каждое действие содержит массив команд и массив возможных ответов.

Пример:

```json
{
    "commands": [
        "обнять",
        "обнимашки"
    ],
    "responses": [
        "{sender} обнимает {target}",
        "{sender} крепко обнимает {target}"
    ]
}
```

### Параметры

| Параметр | Назначение |
|---|---|
| `commands` | Команды и их синонимы |
| `responses` | Возможные варианты ответа |

### Подстановки

| Подстановка | Значение |
|---|---|
| `{sender}` | Отправитель команды |
| `{target}` | Получатель действия |

При наличии нескольких вариантов ответа бот выбирает один из них случайным образом.

После изменения файла необходимо повторно развернуть проект:

```bash
npx wrangler deploy
```

При использовании интеграции Cloudflare с GitHub достаточно отправить изменения в репозиторий с настроенным автоматическим развёртыванием.

Повторная регистрация webhook не требуется, если адрес Worker и секрет не изменились.

## Разработка

Установка зависимостей:

```bash
npm ci
```

Запуск локального сервера разработки:

```bash
npm run dev
```

Проверка типов TypeScript:

```bash
npx tsc --noEmit
```

Развёртывание:

```bash
npm run deploy
```

## Структура проекта

```text
xrbonk_bot/
├── src/
│   ├── actions.json
│   ├── index.ts
│   └── telegram.ts
├── test/
├── .gitignore
├── LICENSE
├── README.md
├── package.json
├── package-lock.json
├── tsconfig.json
├── vitest.config.mts
├── worker-configuration.d.ts
└── wrangler.jsonc
```

| Файл | Назначение |
|---|---|
| `src/actions.json` | Конфигурация RP-действий |
| `src/index.ts` | Основная логика бота и обработка webhook |
| `src/telegram.ts` | Типы и функции для взаимодействия с Telegram Bot API |
| `wrangler.jsonc` | Конфигурация Cloudflare Workers |
| `worker-configuration.d.ts` | Автоматически сгенерированные типы Cloudflare Workers |

## Лицензия

Проект распространяется под лицензией [MIT](LICENSE).

## Автор

[XRfoxyXR](https://github.com/XRfoxyXR)
