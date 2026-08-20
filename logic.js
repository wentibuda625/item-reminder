(function (root, factory) {
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = factory();
  } else {
    root.WeatherLogic = factory();
  }
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  var RAIN_CODES = [51,53,55,56,57,61,63,65,66,67,80,81,82,95,96,99];
  var SNOW_CODES = [71,73,75,77,85,86];

  var WEATHER_MAP = {
    0: {cn:'晴', icon:'sun'},
    1: {cn:'晴间多云', icon:'sun'},
    2: {cn:'多云', icon:'cloud'},
    3: {cn:'阴', icon:'cloud'},
    45:{cn:'雾', icon:'fog'},
    48:{cn:'雾凇', icon:'fog'},
    51:{cn:'毛毛雨', icon:'drizzle'},
    53:{cn:'毛毛雨', icon:'drizzle'},
    55:{cn:'毛毛雨', icon:'drizzle'},
    56:{cn:'冻毛毛雨', icon:'drizzle'},
    57:{cn:'冻毛毛雨', icon:'drizzle'},
    61:{cn:'小雨', icon:'rain'},
    63:{cn:'中雨', icon:'rain'},
    65:{cn:'大雨', icon:'rain'},
    66:{cn:'冻雨', icon:'rain'},
    67:{cn:'冻雨', icon:'rain'},
    71:{cn:'小雪', icon:'snow'},
    73:{cn:'中雪', icon:'snow'},
    75:{cn:'大雪', icon:'snow'},
    77:{cn:'雪粒', icon:'snow'},
    80:{cn:'阵雨', icon:'shower'},
    81:{cn:'阵雨', icon:'shower'},
    82:{cn:'暴雨', icon:'shower'},
    85:{cn:'阵雪', icon:'snow'},
    86:{cn:'阵雪', icon:'snow'},
    95:{cn:'雷阵雨', icon:'thunder'},
    96:{cn:'雷阵雨伴冰雹', icon:'thunder'},
    99:{cn:'雷暴', icon:'thunder'}
  };

  function pad(n) { return String(n).padStart(2, '0'); }

  function isRain(code) { return RAIN_CODES.indexOf(code) !== -1; }
  function isSnow(code) { return SNOW_CODES.indexOf(code) !== -1; }

  function precipType(code) {
    if (isSnow(code)) return 'snow';
    if (isRain(code)) return 'rain';
    return null;
  }

  function weatherInfo(code) {
    return WEATHER_MAP[code] || {cn:'未知', icon:'cloud'};
  }

  // 返回一个 Date，其 UTC 字段表示北京时间（UTC+8，中国无夏令时）
  function shanghaiNow() {
    return new Date(Date.now() + 8 * 3600000);
  }

  function dateStr(d) { return d.toISOString().slice(0, 10); }

  // 提醒目标日：当前时间未过 19:00 取当天，否则自动顺延到明天
  function targetDay(nowSh) {
    var d = nowSh;
    var isTomorrow = false;
    if (d.getUTCHours() >= 19) {
      d = new Date(d.getTime() + 86400000);
      isTomorrow = true;
    }
    return { dateStr: dateStr(d), isTomorrow: isTomorrow };
  }

  function weekdayCN(d) {
    var names = ['日','一','二','三','四','五','六'];
    return '星期' + names[d.getUTCDay()];
  }

  function formatDateCN(d) {
    return d.getUTCFullYear() + '年' + (d.getUTCMonth() + 1) + '月' + d.getUTCDate() + '日 ' + weekdayCN(d);
  }

  function formatClock(d) {
    return pad(d.getUTCHours()) + ':' + pad(d.getUTCMinutes()) + ':' + pad(d.getUTCSeconds());
  }

  function indexFor(hourlyTime, ds, hour) {
    return hourlyTime.indexOf(ds + 'T' + pad(hour) + ':00');
  }

  // 时间段范围描述：单小时 "17:00"，多小时 "17:00-18:00"
  function formatRange(hours) {
    if (hours.length === 1) return pad(hours[0]) + ':00';
    var s = Math.min.apply(null, hours);
    var e = Math.max.apply(null, hours);
    return pad(s) + ':00-' + pad(e) + ':00';
  }

  // 分析单个地点 17:00-19:00 时段（forecast 为 Open-Meteo 完整响应）
  function analyzeWindow(locationName, forecast, ds) {
    var hourly = forecast.hourly;
    var hours = [17, 18, 19].map(function (h) {
      var idx = indexFor(hourly.time, ds, h);
      var code = idx >= 0 ? hourly.weather_code[idx] : -1;
      var temp = idx >= 0 ? hourly.temperature_2m[idx] : NaN;
      return { hour: h, code: code, temp: temp, type: precipType(code) };
    });
    var temps = hours.map(function (x) { return x.temp; }).filter(function (t) { return !isNaN(t); });
    var minTemp = temps.length ? Math.min.apply(null, temps) : NaN;
    var rainy = hours.filter(function (x) { return x.type === 'rain'; });
    var snowy = hours.filter(function (x) { return x.type === 'snow'; });
    var segments = [];
    if (rainy.length) segments.push({ type: 'rain', range: formatRange(rainy.map(function (x) { return x.hour; })) });
    if (snowy.length) segments.push({ type: 'snow', range: formatRange(snowy.map(function (x) { return x.hour; })) });
    return { name: locationName, hours: hours, minTemp: minTemp, precipSegments: segments };
  }

  // 生成携带物品清单
  function buildReminder(analyses, dayLabel) {
    var umbrellaParts = [];
    var coatParts = [];
    analyses.forEach(function (a) {
      a.precipSegments.forEach(function (seg) {
        umbrellaParts.push(a.name + seg.range + '有' + (seg.type === 'snow' ? '雪' : '雨'));
      });
      if (!isNaN(a.minTemp) && a.minTemp < 15) {
        coatParts.push(a.name + '17:00-19:00最低温度' + a.minTemp.toFixed(1) + '℃');
      }
    });
    var lines = [];
    if (umbrellaParts.length || coatParts.length) {
      lines.push('您好，' + dayLabel + '需要携带的物品有：');
      lines.push('手机、电脑、充电器（必带）');
      if (umbrellaParts.length) lines.push('雨伞（' + umbrellaParts.join('、') + '）');
      if (coatParts.length) lines.push('外套（' + coatParts.join('、') + '）');
    } else {
      lines.push('手机、电脑、充电器（必带）');
    }
    return lines;
  }

  return {
    pad: pad,
    isRain: isRain,
    isSnow: isSnow,
    precipType: precipType,
    weatherInfo: weatherInfo,
    shanghaiNow: shanghaiNow,
    dateStr: dateStr,
    targetDay: targetDay,
    weekdayCN: weekdayCN,
    formatDateCN: formatDateCN,
    formatClock: formatClock,
    indexFor: indexFor,
    formatRange: formatRange,
    analyzeWindow: analyzeWindow,
    buildReminder: buildReminder
  };
});