import actions from "./actions.json";

import {
    escapeHtml,
    userLink,
    sendMessage,
    type TelegramMessage,
    type TelegramUpdate
} from "./telegram";

interface BotEnv {
    TELEGRAM_BOT_TOKEN: string;
    TELEGRAM_WEBHOOK_SECRET: string;
}

// Формирование списка доступных команд
function buildHelpMessage(): string {
    const commands = actions
        .map(action =>
            `• ${action.commands.map(escapeHtml).join(", ")}`
        )
        .join("\n");

    return [
        "<b>Доступные команды XRBonk</b>",
        "",
        commands,
        "",
        "<b>Использование</b>",
        "",
        "Ответьте на сообщение пользователя командой",
        "или укажите его через @username.",
        "",
        "<b>Примеры:</b>",
        "<code>обнять</code>",
        "<code>обнять @username</code>",
    ].join("\n");
}

// Обработка входящего сообщения
async function handleMessage(
    message: TelegramMessage,
    env: BotEnv
): Promise<void> {

    // Игнорируем ботов, анонимных отправителей
    // и сообщения без текста
    if (
        !message.from ||
        message.from.is_bot ||
        message.sender_chat ||
        !message.text
    ) {
        return;
    }

    const text = message.text;
    const normalized = text.trim().toLowerCase();

    // Обработка служебных команд
    // Доступны в группах и личных сообщениях
    if (
        normalized === "/help" ||
        normalized === "/help@xrbonk_bot" ||
        normalized === "команды"
    ) {
        await sendMessage(
            env.TELEGRAM_BOT_TOKEN,
            message,
            buildHelpMessage()
        );

        return;
    }

    // RP-команды доступны только в группах
    if (
        message.chat.type !== "group" &&
        message.chat.type !== "supergroup"
    ) {
        return;
    }

    // Обработка RP-команд
    for (const action of actions) {
        for (const command of action.commands) {

            const normalizedCommand = command.toLowerCase();

            if (
                normalized !== normalizedCommand &&
                !normalized.startsWith(normalizedCommand + " ")
            ) {
                continue;
            }

            const remainder = text
                .trimStart()
                .slice(command.length)
                .trim();

            let target: string | undefined;

            // Приоритет 1: явное упоминание пользователя
            if (remainder) {
                const mention = message.entities?.find(entity => {
                    const value = text.slice(
                        entity.offset,
                        entity.offset + entity.length
                    );

                    return (
                        (
                            entity.type === "mention" ||
                            entity.type === "text_mention"
                        ) &&
                        entity.offset >=
                            text.length - text.trimStart().length +
                            command.length &&
                        value === remainder
                    );
                });

                if (mention?.type === "text_mention" && mention.user) {
                    target = userLink(mention.user);
                } else if (mention?.type === "mention") {
                    target = escapeHtml(remainder);
                } else {
                    continue;
                }
            }

            // Приоритет 2: ответ на сообщение
            else if (
                message.reply_to_message?.from &&
                !message.reply_to_message.sender_chat
            ) {
                target = userLink(
                    message.reply_to_message.from
                );
            }

            // Без цели действие не выполняется
            if (!target) {
                continue;
            }

            const sender = userLink(message.from);

            // Выбираем случайный вариант ответа
            const template = action.responses[
                Math.floor(
                    Math.random() * action.responses.length
                )
            ];

            if (!template) {
                return;
            }

            // Подставляем отправителя и получателя
            const response = template.replace(
                /\{sender\}|\{target\}/g,
                (placeholder: string): string =>
                    placeholder === "{sender}"
                        ? sender
                        : target
            );

            await sendMessage(
                env.TELEGRAM_BOT_TOKEN,
                message,
                response
            );

            return;
        }
    }
}

// Точка входа Cloudflare Worker
export default {
    async fetch(
        request: Request,
        env: BotEnv
    ): Promise<Response> {

        const url = new URL(request.url);

        // Проверка доступности бота
        if (
            request.method === "GET" &&
            url.pathname === "/"
        ) {
            return new Response("XRBonk is running");
        }

        // Принимаем Webhook только по заданному адресу
        if (url.pathname !== "/webhook") {
            return new Response("Not Found", {
                status: 404
            });
        }

        if (request.method !== "POST") {
            return new Response("Method Not Allowed", {
                status: 405
            });
        }

        // Проверяем наличие секретов
        if (
            !env.TELEGRAM_BOT_TOKEN ||
            !env.TELEGRAM_WEBHOOK_SECRET
        ) {
            return new Response("Configuration error", {
                status: 503
            });
        }

        // Проверяем подлинность Webhook
        const secret = request.headers.get(
            "X-Telegram-Bot-Api-Secret-Token"
        );

        if (secret !== env.TELEGRAM_WEBHOOK_SECRET) {
            return new Response("Forbidden", {
                status: 403
            });
        }

        try {
            const update =
                await request.json() as TelegramUpdate;

            if (update.message) {
                await handleMessage(update.message, env);
            }

            return new Response("OK");

        } catch (error) {
            console.error(
                error instanceof Error
                    ? error.message
                    : "Unknown error"
            );

            return new Response("Internal Server Error", {
                status: 500
            });
        }
    }
} satisfies ExportedHandler<BotEnv>;