export interface TelegramUser {
    id: number;
    is_bot: boolean;
    first_name: string;
    last_name?: string;
    username?: string;
}

export interface TelegramEntity {
    type: string;
    offset: number;
    length: number;
    user?: TelegramUser;
}

export interface TelegramMessage {
    message_id: number;
    message_thread_id?: number;
    is_topic_message?: boolean;
    from?: TelegramUser;
    sender_chat?: {
        id: number;
        title?: string;
    };
    chat: {
        id: number;
        type: string;
    };
    text?: string;
    entities?: TelegramEntity[];
    reply_to_message?: TelegramMessage;
}

export interface TelegramUpdate {
    update_id: number;
    message?: TelegramMessage;
}

// Экранирование специальных символов HTML
export function escapeHtml(text: string): string {
    return text
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;");
}

// Формирование кликабельного имени пользователя
export function userLink(user: TelegramUser): string {
    const name = [user.first_name, user.last_name]
        .filter(Boolean)
        .join(" ");

    return `<a href="tg://user?id=${user.id}">${escapeHtml(name)}</a>`;
}

// Отправка ответа в Telegram
export async function sendMessage(
    token: string,
    message: TelegramMessage,
    text: string
): Promise<void> {
    const response = await fetch(
        `https://api.telegram.org/bot${token}/sendMessage`,
        {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify({
                chat_id: message.chat.id,
                message_thread_id: message.is_topic_message
                    ? message.message_thread_id
                    : undefined,
                text,
                parse_mode: "HTML",
                link_preview_options: {
                    is_disabled: true
                },
                reply_parameters: {
                    message_id: message.message_id,
                    allow_sending_without_reply: true
                }
            })
        }
    );

    const result = await response.json() as {
        ok: boolean;
        error_code?: number;
    };

    if (!response.ok || !result.ok) {
        throw new Error(
            `Telegram API error: ${result.error_code ?? response.status}`
        );
    }
}