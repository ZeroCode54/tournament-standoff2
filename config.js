window.APP_CONFIG = {
    API_URL: "https://script.google.com/macros/s/AKfycbwOUvnnYuIfMIevYiq88VOfYTnJtgc-Up5IM4YrsPO3DSRGcV5JJVdRnHMZuqKV83Nhgw/exec"
};

/*
 * Адаптивная статистика игроков с сохранением
 * открытых карточек при автоматическом обновлении.
 */
(function installMapStatistics() {

    const style = document.createElement("style");

    style.textContent = `
        .map-card.stats-expanded {
            grid-column: 1 / -1;
            min-height: 0;
        }

        .map-stats-details {
            position: relative;
            z-index: 1;
            width: 100%;
            min-width: 0;
            margin-top: 20px;
            padding-top: 14px;
            border-top: 1px solid #293657;
        }

        .map-stats-details summary {
            color: #f1f4ff;
            cursor: pointer;
            font-size: 12px;
            font-weight: 800;
            letter-spacing: 1px;
            padding: 6px 0;
            user-select: none;
        }

        .map-stats-details summary::marker {
            color: #e52d50;
        }

        .map-stats-teams {
            display: grid;
            grid-template-columns: repeat(2, minmax(0, 1fr));
            gap: 20px;
            margin-top: 14px;
            min-width: 0;
        }

        .map-stats-team {
            min-width: 0;
            padding: 14px;
            background: #0b142b;
            border: 1px solid #293657;
        }

        .map-stats-team-title {
            color: #aab6d1;
            font-size: 11px;
            font-weight: 800;
            letter-spacing: 1px;
            margin: 0 0 12px;
            overflow-wrap: anywhere;
        }

        .map-stat-player {
            min-width: 0;
            margin-top: 9px;
            padding: 11px;
            background: #101a35;
            border: 1px solid #293657;
            border-left: 2px solid #e52d50;
        }

        .map-stat-player-head {
            display: flex;
            align-items: flex-start;
            justify-content: space-between;
            gap: 10px;
            min-width: 0;
        }

        .map-stat-player-number {
            flex: 0 0 auto;
            color: #e52d50;
            font: 600 14px 'Oswald', sans-serif;
        }

        .map-stat-player-name {
            flex: 1 1 auto;
            min-width: 0;
            color: #f1f4ff;
            font-size: 13px;
            font-weight: 700;
            line-height: 1.4;
            overflow-wrap: anywhere;
        }

        .map-stat-metrics {
            display: grid;
            grid-template-columns: repeat(7, minmax(0, 1fr));
            gap: 6px;
            margin-top: 10px;
            min-width: 0;
        }

        .map-stat-metric {
            min-width: 0;
            padding: 7px 4px 6px;
            background: #0b142b;
            border: 1px solid #263555;
            text-align: center;
        }

        .map-stat-metric-label {
            display: block;
            color: #8998b8;
            font-size: 9px;
            font-weight: 800;
            letter-spacing: .5px;
            line-height: 1.2;
        }

        .map-stat-metric-value {
            display: block;
            margin-top: 4px;
            color: #f4f6ff;
            font: 600 16px 'Oswald', sans-serif;
            line-height: 1.15;
            overflow-wrap: anywhere;
        }

        .map-stat-metric.is-score .map-stat-metric-value {
            color: #ff8297;
        }

        .map-stat-metric.is-ratio .map-stat-metric-value {
            color: #a1e5b3;
        }

        .map-stats-empty {
            color: #8e9ab8;
            font-size: 11px;
            line-height: 1.5;
            margin-top: 16px;
        }

        @media (max-width: 900px) {
            .map-stats-teams {
                grid-template-columns: minmax(0, 1fr);
                gap: 12px;
            }

            .map-stat-metrics {
                grid-template-columns: repeat(4, minmax(0, 1fr));
            }
        }

        @media (max-width: 420px) {
            .map-stats-details summary {
                font-size: 11px;
            }

            .map-stats-team {
                padding: 10px;
            }

            .map-stat-player {
                padding: 9px;
            }

            .map-stat-metric {
                padding: 6px 3px;
            }

            .map-stat-metric-value {
                font-size: 15px;
            }
        }
    `;

    document.head.appendChild(style);


    function createElement(tag, className, text) {
        const element = document.createElement(tag);

        if (className) {
            element.className = className;
        }

        if (text !== undefined && text !== null) {
            element.textContent = String(text);
        }

        return element;
    }


    function hasAnyStats(stats) {
        return ["home", "away"].some(team => {
            const players = Array.isArray(stats?.[team])
                ? stats[team]
                : [];

            return players.some(player =>
                ["k", "d", "a", "hs", "score"].some(key =>
                    Number(player?.[key]) > 0
                )
            );
        });
    }


    function appendMetric(parent, label, value, extraClass) {
        const metric = createElement(
            "div",
            `map-stat-metric${extraClass ? " " + extraClass : ""}`
        );

        metric.appendChild(
            createElement("span", "map-stat-metric-label", label)
        );

        metric.appendChild(
            createElement("span", "map-stat-metric-value", value)
        );

        parent.appendChild(metric);
    }


    function appendTeamStats(parent, teamStats, fallbackTitle) {
        const players = Array.isArray(teamStats)
            ? teamStats
            : [];

        const section = createElement(
            "section",
            "map-stats-team"
        );

        const teamName = players.find(player => player?.teamName)?.teamName
            || fallbackTitle;

        section.appendChild(
            createElement(
                "h4",
                "map-stats-team-title",
                teamName
            )
        );

        for (let i = 0; i < 5; i++) {

            const player = players[i] || {};

            const kills = Math.max(0, Number(player.k) || 0);
            const deaths = Math.max(0, Number(player.d) || 0);
            const assists = Math.max(0, Number(player.a) || 0);
            const headshots = Math.max(0, Number(player.hs) || 0);
            const score = Math.max(0, Number(player.score) || 0);

            const kd = deaths > 0
                ? (kills / deaths).toFixed(2)
                : (kills > 0 ? "∞" : "—");

            const hsPercent = kills > 0
                ? `${(headshots / kills * 100).toFixed(1)}%`
                : "—";

            const playerCard = createElement(
                "div",
                "map-stat-player"
            );

            const playerHead = createElement(
                "div",
                "map-stat-player-head"
            );

            const playerName = String(
                player.name || `Игрок ${i + 1}`
            );

            playerHead.appendChild(
                createElement(
                    "span",
                    "map-stat-player-number",
                    String(i + 1).padStart(2, "0")
                )
            );

            playerHead.appendChild(
                createElement(
                    "span",
                    "map-stat-player-name",
                    playerName
                )
            );

            playerCard.appendChild(playerHead);

            const metrics = createElement(
                "div",
                "map-stat-metrics"
            );

            appendMetric(metrics, "K", kills);
            appendMetric(metrics, "D", deaths);
            appendMetric(metrics, "A", assists);
            appendMetric(metrics, "HS", headshots);
            appendMetric(metrics, "SCORE", score, "is-score");
            appendMetric(metrics, "K/D", kd, "is-ratio");
            appendMetric(metrics, "HS%", hsPercent, "is-ratio");

            playerCard.appendChild(metrics);
            section.appendChild(playerCard);
        }

        parent.appendChild(section);
    }


    function renderMapsWithStats(maps) {

        const grid = document.getElementById("mapGrid");

        if (!grid) return;


        /*
         * ЗАПОМИНАЕМ ОТКРЫТЫЕ КАРТЫ.
         *
         * Используем номер карты, а не позицию DOM-элемента.
         * Благодаря этому состояние не зависит от пересоздания карточек.
         */

        const openMapNumbers = new Set(
            [...grid.querySelectorAll(".map-card")]
                .filter(card =>
                    card.querySelector(".map-stats-details")?.open
                )
                .map(card => card.dataset.index)
        );


        // Перестраиваем карточки с новыми данными.

        grid.replaceChildren();


        const mapList = Array.isArray(maps) ? maps : [];


        for (let i = 0; i < 4; i++) {

            const map = mapList[i];

            const mapNumber = String(i + 1).padStart(2, "0");

            const card = createElement("article", "map-card");

            card.dataset.index = mapNumber;


            const number = createElement(
                "div",
                "map-number",
                `MAP ${mapNumber}`
            );

            const name = createElement(
                "div",
                "map-name",
                map?.name || "Карта не назначена"
            );

            const score = createElement(
                "div",
                "map-score",
                map ? `${map.home ?? 0} : ${map.away ?? 0}` : "— : —"
            );

            const state = createElement(
                "div",
                "map-state",
                map?.state || "ОЖИДАНИЕ"
            );


            card.append(number, name, score, state);


            const stats = map?.stats || {};


            if (hasAnyStats(stats)) {

                const details = document.createElement("details");

                details.className = "map-stats-details";


                const summary = createElement(
                    "summary",
                    "",
                    "СТАТИСТИКА ИГРОКОВ"
                );

                details.appendChild(summary);


                const teams = createElement(
                    "div",
                    "map-stats-teams"
                );

                appendTeamStats(
                    teams,
                    stats.home,
                    "НАШ КЛАН"
                );

                appendTeamStats(
                    teams,
                    stats.away,
                    "КЛАН СОПЕРНИКА"
                );

                details.appendChild(teams);


                details.addEventListener("toggle", () => {
                    card.classList.toggle(
                        "stats-expanded",
                        details.open
                    );
                });


                /*
                 * ВОССТАНАВЛИВАЕМ СОСТОЯНИЕ.
                 *
                 * Если эта карта была открыта перед обновлением,
                 * новая карточка сразу создаётся раскрытой.
                 */

                if (openMapNumbers.has(mapNumber)) {

                    details.open = true;

                    card.classList.add("stats-expanded");

                }


                card.appendChild(details);

            } else {

                card.appendChild(
                    createElement(
                        "div",
                        "map-stats-empty",
                        "Статистика игроков пока не опубликована"
                    )
                );

            }


            grid.appendChild(card);

        }

    }


    /*
     * Подключаем новый рендер после загрузки app.js.
     */

    document.addEventListener("DOMContentLoaded", function () {

        if (typeof window.renderMaps === "function") {

            window.renderMaps = renderMapsWithStats;

            if (typeof window.loadTournamentData === "function") {
                window.loadTournamentData();
            }

        }

    });

})();

