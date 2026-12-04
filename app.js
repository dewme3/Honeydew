/* ============================================================
   일광 생활 비서 — app.js
   ES2017 이하 문법만 사용합니다.
   (옵셔널 체이닝 ?., 널 병합 ??, 객체 전개 ... 사용 금지)
   서버 없이 브라우저에서 직접 공개 API를 호출합니다.
   ============================================================ */
(function () {
  'use strict';

  /* ------------------------------------------------------------
     1. 상수
     ------------------------------------------------------------ */
  var APP_VERSION = '1.0.2';
  var LOC_NAME = '일광읍';
  var LAT = 35.2649;
  var LON = 129.2335;
  var TZ = 'Asia/Seoul';

  var KEY_SETTINGS = 'ia.settings.v1';
  var KEY_WEATHER = 'ia.weather.v1';
  var KEY_NEWS = 'ia.news.v1.';
  var KEY_CHAT = 'ia.chat.v1';
  var KEY_NOTIFIED = 'ia.notified.v1';
  var KEY_SUPPORT = 'ia.support.v1';

  var WEATHER_TTL = 10 * 60 * 1000;   /* 10분 */
  var NEWS_TTL = 5 * 60 * 1000;       /* 5분 */

  var DEFAULT_SETTINGS = {
    dataKey: '',
    openaiKey: '',
    model: 'gpt-4o-mini',
    nickname: '이슬',
    thPm25: 25,
    thPm10: 50,
    thGap: 10,
    thPop: 60,
    keywords: ['육아', '주거', '청년'],
    newsCat: 'main'
  };

  var TABS = ['home', 'news', 'support', 'assistant', 'settings'];

  var NEWS_CATS = [
    { id: 'main', label: '주요', url: 'https://news.google.com/rss?hl=ko&gl=KR&ceid=KR:ko' },
    { id: 'biz', label: '경제', url: 'https://news.google.com/rss/headlines/section/topic/BUSINESS?hl=ko&gl=KR&ceid=KR:ko' },
    { id: 'tech', label: '기술', url: 'https://news.google.com/rss/headlines/section/topic/TECHNOLOGY?hl=ko&gl=KR&ceid=KR:ko' },
    { id: 'world', label: '세계', url: 'https://news.google.com/rss/headlines/section/topic/WORLD?hl=ko&gl=KR&ceid=KR:ko' },
    { id: 'sports', label: '스포츠', url: 'https://news.google.com/rss/headlines/section/topic/SPORTS?hl=ko&gl=KR&ceid=KR:ko' }
  ];

  var QUICK_QUESTIONS = [
    '오늘 우산 챙겨야 할까?',
    '미세먼지 어때? 마스크 필요해?',
    '이번 주 옷차림 알려줘',
    '나한테 맞는 지원사업 있어?',
    '오늘 주요 뉴스 3줄로 요약해줘'
  ];

  var SUPPORT_FIELDS = ['주거·자립', '보육·교육', '고용·창업', '생활·복지', '보건·의료', '문화·여가', '행정·안전', '농림축산어업'];

  var SAMPLE_PROGRAMS = [
    {
      id: 'sample-1', sample: true,
      name: '청년월세 한시 특별지원',
      field: '주거·자립', org: '국토교통부',
      summary: '무주택 청년에게 월 최대 20만원의 월세를 12개월간 지원합니다.',
      target: '만 19~34세 무주택 청년 (부모와 따로 사는 경우 등 요건 충족)',
      deadline: '예시 데이터',
      url: 'https://www.gov.kr/portal/rcvf'
    },
    {
      id: 'sample-2', sample: true,
      name: '아이돌봄서비스 지원',
      field: '보육·교육', org: '여성가족부',
      summary: '만 12세 이하 자녀가 있는 가정에 아이돌보미를 파견하고 이용 요금을 정부가 지원합니다.',
      target: '만 12세 이하 자녀를 둔 가정 (소득 기준에 따라 지원 비율 차등)',
      deadline: '예시 데이터',
      url: 'https://www.gov.kr/portal/rcvf'
    },
    {
      id: 'sample-3', sample: true,
      name: '국민내일배움카드',
      field: '고용·창업', org: '고용노동부',
      summary: '훈련비용 최대 500만원을 지원해 직업능력개발 훈련을 수강할 수 있게 합니다.',
      target: '구직자·재직자 등 요건을 충족하는 국민 (일부 업종 제외)',
      deadline: '예시 데이터',
      url: 'https://www.gov.kr/portal/rcvf'
    },
    {
      id: 'sample-4', sample: true,
      name: '근로·자녀장려금',
      field: '생활·복지', org: '국세청',
      summary: '소득·재산 요건을 충족하는 근로자 가구에 장려금을 지급합니다.',
      target: '총소득·재산 요건을 충족하는 근로소득자 가구',
      deadline: '예시 데이터',
      url: 'https://www.gov.kr/portal/rcvf'
    },
    {
      id: 'sample-5', sample: true,
      name: '에너지바우처',
      field: '생활·복지', org: '산업통상자원부',
      summary: '취약계층 가구에 냉·난방 에너지 구입 비용을 바우처로 지원합니다.',
      target: '국민기초생활보장 수급자 중 노인·장애인·영유아 포함 가구 등',
      deadline: '예시 데이터',
      url: 'https://www.gov.kr/portal/rcvf'
    },
    {
      id: 'sample-6', sample: true,
      name: '유아학비 (누리과정) 지원',
      field: '보육·교육', org: '교육부',
      summary: '유치원에 다니는 3~5세 아동에게 교육비와 방과후과정비를 지원합니다.',
      target: '3~5세 유아 (유치원 재원 여부 및 소득 기준 적용)',
      deadline: '예시 데이터',
      url: 'https://www.gov.kr/portal/rcvf'
    }
  ];

  /* ------------------------------------------------------------
     2. 상태
     ------------------------------------------------------------ */
  var state = {
    settings: null,
    tab: 'home',
    weather: null,
    air: null,
    weatherNote: '',
    weatherAt: 0,
    weatherSourceLabel: 'Open-Meteo',
    airSourceLabel: 'Open-Meteo',
    news: {},
    newsCat: 'main',
    newsError: '',
    support: {
      loaded: false,
      loading: false,
      page: 0,
      totalCount: 0,
      items: [],
      fields: [],
      query: '',
      field: '전체',
      interestOnly: true,
      error: '',
      sample: false,
      moreTries: 0
    },
    alerts: [],
    chat: [],
    chatBusy: false,
    swReg: null,
    installPrompt: null,
    notifyAsked: false
  };

  /* ------------------------------------------------------------
     3. DOM 헬퍼
     ------------------------------------------------------------ */
  function byId(id) {
    return document.getElementById(id);
  }

  function clear(node) {
    if (!node) return;
    while (node.firstChild) node.removeChild(node.firstChild);
  }

  function el(tag, cls, text) {
    var node = document.createElement(tag);
    if (cls) node.className = cls;
    if (text !== undefined && text !== null) node.textContent = String(text);
    return node;
  }

  function setText(id, text) {
    var node = byId(id);
    if (node) node.textContent = text === undefined || text === null ? '' : String(text);
  }

  function setStatus(id, text, kind) {
    var node = byId(id);
    if (!node) return;
    node.textContent = text || '';
    node.className = 'status' + (kind ? ' ' + kind : '');
  }

  function toggle(node, show) {
    if (!node) return;
    if (show) node.removeAttribute('hidden');
    else node.setAttribute('hidden', '');
  }

  /* ------------------------------------------------------------
     4. 저장소
     ------------------------------------------------------------ */
  function readJSON(key, fallback) {
    try {
      var raw = window.localStorage.getItem(key);
      if (!raw) return fallback;
      var parsed = JSON.parse(raw);
      return parsed === null || parsed === undefined ? fallback : parsed;
    } catch (e) {
      return fallback;
    }
  }

  function writeJSON(key, value) {
    try {
      window.localStorage.setItem(key, JSON.stringify(value));
      return true;
    } catch (e) {
      return false;
    }
  }

  function loadSettings() {
    var saved = readJSON(KEY_SETTINGS, {}) || {};
    var merged = Object.assign({}, DEFAULT_SETTINGS);
    Object.keys(DEFAULT_SETTINGS).forEach(function (k) {
      if (saved[k] !== undefined && saved[k] !== null && saved[k] !== '') {
        merged[k] = saved[k];
      }
    });
    if (!Array.isArray(merged.keywords)) {
      merged.keywords = DEFAULT_SETTINGS.keywords.slice();
    }
    merged.keywords = merged.keywords.map(function (k) {
      return String(k).trim();
    }).filter(function (k) {
      return k.length > 0;
    });
    if (!merged.keywords.length) merged.keywords = DEFAULT_SETTINGS.keywords.slice();
    merged.thPm25 = toNum(merged.thPm25, DEFAULT_SETTINGS.thPm25);
    merged.thPm10 = toNum(merged.thPm10, DEFAULT_SETTINGS.thPm10);
    merged.thGap = toNum(merged.thGap, DEFAULT_SETTINGS.thGap);
    merged.thPop = toNum(merged.thPop, DEFAULT_SETTINGS.thPop);
    merged.nickname = String(merged.nickname || DEFAULT_SETTINGS.nickname);
    merged.model = String(merged.model || DEFAULT_SETTINGS.model);
    merged.dataKey = String(merged.dataKey || '');
    merged.openaiKey = String(merged.openaiKey || '');
    return merged;
  }

  function settings() {
    if (!state.settings) state.settings = loadSettings();
    return state.settings;
  }

  function saveSettings(patch) {
    var next = Object.assign({}, settings(), patch || {});
    state.settings = next;
    writeJSON(KEY_SETTINGS, next);
    return next;
  }

  /* ------------------------------------------------------------
     5. 포맷 헬퍼
     ------------------------------------------------------------ */
  function toNum(value, fallback) {
    if (value === 0) return 0;
    if (!value && value !== 0) return fallback;
    var n = parseFloat(String(value).replace(/[^0-9.\-]/g, ''));
    return isNaN(n) ? fallback : n;
  }

  function pad2(n) {
    return n < 10 ? '0' + n : String(n);
  }

  function dateKey(d) {
    var dt = d || new Date();
    return dt.getFullYear() + '-' + pad2(dt.getMonth() + 1) + '-' + pad2(dt.getDate());
  }

  function hourKeyIso(d) {
    var dt = d || new Date();
    return dateKey(dt) + 'T' + pad2(dt.getHours()) + ':00';
  }

  function ymd(date) {
    return date.getFullYear() + pad2(date.getMonth() + 1) + pad2(date.getDate());
  }

  function hhmm(date) {
    return pad2(date.getHours()) + pad2(date.getMinutes());
  }

  function dayNames() {
    return ['일', '월', '화', '수', '목', '금', '토'];
  }

  function dayLabel(isoDate, index) {
    var names = dayNames();
    var parts = String(isoDate).split('-');
    var d = new Date(Number(parts[0]), Number(parts[1]) - 1, Number(parts[2]));
    var base = index === 0 ? '오늘' : (index === 1 ? '내일' : names[d.getDay()] + '요일');
    return base;
  }

  function shortDate(isoDate) {
    var parts = String(isoDate).split('-');
    if (parts.length < 3) return isoDate;
    return Number(parts[1]) + '/' + Number(parts[2]);
  }

  function timeLabelFromIso(iso) {
    var s = String(iso || '');
    if (s.length < 16) return '';
    return s.slice(11, 16);
  }

  function relTime(ms) {
    if (!ms) return '';
    var diff = Date.now() - ms;
    if (diff < 60000) return '방금';
    if (diff < 3600000) return Math.round(diff / 60000) + '분 전';
    if (diff < 86400000) return Math.round(diff / 3600000) + '시간 전';
    var d = new Date(ms);
    return (d.getMonth() + 1) + '월 ' + d.getDate() + '일';
  }

  function round1(v) {
    if (v === null || v === undefined || v === '') return null;
    var n = Number(v);
    if (isNaN(n)) return null;
    return Math.round(n * 10) / 10;
  }

  function maskKey(key) {
    var s = String(key || '');
    if (!s) return '저장된 키 없음';
    if (s.length <= 8) return '••••••••';
    return s.slice(0, 4) + '••••••••' + s.slice(-4) + '  (' + s.length + '자)';
  }

  /* ------------------------------------------------------------
     6. 날씨 코드 / 등급
     ------------------------------------------------------------ */
  var WMO = {
    0: { label: '맑음', icon: '☀️' },
    1: { label: '대체로 맑음', icon: '🌤️' },
    2: { label: '구름 조금', icon: '⛅' },
    3: { label: '흐림', icon: '☁️' },
    45: { label: '안개', icon: '🌫️' },
    48: { label: '엷은 안개', icon: '🌫️' },
    51: { label: '약한 이슬비', icon: '🌦️' },
    53: { label: '이슬비', icon: '🌦️' },
    55: { label: '강한 이슬비', icon: '🌦️' },
    56: { label: '어는 이슬비', icon: '🌧️' },
    57: { label: '어는 이슬비', icon: '🌧️' },
    61: { label: '약한 비', icon: '🌧️' },
    63: { label: '비', icon: '🌧️' },
    65: { label: '강한 비', icon: '🌧️' },
    66: { label: '어는 비', icon: '🌧️' },
    67: { label: '어는 비', icon: '🌧️' },
    71: { label: '약한 눈', icon: '🌨️' },
    73: { label: '눈', icon: '🌨️' },
    75: { label: '많은 눈', icon: '❄️' },
    77: { label: '눈알갱이', icon: '❄️' },
    80: { label: '약한 소나기', icon: '🌦️' },
    81: { label: '소나기', icon: '🌦️' },
    82: { label: '강한 소나기', icon: '⛈️' },
    85: { label: '눈 소나기', icon: '🌨️' },
    86: { label: '강한 눈 소나기', icon: '❄️' },
    95: { label: '뇌우', icon: '⛈️' },
    96: { label: '뇌우·우박', icon: '⛈️' },
    99: { label: '뇌우·우박', icon: '⛈️' }
  };

  function wmoInfo(code) {
    var c = Number(code);
    if (WMO[c]) return WMO[c];
    if (c >= 95) return WMO[95];
    if (c >= 85) return WMO[85];
    if (c >= 80) return WMO[80];
    if (c >= 71) return WMO[71];
    if (c >= 61) return WMO[61];
    return { label: '정보 없음', icon: '🌡️' };
  }

  function kmaInfo(pty, sky) {
    var p = Number(pty);
    var s = Number(sky);
    if (p === 1) return { label: '비', icon: '🌧️' };
    if (p === 2) return { label: '비/눈', icon: '🌨️' };
    if (p === 3) return { label: '눈', icon: '❄️' };
    if (p === 4) return { label: '소나기', icon: '🌦️' };
    if (s === 1) return { label: '맑음', icon: '☀️' };
    if (s === 3) return { label: '구름 많음', icon: '⛅' };
    if (s === 4) return { label: '흐림', icon: '☁️' };
    return { label: '정보 없음', icon: '🌡️' };
  }

  function pm25Grade(v) {
    if (v === null || v === undefined) return '';
    if (v <= 15) return '좋음';
    if (v <= 35) return '보통';
    if (v <= 75) return '나쁨';
    return '매우나쁨';
  }

  function pm10Grade(v) {
    if (v === null || v === undefined) return '';
    if (v <= 30) return '좋음';
    if (v <= 80) return '보통';
    if (v <= 150) return '나쁨';
    return '매우나쁨';
  }

  function gradeClass(grade) {
    if (grade === '좋음') return 'g-good';
    if (grade === '보통') return 'g-moderate';
    if (grade === '나쁨') return 'g-bad';
    if (grade === '매우나쁨') return 'g-verybad';
    return '';
  }

  function gradeRank(grade) {
    if (grade === '매우나쁨') return 4;
    if (grade === '나쁨') return 3;
    if (grade === '보통') return 2;
    if (grade === '좋음') return 1;
    return 0;
  }

  /* ------------------------------------------------------------
     7. 네트워크
     ------------------------------------------------------------ */
  function fetchWithTimeout(url, options, timeoutMs) {
    var opts = Object.assign({ cache: 'no-store' }, options || {});
    var controller = null;
    var timer = null;
    if (typeof AbortController === 'function') {
      controller = new AbortController();
      opts.signal = controller.signal;
      timer = setTimeout(function () {
        controller.abort();
      }, timeoutMs || 15000);
    }
    return fetch(url, opts).then(function (res) {
      if (timer) clearTimeout(timer);
      return res;
    }, function (err) {
      if (timer) clearTimeout(timer);
      if (err && err.name === 'AbortError') {
        throw new Error('응답 시간이 초과되었습니다');
      }
      if (err && err.message === 'Failed to fetch') {
        throw new Error('네트워크에 연결하지 못했습니다');
      }
      throw err;
    });
  }

  function errorMessageFromBody(data, status) {
    if (!data) return 'HTTP ' + status;
    if (data.msg) return String(data.msg);
    if (data.message) return String(data.message);
    if (data.cmmMsgHeader) {
      return String(data.cmmMsgHeader.returnAuthMsg || data.cmmMsgHeader.errMsg || 'HTTP ' + status);
    }
    if (data.OpenAPI_ServiceResponse) {
      var cmm = data.OpenAPI_ServiceResponse.cmmMsgHeader;
      if (cmm) return String(cmm.returnAuthMsg || cmm.errMsg || 'HTTP ' + status);
    }
    return 'HTTP ' + status;
  }

  function fetchJSON(url, options, timeoutMs) {
    return fetchWithTimeout(url, options, timeoutMs).then(function (res) {
      return res.text().then(function (text) {
        var data = null;
        try {
          data = JSON.parse(text);
        } catch (e) {
          data = null;
        }
        if (!res.ok) {
          var msg = errorMessageFromBody(data, res.status);
          var err = new Error(msg);
          err.status = res.status;
          err.data = data;
          throw err;
        }
        if (data === null) throw new Error('응답을 해석하지 못했습니다');
        return data;
      });
    });
  }

  function fetchText(url, timeoutMs) {
    return fetchWithTimeout(url, null, timeoutMs || 15000).then(function (res) {
      if (!res.ok) {
        var err = new Error('HTTP ' + res.status);
        err.status = res.status;
        throw err;
      }
      return res.text();
    });
  }

  /* 공공데이터포털 서비스키: '%' 포함 시 인코딩 키로 보고 그대로, 아니면 encodeURIComponent */
  function withServiceKey(url, key) {
    var k = String(key || '').trim();
    if (!k) return url;
    var encoded = k.indexOf('%') !== -1 ? k : encodeURIComponent(k);
    var glue = url.indexOf('?') === -1 ? '?' : '&';
    return url + glue + 'serviceKey=' + encoded;
  }

  /* 기상청 단기예보 LCC 격자 변환 (위경도 → nx, ny) */
  function kmaGrid(lat, lon) {
    var RE = 6371.00877;
    var GRID = 5.0;
    var SLAT1 = 30.0;
    var SLAT2 = 60.0;
    var OLON = 126.0;
    var OLAT = 38.0;
    var XO = 43;
    var YO = 136;
    var DEGRAD = Math.PI / 180.0;

    var re = RE / GRID;
    var slat1 = SLAT1 * DEGRAD;
    var slat2 = SLAT2 * DEGRAD;
    var olon = OLON * DEGRAD;
    var olat = OLAT * DEGRAD;

    var sn = Math.tan(Math.PI * 0.25 + slat2 * 0.5) / Math.tan(Math.PI * 0.25 + slat1 * 0.5);
    sn = Math.log(Math.cos(slat1) / Math.cos(slat2)) / Math.log(sn);
    var sf = Math.tan(Math.PI * 0.25 + slat1 * 0.5);
    sf = Math.pow(sf, sn) * Math.cos(slat1) / sn;
    var ro = Math.tan(Math.PI * 0.25 + olat * 0.5);
    ro = re * sf / Math.pow(ro, sn);
    var ra = Math.tan(Math.PI * 0.25 + lat * DEGRAD * 0.5);
    ra = re * sf / Math.pow(ra, sn);
    var theta = lon * DEGRAD - olon;
    if (theta > Math.PI) theta -= 2.0 * Math.PI;
    if (theta < -Math.PI) theta += 2.0 * Math.PI;
    theta *= sn;

    var x = Math.floor(ra * Math.sin(theta) + XO + 0.5);
    var y = Math.floor(ro - ra * Math.cos(theta) + YO + 0.5);
    return { x: x, y: y };
  }

  /* 가장 최근 발표시각 (02,05,08,11,14,17,20,23시 + 약 10분 후 제공) */
  function kmaBaseTime(now) {
    var d = new Date(now.getTime());
    var baseTimes = [2, 5, 8, 11, 14, 17, 20, 23];
    var h = d.getHours();
    var m = d.getMinutes();
    var picked = null;
    var i;
    for (i = baseTimes.length - 1; i >= 0; i--) {
      if (h > baseTimes[i] || (h === baseTimes[i] && m >= 10)) {
        picked = baseTimes[i];
        break;
      }
    }
    if (picked === null) {
      d.setDate(d.getDate() - 1);
      picked = 23;
    }
    return { date: ymd(d), time: pad2(picked) + '00' };
  }

  /* ------------------------------------------------------------
     8. 날씨: Open-Meteo
     ------------------------------------------------------------ */
  function fetchOpenMeteoWeather() {
    var url = 'https://api.open-meteo.com/v1/forecast?latitude=' + LAT + '&longitude=' + LON +
      '&current=temperature_2m,relative_humidity_2m,apparent_temperature,precipitation,weather_code,wind_speed_10m' +
      '&hourly=temperature_2m,precipitation_probability,weather_code' +
      '&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max' +
      '&timezone=' + encodeURIComponent(TZ) + '&forecast_days=7&wind_speed_unit=ms';

    return fetchJSON(url, null, 15000).then(function (data) {
      if (!data || !data.current || !data.hourly || !data.daily) {
        throw new Error('Open-Meteo 응답 형식이 예상과 다릅니다');
      }
      var cur = data.current;
      var hourlyTimes = data.hourly.time || [];
      var nowIso = hourKeyIso(new Date());
      var startIdx = 0;
      var i;
      for (i = 0; i < hourlyTimes.length; i++) {
        if (hourlyTimes[i] >= nowIso) { startIdx = i; break; }
        startIdx = i;
      }

      var hourly = [];
      for (i = startIdx; i < hourlyTimes.length && hourly.length < 12; i++) {
        var info = wmoInfo(data.hourly.weather_code[i]);
        hourly.push({
          time: hourlyTimes[i],
          label: timeLabelFromIso(hourlyTimes[i]),
          icon: info.icon,
          desc: info.label,
          temp: round1(data.hourly.temperature_2m[i]),
          pop: round1(data.hourly.precipitation_probability[i])
        });
      }

      var daily = [];
      var dTimes = data.daily.time || [];
      for (i = 0; i < dTimes.length && daily.length < 7; i++) {
        var dInfo = wmoInfo(data.daily.weather_code[i]);
        var dMax = round1(data.daily.temperature_2m_max[i]);
        var dMin = round1(data.daily.temperature_2m_min[i]);
        daily.push({
          date: dTimes[i],
          label: dayLabel(dTimes[i], i),
          icon: dInfo.icon,
          desc: dInfo.label,
          min: dMin,
          max: dMax,
          pop: round1(data.daily.precipitation_probability_max[i]),
          gap: dMax !== null && dMin !== null ? Math.round((dMax - dMin) * 10) / 10 : null
        });
      }

      var curInfo = wmoInfo(cur.weather_code);
      var curPop = hourly.length ? hourly[0].pop : null;

      return {
        source: 'Open-Meteo',
        updatedAt: Date.now(),
        current: {
          time: cur.time,
          temp: round1(cur.temperature_2m),
          feels: round1(cur.apparent_temperature),
          humidity: round1(cur.relative_humidity_2m),
          wind: round1(cur.wind_speed_10m),
          precipitation: round1(cur.precipitation),
          pop: curPop,
          icon: curInfo.icon,
          desc: curInfo.label
        },
        hourly: hourly,
        daily: daily
      };
    });
  }

  function fetchOpenMeteoAir() {
    var url = 'https://air-quality-api.open-meteo.com/v1/air-quality?latitude=' + LAT + '&longitude=' + LON +
      '&current=pm10,pm2_5,us_aqi&hourly=pm10,pm2_5' +
      '&timezone=' + encodeURIComponent(TZ) + '&forecast_days=1&past_days=1';

    return fetchJSON(url, null, 15000).then(function (data) {
      if (!data || !data.current) throw new Error('Open-Meteo 대기질 응답 형식이 예상과 다릅니다');
      var cur = data.current;
      var pm25 = round1(cur.pm2_5);
      var pm10 = round1(cur.pm10);
      var trend = [];
      if (data.hourly && data.hourly.time) {
        var nowIso = hourKeyIso(new Date());
        var times = data.hourly.time;
        var idx = times.length - 1;
        var i;
        for (i = 0; i < times.length; i++) {
          if (times[i] >= nowIso) { idx = Math.min(times.length - 1, i); break; }
        }
        var from = Math.max(0, idx - 5);
        for (i = from; i <= idx; i++) {
          trend.push({
            label: timeLabelFromIso(times[i]),
            pm25: round1(data.hourly.pm2_5[i]),
            pm10: round1(data.hourly.pm10[i])
          });
        }
      }
      return {
        source: 'Open-Meteo',
        station: LOC_NAME + ' 인근',
        time: cur.time,
        pm25: pm25,
        pm10: pm10,
        aqi: cur.us_aqi === undefined ? null : cur.us_aqi,
        grade25: pm25Grade(pm25),
        grade10: pm10Grade(pm10),
        trend: trend
      };
    });
  }

  /* ------------------------------------------------------------
     9. 날씨: 기상청 단기예보 (data.go.kr)
     ------------------------------------------------------------ */
  function fetchKmaWeather(serviceKey) {
    var base = kmaBaseTime(new Date());
    var grid = kmaGrid(LAT, LON);
    var url = 'https://apis.data.go.kr/1360000/VilageFcstInfoService_2.0/getVilageFcst' +
      '?pageNo=1&numOfRows=1000&dataType=JSON' +
      '&base_date=' + base.date + '&base_time=' + base.time +
      '&nx=' + grid.x + '&ny=' + grid.y;

    return fetchJSON(withServiceKey(url, serviceKey), null, 15000).then(function (data) {
      var resp = data ? data.response : null;
      if (!resp || !resp.header) throw new Error('기상청 응답 형식 오류');
      var code = String(resp.header.resultCode);
      if (code !== '00') {
        throw new Error(resp.header.resultMsg ? String(resp.header.resultMsg) : '기상청 오류 코드 ' + code);
      }
      var body = resp.body || {};
      var items = body.items && body.items.item ? body.items.item : [];
      if (!items.length) throw new Error('기상청 예보 항목이 비어 있습니다');

      var slots = {};
      var order = [];
      var i;
      for (i = 0; i < items.length; i++) {
        var it = items[i];
        if (!it || !it.fcstDate || !it.fcstTime) continue;
        var key = it.fcstDate + it.fcstTime;
        if (!slots[key]) {
          slots[key] = {};
          order.push(key);
        }
        slots[key][it.category] = it.fcstValue;
      }
      order.sort();
      if (!order.length) throw new Error('기상청 예보 시각을 찾지 못했습니다');

      var now = new Date();
      var nowKey = ymd(now) + pad2(now.getHours()) + '00';
      var startIdx = 0;
      for (i = 0; i < order.length; i++) {
        if (order[i] >= nowKey) { startIdx = i; break; }
        startIdx = i;
      }

      var hourly = [];
      for (i = startIdx; i < order.length && hourly.length < 12; i++) {
        var slot = slots[order[i]];
        if (slot.TMP === undefined) continue;
        var info = kmaInfo(slot.PTY, slot.SKY);
        hourly.push({
          time: order[i].slice(0, 4) + '-' + order[i].slice(4, 6) + '-' + order[i].slice(6, 8) + 'T' + order[i].slice(8, 10) + ':' + order[i].slice(10, 12),
          label: order[i].slice(8, 10) + ':' + order[i].slice(10, 12),
          icon: info.icon,
          desc: info.label,
          temp: round1(slot.TMP),
          pop: round1(slot.POP)
        });
      }

      var byDate = {};
      var dateOrder = [];
      Object.keys(slots).forEach(function (k) {
        var dkey = k.slice(0, 8);
        if (!byDate[dkey]) {
          byDate[dkey] = { temps: [], pops: [], pty: 0, sky: null, tmx: null, tmn: null };
          dateOrder.push(dkey);
        }
        var s = slots[k];
        if (s.TMP !== undefined) byDate[dkey].temps.push(Number(s.TMP));
        if (s.POP !== undefined) byDate[dkey].pops.push(Number(s.POP));
        if (s.PTY !== undefined && Number(s.PTY) > 0) byDate[dkey].pty = Number(s.PTY);
        if (s.SKY !== undefined && byDate[dkey].sky === null) byDate[dkey].sky = Number(s.SKY);
        if (s.TMX !== undefined) byDate[dkey].tmx = Number(s.TMX);
        if (s.TMN !== undefined) byDate[dkey].tmn = Number(s.TMN);
      });
      dateOrder.sort();

      var daily = [];
      for (i = 0; i < dateOrder.length && daily.length < 7; i++) {
        var dk = dateOrder[i];
        var entry = byDate[dk];
        var iso = dk.slice(0, 4) + '-' + dk.slice(4, 6) + '-' + dk.slice(6, 8);
        var mn = entry.temps.length ? Math.min.apply(null, entry.temps) : null;
        var mx = entry.temps.length ? Math.max.apply(null, entry.temps) : null;
        if (entry.tmn !== null) mn = entry.tmn;
        if (entry.tmx !== null) mx = entry.tmx;
        var dinfo = kmaInfo(entry.pty, entry.sky);
        daily.push({
          date: iso,
          label: dayLabel(iso, i),
          icon: dinfo.icon,
          desc: dinfo.label,
          min: mn === null ? null : Math.round(mn * 10) / 10,
          max: mx === null ? null : Math.round(mx * 10) / 10,
          pop: entry.pops.length ? Math.max.apply(null, entry.pops) : null,
          gap: mn !== null && mx !== null ? Math.round((mx - mn) * 10) / 10 : null
        });
      }

      var nowSlot = slots[order[startIdx]] || {};
      var first = hourly.length ? hourly[0] : null;
      return {
        source: '기상청 단기예보',
        updatedAt: Date.now(),
        base: base.date + ' ' + base.time,
        grid: grid,
        current: {
          time: first ? first.time : '',
          temp: round1(nowSlot.TMP),
          feels: null,
          humidity: round1(nowSlot.REH),
          wind: round1(nowSlot.WSD),
          precipitation: null,
          pop: first ? first.pop : null,
          icon: first ? first.icon : '🌡️',
          desc: first ? first.desc : '정보 없음'
        },
        hourly: hourly,
        daily: daily
      };
    });
  }

  /* ------------------------------------------------------------
     10. 대기질: 에어코리아 (data.go.kr)
     ------------------------------------------------------------ */
  function fetchAirKorea(serviceKey) {
    /* 일광읍에는 자체 측정소가 없어 부산 기장군 최근접 측정소 순으로 시도한다
       (기장읍 → 정관 용수리 → 해운대 좌동) */
    var stations = ['기장읍', '용수리', '좌동'];
    var idx = 0;
    var lastError = null;

    function tryNext() {
      if (idx >= stations.length) {
        return Promise.reject(lastError || new Error('측정소 자료를 받지 못했습니다'));
      }
      var station = stations[idx];
      idx = idx + 1;
      var url = 'https://apis.data.go.kr/B552584/ArpltnInforInqireSvc/getMsrstnAcctoRltmMesureDnsty' +
        '?returnType=json&numOfRows=24&pageNo=1&dataTerm=DAILY&ver=1.3&stationName=' + encodeURIComponent(station);
      return fetchJSON(withServiceKey(url, serviceKey), null, 15000).then(function (data) {
        var resp = data ? data.response : null;
        if (!resp) throw new Error('에어코리아 응답 형식 오류');
        var header = resp.header || {};
        if (header.resultCode && String(header.resultCode) !== '00') {
          throw new Error(header.resultMsg ? String(header.resultMsg) : '에어코리아 오류 코드 ' + header.resultCode);
        }
        var body = resp.body || {};
        var items = body.items;
        if (items && !Array.isArray(items) && items.item) items = items.item;
        if (items && !Array.isArray(items)) items = [items];
        if (!items || !items.length) throw new Error(station + ' 측정소 자료 없음');
        return buildAirKorea(items, station);
      }).catch(function (err) {
        lastError = err;
        return tryNext();
      });
    }

    return tryNext();
  }

  function buildAirKorea(items, station) {
    function num(v) {
      if (v === null || v === undefined) return null;
      var s = String(v).trim();
      if (!s || s === '-' || s.indexOf('통신') !== -1) return null;
      var n = Number(s);
      return isNaN(n) ? null : n;
    }
    function gradeOf(v) {
      var n = num(v);
      if (n === 1) return '좋음';
      if (n === 2) return '보통';
      if (n === 3) return '나쁨';
      if (n === 4) return '매우나쁨';
      return null;
    }

    var latest = items[0] || {};
    var pm25 = num(latest.pm25Value);
    var pm10 = num(latest.pm10Value);
    var trend = [];
    var slice = items.slice(0, 6).slice().reverse();
    for (var i = 0; i < slice.length; i++) {
      var t = slice[i] || {};
      var label = '';
      if (t.dataTime) {
        var parts = String(t.dataTime).split(' ');
        if (parts.length > 1) label = parts[1].slice(0, 5);
      }
      trend.push({ label: label, pm25: num(t.pm25Value), pm10: num(t.pm10Value) });
    }
    return {
      source: '에어코리아',
      station: latest.stationName || station,
      time: latest.dataTime || '',
      pm25: pm25,
      pm10: pm10,
      aqi: num(latest.khaiValue),
      grade25: gradeOf(latest.pm25Grade) || pm25Grade(pm25),
      grade10: gradeOf(latest.pm10Grade) || pm10Grade(pm10),
      trend: trend
    };
  }

  /* ------------------------------------------------------------
     11. 날씨 로드 & 렌더
     ------------------------------------------------------------ */
  function readWeatherCache() {
    var cached = readJSON(KEY_WEATHER, null);
    if (!cached || !cached.ts || !cached.weather) return null;
    if (Date.now() - cached.ts > WEATHER_TTL) return null;
    return cached;
  }

  function applyWeather(weather, air, note) {
    state.weather = weather || null;
    state.air = air || null;
    state.weatherNote = note || '';
    state.weatherAt = weather && weather.updatedAt ? weather.updatedAt : Date.now();
    state.weatherSourceLabel = weather ? weather.source : '–';
    state.airSourceLabel = air ? air.source + (air.station ? ' · ' + air.station : '') : '–';
    renderWeather();
    renderAlerts();
    renderTodayBrief();
    updateHeaderSub();
  }

  function loadWeather(force) {
    var cached = force ? null : readWeatherCache();
    if (cached) {
      applyWeather(cached.weather, cached.air, cached.note);
    }
    var s = settings();
    var note = '';

    var kmaPromise = s.dataKey
      ? fetchKmaWeather(s.dataKey).catch(function (err) {
        note = '기상청 단기예보를 쓰지 못해 Open-Meteo로 표시합니다 (' + err.message + ')';
        return null;
      })
      : Promise.resolve(null);

    var airKoreaPromise = s.dataKey
      ? fetchAirKorea(s.dataKey).catch(function (err) {
        if (!note) note = '에어코리아를 쓰지 못해 Open-Meteo로 표시합니다 (' + err.message + ')';
        return null;
      })
      : Promise.resolve(null);

    return Promise.all([kmaPromise, airKoreaPromise]).then(function (results) {
      var kma = results[0];
      var airKorea = results[1];
      var openMeteo = kma ? Promise.resolve(null) : fetchOpenMeteoWeather().catch(function (err) {
        return err;
      });
      var openAir = airKorea ? Promise.resolve(null) : fetchOpenMeteoAir().catch(function (err) {
        return err;
      });
      return Promise.all([openMeteo, openAir]).then(function (fallbacks) {
        var weather = kma;
        var air = airKorea;
        if (!weather) {
          if (fallbacks[0] instanceof Error) {
            throw fallbacks[0];
          }
          weather = fallbacks[0];
        }
        if (!air) {
          air = fallbacks[1] instanceof Error ? null : fallbacks[1];
        }
        applyWeather(weather, air, note);
        writeJSON(KEY_WEATHER, { ts: Date.now(), weather: weather, air: air, note: note });
        return { weather: weather, air: air };
      });
    }).catch(function (err) {
      state.weatherNote = '날씨를 불러오지 못했습니다 (' + err.message + ')';
      renderWeather();
      updateHeaderSub();
      throw err;
    });
  }

  function renderWeather() {
    var w = state.weather;
    var air = state.air;

    if (!w) {
      setText('heroTemp', '–');
      setText('heroDesc', '날씨 정보를 불러오지 못했습니다');
      setText('heroFeels', '–');
      setText('heroHumid', '–');
      setText('heroWind', '–');
      setText('heroPop', '–');
      setText('heroUpdated', '–');
      setText('heroSource', '–');
      setText('hourlySource', '–');
      var noteFail = byId('weatherNote');
      if (noteFail && state.weatherNote) {
        noteFail.textContent = state.weatherNote;
        noteFail.removeAttribute('hidden');
      }
      return;
    }

    var cur = w.current || {};
    setText('heroTemp', cur.temp === null || cur.temp === undefined ? '–' : Math.round(cur.temp));
    setText('heroDesc', cur.desc || '–');
    var iconNode = byId('heroIcon');
    if (iconNode) iconNode.textContent = cur.icon || '🌡️';
    setText('heroFeels', cur.feels === null || cur.feels === undefined ? '–' : Math.round(cur.feels) + '°');
    setText('heroHumid', cur.humidity === null || cur.humidity === undefined ? '–' : Math.round(cur.humidity) + '%');
    setText('heroWind', cur.wind === null || cur.wind === undefined ? '–' : (Math.round(cur.wind * 10) / 10) + '㎧');
    setText('heroPop', cur.pop === null || cur.pop === undefined ? '–' : Math.round(cur.pop) + '%');
    setText('heroSource', w.source || '–');
    setText('heroUpdated', relTime(state.weatherAt) + ' 업데이트');
    setText('hourlySource', w.source === '기상청 단기예보' ? '기상청' : 'Open-Meteo');

    var noteNode = byId('weatherNote');
    if (noteNode) {
      if (state.weatherNote) {
        noteNode.textContent = state.weatherNote;
        noteNode.removeAttribute('hidden');
      } else {
        noteNode.textContent = '';
        noteNode.setAttribute('hidden', '');
      }
    }

    /* 12시간 예보 */
    var hourlyBox = byId('hourlyList');
    clear(hourlyBox);
    var hourly = w.hourly || [];
    if (!hourly.length) {
      hourlyBox.appendChild(el('p', 'status', '시간별 예보가 없습니다.'));
    } else {
      hourly.forEach(function (h, i) {
        var cell = el('div', 'hour-cell' + (i === 0 ? ' now' : ''));
        cell.appendChild(el('p', 'hour-time', i === 0 ? '지금' : h.label));
        cell.appendChild(el('p', 'hour-icon', h.icon));
        cell.appendChild(el('p', 'hour-temp', h.temp === null ? '–' : Math.round(h.temp) + '°'));
        var popText = (h.pop === null || h.pop === undefined) ? '–' : Math.round(h.pop) + '%';
        cell.appendChild(el('p', 'hour-pop' + (h.pop ? '' : ' is-zero'), popText));
        if (h.desc) cell.setAttribute('title', h.desc);
        hourlyBox.appendChild(cell);
      });
    }

    /* 7일 예보 */
    var dailyBox = byId('dailyList');
    clear(dailyBox);
    var daily = w.daily || [];
    if (!daily.length) {
      dailyBox.appendChild(el('li', 'status', '주간 예보가 없습니다.'));
    } else {
      var allMin = null;
      var allMax = null;
      daily.forEach(function (d) {
        if (d.min !== null && (allMin === null || d.min < allMin)) allMin = d.min;
        if (d.max !== null && (allMax === null || d.max > allMax)) allMax = d.max;
      });
      daily.forEach(function (d, i) {
        var row = el('li', 'day-row');
        var name = el('p', 'day-name', d.label);
        name.appendChild(el('span', 'day-sub', shortDate(d.date)));
        row.appendChild(name);
        row.appendChild(el('span', 'day-icon', d.icon));

        var range = el('div', 'day-range');
        var track = el('div', 'range-track');
        var fill = el('div', 'range-fill');
        var span = allMax !== null && allMin !== null ? allMax - allMin : 0;
        if (span > 0 && d.min !== null && d.max !== null) {
          fill.style.left = Math.round(((d.min - allMin) / span) * 100) + '%';
          fill.style.right = Math.round(((allMax - d.max) / span) * 100) + '%';
        } else {
          fill.style.left = '0%';
          fill.style.right = '0%';
        }
        track.appendChild(fill);
        range.appendChild(track);
        row.appendChild(range);

        var temps = el('div', 'day-temps-wrap');
        var tempLine = el('span', 'day-temps');
        tempLine.appendChild(el('span', 'min', (d.min === null ? '–' : Math.round(d.min) + '°') + ' / '));
        tempLine.appendChild(document.createTextNode(d.max === null ? '–' : Math.round(d.max) + '°'));
        temps.appendChild(tempLine);

        if (d.gap !== null && d.gap >= settings().thGap) {
          temps.appendChild(el('span', 'day-note', '일교차 ' + (Math.round(d.gap * 10) / 10) + '°'));
        } else if (d.pop) {
          temps.appendChild(el('span', 'day-note', '☔' + Math.round(d.pop) + '%'));
        }
        row.appendChild(temps);
        dailyBox.appendChild(row);
      });
    }

    setText('dailyNote', '일교차 기준 ' + settings().thGap + '℃');

    /* 미세먼지 */
    if (!air) {
      setText('dustPm25', '–');
      setText('dustPm10', '–');
      setText('dustGrade25', '정보 없음');
      setText('dustGrade10', '정보 없음');
      setText('dustSource', '–');
      setText('dustTip', '대기질 정보를 불러오지 못했습니다.');
      var barsEmpty = byId('dustTrend');
      clear(barsEmpty);
      return;
    }

    setText('dustPm25', air.pm25 === null || air.pm25 === undefined ? '–' : Math.round(air.pm25));
    setText('dustPm10', air.pm10 === null || air.pm10 === undefined ? '–' : Math.round(air.pm10));
    setText('dustSource', air.source === '에어코리아' ? '에어코리아' : 'Open-Meteo');
    setText('dustTrendNote', air.station ? air.station + ' 기준' : '');

    var g25 = byId('dustGrade25');
    g25.textContent = air.grade25 || '정보 없음';
    g25.className = 'grade ' + gradeClass(air.grade25);

    var g10 = byId('dustGrade10');
    g10.textContent = air.grade10 || '정보 없음';
    g10.className = 'grade ' + gradeClass(air.grade10);

    var barsBox = byId('dustTrend');
    clear(barsBox);
    var trend = air.trend || [];
    if (!trend.length) {
      barsBox.appendChild(el('p', 'status', '추세 자료가 없습니다.'));
    } else {
      var maxVal = 1;
      trend.forEach(function (t) {
        if (t.pm25 !== null && t.pm25 > maxVal) maxVal = t.pm25;
      });
      trend.forEach(function (t) {
        var col = el('div', 'bar-col');
        var bar = el('div', 'bar ' + gradeClass(pm25Grade(t.pm25)));
        var h = t.pm25 === null ? 3 : Math.max(6, Math.round((t.pm25 / maxVal) * 46));
        bar.style.height = h + 'px';
        bar.setAttribute('title', (t.label || '') + ' PM2.5 ' + (t.pm25 === null ? '–' : t.pm25) + '㎍/㎥');
        col.appendChild(bar);
        col.appendChild(el('span', 'bar-label', t.label || ''));
        barsBox.appendChild(col);
      });
    }

    setText('dustTip', dustTip(air));
  }

  function dustTip(air) {
    var rank = Math.max(gradeRank(air.grade25), gradeRank(air.grade10));
    var parts = [];
    if (rank >= 4) {
      parts.push('오늘은 실외 활동을 피하고 창문을 닫으세요.');
      parts.push('외출 시 KF94 마스크를 쓰는 것이 좋습니다.');
    } else if (rank === 3) {
      parts.push('민감군은 외출을 줄이고 마스크를 챙기세요.');
      parts.push('실내 환기는 오후 늦게 짧게 하는 편이 낫습니다.');
    } else if (rank === 2) {
      parts.push('무난한 편이지만 환기와 손 씻기는 챙기세요.');
    } else if (rank === 1) {
      parts.push('공기가 깨끗합니다. 환기하기 좋은 날입니다.');
    } else {
      parts.push('대기질 정보를 확인할 수 없습니다.');
    }
    return parts.join(' ');
  }

  function renderTodayBrief() {
    var w = state.weather;
    var air = state.air;
    var s = settings();
    if (!w || !w.daily || !w.daily.length) {
      setText('todayBrief', '');
      return;
    }
    var today = w.daily[0];
    var bits = [];
    if (today.max !== null && today.min !== null) {
      bits.push('최저 ' + Math.round(today.min) + '° / 최고 ' + Math.round(today.max) + '°');
    }
    if (today.gap !== null && today.gap >= s.thGap) {
      bits.push('일교차 ' + Math.round(today.gap * 10) / 10 + '°');
    }
    if (today.pop !== null && today.pop >= s.thPop) {
      bits.push('강수확률 ' + Math.round(today.pop) + '%');
    }
    if (air && air.grade25) {
      bits.push('초미세먼지 ' + air.grade25);
    }
    var brief = bits.join(' · ');
    if (today.pop !== null && today.pop >= s.thPop) brief += ' — 우산을 챙기세요';
    else if (today.gap !== null && today.gap >= s.thGap) brief += ' — 아침저녁 여벌 옷';
    else if (air && gradeRank(air.grade25) >= 3) brief += ' — 마스크 챙기세요';
    setText('todayBrief', brief);
  }

  function updateHeaderSub() {
    var s = settings();
    var temps = [];
    if (state.weather && state.weather.current && state.weather.current.temp !== null) {
      temps.push(Math.round(state.weather.current.temp) + '°');
    }
    if (state.air && state.air.grade25) temps.push('초미세먼지 ' + state.air.grade25);
    var text = s.nickname ? s.nickname + '님, ' : '';
    text += temps.length ? temps.join(' · ') : '일광 생활 정보';
    if (state.weatherAt) text += ' · ' + relTime(state.weatherAt);
    setText('headerSub', text);
  }

  /* ------------------------------------------------------------
     12. 뉴스
     ------------------------------------------------------------ */
  function stripSource(title) {
    var t = String(title || '').trim();
    var m = t.match(/^(.*)\s-\s([^-\s][^-]{1,22})$/);
    if (m) return { title: m[1].trim(), source: m[2].trim() };
    return { title: t, source: '' };
  }

  function parsePubDate(value) {
    if (!value) return 0;
    var s = String(value).trim();
    var d = new Date(s);
    if (!isNaN(d.getTime())) return d.getTime();
    var m = s.match(/^(\d{4})-(\d{2})-(\d{2})[ T](\d{2}):(\d{2})/);
    if (m) return new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]), Number(m[4]), Number(m[5])).getTime();
    return 0;
  }

  function parseRssXml(xmlText) {
    var items = [];
    try {
      var doc = new DOMParser().parseFromString(xmlText, 'text/xml');
      var nodes = doc.getElementsByTagName('item');
      var i;
      for (i = 0; i < nodes.length && items.length < 20; i++) {
        var node = nodes[i];
        var titleNode = node.getElementsByTagName('title')[0];
        var linkNode = node.getElementsByTagName('link')[0];
        var dateNode = node.getElementsByTagName('pubDate')[0];
        var srcNode = node.getElementsByTagName('source')[0];
        var parsed = stripSource(titleNode ? titleNode.textContent : '');
        if (!parsed.title) continue;
        items.push({
          title: parsed.title,
          source: srcNode ? srcNode.textContent : parsed.source,
          link: linkNode ? linkNode.textContent : '',
          date: parsePubDate(dateNode ? dateNode.textContent : '')
        });
      }
    } catch (e) {
      return [];
    }
    return items;
  }

  function normalizeRss2json(items) {
    var out = [];
    for (var i = 0; i < items.length && out.length < 20; i++) {
      var it = items[i] || {};
      var parsed = stripSource(it.title);
      if (!parsed.title) continue;
      out.push({
        title: parsed.title,
        source: it.author ? String(it.author) : parsed.source,
        link: it.link || '',
        date: parsePubDate(it.pubDate)
      });
    }
    return out;
  }

  function newsCatById(id) {
    for (var i = 0; i < NEWS_CATS.length; i++) {
      if (NEWS_CATS[i].id === id) return NEWS_CATS[i];
    }
    return NEWS_CATS[0];
  }

  function fetchGoogleNews(catId) {
    var cat = newsCatById(catId);
    var encoded = encodeURIComponent(cat.url);
    var viaRss2json = 'https://api.rss2json.com/v1/api.json?rss_url=' + encoded + '&count=20';

    return fetchJSON(viaRss2json, null, 15000).then(function (data) {
      if (data && data.status === 'ok' && data.items && data.items.length) {
        var items = normalizeRss2json(data.items);
        if (items.length) return { items: items, via: 'rss2json' };
      }
      throw new Error(data && data.message ? String(data.message) : 'rss2json 결과 없음');
    }).catch(function () {
      var proxies = [
        'https://api.allorigins.win/raw?url=' + encoded,
        'https://api.codetabs.com/v1/proxy?quest=' + encoded,
        'https://corsproxy.io/?url=' + encoded
      ];
      var idx = 0;
      var lastError = null;
      function tryProxy() {
        if (idx >= proxies.length) {
          return Promise.reject(lastError || new Error('뉴스를 불러오지 못했습니다'));
        }
        var url = proxies[idx];
        idx = idx + 1;
        return fetchText(url, 15000).then(function (xml) {
          var items = parseRssXml(xml);
          if (!items.length) throw new Error('RSS 항목을 찾지 못했습니다');
          return { items: items, via: 'proxy' };
        }).catch(function (err) {
          lastError = err;
          return tryProxy();
        });
      }
      return tryProxy();
    });
  }

  function loadNews(catId, force) {
    var id = catId || state.newsCat;
    var cached = state.news[id];
    if (!force && cached && cached.ts && Date.now() - cached.ts < NEWS_TTL && cached.items && cached.items.length) {
      renderNews();
      renderHomeNews();
      renderAlerts();
      return Promise.resolve(cached);
    }
    var stored = force ? null : readJSON(KEY_NEWS + id, null);
    if (stored && stored.items && stored.items.length && Date.now() - (stored.ts || 0) < NEWS_TTL) {
      state.news[id] = stored;
      renderNews();
      renderHomeNews();
      renderAlerts();
    }

    state.newsError = '';
    if (state.tab === 'news') setStatus('newsStatus', '뉴스를 불러오는 중…');
    setStatus('homeNewsStatus', '뉴스를 불러오는 중…');

    return fetchGoogleNews(id).then(function (result) {
      var entry = { ts: Date.now(), items: result.items, via: result.via, error: '' };
      state.news[id] = entry;
      writeJSON(KEY_NEWS + id, entry);
      renderNews();
      renderHomeNews();
      renderAlerts();
      return entry;
    }).catch(function (err) {
      state.newsError = err.message;
      var fallback = state.news[id] || stored;
      if (fallback && fallback.items && fallback.items.length) {
        state.news[id] = fallback;
        state.news[id].error = err.message;
      }
      renderNews();
      renderHomeNews();
      return null;
    });
  }

  function renderNewsCats() {
    var box = byId('newsCats');
    if (!box) return;
    clear(box);
    NEWS_CATS.forEach(function (cat) {
      var btn = el('button', 'chip-btn', cat.label);
      btn.type = 'button';
      btn.setAttribute('role', 'tab');
      btn.setAttribute('data-cat', cat.id);
      btn.setAttribute('aria-selected', cat.id === state.newsCat ? 'true' : 'false');
      btn.addEventListener('click', function () {
        selectNewsCat(cat.id);
      });
      box.appendChild(btn);
    });
  }

  function selectNewsCat(id) {
    state.newsCat = id;
    saveSettings({ newsCat: id });
    var buttons = byId('newsCats').getElementsByTagName('button');
    for (var i = 0; i < buttons.length; i++) {
      buttons[i].setAttribute('aria-selected', buttons[i].getAttribute('data-cat') === id ? 'true' : 'false');
    }
    renderNews();
    loadNews(id, false);
  }

  function newsItemNode(item, index) {
    var li = el('li', 'news-item');
    var a = el('a', 'news-link');
    a.href = item.link || '#';
    a.target = '_blank';
    a.rel = 'noopener noreferrer';
    a.appendChild(el('span', 'news-rank', String(index + 1)));
    var body = el('div', 'news-body');
    body.appendChild(el('p', 'news-title', item.title));
    var meta = el('p', 'news-meta');
    if (item.source) meta.appendChild(el('span', 'news-src', item.source));
    if (item.date) meta.appendChild(el('span', '', relTime(item.date)));
    body.appendChild(meta);
    a.appendChild(body);
    li.appendChild(a);
    return li;
  }

  function renderNews() {
    var list = byId('newsList');
    var statusId = 'newsStatus';
    if (!list) return;
    var entry = state.news[state.newsCat];
    clear(list);

    if (!entry || !entry.items || !entry.items.length) {
      setStatus(statusId, state.newsError ? '뉴스를 불러오지 못했습니다: ' + state.newsError : '표시할 뉴스가 없습니다.');
      return;
    }
    entry.items.forEach(function (item, i) {
      list.appendChild(newsItemNode(item, i));
    });
    var note = entry.via === 'proxy' ? 'CORS 프록시로 받았습니다' : 'rss2json';
    var text = entry.items.length + '건 · ' + note + ' · ' + relTime(entry.ts);
    if (entry.error) text += ' (일부 실패: ' + entry.error + ')';
    setStatus(statusId, text);
  }

  function renderHomeNews() {
    var list = byId('homeNewsList');
    if (!list) return;
    clear(list);
    var entry = state.news.main || state.news[state.newsCat];
    if (!entry || !entry.items || !entry.items.length) {
      setStatus('homeNewsStatus', state.newsError ? '뉴스를 불러오지 못했습니다 (' + state.newsError + ')' : '뉴스를 불러오는 중…');
      return;
    }
    entry.items.slice(0, 4).forEach(function (item, i) {
      list.appendChild(newsItemNode(item, i));
    });
    setStatus('homeNewsStatus', relTime(entry.ts) + ' 기준');
  }

  /* ------------------------------------------------------------
     13. 지원사업
     ------------------------------------------------------------ */
  function mapProgram(raw) {
    function s(v) {
      return v === null || v === undefined ? '' : String(v).trim();
    }
    return {
      id: s(raw['서비스ID']),
      name: s(raw['서비스명']),
      field: s(raw['서비스분야']),
      org: s(raw['소관기관명']),
      orgType: s(raw['소관기관유형']),
      summary: s(raw['서비스목적요약']),
      target: s(raw['지원대상']),
      content: s(raw['지원내용']),
      how: s(raw['신청방법']),
      deadline: s(raw['신청기한']),
      url: s(raw['상세조회URL']),
      phone: s(raw['전화문의']),
      userType: s(raw['사용자구분']),
      type: s(raw['지원유형']),
      updated: s(raw['수정일시']),
      sample: false
    };
  }

  function fetchPrograms(serviceKey, page, perPage, query, field) {
    var params = ['page=' + page, 'perPage=' + perPage, 'returnType=JSON'];
    if (query) {
      params.push('cond[' + encodeURIComponent('서비스명::LIKE') + ']=' + encodeURIComponent(query));
    }
    if (field && field !== '전체') {
      params.push('cond[' + encodeURIComponent('서비스분야::LIKE') + ']=' + encodeURIComponent(field));
    }
    var url = 'https://api.odcloud.kr/api/gov24/v3/serviceList?' + params.join('&');

    return fetchJSON(withServiceKey(url, serviceKey), null, 20000).then(function (data) {
      if (!data || !Array.isArray(data.data)) {
        throw new Error(data && data.msg ? String(data.msg) : '지원사업 응답 형식이 예상과 다릅니다');
      }
      return {
        items: data.data.map(mapProgram).filter(function (p) {
          return p.name;
        }),
        totalCount: data.totalCount === undefined ? data.matchCount || data.data.length : data.totalCount
      };
    });
  }

  function keywordsMatch(program, keywords) {
    if (!keywords.length) return [];
    var hay = [program.name, program.summary, program.target, program.content, program.field, program.org].join(' ');
    var hits = [];
    keywords.forEach(function (k) {
      if (k && hay.indexOf(k) !== -1) hits.push(k);
    });
    return hits;
  }

  function visiblePrograms() {
    var st = state.support;
    var s = settings();
    var out = [];
    for (var i = 0; i < st.items.length; i++) {
      var p = st.items[i];
      if (st.interestOnly && !p.sample) {
        if (!keywordsMatch(p, s.keywords).length) continue;
      }
      if (st.field && st.field !== '전체' && p.field && p.field.indexOf(st.field) === -1) continue;
      if (st.query) {
        var hay = [p.name, p.summary, p.target, p.content].join(' ');
        if (hay.indexOf(st.query) === -1) continue;
      }
      out.push(p);
    }
    return out;
  }

  function loadSupport(options) {
    var opts = options || {};
    var st = state.support;
    if (st.loading) return Promise.resolve(null);
    var s = settings();

    if (!s.dataKey) {
      st.sample = true;
      st.loaded = true;
      st.items = SAMPLE_PROGRAMS.slice();
      st.totalCount = SAMPLE_PROGRAMS.length;
      renderSupport();
      return Promise.resolve(null);
    }

    st.sample = false;
    st.loading = true;
    var nextPage = opts.next ? st.page + 1 : 1;
    if (!opts.next) {
      st.items = [];
      st.page = 0;
    }
    setStatus('supportStatus', '지원사업을 불러오는 중…');
    if (byId('supportMore')) byId('supportMore').disabled = true;

    return fetchPrograms(s.dataKey, nextPage, 100, st.query, st.field).then(function (res) {
      st.page = nextPage;
      st.totalCount = res.totalCount || 0;
      st.items = nextPage === 1 ? res.items : st.items.concat(res.items);
      st.error = '';
      st.loaded = true;
      st.fields = collectFields(st.items);
      st.loading = false;
      renderSupport();
      return ensureInterestMatches();
    }).catch(function (err) {
      st.error = err.message;
      st.loaded = true;
      st.loading = false;
      renderSupport();
      return null;
    });
  }

  function ensureInterestMatches() {
    var st = state.support;
    if (!st.interestOnly) return Promise.resolve(null);
    var visible = visiblePrograms();
    if (visible.length > 0) return Promise.resolve(null);
    if (st.page * 100 >= st.totalCount) return Promise.resolve(null);
    if (st.moreTries >= 2) return Promise.resolve(null);
    st.moreTries = st.moreTries + 1;
    return loadSupport({ next: true }).then(function () {
      return ensureInterestMatches();
    });
  }

  function collectFields(items) {
    var seen = {};
    var out = [];
    SUPPORT_FIELDS.forEach(function (f) {
      seen[f] = true;
      out.push(f);
    });
    items.forEach(function (p) {
      if (p.field && !seen[p.field]) {
        seen[p.field] = true;
        out.push(p.field);
      }
    });
    return out;
  }

  function renderFieldOptions() {
    var select = byId('supportField');
    if (!select) return;
    var st = state.support;
    var fields = st.fields && st.fields.length ? st.fields : SUPPORT_FIELDS;
    var current = st.field;
    clear(select);
    var allOpt = el('option', '', '전체');
    allOpt.value = '전체';
    select.appendChild(allOpt);
    fields.forEach(function (f) {
      var opt = el('option', '', f.replace('·', '·'));
      opt.value = f;
      if (f === current) opt.selected = true;
      select.appendChild(opt);
    });
    if (current === '전체') allOpt.selected = true;
  }

  function programNode(program, keywords) {
    var li = el('li', 'program');
    var top = el('div', 'program-top');
    var name = el('p', 'program-name');
    if (program.url) {
      var a = el('a', '', program.name);
      a.href = program.url;
      a.target = '_blank';
      a.rel = 'noopener noreferrer';
      name.appendChild(a);
    } else {
      name.textContent = program.name;
    }
    top.appendChild(name);
    li.appendChild(top);

    var tags = el('div', 'program-tags');
    if (program.sample) tags.appendChild(el('span', 'tag sample', '예시'));
    if (program.field) tags.appendChild(el('span', 'tag', program.field));
    if (program.org) tags.appendChild(el('span', 'tag', program.org));
    if (program.userType) tags.appendChild(el('span', 'tag', program.userType));
    (keywords || []).forEach(function (k) {
      tags.appendChild(el('span', 'tag hit', k));
    });
    li.appendChild(tags);

    var desc = program.summary || program.target || program.content;
    if (desc) li.appendChild(el('p', 'program-desc', desc));

    var foot = el('div', 'program-foot');
    var deadlineText = program.deadline ? '신청 ' + program.deadline : '신청기한 정보 없음';
    foot.appendChild(el('span', 'deadline', deadlineText));
    if (program.sample) {
      foot.appendChild(el('span', '', '실제 데이터 아님'));
    } else if (program.phone) {
      foot.appendChild(el('span', '', program.phone));
    } else if (program.type) {
      foot.appendChild(el('span', '', program.type));
    }
    li.appendChild(foot);
    return li;
  }

  function renderSupport() {
    var st = state.support;
    var s = settings();
    var hasKey = !!s.dataKey;

    toggle(byId('supportNoKey'), !hasKey);
    toggle(byId('supportTool'), true);

    var kwBox = byId('supportKeywords');
    if (kwBox) {
      clear(kwBox);
      kwBox.appendChild(document.createTextNode('관심 키워드: '));
      s.keywords.forEach(function (k) {
        kwBox.appendChild(el('b', '', k + ' '));
      });
    }

    var toggleInput = byId('supportInterestToggle');
    if (toggleInput) toggleInput.checked = st.interestOnly;

    var queryInput = byId('supportQuery');
    if (queryInput && queryInput.value !== st.query) queryInput.value = st.query;

    renderFieldOptions();

    var list = byId('supportList');
    if (!list) return;
    clear(list);

    var items = visiblePrograms();

    if (!hasKey) {
      setStatus('supportStatus', '예시 카드 ' + SAMPLE_PROGRAMS.length + '건 · 실제 지원사업을 보려면 설정에서 공공데이터포털 키를 등록하세요.');
      SAMPLE_PROGRAMS.forEach(function (p) {
        list.appendChild(programNode(p, keywordsMatch(p, s.keywords)));
      });
      toggle(byId('supportMore'), false);
      return;
    }

    if (st.error) {
      setStatus('supportStatus', '지원사업을 불러오지 못했습니다: ' + st.error, 'error');
    } else if (st.loading) {
      setStatus('supportStatus', '불러오는 중…');
    } else {
      var total = st.totalCount || 0;
      var text = '확인한 ' + st.items.length + '건 중 ' + items.length + '건 표시';
      if (total) text += ' · 전체 ' + total + '건';
      if (st.interestOnly) text += ' · 관심 키워드 필터 켜짐';
      setStatus('supportStatus', text);
    }

    if (!items.length) {
      if (!st.loading && !st.error) {
        list.appendChild(el('li', 'status', '조건에 맞는 지원사업이 없습니다. 검색어를 바꾸거나 아래에서 더 불러와 보세요.'));
      }
    } else {
      items.forEach(function (p) {
        list.appendChild(programNode(p, keywordsMatch(p, s.keywords)));
      });
    }

    var moreBtn = byId('supportMore');
    if (moreBtn) {
      var hasMore = st.page * 100 < st.totalCount;
      toggle(moreBtn, hasMore);
      moreBtn.disabled = st.loading;
      moreBtn.textContent = '더 불러오기 (' + st.items.length + ' / ' + st.totalCount + ')';
    }
  }

  function renderHomeSupport() {
    var list = byId('homeSupportList');
    if (!list) return;
    clear(list);
    var s = settings();
    var st = state.support;
    if (!s.dataKey) {
      SAMPLE_PROGRAMS.slice(0, 2).forEach(function (p) {
        list.appendChild(programNode(p, keywordsMatch(p, s.keywords)));
      });
      setStatus('homeSupportStatus', '예시 카드 · 설정에서 공공데이터포털 키를 등록하면 실제 지원사업이 나옵니다.');
      return;
    }
    if (!st.loaded) {
      setStatus('homeSupportStatus', '지원사업을 불러오는 중…');
      return;
    }
    var items = visiblePrograms().slice(0, 2);
    if (!items.length) {
      setStatus('homeSupportStatus', st.error ? '불러오지 못했습니다 (' + st.error + ')' : '관심 키워드에 맞는 지원사업을 찾지 못했습니다.');
      return;
    }
    items.forEach(function (p) {
      list.appendChild(programNode(p, keywordsMatch(p, s.keywords)));
    });
    setStatus('homeSupportStatus', '관심 키워드 ' + s.keywords.join(', ') + ' 기준');
  }

  /* ------------------------------------------------------------
     14. 알림
     ------------------------------------------------------------ */
  function computeAlerts() {
    var s = settings();
    var out = [];
    var air = state.air;
    var w = state.weather;

    if (air && air.pm25 !== null && air.pm25 !== undefined && air.pm25 >= s.thPm25) {
      out.push({
        key: 'pm25-' + dateKey(),
        level: 'warn',
        icon: '😷',
        title: '초미세먼지 ' + (air.grade25 || '') + ' · ' + Math.round(air.pm25) + '㎍/㎥',
        detail: '기준 ' + s.thPm25 + '㎍/㎥을 넘었습니다. 외출 시 마스크를 챙기고 실외 활동을 줄이세요.'
      });
    }
    if (air && air.pm10 !== null && air.pm10 !== undefined && air.pm10 >= s.thPm10) {
      out.push({
        key: 'pm10-' + dateKey(),
        level: 'warn',
        icon: '🌫️',
        title: '미세먼지 ' + (air.grade10 || '') + ' · ' + Math.round(air.pm10) + '㎍/㎥',
        detail: '기준 ' + s.thPm10 + '㎍/㎥을 넘었습니다. 환기는 짧게, 외출 후에는 씻어 주세요.'
      });
    }
    if (w && w.daily && w.daily.length) {
      var today = w.daily[0];
      if (today.gap !== null && today.gap >= s.thGap) {
        out.push({
          key: 'gap-' + dateKey(),
          level: 'warn',
          icon: '🧥',
          title: '일교차 ' + Math.round(today.gap * 10) / 10 + '℃',
          detail: '기준 ' + s.thGap + '℃를 넘었습니다. 아침저녁 겉옷을 챙기세요.'
        });
      }
      if (today.pop !== null && today.pop >= s.thPop) {
        out.push({
          key: 'pop-' + dateKey(),
          level: 'warn',
          icon: '☔',
          title: '강수확률 ' + Math.round(today.pop) + '%',
          detail: '기준 ' + s.thPop + '%를 넘었습니다. 우산을 챙기세요.'
        });
      }
    }

    var mainNews = state.news.main || state.news[state.newsCat];
    if (mainNews && mainNews.items && mainNews.items.length) {
      var hitKeywords = {};
      var headline = '';
      mainNews.items.slice(0, 12).forEach(function (item) {
        var hits = keywordsMatch({ name: item.title, summary: '', target: '', content: '', field: '', org: '' }, s.keywords);
        if (hits.length) {
          hits.forEach(function (k) {
            hitKeywords[k] = true;
          });
          if (!headline) headline = item.title;
        }
      });
      var keys = Object.keys(hitKeywords);
      if (keys.length) {
        out.push({
          key: 'news-' + keys.join('-') + '-' + dateKey(),
          level: 'info',
          icon: '📰',
          title: '관심 키워드 뉴스 · ' + keys.join(', '),
          detail: headline
        });
      }
    }

    var st = state.support;
    if (st.loaded && !st.sample) {
      var matched = visiblePrograms();
      if (matched.length) {
        out.push({
          key: 'support-' + dateKey(),
          level: 'info',
          icon: '🎯',
          title: '관심 지원사업 ' + matched.length + '건',
          detail: matched[0].name + (matched.length > 1 ? ' 외 ' + (matched.length - 1) + '건' : '')
        });
      }
    }

    return out;
  }

  function renderAlerts() {
    var box = byId('alertBadge');
    if (!box) return;
    state.alerts = computeAlerts();
    clear(box);
    if (!state.alerts.length) {
      box.setAttribute('hidden', '');
      return;
    }
    box.removeAttribute('hidden');
    state.alerts.forEach(function (alert) {
      var node = el('div', 'alert ' + alert.level);
      node.appendChild(el('span', 'alert-icon', alert.icon || '•'));
      var body = el('div', 'alert-body');
      body.appendChild(el('p', 'alert-title', alert.title));
      body.appendChild(el('p', 'alert-detail', alert.detail));
      node.appendChild(body);
      box.appendChild(node);
    });

    if (typeof Notification !== 'undefined' && Notification.permission === 'default' && !state.notifyAsked) {
      var actions = el('div', 'alert-actions');
      var btn = el('button', '', '이 알림을 받아보기');
      btn.type = 'button';
      btn.addEventListener('click', function () {
        requestNotifyPermission();
      });
      actions.appendChild(btn);
      box.appendChild(actions);
    }
  }

  function requestNotifyPermission() {
    if (typeof Notification === 'undefined') {
      setStatus('notifyStatus', '이 브라우저는 알림을 지원하지 않습니다.', 'error');
      return Promise.resolve('unsupported');
    }
    state.notifyAsked = true;
    return Notification.requestPermission().then(function (permission) {
      updateNotifyState();
      if (permission === 'granted') {
        showNotifications(state.alerts, true);
        setStatus('notifyStatus', '알림이 허용되었습니다.', 'ok');
      } else if (permission === 'denied') {
        setStatus('notifyStatus', '알림이 차단되었습니다. 브라우저 사이트 설정에서 허용으로 바꿀 수 있습니다.', 'error');
      } else {
        setStatus('notifyStatus', '알림 권한이 아직 허용되지 않았습니다.');
      }
      return permission;
    });
  }

  function updateNotifyState() {
    var node = byId('notifyState');
    if (!node) return;
    if (typeof Notification === 'undefined') {
      node.textContent = '권한: 이 브라우저는 알림을 지원하지 않습니다';
      return;
    }
    var p = Notification.permission;
    var text = p === 'granted' ? '권한: 허용됨' : (p === 'denied' ? '권한: 차단됨' : '권한: 아직 허용하지 않음');
    node.textContent = text;
    node.className = 'status' + (p === 'granted' ? ' ok' : (p === 'denied' ? ' error' : ''));
  }

  function notifiedToday() {
    var store = readJSON(KEY_NOTIFIED, {});
    var day = dateKey();
    return store[day] && Array.isArray(store[day]) ? store[day] : [];
  }

  function markNotified(keys) {
    var store = readJSON(KEY_NOTIFIED, {});
    var day = dateKey();
    var list = store[day] && Array.isArray(store[day]) ? store[day] : [];
    keys.forEach(function (k) {
      if (list.indexOf(k) === -1) list.push(k);
    });
    store[day] = list;
    writeJSON(KEY_NOTIFIED, store);
  }

  function showNotifications(alerts, force) {
    if (!alerts || !alerts.length) return;
    if (typeof Notification === 'undefined' || Notification.permission !== 'granted') return;
    if (!navigator.serviceWorker) return;

    var sent = notifiedToday();
    var pending = alerts.filter(function (a) {
      return force || sent.indexOf(a.key) === -1;
    });
    if (!pending.length) return;

    navigator.serviceWorker.ready.then(function (reg) {
      pending.forEach(function (a) {
        try {
          reg.showNotification('일광 생활 비서', {
            body: a.title + ' — ' + a.detail,
            icon: './icons/icon-192.png',
            badge: './icons/icon-192.png',
            tag: a.key,
            renotify: false,
            data: { url: './#home' }
          });
        } catch (e) {
          /* showNotification 미지원 환경 무시 */
        }
      });
      markNotified(pending.map(function (a) {
        return a.key;
      }));
      setStatus('notifyStatus', pending.length + '건의 알림을 보냈습니다.', 'ok');
    }).catch(function (err) {
      setStatus('notifyStatus', '알림을 보내지 못했습니다: ' + err.message, 'error');
    });
  }

  /* ------------------------------------------------------------
     15. AI 비서
     ------------------------------------------------------------ */
  function contextSummary() {
    var s = settings();
    var lines = [];
    var now = new Date();
    lines.push('현재 시각: ' + now.getFullYear() + '-' + pad2(now.getMonth() + 1) + '-' + pad2(now.getDate()) +
      ' ' + pad2(now.getHours()) + ':' + pad2(now.getMinutes()) + ' (한국시간)');
    lines.push('위치: 부산광역시 기장군 일광읍 (위도 ' + LAT + ', 경도 ' + LON + ')');

    var w = state.weather;
    if (w && w.current) {
      var c = w.current;
      var bits = [];
      bits.push('현재 ' + (c.temp === null ? '?' : Math.round(c.temp)) + '℃ ' + (c.desc || ''));
      if (c.feels !== null && c.feels !== undefined) bits.push('체감 ' + Math.round(c.feels) + '℃');
      if (c.humidity !== null && c.humidity !== undefined) bits.push('습도 ' + Math.round(c.humidity) + '%');
      if (c.wind !== null && c.wind !== undefined) bits.push('풍속 ' + Math.round(c.wind * 10) / 10 + 'm/s');
      if (c.pop !== null && c.pop !== undefined) bits.push('강수확률 ' + Math.round(c.pop) + '%');
      lines.push('날씨(' + w.source + '): ' + bits.join(', '));
    }
    if (w && w.hourly && w.hourly.length) {
      var hs = w.hourly.slice(0, 6).map(function (h) {
        return h.label + ' ' + (h.temp === null ? '?' : Math.round(h.temp)) + '℃' + (h.pop ? '/' + Math.round(h.pop) + '%' : '');
      });
      lines.push('시간별: ' + hs.join(' · '));
    }
    if (w && w.daily && w.daily.length) {
      var ds = w.daily.slice(0, 4).map(function (d) {
        return d.label + ' ' + (d.min === null ? '?' : Math.round(d.min)) + '~' + (d.max === null ? '?' : Math.round(d.max)) + '℃' +
          (d.pop ? ' 강수 ' + Math.round(d.pop) + '%' : '');
      });
      lines.push('주간: ' + ds.join(' · '));
    }
    var air = state.air;
    if (air) {
      lines.push('대기질(' + air.source + (air.station ? '/' + air.station : '') + '): PM2.5 ' +
        (air.pm25 === null ? '?' : Math.round(air.pm25)) + '㎍/㎥ ' + (air.grade25 || '') +
        ', PM10 ' + (air.pm10 === null ? '?' : Math.round(air.pm10)) + '㎍/㎥ ' + (air.grade10 || ''));
    }
    var news = state.news.main || state.news[state.newsCat];
    if (news && news.items && news.items.length) {
      var heads = news.items.slice(0, 5).map(function (it, i) {
        return (i + 1) + ') ' + it.title + (it.source ? ' (' + it.source + ')' : '');
      });
      lines.push('주요 뉴스: ' + heads.join(' / '));
    }
    var st = state.support;
    var progs = visiblePrograms();
    if (progs.length) {
      var ps = progs.slice(0, 4).map(function (p) {
        return p.name + (p.org ? ' (' + p.org + ')' : '') + (p.deadline ? ' / 신청 ' + p.deadline : '');
      });
      lines.push('관심 지원사업(' + (st.sample ? '예시 데이터' : '실시간') + '): ' + ps.join(' / '));
    }
    if (state.alerts && state.alerts.length) {
      lines.push('현재 알림: ' + state.alerts.map(function (a) {
        return a.title;
      }).join(' / '));
    }
    if (state.weatherNote) lines.push('참고: ' + state.weatherNote);
    lines.push('사용자 호칭: ' + (s.nickname || '사용자'));
    return lines.join('\n');
  }

  function buildSystemPrompt() {
    return [
      '당신은 부산광역시 기장군 일광읍에 사는 사용자의 생활 비서입니다.',
      '날씨·미세먼지·뉴스·지원사업 화면에 표시된 아래 요약을 근거로 짧고 실행 가능한 답을 합니다.',
      '규칙:',
      '1) 한국어로 답합니다. 인사말은 짧게, 결론을 먼저 말합니다.',
      '2) 3~6문장 또는 짧은 목록으로 답하고, 숫자는 요약의 값을 그대로 씁니다.',
      '3) 요약에 없는 값은 추측하지 말고 "확인된 정보가 없다"고 말합니다.',
      '4) 의료·법률·금융은 단정하지 말고 확인처를 안내합니다.',
      '5) 지원사업은 신청 전 공식 사이트에서 자격·기한을 확인하라고 덧붙입니다.',
      '',
      '[현재 화면 요약]',
      contextSummary()
    ].join('\n');
  }

  function openAIError(status, message) {
    if (status === 401) return new Error('OpenAI 키가 올바르지 않거나 만료되었습니다. 설정에서 다시 확인해 주세요.');
    if (status === 403) return new Error('이 키로는 요청이 거부되었습니다(403). 프로젝트 권한을 확인해 주세요.');
    if (status === 429) return new Error('요청 한도 또는 결제 한도를 초과했습니다. 잠시 뒤 다시 시도하거나 사용량을 확인해 주세요.');
    if (status === 404) return new Error('선택한 모델을 사용할 수 없습니다. 설정에서 모델을 바꿔 주세요.');
    if (status >= 500) return new Error('OpenAI 서버 오류입니다. 잠시 뒤 다시 시도해 주세요.');
    return new Error(message || 'AI 요청에 실패했습니다');
  }

  function callOpenAI(userMessage) {
    var s = settings();
    var messages = [{ role: 'system', content: buildSystemPrompt() }];
    state.chat.slice(-10).forEach(function (m) {
      if (m.role === 'user' || m.role === 'assistant') {
        messages.push({ role: m.role, content: m.content });
      }
    });
    if (!messages.length || messages[messages.length - 1].content !== userMessage) {
      messages.push({ role: 'user', content: userMessage });
    }

    var body = {
      model: s.model,
      messages: messages,
      temperature: 0.4,
      max_tokens: 800
    };

    return fetchJSON('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: 'Bearer ' + s.openaiKey
      },
      body: JSON.stringify(body)
    }, 45000).then(function (data) {
      if (!data || !data.choices || !data.choices.length || !data.choices[0].message) {
        throw new Error('OpenAI 응답 형식이 예상과 다릅니다');
      }
      return String(data.choices[0].message.content || '').trim();
    }).catch(function (err) {
      if (err && err.status) throw openAIError(err.status, err.message);
      if (err && err.name === 'AbortError') throw new Error('응답이 45초 안에 오지 않았습니다. 다시 시도해 주세요.');
      throw err;
    });
  }

  function addChatBubble(role, text, pending) {
    var log = byId('chatLog');
    var node = el('div', 'msg ' + role + (pending ? ' pending typing' : ''), text || (pending ? '답변 작성 중' : ''));
    log.appendChild(node);
    log.scrollTop = log.scrollHeight;
    return node;
  }

  function renderChat() {
    var log = byId('chatLog');
    if (!log) return;
    clear(log);
    if (!state.chat.length) {
      var s = settings();
      addChatBubble('system', (s.nickname ? s.nickname + '님, ' : '') + '날씨·미세먼지·뉴스·지원사업을 요약해 둘게요. 궁금한 것을 바로 물어보세요.');
    } else {
      state.chat.forEach(function (m) {
        addChatBubble(m.role, m.content, false);
      });
    }
    var noKey = byId('chatNoKey');
    toggle(noKey, !settings().openaiKey);
  }

  function saveChat() {
    writeJSON(KEY_CHAT, state.chat.slice(-30));
  }

  function sendChat(text) {
    if (state.chatBusy) return;
    var msg = String(text || '').trim();
    if (!msg) return;
    var s = settings();
    if (!s.openaiKey) {
      setStatus('chatStatus', '설정에서 OpenAI API 키를 먼저 등록해 주세요.', 'error');
      return;
    }

    state.chat.push({ role: 'user', content: msg });
    saveChat();
    renderChat();
    setStatus('chatStatus', '답변을 작성하는 중…');
    var holder = addChatBubble('assistant', '', true);
    state.chatBusy = true;
    var sendBtn = byId('chatSend');
    if (sendBtn) sendBtn.disabled = true;

    callOpenAI(msg).then(function (answer) {
      state.chatBusy = false;
      if (sendBtn) sendBtn.disabled = false;
      if (!answer) answer = '답변을 받지 못했습니다. 다시 시도해 주세요.';
      state.chat.push({ role: 'assistant', content: answer });
      saveChat();
      renderChat();
      setStatus('chatStatus', '');
    }).catch(function (err) {
      state.chatBusy = false;
      if (sendBtn) sendBtn.disabled = false;
      if (holder && holder.parentNode) holder.parentNode.removeChild(holder);
      setStatus('chatStatus', err.message, 'error');
    });
  }

  function renderQuickButtons() {
    var box = byId('quickBtns');
    if (!box) return;
    clear(box);
    QUICK_QUESTIONS.forEach(function (q) {
      var btn = el('button', 'chip-btn small', q);
      btn.type = 'button';
      btn.addEventListener('click', function () {
        var input = byId('chatInput');
        if (input) input.value = '';
        sendChat(q);
      });
      box.appendChild(btn);
    });
  }

  /* ------------------------------------------------------------
     16. 설정 UI
     ------------------------------------------------------------ */
  function renderSettings() {
    var s = settings();
    setText('appVersion', APP_VERSION + ' · PWA');

    var dataState = byId('dataKeyState');
    if (dataState) {
      dataState.textContent = s.dataKey ? '등록됨' : '미등록';
      dataState.className = 'pill' + (s.dataKey ? ' ok' : '');
    }
    setText('dataKeyMasked', maskKey(s.dataKey));

    var openState = byId('openaiKeyState');
    if (openState) {
      openState.textContent = s.openaiKey ? '등록됨' : '미등록';
      openState.className = 'pill' + (s.openaiKey ? ' ok' : '');
    }
    setText('openaiKeyMasked', maskKey(s.openaiKey));

    var modelSelect = byId('setModel');
    if (modelSelect) {
      var found = false;
      for (var i = 0; i < modelSelect.options.length; i++) {
        if (modelSelect.options[i].value === s.model) {
          modelSelect.selectedIndex = i;
          found = true;
        }
      }
      if (!found) {
        var opt = document.createElement('option');
        opt.value = s.model;
        opt.textContent = s.model;
        modelSelect.appendChild(opt);
        modelSelect.value = s.model;
      }
    }

    var setVal = function (id, value) {
      var node = byId(id);
      if (node && document.activeElement !== node) node.value = value;
    };
    setVal('thPm25', s.thPm25);
    setVal('thPm10', s.thPm10);
    setVal('thGap', s.thGap);
    setVal('thPop', s.thPop);
    setVal('thKeywords', s.keywords.join(', '));
    setVal('setNickname', s.nickname);

    updateNotifyState();
    toggle(byId('chatNoKey'), !s.openaiKey);
  }

  function parseKeywords(text) {
    return String(text || '').split(',').map(function (k) {
      return k.trim();
    }).filter(function (k) {
      return k.length > 0;
    }).slice(0, 10);
  }

  function testDataKey() {
    var input = byId('setDataKey');
    var key = input && input.value ? input.value.trim() : settings().dataKey;
    if (!key) {
      setStatus('dataKeyStatus', '키를 입력한 뒤 저장하거나, 먼저 저장 후 테스트하세요.', 'error');
      return;
    }
    setStatus('dataKeyStatus', '확인하는 중…');
    var url = withServiceKey('https://api.odcloud.kr/api/gov24/v3/serviceList?page=1&perPage=1&returnType=JSON', key);
    fetchJSON(url, null, 20000).then(function (data) {
      var total = data && data.totalCount ? data.totalCount : 0;
      setStatus('dataKeyStatus', '성공: 보조금24 목록에서 ' + total + '건을 확인했습니다.', 'ok');
    }).catch(function (err) {
      setStatus('dataKeyStatus', '실패: ' + err.message, 'error');
    });
  }

  function testOpenAI() {
    var input = byId('setOpenaiKey');
    var key = input && input.value ? input.value.trim() : settings().openaiKey;
    if (!key) {
      setStatus('openaiKeyStatus', '키를 입력한 뒤 저장하거나, 먼저 저장 후 테스트하세요.', 'error');
      return;
    }
    setStatus('openaiKeyStatus', '확인하는 중…');
    fetchJSON('https://api.openai.com/v1/models', {
      headers: { Authorization: 'Bearer ' + key }
    }, 20000).then(function (data) {
      var list = data && data.data ? data.data : [];
      var model = settings().model;
      var has = false;
      for (var i = 0; i < list.length; i++) {
        if (list[i].id === model) has = true;
      }
      setStatus('openaiKeyStatus', '성공: 키가 유효합니다. 사용 가능한 모델 ' + list.length + '개' +
        (has ? ' · ' + model + ' 사용 가능' : ' · ' + model + '은 목록에 없습니다'), has ? 'ok' : '');
    }).catch(function (err) {
      var mapped = err && err.status ? openAIError(err.status, err.message) : err;
      setStatus('openaiKeyStatus', '실패: ' + mapped.message, 'error');
    });
  }

  /* ------------------------------------------------------------
     17. 탭 / 이벤트
     ------------------------------------------------------------ */
  function showTab(name) {
    if (TABS.indexOf(name) === -1) name = 'home';
    state.tab = name;
    TABS.forEach(function (t) {
      var view = byId('view-' + t);
      if (view) {
        if (t === name) view.removeAttribute('hidden');
        else view.setAttribute('hidden', '');
      }
      var tab = byId('tab-' + t);
      if (tab) tab.setAttribute('aria-selected', t === name ? 'true' : 'false');
    });
    window.scrollTo(0, 0);

    if (name === 'news') {
      if (!state.news[state.newsCat]) loadNews(state.newsCat, false);
      else renderNews();
    }
    if (name === 'support') {
      if (!state.support.loaded) loadSupport({});
      else renderSupport();
    }
    if (name === 'assistant') {
      renderChat();
      updateChatKeyHint();
    }
    if (name === 'settings') renderSettings();

    try {
      if (window.history && window.history.replaceState) {
        window.history.replaceState(null, '', '#' + name);
      }
    } catch (e) {
      /* 파일 미리보기 등에서 히스토리 접근이 막힌 경우 무시 */
    }
  }

  function updateChatKeyHint() {
    toggle(byId('chatNoKey'), !settings().openaiKey);
  }

  function refreshAll() {
    var btn = byId('refreshBtn');
    if (btn) btn.classList.add('is-busy');
    setStatus('homeNewsStatus', '새로 불러오는 중…');

    /* 캐시된 값을 먼저 칠하고(있으면) 최신 데이터를 다시 받아온다 */
    var tasks = [
      loadWeather(false).catch(function () {
        return null;
      }),
      loadNews(state.newsCat, false).catch(function () {
        return null;
      }),
      state.support.loaded ? loadSupport({ next: false }) : loadSupport({})
    ];

    if (state.newsCat !== 'main') {
      tasks.push(loadNews('main', false).catch(function () {
        return null;
      }));
    }

    return Promise.all(tasks).then(function () {
      if (btn) btn.classList.remove('is-busy');
      renderHomeNews();
      renderHomeSupport();
      renderAlerts();
      renderTodayBrief();
      updateHeaderSub();
      showNotifications(state.alerts, false);
    }).catch(function () {
      if (btn) btn.classList.remove('is-busy');
    });
  }

  function bindEvents() {
    TABS.forEach(function (t) {
      var tab = byId('tab-' + t);
      if (tab) {
        tab.addEventListener('click', function () {
          showTab(t);
        });
      }
    });

    var refreshBtn = byId('refreshBtn');
    if (refreshBtn) refreshBtn.addEventListener('click', refreshAll);

    var goNews = byId('goNews');
    if (goNews) goNews.addEventListener('click', function () {
      showTab('news');
    });
    var goSupport = byId('goSupport');
    if (goSupport) goSupport.addEventListener('click', function () {
      showTab('support');
    });
    var newsRefresh = byId('newsRefresh');
    if (newsRefresh) newsRefresh.addEventListener('click', function () {
      loadNews(state.newsCat, true);
    });
    var supportRefresh = byId('supportRefresh');
    if (supportRefresh) supportRefresh.addEventListener('click', function () {
      loadSupport({ next: false });
    });
    var guideGoSettings = byId('guideGoSettings');
    if (guideGoSettings) guideGoSettings.addEventListener('click', function () {
      showTab('settings');
    });
    var chatGoSettings = byId('chatGoSettings');
    if (chatGoSettings) chatGoSettings.addEventListener('click', function () {
      showTab('settings');
    });

    var searchBtn = byId('supportSearchBtn');
    if (searchBtn) searchBtn.addEventListener('click', function () {
      var input = byId('supportQuery');
      state.support.query = input ? input.value.trim() : '';
      state.support.moreTries = 0;
      loadSupport({ next: false });
    });
    var queryInput = byId('supportQuery');
    if (queryInput) {
      queryInput.addEventListener('keydown', function (e) {
        if (e.key === 'Enter') {
          e.preventDefault();
          var btn = byId('supportSearchBtn');
          if (btn) btn.click();
        }
      });
    }
    var fieldSelect = byId('supportField');
    if (fieldSelect) fieldSelect.addEventListener('change', function () {
      state.support.field = fieldSelect.value;
      state.support.moreTries = 0;
      loadSupport({ next: false });
    });
    var interestToggle = byId('supportInterestToggle');
    if (interestToggle) interestToggle.addEventListener('change', function () {
      state.support.interestOnly = interestToggle.checked;
      state.support.moreTries = 0;
      renderSupport();
      renderHomeSupport();
      renderAlerts();
      ensureInterestMatches();
    });
    var moreBtn = byId('supportMore');
    if (moreBtn) moreBtn.addEventListener('click', function () {
      loadSupport({ next: true });
    });

    var chatForm = byId('chatForm');
    if (chatForm) chatForm.addEventListener('submit', function (e) {
      e.preventDefault();
      var input = byId('chatInput');
      var text = input ? input.value : '';
      if (input) input.value = '';
      sendChat(text);
    });
    var chatClear = byId('chatClear');
    if (chatClear) chatClear.addEventListener('click', function () {
      state.chat = [];
      saveChat();
      renderChat();
      setStatus('chatStatus', '대화를 지웠습니다.');
    });

    var saveDataKey = byId('saveDataKey');
    if (saveDataKey) saveDataKey.addEventListener('click', function () {
      var input = byId('setDataKey');
      var value = input ? input.value.trim() : '';
      if (!value) {
        setStatus('dataKeyStatus', '키를 입력해 주세요.', 'error');
        return;
      }
      saveSettings({ dataKey: value });
      if (input) input.value = '';
      renderSettings();
      setStatus('dataKeyStatus', '저장했습니다. 다음 새로고침부터 기상청·에어코리아·보조금24를 사용합니다.', 'ok');
      loadWeather(true).catch(function () {
        return null;
      });
      state.support.loaded = false;
      if (state.tab === 'support') loadSupport({});
    });
    var clearDataKey = byId('clearDataKey');
    if (clearDataKey) clearDataKey.addEventListener('click', function () {
      saveSettings({ dataKey: '' });
      renderSettings();
      setStatus('dataKeyStatus', '키를 삭제했습니다. Open-Meteo 기본 데이터로 동작합니다.', 'ok');
      state.support.loaded = false;
      state.support.items = [];
      renderSupport();
      loadWeather(true).catch(function () {
        return null;
      });
    });
    var testDataKeyBtn = byId('testDataKey');
    if (testDataKeyBtn) testDataKeyBtn.addEventListener('click', testDataKey);

    var saveOpenaiKey = byId('saveOpenaiKey');
    if (saveOpenaiKey) saveOpenaiKey.addEventListener('click', function () {
      var input = byId('setOpenaiKey');
      var value = input ? input.value.trim() : '';
      if (!value) {
        setStatus('openaiKeyStatus', '키를 입력해 주세요.', 'error');
        return;
      }
      saveSettings({ openaiKey: value });
      if (input) input.value = '';
      renderSettings();
      renderChat();
      setStatus('openaiKeyStatus', '저장했습니다. AI 비서 탭에서 사용할 수 있습니다.', 'ok');
    });
    var clearOpenaiKey = byId('clearOpenaiKey');
    if (clearOpenaiKey) clearOpenaiKey.addEventListener('click', function () {
      saveSettings({ openaiKey: '' });
      renderSettings();
      renderChat();
      setStatus('openaiKeyStatus', '키를 삭제했습니다.', 'ok');
    });
    var testOpenaiBtn = byId('testOpenai');
    if (testOpenaiBtn) testOpenaiBtn.addEventListener('click', testOpenAI);

    var setModel = byId('setModel');
    if (setModel) setModel.addEventListener('change', function () {
      saveSettings({ model: setModel.value });
      setStatus('openaiKeyStatus', '모델을 ' + setModel.value + '(으)로 저장했습니다.', 'ok');
    });

    var saveThresholds = byId('saveThresholds');
    if (saveThresholds) saveThresholds.addEventListener('click', function () {
      var keywords = parseKeywords(byId('thKeywords') ? byId('thKeywords').value : '');
      saveSettings({
        thPm25: toNum(byId('thPm25').value, DEFAULT_SETTINGS.thPm25),
        thPm10: toNum(byId('thPm10').value, DEFAULT_SETTINGS.thPm10),
        thGap: toNum(byId('thGap').value, DEFAULT_SETTINGS.thGap),
        thPop: toNum(byId('thPop').value, DEFAULT_SETTINGS.thPop),
        keywords: keywords.length ? keywords : DEFAULT_SETTINGS.keywords.slice(),
        nickname: byId('setNickname').value.trim() || DEFAULT_SETTINGS.nickname
      });
      renderSettings();
      renderTodayBrief();
      renderAlerts();
      renderHomeSupport();
      renderSupport();
      updateHeaderSub();
      setStatus('thresholdStatus', '저장했습니다. 기준을 넘으면 홈 상단 배지와 알림으로 알려드립니다.', 'ok');
      showNotifications(state.alerts, false);
    });
    var resetThresholds = byId('resetThresholds');
    if (resetThresholds) resetThresholds.addEventListener('click', function () {
      saveSettings({
        thPm25: DEFAULT_SETTINGS.thPm25,
        thPm10: DEFAULT_SETTINGS.thPm10,
        thGap: DEFAULT_SETTINGS.thGap,
        thPop: DEFAULT_SETTINGS.thPop,
        keywords: DEFAULT_SETTINGS.keywords.slice()
      });
      renderSettings();
      renderAlerts();
      setStatus('thresholdStatus', '기본값으로 되 돌렸습니다.', 'ok');
    });

    var requestNotify = byId('requestNotify');
    if (requestNotify) requestNotify.addEventListener('click', function () {
      requestNotifyPermission();
    });
    var testNotify = byId('testNotify');
    if (testNotify) testNotify.addEventListener('click', function () {
      if (typeof Notification === 'undefined') {
        setStatus('notifyStatus', '이 브라우저는 알림을 지원하지 않습니다.', 'error');
        return;
      }
      if (Notification.permission !== 'granted') {
        requestNotifyPermission();
        return;
      }
      showNotifications([{
        key: 'test-' + Date.now(),
        title: '테스트 알림',
        detail: '알림이 정상적으로 도착했습니다.'
      }], true);
    });
    var resetNotify = byId('resetNotify');
    if (resetNotify) resetNotify.addEventListener('click', function () {
      var store = readJSON(KEY_NOTIFIED, {});
      store[dateKey()] = [];
      writeJSON(KEY_NOTIFIED, store);
      setStatus('notifyStatus', '오늘 보낸 알림 기록을 지웠습니다. 다음 새로고침 때 다시 알림이 옵니다.', 'ok');
    });

    var installBtn = byId('installBtn');
    if (installBtn) installBtn.addEventListener('click', function () {
      if (!state.installPrompt) {
        setStatus('installStatus', '브라우저 메뉴에서 "홈 화면에 추가"를 선택해 주세요.');
        return;
      }
      state.installPrompt.prompt();
      state.installPrompt.userChoice.then(function (choice) {
        setStatus('installStatus', choice.outcome === 'accepted' ? '설치를 시작했습니다.' : '설치를 취소했습니다.');
        state.installPrompt = null;
        toggle(installBtn, false);
      });
    });
    var clearCache = byId('clearCache');
    if (clearCache) clearCache.addEventListener('click', function () {
      if (!window.confirm('저장된 캐시를 지우고 새로고침할까요? 저장한 키는 유지됩니다.')) return;
      var jobs = [];
      if (window.caches && window.caches.keys) {
        jobs.push(window.caches.keys().then(function (keys) {
          return Promise.all(keys.map(function (k) {
            return window.caches.delete(k);
          }));
        }));
      }
      Promise.all(jobs).then(function () {
        window.location.reload();
      });
    });

    window.addEventListener('beforeinstallprompt', function (e) {
      e.preventDefault();
      state.installPrompt = e;
      toggle(byId('installBtn'), true);
    });

    window.addEventListener('online', function () {
      setStatus('homeNewsStatus', '다시 연결되었습니다. 새로고침합니다.');
      refreshAll();
    });

    window.addEventListener('hashchange', function () {
      var name = String(window.location.hash || '').replace('#', '');
      if (name && name !== state.tab && TABS.indexOf(name) !== -1) showTab(name);
    });
  }

  /* ------------------------------------------------------------
     18. 초기화
     ------------------------------------------------------------ */
  function registerServiceWorker() {
    if (!('serviceWorker' in navigator)) return;
    var start = function () {
      navigator.serviceWorker.register('./sw.js').then(function (reg) {
        state.swReg = reg;
      }).catch(function () {
        /* 등록 실패는 앱 동작에 치명적이지 않음 */
      });
    };
    if (document.readyState === 'complete') start();
    else window.addEventListener('load', start);
  }

  function init() {
    state.settings = loadSettings();
    state.newsCat = state.settings.newsCat || 'main';
    state.chat = readJSON(KEY_CHAT, []);
    if (!Array.isArray(state.chat)) state.chat = [];
    state.support.interestOnly = true;
    state.support.field = '전체';

    renderSettings();
    renderNewsCats();
    renderQuickButtons();
    renderFieldOptions();
    renderChat();
    renderHomeNews();
    renderHomeSupport();
    bindEvents();

    var hash = String(window.location.hash || '').replace('#', '');
    showTab(TABS.indexOf(hash) !== -1 ? hash : 'home');

    refreshAll();

    registerServiceWorker();
    updateNotifyState();

    if (!navigator.onLine) {
      setStatus('homeNewsStatus', '오프라인 상태입니다. 저장된 정보를 보여드립니다.');
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
