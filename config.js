window.APP_CONFIG = {
    API_URL: "https://script.google.com/macros/s/AKfycbwOUvnnYuIfMIevYiq88VOfYTnJtgc-Up5IM4YrsPO3DSRGcV5JJVdRnHMZuqKV83Nhgw/exec"
};

/*
 * Дополнительный рендер статистики по картам.
 * В index.html уже подключён config.js перед app.js, поэтому
 * подмена renderMaps выполняется после загрузки обоих скриптов.
 */
(function installMapStatistics() {

    const style = document.createElement("style");
    style.textContent = `
        .map-stats-details {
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
            padding: 5px 0;
            user-select: none;
        }
        .map-stats-details summary::marker { color: #e52d50; }
        .map-stats-team { margin-top: 15px; min-width: 0; }
        .map-stats-team-title {
            color: #aab6d1;
            font-size: 11px;
            font-weight: 800;
            letter-spacing: 1px;
            margin: 0 0 8px;
            overflow-wrap: anywhere;
        }
        .map-stats-table-wrap { width: 100%; overflow-x: auto; }
        .map-stats-table {
            width: 100%;
            min-width: 620px;
            border-collapse: collapse;
            font-size: 11px;
            font-variant-numeric: tabular-nums;
            text-align: center;
        }
        .map-stats-table th,
        .map-stats-table td {
            border-bottom: 1px solid #293657;
            padding: 9px 7px;
            white-space: nowrap;
        }
        .map-stats-table th {
            color: #8998b8;
            font-size: 9px;
            letter-spacing: .7px;
            font-weight: 800;
        }
        .map-stats-table td { color: #e9edfa; }
        .map-stats-table th:first-child,
        .map-stats-table td:first-child {
            text-align: left;
            min-width: 125px;
            max-width: 190px;
            white-space: normal;
            overflow-wrap: anywhere;
        }
        .map-stats-table td:last-child { color: #ff8297; }
        .map-stats-empty {
            color: #8e9ab8;
            font-size: 11px;
            margin-top: 16px;
        }
        @media (max-width: 600px) {
            .map-stats-details summary { font-size: 11px; }
            .map-stats-table { min-width: 590px; }
        }
    `;
    document.head.appendChild(style);


    function createCell(tag, value) {
        const cell = document.createElement(tag);
        cell.textContent = value;
        return cell;
    }


    function hasAnyStats(stats) {
        return ["home", "away"].some(team => {
            const players = Array.isArray(stats?.[team]) ? stats[team] : [];
            return players.some(player =>
                ["k", "d", "a", "hs", "score"].some(key =>
                    Number(player?.[key]) > 0
                )
            );
        });
    }


    function appendTeamStats(parent, teamStats, fallbackTitle) {

        const players = Array.isArray(teamStats) ? teamStats : [];
        const section = document.createElement("section");
        section.className = "map-stats-team";

        const title = document.createElement("h4");
        title.className = "map-stats-team-title";
        title.textContent = players.find(player => player?.teamName)?.teamName || fallbackTitle;
        section.appendChild(title);

        const scroll = document.createElement("div");
        scroll.className = "map-stats-table-wrap";

        const table = document.createElement("table");
        table.className = "map-stats-table";

        const thead = document.createElement("thead");
        const headerRow = document.createElement("tr");
        ["ИГРОК", "K", "D", "A", "HS", "SCORE", "K/D", "HS%"].forEach(label => {
            headerRow.appendChild(createCell("th", label));
        });
        thead.appendChild(headerRow);
        table.appendChild(thead);

        const tbody = document.createElement("tbody");

        for (let i = 0; i < 5; i++) {

            const player = players[i] || {};
            const kills = Math.max(0, Number(player.k) || 0);
            const deaths = Math.max(0, Number(player.d) || 0);
            const assists = Math.max(0, Number(player.a) || 0);
            const headshots = Math.max(0, Number(player.hs) || 0);
            const score = Math.max(0, Number(player.score) || 0);

            const row = document.createElement("tr");
            const playerName = String(player.name || `Игрок ${i + 1}`);
            row.appendChild(createCell("td", `${String(i + 1).padStart(2, "0")} · ${playerName}`));
            row.appendChild(createCell("td", String(kills)));
            row.appendChild(createCell("td", String(deaths)));
            row.appendChild(createCell("td", String(assists)));
            row.appendChild(createCell("td", String(headshots)));
            row.appendChild(createCell("td", String(score)));

            const kd = deaths > 0
                ? (kills / deaths).toFixed(2)
                : (kills > 0 ? "∞" : "—");
            const hsPercent = kills > 0
                ? `${(headshots / kills * 100).toFixed(1)}%`
                : "—";

            row.appendChild(createCell("td", kd));
            row.appendChild(createCell("td", hsPercent));
            tbody.appendChild(row);

        }

        table.appendChild(tbody);
        scroll.appendChild(table);
        section.appendChild(scroll);
        parent.appendChild(section);

    }


    function renderMapsWithStats(maps) {

        const grid = document.getElementById("mapGrid");
        if (!grid) return;

        grid.replaceChildren();

        const mapList = Array.isArray(maps) ? maps : [];

        for (let i = 0; i < 4; i++) {

            const map = mapList[i];
            const card = document.createElement("article");
            card.className = "map-card";
            card.dataset.index = String(i + 1).padStart(2, "0");

            const number = createCell("div", `MAP ${String(i + 1).padStart(2, "0")}`);
            number.className = "map-number";

            const name = createCell("div", map?.name || "Карта не назначена");
            name.className = "map-name";

            const score = createCell(
                "div",
                map ? `${map.home ?? 0} : ${map.away ?? 0}` : "— : —"
            );
            score.className = "map-score";

            const state = createCell("div", map?.state || "ОЖИДАНИЕ");
            state.className = "map-state";

            card.append(number, name, score, state);

            const stats = map?.stats || {};

            if (hasAnyStats(stats)) {

                const details = document.createElement("details");
                details.className = "map-stats-details";

                const summary = createCell("summary", "СТАТИСТИКА ИГРОКОВ");
                details.appendChild(summary);

                appendTeamStats(details, stats.home, "НАШ КЛАН");
                appendTeamStats(details, stats.away, "КЛАН СОПЕРНИКА");

                card.appendChild(details);

            } else {

                const empty = createCell("div", "Статистика игроков пока не опубликована");
                empty.className = "map-stats-empty";
                card.appendChild(empty);

            }

            grid.appendChild(card);

        }

    }


    document.addEventListener("DOMContentLoaded", function () {

        if (typeof window.renderMaps === "function") {

            window.renderMaps = renderMapsWithStats;

            // Повторно запрашиваем состояние, чтобы применить новый рендер
            // даже если первый JSONP-ответ пришёл до DOMContentLoaded.
            if (typeof window.loadTournamentData === "function") {
                window.loadTournamentData();
            }

        }

    });

})();
