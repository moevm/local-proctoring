function escapeHTML(value) {
    return String(value).replace(/[&<>"']/g, char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[char]));
}

async function showModalNotifyAT(messages, title) {
    return new Promise((resolve) => {
        const existingOverlay = document.getElementById('custom-modal-overlay');
        if (existingOverlay) existingOverlay.remove();

        const overlay = document.createElement('div');
        overlay.id = 'custom-modal-overlay';

        const modal = document.createElement('div');
        modal.id = 'custom-modal';

        modal.innerHTML = `
            <h2>${escapeHTML(title)}</h2>
            <div class="modal-content">
                ${messages.map(msg => `<p>${escapeHTML(msg)}</p>`).join('')}
            </div>
            <button id="modal-close-btn">Хорошо. Я прочитал(а).</button>
        `;

        modal.querySelector('#modal-close-btn').addEventListener('click', () => {
            overlay.remove();
            document.body.style.overflow = '';
            resolve();
        });

        document.body.style.overflow = 'hidden';
        overlay.appendChild(modal);
        document.body.appendChild(overlay);
    });
}

chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
    if (message.type === 'showModalNotifyOnActiveTab') {
        showModalNotifyAT(message.messages, message.title).then(() => {
            sendResponse({ confirmed: true });
        });
        return true;
    }
});

function describeMoodleVersionStatus(result) {
    if (result?.state === 'disabled') {
        return 'Проверка актуальности отключена в настройках расширения.';
    }

    if (result?.state !== 'checked') {
        return 'Не удалось проверить актуальность. Попробуйте обновить страницу позже.';
    }

    if (result.blocked) {
        return 'Сервер запрещает запись с этой версией. Обновите расширение перед защитой.';
    }

    if (result.unknown) {
        return 'Сервер не распознал эту версию. Установите официальный архив расширения.';
    }

    if (result.unsupported) {
        return 'Эта версия не поддерживается. Обновите расширение перед защитой.';
    }

    if (result.outdated) {
        return 'Доступно обновление. Рекомендуем обновить расширение перед защитой.';
    }

    return 'Версия соответствует политике сервера.';
}

async function showVersionInMoodle() {
    if (location.origin !== 'https://e.moevm.pro') return;

    const status = document.getElementById('local-proctoring-version-check');
    if (!status) return;

    const version = chrome.runtime.getManifest().version;
    const installed = `Установленная версия Local Proctoring: ${version}.`;
    status.textContent = `${installed} Проверяем актуальность…`;

    let result;
    try {
        result = await chrome.runtime.sendMessage({ type: 'getMoodleVersionStatus' });
    } catch (error) {
        console.warn('Не удалось получить результат проверки версии:', error);
    }

    const latest = result?.latestVersion && result.latestVersion !== version
        ? ` Последняя версия по данным сервера: ${result.latestVersion}.`
        : '';

    status.textContent = `${installed} ${describeMoodleVersionStatus(result)}${latest}`;
}

showVersionInMoodle();