let lastData = null;

let initialLoadFinished = false;

let loadingTimer = null;


function getElement(id) {
    return document.getElementById(id);
}


/* =====================================
   УДАЛЕНИЕ СКЕЛЕТОНОВ
===================================== */

function removeSkeleton(element) {

    if (!element) return;

    element.classList.remove(
        "skeleton",
        "skeleton-square",
        "skeleton-line",
        "skeleton-pill",
        "skeleton-score",
        "skeleton-name",
        "skeleton-note",
        "skeleton-time",
        "skeleton-map-number",
        "skeleton-map-name",
        "skeleton-map-score",
        "skeleton-map-state",
        "skeleton-roster-title",
        "skeleton-player"
    );

}


function setText(id, value) {

    const element = getElement(id);

    if (!element) return;

    removeSkeleton(element);

    element.textContent = value ?? "";

}


/* =====================================
   АВАТАРКИ КЛАНОВ
===================================== */

function renderTeamLogo(id, avatarUrl, fallback) {

    const container = getElement(id);

    if (!container) return;

    removeSkeleton(container);

    container.replaceChildren();


    if (avatarUrl) {

        const image = document.createElement("img");

        image.src = avatarUrl;

        image.alt = "Аватар клана";

        image.loading = "eager";


        image.onerror = function () {

            image.remove();

            container.textContent = fallback || "—";

        };


        container.appendChild(image);

        return;

    }


    container.textContent = fallback || "—";

}


/* =====================================
   СОСТАВЫ
===================================== */

function renderPlayers(id, players) {

    const container = getElement(id);

    if (!container) return;

    container.replaceChildren();


    const validPlayers = Array.isArray(players)
        ? players
        : [];


    const hasPlayers = validPlayers.some(
        player => String(player || "").trim()
    );


    if (!hasPlayers) {

        const empty = document.createElement("div");

        empty.className = "player-row";

        empty.textContent = "Состав пока не опубликован";

        empty.style.color = "#a4afca";

        container.appendChild(empty);

        return;

    }


    for (let i = 0; i < 5; i++) {

        const name = String(validPlayers[i] || "").trim();


        if (!name) continue;


        const row = document.createElement("div");

        row.className = "player-row";


        const number = document.createElement("span");

        number.className = "player-number";

        number.textContent = String(i + 1).padStart(2, "0");


        const player = document.createElement("span");

        player.className = "player-name";

        player.textContent = name;


        row.append(number, player);

        container.appendChild(row);

    }

}


/* =====================================
   КАРТЫ
===================================== */

function renderMaps(maps) {

    const grid = getElement("mapGrid");

    if (!grid) return;

    grid.replaceChildren();


    const mapList = Array.isArray(maps)
        ? maps
        : [];


    for (let i = 0; i < 4; i++) {

        const map = mapList[i];


        const card = document.createElement("article");

        card.className = "map-card";


        card.dataset.index = String(i + 1).padStart(2, "0");


        const number = document.createElement("div");

        number.className = "map-number";

        number.textContent =
            `MAP ${String(i + 1).padStart(2, "0")}`;


        const name = document.createElement("div");

        name.className = "map-name";

        name.textContent = map?.name || "Карта не назначена";


        const score = document.createElement("div");

        score.className = "map-score";

        score.textContent = map
            ? `${map.home ?? 0} : ${map.away ?? 0}`
            : "— : —";


        const state = document.createElement("div");

        state.className = "map-state";

        state.textContent = map?.state || "ОЖИДАНИЕ";


        card.append(
            number,
            name,
            score,
            state
        );


        grid.appendChild(card);

    }

}


/* =====================================
   ОТОБРАЖЕНИЕ МАТЧА
===================================== */

function render(data) {

    if (!data || typeof data !== "object") {

        showLoadError("Сервер вернул некорректные данные.");

        return;

    }


    // Убираем индикатор загрузки.

    initialLoadFinished = true;

    clearTimeout(loadingTimer);


    const errorBox = getElement("connectionMessage");

    if (errorBox) {
        errorBox.hidden = true;
    }


    // Названия кланов.

    setText(
        "homeName",
        data.homeName || "—"
    );

    setText(
        "awayName",
        data.awayName || "—"
    );

    setText(
        "homeRosterName",
        data.homeName || "—"
    );

    setText(
        "awayRosterName",
        data.awayName || "—"
    );


    // Аватарки.

    renderTeamLogo(
        "homeLogo",
        data.homeAvatar,
        data.homeLogo
    );

    renderTeamLogo(
        "awayLogo",
        data.awayAvatar,
        data.awayLogo
    );


    // Общий счёт.

    setText(
        "homeScore",
        data.homeScore ?? 0
    );

    setText(
        "awayScore",
        data.awayScore ?? 0
    );


    // Статус матча.

    setText(
        "matchStatus",
        data.status || "ОЖИДАНИЕ"
    );


    setText(
        "matchNote",
        data.note || "Информация о матче отсутствует"
    );


    // Оформление статуса.

    const badge = getElement("statusBadge");

    if (badge) {

        removeSkeleton(badge);

        badge.classList.remove(
            "is-live",
            "is-finished"
        );


        if (data.status === "LIVE") {

            badge.classList.add("is-live");

        }


        if (data.status === "ЗАВЕРШЁН") {

            badge.classList.add("is-finished");

        }

    }


    // Карты.

    renderMaps(data.maps);


    // Составы.

    renderPlayers(
        "homePlayers",
        data.homePlayers
    );

    renderPlayers(
        "awayPlayers",
        data.awayPlayers
    );


    // Время обновления.

    setText(
        "updatedAt",

        "ОБНОВЛЕНО: " +

        new Date().toLocaleTimeString("ru-RU", {
            hour: "2-digit",
            minute: "2-digit"
        })

    );


    lastData = data;

}


/* =====================================
   ОШИБКА ЗАГРУЗКИ
===================================== */

function showLoadError(message) {

    if (lastData) {

        // Не убираем уже загруженные данные,
        // если временно пропала связь.

        return;

    }


    if (initialLoadFinished) return;

    initialLoadFinished = true;


    clearTimeout(loadingTimer);


    // Вместо шаблонных названий показываем прочерк.

    renderTeamLogo("homeLogo", "", "—");

    renderTeamLogo("awayLogo", "", "—");


    setText("homeName", "—");

    setText("awayName", "—");

    setText("homeRosterName", "—");

    setText("awayRosterName", "—");

    setText("homeScore", "—");

    setText("awayScore", "—");

    setText("matchStatus", "НЕТ ДАННЫХ");

    setText("matchNote", "Не удалось загрузить информацию.");

    setText("updatedAt", "НЕТ СОЕДИНЕНИЯ");


    // Убираем skeleton со статуса.

    const badge = getElement("statusBadge");

    if (badge) {

        removeSkeleton(badge);

        badge.classList.remove(
            "is-live",
            "is-finished"
        );

    }


    // Вместо пустых карт показываем нейтральное сообщение.

    renderMaps([]);


    // Составы.

    renderPlayers("homePlayers", []);

    renderPlayers("awayPlayers", []);


    // Причина ошибки.

    const errorBox = getElement("connectionMessage");

    if (errorBox) {

        errorBox.textContent = message;

        errorBox.hidden = false;

    }

}


/* =====================================
   ПУБЛИЧНАЯ ЗАГРУЗКА
===================================== */

function loadTournamentData() {

    const apiUrl = window.APP_CONFIG?.API_URL;


    // Если URL базы не настроен.

    if (!apiUrl) {

        showLoadError(
            "Подключение к базе данных ещё не настроено. Проверь config.js."
        );

        return;

    }


    // Удаляем предыдущий JSONP-запрос.

    const oldScript = getElement("tournament-api");

    if (oldScript) {
        oldScript.remove();
    }


    const script = document.createElement("script");

    script.id = "tournament-api";


    const separator = apiUrl.includes("?")
        ? "&"
        : "?";


    script.src =
        apiUrl +
        separator +
        "callback=clanWarCallback&t=" +
        Date.now();


    script.onerror = function () {

        showLoadError(
            "Не удалось соединиться с сервером турнира."
        );

    };


    document.head.appendChild(script);


    // Если сервер не ответил за 12 секунд.

    if (!initialLoadFinished) {

        clearTimeout(loadingTimer);

        loadingTimer = setTimeout(() => {

            showLoadError(
                "Сервер не ответил. Проверь подключение к интернету."
            );

        }, 12000);

    }

}


/* =====================================
   GOOGLE APPS SCRIPT CALLBACK
===================================== */

window.clanWarCallback = function (data) {

    render(data);

};


/* =====================================
   ЗАПУСК
===================================== */

// Скелетоны уже находятся в HTML.
// Данные загружаются сразу после открытия страницы.

loadTournamentData();


// Автоматическое обновление каждые 15 секунд.

setInterval(() => {

    loadTournamentData();

}, 15000);
