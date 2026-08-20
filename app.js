(function () {
  'use strict';

  var LOGIC = window.WeatherLogic;
  var LOCATIONS = [
    { name: '朝阳区疾控中心', lat: 39.8766, lon: 116.4434 },
    { name: '北京大学医学部', lat: 39.982546, lon: 116.354879 }
  ];

  var API = 'https://api.open-meteo.com/v1/forecast';
  var WINDOW = [17, 18, 19];

  var el = {
    date: document.getElementById('dateText'),
    clock: document.getElementById('clockText'),
    locations: document.getElementById('locations'),
    reminderBody: document.getElementById('reminderBody'),
    reminderTitle: document.getElementById('reminderTitle'),
    updated: document.getElementById('updatedText'),
    refreshBtn: document.getElementById('refreshBtn'),
    loading: document.getElementById('loading')
  };

  function svgIcon(type, size) {
    var common = 'viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"';
    var icons = {
      sun: '<svg ' + common + '><circle cx="12" cy="12" r="4.5"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/></svg>',
      cloud: '<svg ' + common + '><path d="M17.5 19a4.5 4.5 0 0 0 0-9 6 6 0 0 0-11.3 1.3A4 4 0 0 0 6.5 19z"/></svg>',
      fog: '<svg ' + common + '><path d="M17.5 14a4.5 4.5 0 0 0 0-8 6 6 0 0 0-11.3 1.2A4 4 0 0 0 6.5 14z"/><path d="M5 18h14M7 21h10"/></svg>',
      drizzle: '<svg ' + common + '><path d="M17.5 13a4.5 4.5 0 0 0 0-8 6 6 0 0 0-11.3 1.2A4 4 0 0 0 6.5 13z"/><circle cx="8" cy="18" r="1"/><circle cx="12" cy="20" r="1"/></svg>',
      rain: '<svg ' + common + '><path d="M17.5 13a4.5 4.5 0 0 0 0-8 6 6 0 0 0-11.3 1.2A4 4 0 0 0 6.5 13z"/><path d="M8 16.5L6.5 20M12 16.5L10.5 20M15.5 16.5L14 20"/></svg>',
      shower: '<svg ' + common + '><path d="M17.5 13a4.5 4.5 0 0 0 0-8 6 6 0 0 0-11.3 1.2A4 4 0 0 0 6.5 13z"/><path d="M8 16.5v2M11 16.5v2M14 16.5v2M17 16.5v2"/></svg>',
      snow: '<svg ' + common + '><path d="M17.5 13a4.5 4.5 0 0 0 0-8 6 6 0 0 0-11.3 1.2A4 4 0 0 0 6.5 13z"/><path d="M8 17.5l.7 2M11 17.5l.7 2M14 17.5l.7 2M9.3 20.5l.7-2M12.3 20.5l.7-2M15.3 20.5l.7-2"/></svg>',
      thunder: '<svg ' + common + '><path d="M17.5 13a4.5 4.5 0 0 0 0-8 6 6 0 0 0-11.3 1.2A4 4 0 0 0 6.5 13z"/><path d="M12 13l-2.5 4h3L11 21l4-4h-3l2-4z"/></svg>'
    };
    var sizeAttr = size ? ' width="' + size + '" height="' + size + '"' : '';
    return (icons[type] || icons.cloud).replace('<svg ', '<svg' + sizeAttr + ' ');
  }

  function iconSpan(type, cls) {
    return '<span class="icon ' + (cls || '') + '">' + svgIcon(type, 26) + '</span>';
  }

  function esc(s) {
    return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  }

  function formatTemp(t) {
    return (Math.round(t * 10) / 10).toFixed(1) + '℃';
  }

  function fmtClock(d) { return LOGIC.formatClock(d); }

  function tick() {
    var now = LOGIC.shanghaiNow();
    el.date.textContent = LOGIC.formatDateCN(now);
    el.clock.textContent = fmtClock(now);
  }

  function locationCard(loc, cur, analysis, windowRangeLabel) {
    var curInfo = LOGIC.weatherInfo(cur.code);
    var hasPrecip = analysis.precipSegments.length > 0;

    var chips = analysis.hours.map(function (h) {
      var info = LOGIC.weatherInfo(h.code);
      var cls = 'chip' + (h.type ? ' chip-wet' : '');
      return '<div class="' + cls + '">' +
        '<div class="chip-hour">' + LOGIC.pad(h.hour) + ':00</div>' +
        '<div class="chip-icon">' + svgIcon(info.icon, 20) + '</div>' +
        '<div class="chip-temp">' + formatTemp(h.temp) + '</div>' +
        '</div>';
    }).join('');

    return '<article class="card loc-card">' +
      '<div class="loc-head">' +
        '<div class="loc-name">' + esc(loc.name) + '</div>' +
        '<div class="loc-cur">' + iconSpan(curInfo.icon) + '<div class="loc-cur-temp">' + formatTemp(cur.temp) + '</div></div>' +
      '</div>' +
      '<div class="loc-now">当前：' + esc(curInfo.cn) + '</div>' +
      '<div class="loc-window">' +
        '<div class="window-label">' + windowRangeLabel + ' 逐时预报</div>' +
        '<div class="chips">' + chips + '</div>' +
        '<div class="window-summary' + (hasPrecip ? ' window-wet' : '') + '">' +
          (hasPrecip ? '此时段有降水' : '此时段无降水') +
          '；最低温度 ' + formatTemp(analysis.minTemp) +
          (hasPrecip ? '；' + analysis.precipSegments.map(function (s) { return s.range + '有' + (s.type === 'snow' ? '雪' : '雨'); }).join('、') : '') +
        '</div>' +
      '</div>' +
    '</article>';
  }

  function renderReminder(lines, dayLabel, targetDateStr) {
    var html = '';
    lines.forEach(function (line) {
      if (line.indexOf('您好') === 0) {
        html += '<div class="reminder-line greeting">' + esc(line) + '</div>';
      } else {
        var name = line;
        var reason = '';
        var m = line.match(/^([^（]+)（(.+)）$/);
        if (m) {
          name = m[1];
          reason = '（' + m[2] + '）';
        }
        html += '<div class="reminder-line item">' +
          '<span class="item-name">' + esc(name) + '</span>' +
          (reason ? '<span class="item-reason">' + esc(reason) + '</span>' : '') +
          '</div>';
      }
    });
    el.reminderTitle.textContent = dayLabel + '携带物品建议';
    el.reminderBody.innerHTML = html;
  }

  function applyData(data) {
    var now = LOGIC.shanghaiNow();
    var todayStr = LOGIC.dateStr(now);
    var curHour = now.getUTCHours();
    var target = LOGIC.targetDay(now);
    var windowRangeLabel = target.isTomorrow ? '明天 17:00-19:00' : '今天 17:00-19:00';

    var cards = '';
    var analyses = [];
    LOCATIONS.forEach(function (loc, i) {
      var forecast = data[i];
      var hourly = forecast.hourly;
      var curIdx = LOGIC.indexFor(hourly.time, todayStr, curHour);
      var cur = {
        code: curIdx >= 0 ? hourly.weather_code[curIdx] : -1,
        temp: curIdx >= 0 ? hourly.temperature_2m[curIdx] : NaN
      };
      var analysis = LOGIC.analyzeWindow(loc.name, forecast, target.dateStr);
      analyses.push(analysis);
      cards += locationCard(loc, cur, analysis, windowRangeLabel);
    });

    el.locations.innerHTML = cards;

    var dayLabel = target.isTomorrow ? '明天' : '今天';
    var lines = LOGIC.buildReminder(analyses, dayLabel);
    renderReminder(lines, dayLabel, target.dateStr);

    el.updated.textContent = '最后更新：' + fmtClock(now);
  }

  async function fetchAll() {
    var urls = LOCATIONS.map(function (loc) {
      var qs = 'latitude=' + loc.lat + '&longitude=' + loc.lon +
        '&hourly=temperature_2m,weather_code,precipitation' +
        '&timezone=Asia%2FShanghai&forecast_days=2&past_days=0';
      return API + '?' + qs;
    });
    var results = await Promise.all(urls.map(function (u) {
      return fetch(u).then(function (r) {
        if (!r.ok) throw new Error('HTTP ' + r.status);
        return r.json();
      });
    }));
    return results;
  }

  async function refresh() {
    if (el.loading) el.loading.classList.remove('hidden');
    try {
      var data = await fetchAll();
      applyData(data);
    } catch (e) {
      el.reminderTitle.textContent = '加载失败';
      el.reminderBody.innerHTML = '<div class="reminder-line error">天气数据获取失败，请检查网络后点击刷新重试。</div>';
    } finally {
      if (el.loading) el.loading.classList.add('hidden');
    }
  }

  el.refreshBtn.addEventListener('click', refresh);
  refresh();
  setInterval(tick, 1000);
  tick();
  setInterval(refresh, 30 * 60 * 1000);

  if ('serviceWorker' in navigator && location.protocol.indexOf('http') === 0) {
    navigator.serviceWorker.register('sw.js').catch(function () {});
  }
})();