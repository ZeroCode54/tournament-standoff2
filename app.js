const DEFAULT_DATA = {
    homeName: "OUR CLAN",
    awayName: "ENEMY CLAN",

    homeLogo: "CW",
    awayLogo: "?",

    homeAvatar: "",
    awayAvatar: "",

    homePlayers: ["", "", "", "", ""],
    awayPlayers: ["", "", "", "", ""],

    homeScore: 0,
    awayScore: 0,

    status: "ОЖИДАНИЕ",
    note: "Матч ещё не начался",

    maps: [
        {
            name: "Карта не выбрана",
            home: 0,
            away: 0,
            state: "НЕ ВЫБРАНА"
        },
        {
            name: "Карта не выбрана",
            home: 0,
            away: 0,
            state: "НЕ ВЫБРАНА"
        },
        {
            name: "Карта не выбрана",
            home: 0,
            away: 0,
            state: "НЕ ВЫБРАНА"
        },
        {
            name: "Карта не выбрана",
            home: 0,
            away: 0,
            state: "РЕЗЕРВ"
        }
    ]
};


let lastData = null;


function getElement(id) {
    return document.getElementById(id);
}


function setText(id, value) {
    const element = getElement(id);

    if (element) {
        element.textContent = value ?? "";
    }
}


/*
=====================================
        АВАТАРКИ КЛАНОВ
=====================================
*/


function renderTeamLogo(id, avatarUrl, fallback) {

    const container = getElement(id);

    if (!container) return;

    container.replaceChildren();

    // Если аватарка существует, показываем изображение.

    if (avatarUrl) {

        const image = document.createElement("img");

        image.src = avatarUrl;

        image.alt = "Аватар клана";

        image.loading = "eager";

        image.onerror = function () {

            image.remove();

            container.textContent = fallback || "?";

        };

        container.appendChild(image);

        return;
    }

    // Если аватарки нет, показываем тег клана.

    container.textContent = fallback || "?";
}


/*
=====================================
        СОСТАВЫ КЛАНОВ
=====================================
*/


function renderPlayers(id, players) {

    const container = getElement(id);

    if (!container) return;

    container.replaceChildren();


    for (let i = 0; i < 5; i++) {

        const name = players?.[i] || "Игрок не указан";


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


/*
=====================================
        КАРТЫ
=====================================
*/


function renderMaps(maps) {

    const grid = getElement("mapGrid");

    if (!grid) return;

    grid.replaceChildren();


    (maps || DEFAULT_DATA.maps).forEach((map, index) => {

        const card = document.createElement("article");

        card.className = "map-card";

        card.dataset.index = String(index + 1).padStart(2, "0");


        const number = document.createElement("div");

        number.className = "map-number";

        number.textContent =
            `MAP ${String(index + 1).padStart(2, "0")}`;


        const name = document.createElement("div");

        name.className = "map-name";

        name.textContent = map.name || "Карта не выбрана";


        const score = document.createElement("div");

        score.className = "map-score";

        score.textContent =
            `${map.home ?? 0} : ${map.away ?? 0}`;


        const status = document.createElement("div");

        status.className = "map-state";

        status.textContent = map.state || "НЕ ВЫБРАНА";


        card.append(
            number,
            name,
            score,
            status
        );


        grid.appendChild(card);

    });

}


/*
=====================================
        ОТОБРАЖЕНИЕ МАТЧА
=====================================
*/


function render(data) {

    const d = {
        ...DEFAULT_DATA,
        ...data
    };


    // Названия кланов.

    setText("homeName", d.homeName);

    setText("awayName", d.awayName);

    setText("homeRosterName", d.homeName);

    setText("awayRosterName", d.awayName);


    // Аватарки или теги.

    renderTeamLogo(
        "homeLogo",
        d.homeAvatar,
        d.homeLogo
    );

    renderTeamLogo(
        "awayLogo",
        d.awayAvatar,
        d.awayLogo
    );


    // Общий счёт по картам.

    setText("homeScore", d.homeScore ?? 0);

    setText("awayScore", d.awayScore ?? 0);


    // Статус матча.

    setText("matchStatus", d.status || "ОЖИДАНИЕ");

    setText("matchNote", d.note || "");


    const badge = getElement("statusBadge");

    if (badge) {

        badge.classList.remove(
            "is-live",
            "is-finished"
        );


        if (d.status === "LIVE") {

            badge.classList.add("is-live");

        }


        if (d.status === "ЗАВЕРШЁН") {

            badge.classList.add("is-finished");

        }

    }


    // Карты.

    renderMaps(d.maps);


    // Составы.

    renderPlayers(
        "homePlayers",
        d.homePlayers
    );

    renderPlayers(
        "awayPlayers",
        d.awayPlayers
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


    lastData = d;

}


/*
=====================================
        ЗАГРУЗКА ДАННЫХ
=====================================
*/


function showConnectionError() {

    if (!lastData) {

        render(DEFAULT_DATA);

    }

    setText(
        "updatedAt",
        "ОШИБКА ПОДКЛЮЧЕНИЯ"
    );

}


function loadTournamentData() {

    const apiUrl = window.APP_CONFIG?.API_URL;


    // Демо-режим.

    if (!apiUrl) {

        render(DEFAULT_DATA);

        setText(
            "updatedAt",
            "ДЕМО-РЕЖИМ"
        );

        return;

    }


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


    script.onerror = showConnectionError;


    document.head.appendChild(script);

}


/*
=====================================
        GOOGLE APPS SCRIPT
=====================================
*/


window.clanWarCallback = function (data) {

    if (!data || typeof data !== "object") {

        showConnectionError();

        return;

    }

    render(data);

};


/*
=====================================
        ЗАПУСК
=====================================
*/


loadTournamentData();


// Обновление каждые 15 секунд.

setInterval(() => {

    loadTournamentData();

}, 15000);
