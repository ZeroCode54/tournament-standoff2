
(function () {
  'use strict';

  const API_URL = window.PLATFORM_CONFIG?.API_URL || '';
  const $ = id => document.getElementById(id);
  let platformData = null;

  function esc(value) {
    return String(value === undefined || value === null ? '' : value)
      .replace(/[&<>"']/g, char => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]));
  }

  function dateLabel(value) {
    if (!value) return 'Дата не назначена';
    const date = new Date(value);
    if (isNaN(date.getTime())) return 'Дата не назначена';
    return date.toLocaleString('ru-RU', { day:'2-digit', month:'short', hour:'2-digit', minute:'2-digit' });
  }

  function fullDateLabel(value) {
    if (!value) return 'Не назначено';
    const date = new Date(value);
    if (isNaN(date.getTime())) return 'Не назначено';
    return date.toLocaleString('ru-RU', { day:'2-digit', month:'long', year:'numeric', hour:'2-digit', minute:'2-digit' });
  }

  function statusInfo(status) {
    const map = {
      REGISTRATION: ['РЕГИСТРАЦИЯ ОТКРЫТА', 'registration'],
      LIVE: ['ИДЁТ ТУРНИР', 'live'],
      COMPLETED: ['ЗАВЕРШЁН', 'completed'],
      CANCELLED: ['ОТМЕНЁН', 'completed']
    };
    return map[status] || ['ОЖИДАНИЕ', ''];
  }

  function formatLabel(format) {
    return format === 'DOUBLE' ? 'DOUBLE ELIMINATION' : 'SINGLE ELIMINATION';
  }

  function getTeam(id) {
    return (platformData?.teams || []).find(team => String(team.id) === String(id));
  }

  function getPlayer(id) {
    return (platformData?.players || []).find(player => String(player.id) === String(id));
  }

  function getPlayersByTeam(teamId) {
    return (platformData?.players || []).filter(player => String(player.teamId) === String(teamId));
  }

  function getRegistrations(tournamentId) {
    return (platformData?.registrations || []).filter(row => String(row.tournamentId) === String(tournamentId));
  }

  function getTournament(tournamentId) {
    return (platformData?.tournaments || []).find(row => String(row.id) === String(tournamentId));
  }

  function getMatches(tournamentId) {
    return (platformData?.matches || []).filter(row => String(row.tournamentId) === String(tournamentId));
  }

  function showConnectionError(message) {
    const box = $('connectionMessage');
    if (!box) return;
    box.hidden = false;
    box.textContent = message;
  }

  function loadPlatformData() {
    if (!API_URL || API_URL.indexOf('PASTE_') !== -1) {
      showConnectionError('Платформа создана, но ещё не подключена к базе. Вставь URL опубликованного Google Apps Script Web App в platform-config.js.');
      return;
    }

    const old = $('platform-api');
    if (old) old.remove();

    const script = document.createElement('script');
    script.id = 'platform-api';
    const separator = API_URL.includes('?') ? '&' : '?';
    script.src = API_URL + separator + 'callback=platformCallback&t=' + Date.now();
    script.onerror = () => showConnectionError('Не удалось получить данные турниров. Проверь URL веб-приложения Apps Script и его доступ.');
    document.head.appendChild(script);
  }

  window.platformCallback = function (data) {
    if (!data || !data.ok) {
      showConnectionError('Сервер вернул некорректные данные.');
      return;
    }
    platformData = data;
    const box = $('connectionMessage');
    if (box) box.hidden = true;
    renderMetrics();
    renderRoute();
  };

  function renderMetrics() {
    const completedMatches = (platformData.matches || []).filter(match => match.status === 'COMPLETED').length;
    if ($('metricTournaments')) $('metricTournaments').textContent = platformData.tournaments.length;
    if ($('metricTeams')) $('metricTeams').textContent = platformData.teams.length;
    if ($('metricPlayers')) $('metricPlayers').textContent = platformData.players.length;
    if ($('metricMatches')) $('metricMatches').textContent = completedMatches;
  }

  function renderRoute() {
    const params = new URLSearchParams(location.search);
    const tournamentId = params.get('tournament');
    const teamId = params.get('team');
    const playerId = params.get('player');
    const tab = params.get('tab') || 'home';

    if (tournamentId) return renderTournamentPage(tournamentId);
    if (teamId) return renderTeamPage(teamId);
    if (playerId) return renderPlayerPage(playerId);

    if (tab === 'teams') return renderDirectoryPage('teams');
    if (tab === 'players') return renderDirectoryPage('players');
    if (tab === 'rating') return renderDirectoryPage('rating');
    if (tab === 'tournaments') return renderDirectoryPage('tournaments');

    renderHomePage();
  }

  function renderHomePage() {
    if (!$('pageContent')) return;
    $('pageContent').innerHTML = `
      <section class="content-section" id="tournaments">
        <div class="section-heading"><div><div class="eyebrow">COMPETE</div><h2>ТЕКУЩИЕ ТУРНИРЫ</h2></div><a class="text-link" href="platform.html?tab=tournaments">ВСЕ ТУРНИРЫ ↗</a></div>
        <div class="tournament-grid" id="tournamentGrid"></div>
      </section>
      <section class="content-section" id="ratingPreview">
        <div class="section-heading"><div><div class="eyebrow">TOP PLAYERS</div><h2>ЛИДЕРЫ РЕЙТИНГА</h2></div><a class="text-link" href="platform.html?tab=rating">ПОЛНЫЙ РЕЙТИНГ ↗</a></div>
        <div class="table-wrap" id="ratingPreviewTable"></div>
      </section>
      <section class="content-section" id="teamsPreview">
        <div class="section-heading"><div><div class="eyebrow">COMMUNITY</div><h2>КОМАНДЫ</h2></div><a class="text-link" href="platform.html?tab=teams">ВСЕ КОМАНДЫ ↗</a></div>
        <div class="team-grid" id="teamGrid"></div>
      </section>`;
    renderTournamentCards('tournamentGrid', platformData.tournaments.filter(t => t.status !== 'CANCELLED').slice(0, 6));
    renderLeaderboard('ratingPreviewTable', platformData.leaderboard.slice(0, 5), false);
    renderTeamCards('teamGrid', platformData.teams.slice(0, 8));
  }

  function renderDirectoryPage(type) {
    const titleMap = {teams:'КОМАНДЫ',players:'ИГРОКИ',rating:'РЕЙТИНГ ИГРОКОВ',tournaments:'ВСЕ ТУРНИРЫ'};
    const eyebrowMap = {teams:'COMMUNITY',players:'PLAYER DATABASE',rating:'LEADERBOARD',tournaments:'COMPETE'};
    $('hero').hidden = true;
    $('platformMetrics').hidden = true;
    $('pageContent').innerHTML = `
      <a class="back-link" href="platform.html">← НА ГЛАВНУЮ</a>
      <section class="content-section">
        <div class="section-heading"><div><div class="eyebrow">${eyebrowMap[type]}</div><h2>${titleMap[type]}</h2></div><input id="directorySearch" class="search-box" type="search" placeholder="Поиск..."></div>
        <div id="directoryContent"></div>
      </section>`;

    const search = $('directorySearch');
    const draw = () => {
      const query = search.value.trim().toLowerCase();
      if (type === 'teams') {
        const list = platformData.teams.filter(team => `${team.name} ${team.tag}`.toLowerCase().includes(query));
        $('directoryContent').innerHTML = `<div class="team-grid" id="directoryTeams"></div>`;
        renderTeamCards('directoryTeams', list);
      } else if (type === 'players') {
        const list = platformData.players.filter(player => {
          const team = getTeam(player.teamId);
          return `${player.nickname} ${team?.name || ''}`.toLowerCase().includes(query);
        });
        const ranked = list.map(player => {
          const stats = platformData.leaderboard.find(row => String(row.playerId) === String(player.id));
          return stats || {playerId:player.id,nickname:player.nickname,teamName:getTeam(player.teamId)?.name||'',kills:0,deaths:0,assists:0,headshots:0,score:0,kd:0,hsPercent:0,maps:0};
        });
        $('directoryContent').innerHTML = '<div id="directoryPlayers"></div>';
        renderLeaderboard('directoryPlayers', ranked, true);
      } else if (type === 'rating') {
        const list = platformData.leaderboard.filter(row => `${row.nickname} ${row.teamName}`.toLowerCase().includes(query));
        renderLeaderboard('directoryContent', list, true);
      } else {
        const list = platformData.tournaments.filter(t => `${t.title} ${t.description}`.toLowerCase().includes(query));
        renderTournamentCards('directoryContent', list);
      }
    };
    search.addEventListener('input', draw);
    draw();
  }

  function renderTournamentCards(containerId, tournaments) {
    const target = $(containerId);
    if (!target) return;
    if (!tournaments.length) {
      target.innerHTML = '<div class="empty-state">Пока нет турниров. Организатор сможет создать первый турнир через админ-панель.</div>';
      return;
    }
    target.className = 'tournament-grid';
    target.innerHTML = tournaments.map(t => {
      const [statusText, statusClass] = statusInfo(t.status);
      const approved = getRegistrations(t.id).length;
      const action = t.status === 'REGISTRATION' ? 'ПОДАТЬ ЗАЯВКУ / ПОДРОБНЕЕ' : 'ОТКРЫТЬ ТУРНИР';
      return `<a class="tournament-card" href="platform.html?tournament=${encodeURIComponent(t.id)}">
        <div class="tournament-card-top"><span class="status-pill ${statusClass}">${statusText}</span><span class="format-pill">${formatLabel(t.format)}</span></div>
        <h3>${esc(t.title)}</h3>
        <div class="description">${esc(t.description || 'Следи за сеткой, расписанием и результатами матчей.')}</div>
        <div class="tournament-meta"><span>${approved}/${Number(t.slots)||0} КОМАНД</span><span>${Number(t.teamSize)||5} × 5</span>${t.startAt ? `<span>${dateLabel(t.startAt)}</span>` : ''}</div>
        <div class="tournament-card-action"><span>${action}</span><b>↗</b></div>
      </a>`;
    }).join('');
  }

  function renderTeamCards(containerId, teams) {
    const target = $(containerId);
    if (!target) return;
    if (!teams.length) {
      target.innerHTML = '<div class="empty-state">Команды пока не зарегистрированы.</div>';
      return;
    }
    target.innerHTML = teams.map(team => {
      const roster = getPlayersByTeam(team.id);
      const logo = team.logo ? `<img src="${esc(team.logo)}" alt="">` : esc((team.tag || team.name || 'S2').slice(0,3));
      return `<a class="team-card" href="platform.html?team=${encodeURIComponent(team.id)}">
        <div class="team-card-head"><div class="team-logo">${logo}</div><div class="team-card-title"><b>${esc(team.name)}</b><small>[${esc(team.tag)}]</small></div></div>
        <div class="team-card-meta">${roster.length} игроков · капитан ${esc(team.captainName || 'не указан')}</div>
      </a>`;
    }).join('');
  }

  function renderLeaderboard(containerId, rows, full) {
    const target = $(containerId);
    if (!target) return;
    if (!rows.length) {
      target.innerHTML = '<div class="empty-state">Статистика появится после того, как организаторы внесут результаты и показатели игроков.</div>';
      return;
    }
    target.innerHTML = `<table class="data-table"><thead><tr><th>#</th><th>ИГРОК</th><th>КОМАНДА</th><th>K</th><th>D</th><th>A</th><th>HS</th><th>SCORE</th><th>K/D</th><th>HS%</th></tr></thead><tbody>${rows.map((row,index) => {
      const kd = row.kd === null ? '∞' : Number(row.kd || 0).toFixed(2);
      return `<tr><td><span class="rank-number">${index+1}</span></td><td><a class="player-link" href="platform.html?player=${encodeURIComponent(row.playerId)}">${esc(row.nickname || 'Игрок')}</a></td><td>${row.teamId ? `<a class="team-link" href="platform.html?team=${encodeURIComponent(row.teamId)}">${esc(row.teamName || '—')}</a>` : esc(row.teamName || '—')}</td><td>${Number(row.kills)||0}</td><td>${Number(row.deaths)||0}</td><td>${Number(row.assists)||0}</td><td>${Number(row.headshots)||0}</td><td><b>${Number(row.score)||0}</b></td><td>${kd}</td><td>${Number(row.hsPercent)||0}%</td></tr>`;
    }).join('')}</tbody></table>`;
  }

  function renderTournamentPage(tournamentId) {
    $('hero').hidden = true;
    $('platformMetrics').hidden = true;
    const tournament = getTournament(tournamentId);
    if (!tournament) {
      $('pageContent').innerHTML = '<a class="back-link" href="platform.html">← НА ГЛАВНУЮ</a><div class="empty-state">Турнир не найден.</div>';
      return;
    }
    const registrations = getRegistrations(tournamentId);
    const matches = getMatches(tournamentId);
    const [statusText, statusClass] = statusInfo(tournament.status);
    const teams = registrations.map(reg => getTeam(reg.teamId)).filter(Boolean);
    const spacesLeft = Math.max(0, Number(tournament.slots) - teams.length);
    const winner = tournament.winnerTeamId ? getTeam(tournament.winnerTeamId) : null;
    $('pageContent').innerHTML = `
      <a class="back-link" href="platform.html?tab=tournaments">← КО ВСЕМ ТУРНИРАМ</a>
      <section class="detail-hero">
        <div class="eyebrow">STANDOFF 2 · TOURNAMENT</div>
        <h1>${esc(tournament.title)}</h1>
        <div class="detail-meta"><span class="status-pill ${statusClass}">${statusText}</span><span>${formatLabel(tournament.format)}</span><span>${teams.length}/${tournament.slots} КОМАНД</span><span>${Number(tournament.teamSize)||5} ИГРОКОВ</span></div>
        <p>${esc(tournament.description || 'Организатор пока не добавил описание.')}</p>
        <div class="detail-meta"><span>СТАРТ: ${fullDateLabel(tournament.startAt)}</span>${tournament.prize ? `<span>ПРИЗ: ${esc(tournament.prize)}</span>` : ''}${winner ? `<span>ПОБЕДИТЕЛЬ: ${esc(winner.name)}</span>` : ''}</div>
        ${tournament.status === 'REGISTRATION' && spacesLeft > 0 ? `<a class="primary-btn" style="margin-top:22px" target="_blank" rel="noopener" href="${esc(API_URL)}?page=register&tournamentId=${encodeURIComponent(tournament.id)}">ЗАРЕГИСТРИРОВАТЬ КОМАНДУ</a>` : ''}
      </section>
      <section class="content-section"><div class="section-heading"><div><div class="eyebrow">BRACKET</div><h2>ТУРНИРНАЯ СЕТКА</h2></div></div><div id="bracketContent"></div></section>
      <section class="content-section"><div class="section-heading"><div><div class="eyebrow">PARTICIPANTS</div><h2>УЧАСТНИКИ</h2></div></div><div class="team-grid" id="participantGrid"></div></section>`;
    renderBracket('bracketContent', matches);
    renderTeamCards('participantGrid', teams);
  }

  function renderBracket(containerId, matches) {
    const target = $(containerId);
    if (!target) return;
    if (!matches.length) {
      target.innerHTML = '<div class="empty-state">Сетка ещё не опубликована. Сначала организатор проверяет заявки, затем создаёт сетку.</div>';
      return;
    }
    const stages = [
      ['WINNERS','ВЕРХНЯЯ СЕТКА'],
      ['LOSERS','НИЖНЯЯ СЕТКА'],
      ['GRAND_FINAL','ГРАНД-ФИНАЛ'],
      ['GRAND_FINAL_RESET','РЕШАЮЩИЙ МАТЧ']
    ];
    target.innerHTML = stages.map(([stage,title]) => {
      const stageMatches = matches.filter(m => m.stage === stage);
      if (!stageMatches.length) return '';
      const rounds = [...new Set(stageMatches.map(m => Number(m.round)))].sort((a,b)=>a-b);
      return `<div class="bracket-section"><h3>${title}</h3><div class="bracket-rounds">${rounds.map(round => {
        const roundMatches = stageMatches.filter(m => Number(m.round) === round).sort((a,b)=>Number(a.matchNo)-Number(b.matchNo));
        return `<div class="bracket-round"><h4>РАУНД ${round}</h4>${roundMatches.map(match => renderBracketMatch(match)).join('')}</div>`;
      }).join('')}</div></div>`;
    }).join('');
  }

  function renderBracketMatch(match) {
    const teamA = getTeam(match.teamAId);
    const teamB = getTeam(match.teamBId);
    const status = match.status === 'COMPLETED' ? 'ЗАВЕРШЁН' : match.status === 'LIVE' ? 'LIVE' : match.status === 'BYE' ? 'BYE' : match.status === 'SCHEDULED' ? 'НАЗНАЧЕН' : match.status === 'READY' ? 'ГОТОВ' : 'ОЖИДАЕТ';
    const scoreA = match.scoreA === '' ? '—' : match.scoreA;
    const scoreB = match.scoreB === '' ? '—' : match.scoreB;
    const aWinner = match.winnerTeamId && String(match.winnerTeamId) === String(match.teamAId);
    const bWinner = match.winnerTeamId && String(match.winnerTeamId) === String(match.teamBId);
    const aName = teamA ? teamA.name : (match.sourceA ? 'Победитель прошлого матча' : 'BYE');
    const bName = teamB ? teamB.name : (match.sourceB ? 'Победитель прошлого матча' : 'BYE');
    return `<article class="bracket-match"><div class="bracket-match-top"><span>МАТЧ ${esc(match.matchNo)}</span><span>${status}</span></div><div class="bracket-team ${aWinner?'winner':''}"><b>${esc(aName)}</b><span class="bracket-score">${esc(scoreA)}</span></div><div class="bracket-team ${bWinner?'winner':''}"><b>${esc(bName)}</b><span class="bracket-score">${esc(scoreB)}</span></div>${match.scheduledAt ? `<div class="small" style="margin-top:9px">${fullDateLabel(match.scheduledAt)}</div>` : ''}</article>`;
  }

  function renderTeamPage(teamId) {
    $('hero').hidden = true;
    $('platformMetrics').hidden = true;
    const team = getTeam(teamId);
    if (!team) {
      $('pageContent').innerHTML = '<a class="back-link" href="platform.html?tab=teams">← К КОМАНДАМ</a><div class="empty-state">Команда не найдена.</div>';
      return;
    }
    const players = getPlayersByTeam(teamId);
    const tournamentIds = new Set(getRegistrationsForTeam(teamId).map(r => String(r.tournamentId)));
    const tournamentList = platformData.tournaments.filter(t => tournamentIds.has(String(t.id)));
    const logo = team.logo ? `<img src="${esc(team.logo)}" alt="">` : esc((team.tag || team.name).slice(0,3));
    $('pageContent').innerHTML = `
      <a class="back-link" href="platform.html?tab=teams">← КО ВСЕМ КОМАНДАМ</a>
      <section class="detail-hero"><div class="profile-avatar">${logo}</div><div class="eyebrow">TEAM PROFILE</div><h1>${esc(team.name)}</h1><div class="detail-meta"><span>[${esc(team.tag)}]</span><span>КАПИТАН: ${esc(team.captainName || '—')}</span><span>${players.length} ИГРОКОВ</span></div><p>Команда на платформе Standoff Arena.</p></section>
      <section class="content-section"><div class="section-heading"><div><div class="eyebrow">ROSTER</div><h2>СОСТАВ КОМАНДЫ</h2></div></div><div class="team-grid" id="teamRoster"></div></section>
      <section class="content-section"><div class="section-heading"><div><div class="eyebrow">EVENTS</div><h2>ТУРНИРЫ КОМАНДЫ</h2></div></div><div class="tournament-grid" id="teamTournaments"></div></section>`;
    $('teamRoster').innerHTML = players.map(player => `<a class="team-card" href="platform.html?player=${encodeURIComponent(player.id)}"><div class="team-card-head"><div class="team-logo">${esc(player.nickname.slice(0,2).toUpperCase())}</div><div class="team-card-title"><b>${esc(player.nickname)}</b><small>PLAYER PROFILE</small></div></div></a>`).join('') || '<div class="empty-state">Состав не указан.</div>';
    renderTournamentCards('teamTournaments', tournamentList);
  }

  function getRegistrationsForTeam(teamId) {
    return (platformData.registrations || []).filter(row => String(row.teamId) === String(teamId));
  }

  function renderPlayerPage(playerId) {
    $('hero').hidden = true;
    $('platformMetrics').hidden = true;
    const player = getPlayer(playerId);
    if (!player) {
      $('pageContent').innerHTML = '<a class="back-link" href="platform.html?tab=players">← К ИГРОКАМ</a><div class="empty-state">Игрок не найден.</div>';
      return;
    }
    const team = getTeam(player.teamId);
    const stats = platformData.leaderboard.find(row => String(row.playerId) === String(playerId)) || {kills:0,deaths:0,assists:0,headshots:0,score:0,kd:0,hsPercent:0,maps:0};
    const kd = stats.kd === null ? '∞' : Number(stats.kd || 0).toFixed(2);
    $('pageContent').innerHTML = `
      <a class="back-link" href="platform.html?tab=players">← К ИГРОКАМ</a>
      <section class="detail-hero"><div class="profile-avatar">${player.avatar ? `<img src="${esc(player.avatar)}" alt="">` : esc(player.nickname.slice(0,2).toUpperCase())}</div><div class="eyebrow">PLAYER PROFILE</div><h1>${esc(player.nickname)}</h1><div class="detail-meta">${team ? `<span>КОМАНДА: <a href="platform.html?team=${encodeURIComponent(team.id)}">${esc(team.name)}</a></span>` : '<span>БЕЗ КОМАНДЫ</span>'}<span>${stats.maps} КАРТ СТАТИСТИКИ</span></div></section>
      <section class="content-section"><div class="section-heading"><div><div class="eyebrow">CAREER STATS</div><h2>СТАТИСТИКА ИГРОКА</h2></div></div><div class="profile-kpis">
        ${[['KILLS',stats.kills],['DEATHS',stats.deaths],['ASSISTS',stats.assists],['HEADSHOTS',stats.headshots],['SCORE',stats.score],['K/D',kd],['HS%',`${stats.hsPercent||0}%`]].map(([label,value])=>`<div class="profile-kpi"><span>${label}</span><b>${esc(value)}</b></div>`).join('')}
      </div></section>`;
  }

  function setupAdminLink() {
    const link = $('adminLink');
    if (link && API_URL && API_URL.indexOf('PASTE_') === -1) {
      link.href = API_URL + '?page=admin';
      link.target = '_blank';
      link.rel = 'noopener';
    } else if (link) {
      link.href = '#';
      link.addEventListener('click', event => {
        event.preventDefault();
        showConnectionError('Сначала укажи URL Apps Script в platform-config.js.');
      });
    }
  }

  setupAdminLink();
  loadPlatformData();
  window.setInterval(loadPlatformData, 30000);
})();
