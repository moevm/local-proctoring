export async function requestJSON(url, options = {}) {
    const { timeoutMs = 30000, signal, ...request } = options;
    const controller = new AbortController();
    const abort = () => controller.abort();
    signal?.addEventListener('abort', abort, { once: true });
    if (signal?.aborted) abort();
    const timer = setTimeout(abort, timeoutMs);
    try {
    const response = await fetch(url, { ...request, signal: controller.signal, credentials: 'include' });
    let data;
    try { data = await response.json(); }
    catch {
        if (response.ok) throw new Error('Сервер не вернул JSON-подтверждение. Локальные записи сохранены.');
        data = {};
    }
    if (!response.ok) {
        const text = response.status === 401 ? 'Войдите в аккаунт на сайте прокторинга и повторите отправку.' :
            response.status === 403 ? 'Нет доступа: проверьте аккаунт и FRONTEND_ORIGINS для ID расширения.' :
            (data.error || 'Ошибка сервера: ' + response.status);
        const error = new Error(text);
        error.videosSaved = data.videosSaved === true;
        throw error;
    }
    return data;
    } catch (error) {
        if (controller.signal.aborted) throw new Error('Запрос прерван или превышено время ожидания. Локальные записи сохранены; повторите отправку.');
        throw error;
    } finally {
        clearTimeout(timer);
        signal?.removeEventListener('abort', abort);
    }
}