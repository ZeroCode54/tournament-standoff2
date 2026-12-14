const SHEET_MATCH = "Матч";
const SHEET_MAPS = "Карты";
const SHEET_ROSTERS = "Составы";


const DEFAULT_MATCH = [
    ["homeName", "OUR CLAN"],
    ["awayName", "ENEMY CLAN"],
    ["homeLogo", "CW"],
    ["awayLogo", "?"],
    ["status", "ОЖИДАНИЕ"],
    ["note", "Матч ещё не начался"]
];


const DEFAULT_MAPS = [
    [1, "Карта не выбрана", 0, 0, "НЕ ВЫБРАНА"],
    [2, "Карта не выбрана", 0, 0, "НЕ ВЫБРАНА"],
    [3, "Карта не выбрана", 0, 0, "НЕ ВЫБРАНА"],
    [4, "Карта не выбрана", 0, 0, "РЕЗЕРВ"]
];


const MAP_STATUSES = [
    "НЕ ВЫБРАНА",
    "ВЫБРАНА",
    "В ИГРЕ",
    "ЗАВЕРШЕНА",
    "РЕЗЕРВ"
];


const MATCH_STATUSES = [
    "ОЖИДАНИЕ",
    "LIVE",
    "ЗАВЕРШЁН"
];


/*
=========================================
        ПЕРВИЧНАЯ НАСТРОЙКА
=========================================
*/


function setup() {

    const ss = getSpreadsheet_();

    const match = getSheet_(
        ss,
        SHEET_MATCH,
        ["Параметр", "Значение"]
    );

    const maps = getSheet_(
        ss,
        SHEET_MAPS,
        [
            "Номер",
            "Название",
            "Наш счёт",
            "Счёт соперника",
            "Статус"
        ]
    );

    const rosters = getSheet_(
        ss,
        SHEET_ROSTERS,
        ["Команда", "Номер игрока", "Игрок"]
    );


    if (match.getLastRow() < 2) {

        match.getRange(
            2,
            1,
            DEFAULT_MATCH.length,
            2
        ).setValues(DEFAULT_MATCH);

    }


    if (maps.getLastRow() < 5) {

        maps.getRange(
            2,
            1,
            DEFAULT_MAPS.length,
            5
        ).setValues(DEFAULT_MAPS);

    }


    if (rosters.getLastRow() < 11) {

        const players = [];

        for (let i = 1; i <= 5; i++) {
            players.push(["home", i, ""]);
        }

        for (let i = 1; i <= 5; i++) {
            players.push(["away", i, ""]);
        }

        rosters.getRange(
            2,
            1,
            players.length,
            3
        ).setValues(players);

    }


    match.setFrozenRows(1);
    maps.setFrozenRows(1);
    rosters.setFrozenRows(1);


    match.autoResizeColumns(1, 2);
    maps.autoResizeColumns(1, 5);
    rosters.autoResizeColumns(1, 3);


    Logger.log("CLAN WAR: таблицы созданы.");

    return "Настройка завершена.";
}


/*
=========================================
        GOOGLE SHEETS
=========================================
*/


function getSpreadsheet_() {

    const ss = SpreadsheetApp.getActiveSpreadsheet();

    if (!ss) {
        throw new Error(
            "Скрипт должен быть создан из Google Таблицы."
        );
    }

    return ss;
}


function getSheet_(ss, name, headers) {

    let sheet = ss.getSheetByName(name);

    if (!sheet) {
        sheet = ss.insertSheet(name);
    }

    if (sheet.getLastRow() === 0) {

        sheet.getRange(
            1,
            1,
            1,
            headers.length
        ).setValues([headers]);

        sheet.getRange(
            1,
            1,
            1,
            headers.length
        )
        .setFontWeight("bold")
        .setBackground("#14213f")
        .setFontColor("#ffffff");

    }

    return sheet;
}


/*
=========================================
        ЧТЕНИЕ ДАННЫХ
=========================================
*/


function readState_() {

    setupIfNeeded_();

    const ss = getSpreadsheet_();


    // Информация о матче.

    const matchSheet = ss.getSheetByName(SHEET_MATCH);

    const matchRows = matchSheet
        .getRange(2, 1, 6, 2)
        .getValues();


    const match = {};

    matchRows.forEach(row => {
        match[String(row[0])] = row[1];
    });


    // Карты.

    const mapsSheet = ss.getSheetByName(SHEET_MAPS);

    const mapRows = mapsSheet
        .getRange(2, 1, 4, 5)
        .getValues();


    const maps = mapRows.map(row => {

        return {
            number: Number(row[0]),

            name: String(row[1] || "Карта не выбрана"),

            home: Number(row[2]) || 0,

            away: Number(row[3]) || 0,

            state: String(row[4] || "НЕ ВЫБРАНА")
        };

    });


    // Составы.

    const rosterSheet = ss.getSheetByName(SHEET_ROSTERS);

    const rosterRows = rosterSheet
        .getRange(2, 1, 10, 3)
        .getValues();


    const homePlayers = [];
    const awayPlayers = [];


    rosterRows.forEach(row => {

        const team = String(row[0]);
        const player = String(row[2] || "");

        if (team === "home") {
            homePlayers[Number(row[1]) - 1] = player;
        }

        if (team === "away") {
            awayPlayers[Number(row[1]) - 1] = player;
        }

    });


    // Счёт по выигранным картам.

    let homeScore = 0;
    let awayScore = 0;


    maps.forEach(map => {

        if (map.state !== "ЗАВЕРШЕНА") {
            return;
        }

        if (map.home > map.away) {
            homeScore++;
        }

        if (map.away > map.home) {
            awayScore++;
        }

    });


    return {

        homeName: String(match.homeName || "OUR CLAN"),
        awayName: String(match.awayName || "ENEMY CLAN"),

        homeLogo: String(match.homeLogo || "CW"),
        awayLogo: String(match.awayLogo || "?"),

        homePlayers,
        awayPlayers,

        homeScore,
        awayScore,

        status: String(match.status || "ОЖИДАНИЕ"),
        note: String(match.note || ""),

        maps

    };
}


/*
=========================================
        СОЗДАНИЕ ЛИСТОВ
=========================================
*/


function setupIfNeeded_() {

    const ss = getSpreadsheet_();

    getSheet_(
        ss,
        SHEET_MATCH,
        ["Параметр", "Значение"]
    );

    getSheet_(
        ss,
        SHEET_MAPS,
        [
            "Номер",
            "Название",
            "Наш счёт",
            "Счёт соперника",
            "Статус"
        ]
    );

    getSheet_(
        ss,
        SHEET_ROSTERS,
        ["Команда", "Номер игрока", "Игрок"]
    );


    const match = ss.getSheetByName(SHEET_MATCH);

    if (match.getLastRow() < 2) {

        match.getRange(
            2,
            1,
            DEFAULT_MATCH.length,
            2
        ).setValues(DEFAULT_MATCH);

    }


    const maps = ss.getSheetByName(SHEET_MAPS);

    if (maps.getLastRow() < 5) {

        maps.getRange(
            2,
            1,
            4,
            5
        ).setValues(DEFAULT_MAPS);

    }


    const roster = ss.getSheetByName(SHEET_ROSTERS);

    if (roster.getLastRow() < 11) {

        const rows = [];

        for (let i = 1; i <= 5; i++) {
            rows.push(["home", i, ""]);
        }

        for (let i = 1; i <= 5; i++) {
            rows.push(["away", i, ""]);
        }

        roster.getRange(2, 1, 10, 3).setValues(rows);

    }

}


/*
=========================================
        ПУБЛИЧНАЯ СТРАНИЦА
=========================================
*/


function doGet(e) {

    const params = e && e.parameter ? e.parameter : {};


    // Панель администратора.

    if (params.page === "admin") {

        return HtmlService
            .createHtmlOutputFromFile("Admin")
            .setTitle("CLAN WAR — ADMIN");

    }


    // Публичные данные.

    const data = readState_();


    /*
      Разрешаем только один заранее известный
      JSONP callback.

      Так публичный сайт может читать данные
      без обычного cross-origin fetch.
    */

    const callback = String(params.callback || "");

    if (callback) {

        if (callback !== "clanWarCallback") {
            throw new Error("Недопустимый callback.");
        }

        return ContentService
            .createTextOutput(
                callback + "(" + JSON.stringify(data) + ");"
            )
            .setMimeType(ContentService.MimeType.JAVASCRIPT);

    }


    return ContentService
        .createTextOutput(JSON.stringify(data))
        .setMimeType(ContentService.MimeType.JSON);

}


/*
=========================================
        АВТОРИЗАЦИЯ АДМИНИСТРАТОРА
=========================================
*/


function checkAdminToken_(token) {

    const secret = PropertiesService
        .getScriptProperties()
        .getProperty("ADMIN_TOKEN");


    if (!secret) {

        throw new Error(
            "ADMIN_TOKEN не настроен в Script Properties."
        );

    }


    if (
        typeof token !== "string" ||
        token !== secret
    ) {

        throw new Error(
            "Неверный пароль администратора."
        );

    }

}


/*
=========================================
        ПОЛУЧЕНИЕ ДАННЫХ АДМИНИСТРАТОРА
=========================================
*/


function adminGet(token) {

    checkAdminToken_(token);

    return {
        ok: true,
        data: readState_()
    };

}


/*
=========================================
        ПРОВЕРКА И ОЧИСТКА ДАННЫХ
=========================================
*/


function textValue_(value, maxLength) {

    return String(value || "")
        .trim()
        .slice(0, maxLength);
}


function scoreValue_(value) {

    const number = Number(value);

    if (!Number.isFinite(number)) {
        return 0;
    }

    return Math.max(
        0,
        Math.min(99, Math.floor(number))
    );

}


function normalizeData_(data) {

    if (!data || !Array.isArray(data.maps)) {
        throw new Error("Некорректные данные матча.");
    }

    if (data.maps.length !== 4) {
        throw new Error("Нужно передать ровно 4 карты.");
    }


    if (
        !MATCH_STATUSES.includes(String(data.status))
    ) {
        throw new Error("Недопустимый статус матча.");
    }


    const maps = data.maps.map((map, index) => {

        const state = String(map.state || "НЕ ВЫБРАНА");

        if (!MAP_STATUSES.includes(state)) {
            throw new Error("Недопустимый статус карты.");
        }

        return [
            index + 1,

            textValue_(map.name, 80) || "Карта не выбрана",

            scoreValue_(map.home),

            scoreValue_(map.away),

            state
        ];

    });


    const completedMaps = maps.filter(
        map => map[4] === "ЗАВЕРШЕНА"
    ).length;


    if (completedMaps > 3) {
        throw new Error(
            "В формате BO3 можно завершить максимум три карты."
        );
    }


    function normalizePlayers(players) {

        if (!Array.isArray(players)) {
            players = [];
        }

        return Array.from({ length: 5 }, (_, index) => {

            return textValue_(
                players[index] || "",
                40
            );

        });

    }


    return {

        match: [
            ["homeName", textValue_(data.homeName, 50) || "OUR CLAN"],
            ["awayName", textValue_(data.awayName, 50) || "ENEMY CLAN"],

            ["homeLogo", textValue_(data.homeLogo, 12) || "CW"],
            ["awayLogo", textValue_(data.awayLogo, 12) || "?"],

            ["status", String(data.status)],

            ["note", textValue_(data.note, 150)]
        ],

        maps,

        homePlayers: normalizePlayers(data.homePlayers),
        awayPlayers: normalizePlayers(data.awayPlayers)

    };

}


/*
=========================================
        СОХРАНЕНИЕ РЕЗУЛЬТАТОВ
=========================================
*/


function adminSave(token, data) {

    checkAdminToken_(token);

    const normalized = normalizeData_(data);


    const lock = LockService.getScriptLock();

    lock.waitLock(10000);


    try {

        const ss = getSpreadsheet_();

        setupIfNeeded_();


        // Матч.

        ss.getSheetByName(SHEET_MATCH)
            .getRange(2, 1, 6, 2)
            .setValues(normalized.match);


        // Карты.

        ss.getSheetByName(SHEET_MAPS)
            .getRange(2, 1, 4, 5)
            .setValues(normalized.maps);


        // Составы.

        const rosterRows = [];

        for (let i = 0; i < 5; i++) {

            rosterRows.push([
                "home",
                i + 1,
                normalized.homePlayers[i]
            ]);

        }


        for (let i = 0; i < 5; i++) {

            rosterRows.push([
                "away",
                i + 1,
                normalized.awayPlayers[i]
            ]);

        }


        ss.getSheetByName(SHEET_ROSTERS)
            .getRange(2, 1, 10, 3)
            .setValues(rosterRows);


        SpreadsheetApp.flush();


        return {
            ok: true,
            message: "Результаты успешно сохранены.",
            data: readState_()
        };

    } finally {

        lock.releaseLock();

    }

}
