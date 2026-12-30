const NEXUS_DASHBOARD_WIDGETS = (() => {
  const defs = new Map();
  const requiredStrings = ['id', 'label', 'category', 'icon', 'desc', 'tier', 'pack'];
  const requiredFns = ['sanitizeConfig', 'render', 'update'];

  function register(definition) {
    if (!definition || typeof definition !== 'object') {
      throw new Error('WidgetDefinition non valida');
    }
    requiredStrings.forEach(key => {
      if (typeof definition[key] !== 'string' || !definition[key].trim()) {
        throw new Error('WidgetDefinition: campo mancante ' + key);
      }
    });
    if (!definition.size || typeof definition.size !== 'object' || Array.isArray(definition.size)) {
      throw new Error('WidgetDefinition ' + definition.id + ': size non valido');
    }
    if (!definition.defaults || typeof definition.defaults !== 'object' || Array.isArray(definition.defaults)) {
      throw new Error('WidgetDefinition ' + definition.id + ': defaults non valido');
    }
    if (!definition.previewFixture || typeof definition.previewFixture !== 'object' || Array.isArray(definition.previewFixture)) {
      throw new Error('WidgetDefinition ' + definition.id + ': previewFixture non valido');
    }
    requiredFns.forEach(key => {
      if (typeof definition[key] !== 'function') {
        throw new Error('WidgetDefinition ' + definition.id + ': funzione mancante ' + key);
      }
    });
    if (definition.graphMode !== undefined && typeof definition.graphMode !== 'function') {
      throw new Error('WidgetDefinition ' + definition.id + ': graphMode non valido');
    }
    if (definition.settingsSchema !== undefined && (typeof definition.settingsSchema !== 'object' || definition.settingsSchema === null)) {
      throw new Error('WidgetDefinition ' + definition.id + ': settingsSchema non valido');
    }
    if (defs.has(definition.id)) {
      throw new Error('WidgetDefinition duplicata: ' + definition.id);
    }
    defs.set(definition.id, definition);
    return definition;
  }

  function get(id) {
    return defs.get(id) || null;
  }

  function has(id) {
    return defs.has(id);
  }

  function list() {
    return Array.from(defs.values());
  }

  function catalogEntry(id) {
    const d = defs.get(id);
    if (!d) return null;
    return {
      id: d.id,
      label: d.label,
      category: d.category,
      icon: d.icon,
      desc: d.desc,
      size: Object.assign({}, d.size)
    };
  }

  function defaultsFor(id) {
    const d = defs.get(id);
    return d && d.defaults ? Object.assign({}, d.defaults) : {};
  }

  return Object.freeze({
    register: register,
    get: get,
    has: has,
    list: list,
    catalogEntry: catalogEntry,
    defaultsFor: defaultsFor
  });
})();

const ADW_UI = (() => {
  const esc = v => String(v == null ? '' : v).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const svg = (paths, vb) => '<svg viewBox="' + (vb || '0 0 24 24') + '" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + paths + '</svg>';
  const icons = {
    clock: '<circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/>',
    weather: '<path d="M7 17.5h10a3.5 3.5 0 0 0 .4-7 5.5 5.5 0 0 0-10.6-1.2A4 4 0 0 0 7 17.5z"/>',
    sun: '<circle cx="12" cy="12" r="3.6"/><path d="M12 3v2M12 19v2M3 12h2M19 12h2M5.6 5.6l1.4 1.4M17 17l1.4 1.4M18.4 5.6 17 7M7 17l-1.4 1.4"/>',
    sunrise: '<path d="M4 18h16"/><path d="M7.5 18a4.5 4.5 0 0 1 9 0"/><path d="M12 4v3.2M5.9 8.3l1.6 1.6M18.1 8.3 16.5 9.9M2.8 14.5h1.7M19.5 14.5h1.7"/>',
    calendar: '<rect x="4" y="5" width="16" height="15" rx="3"/><path d="M8 3v4M16 3v4M4 10h16"/>',
    shield: '<path d="M12 3.5 19 6v5.5c0 4.3-2.8 7.4-7 9-4.2-1.6-7-4.7-7-9V6l7-2.5z"/><path d="M9.5 12.2 11.2 14l3.5-3.8"/>',
    home: '<path d="M3 11.5 12 4l9 7.5"/><path d="M5.5 10.5V20h13v-9.5"/>',
    bolt: '<path d="m13 3-8 11h6l-1 7 9-12h-6z"/>',
    drop: '<path d="M12 3.5c3.4 4 6 6.8 6 10.1a6 6 0 0 1-12 0c0-3.3 2.6-6.1 6-10.1z"/>',
    climate: '<path d="M14 14.8V5a2 2 0 1 0-4 0v9.8a4 4 0 1 0 4 0z"/><path d="M12 8v7"/>',
    window: '<rect x="4" y="4" width="16" height="16" rx="2"/><path d="M12 4v16M4 12h16"/>',
    media: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="m10 9 5 3-5 3z"/>',
    camera: '<rect x="3" y="7" width="13" height="10" rx="2"/><path d="m16 10 5-3v10l-5-3z"/>',
    people: '<circle cx="9" cy="8" r="3"/><path d="M3.5 19a5.5 5.5 0 0 1 11 0"/><path d="M16 5.5a3 3 0 0 1 0 5.8M17 14.2a4.5 4.5 0 0 1 3.5 4.3"/>',
    temp: '<path d="M14 14.8V5a2 2 0 1 0-4 0v9.8a4 4 0 1 0 4 0z"/><path d="M14 9h2M14 12h2"/>',
    scenes: '<path d="m12 3 2.6 5.6 6 .8-4.4 4.2 1.1 6L12 16.8 6.7 19.6l1.1-6L3.4 9.4l6-.8L12 3z"/>',
    chart: '<path d="M4 19V5M4 19h16"/><path d="m7 15 4-4 3 3 5-6"/>',
    grid: '<rect x="4" y="4" width="7" height="7" rx="1.5"/><rect x="13" y="4" width="7" height="7" rx="1.5"/><rect x="4" y="13" width="7" height="7" rx="1.5"/><rect x="13" y="13" width="7" height="7" rx="1.5"/>',
    plug: '<path d="M9 3v5M15 3v5"/><path d="M7 8h10v2a5 5 0 0 1-10 0z"/><path d="M12 15v6"/>',
    bulb: '<path d="M9 18h6M10 21h4M12 3a6 6 0 0 0-3.7 10.7c.7.6 1.1 1.4 1.1 2.3h5.2c0-.9.4-1.7 1.1-2.3A6 6 0 0 0 12 3z"/>'
  };
  const icon = name => svg(icons[name] || icons.home);
  const weatherIcon = state => {
    const st = String(state || '');
    const wrap = inner => '<svg viewBox="0 0 24 24" fill="none" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + inner + '</svg>';
    const sun = '<circle cx="8.5" cy="8" r="3" fill="#fbbf24" stroke="#fbbf24" stroke-width="1.2"/><path d="M8.5 2.4v1.4M3.2 8h1.4M4.7 4.2l1 1M12.3 4.2l-1 1" stroke="#fbbf24" stroke-width="1.3"/>';
    const cloud = (stroke) => '<path d="M7.6 15.2h9.6a3.7 3.7 0 0 0 .5-7.4 5 5 0 0 0-9.5-1A3.8 3.8 0 0 0 7.6 15.2z" fill="#0f172a" fill-opacity=".35" stroke="' + stroke + '"/>';
    if (['rainy', 'pouring', 'snowy-rainy', 'lightning', 'lightning-rainy'].indexOf(st) >= 0) {
      const rain = st === 'snowy-rainy'
        ? '<path d="M9 18.2v2.2M12.4 18.2v2.2M15.8 18.2v2.2" stroke="#bae6fd" stroke-width="2"/>'
        : (st === 'lightning' || st === 'lightning-rainy'
          ? '<path d="M12.5 16.3l-2.2 3.4h3l-2 3" stroke="#fbbf24" stroke-width="1.8"/>'
          : '<path d="M9 18.2l-.8 2.1M12.4 18.2l-.8 2.1M15.8 18.2l-.8 2.1" stroke="#60a5fa" stroke-width="2"/>');
      return wrap(sun + cloud('#7dd3fc') + rain);
    }
    if (st === 'partlycloudy') return wrap(sun + cloud('#cbd5e1'));
    if (st === 'sunny') return wrap('<circle cx="12" cy="12" r="4.2" fill="#fbbf24" stroke="#fbbf24" stroke-width="1.3"/><path d="M12 2.5v2.2M12 19.3v2.2M2.5 12h2.2M19.3 12h2.2M5.3 5.3 6.9 6.9M17.1 17.1l1.6 1.6M18.7 5.3 17.1 6.9M6.9 17.1 5.3 18.7" stroke="#fbbf24" stroke-width="1.5"/>');
    if (st === 'clear-night') return wrap('<path d="M20 14.5A8 8 0 0 1 9.5 4 7 7 0 1 0 20 14.5z" fill="#818cf8" fill-opacity=".2" stroke="#a5b4fc"/>');
    if (st === 'fog') return wrap('<path d="M5 9h14M4 13h16M6 17h12" stroke="#94a3b8"/>');
    if (st === 'windy' || st === 'windy-variant') return wrap('<path d="M4 9h10a2 2 0 1 0-2-2M3 14h13a2 2 0 1 1-2 2M6 19h9" stroke="#a5b4fc"/>');
    if (st === 'snowy' || st === 'hail') return wrap('<path d="M12 3v18M5 7l14 10M19 7 5 17M9 4l3 2 3-2M9 20l3-2 3 2" stroke="#bae6fd"/>');
    return wrap(cloud('#cbd5e1'));
  };
  const css = '<style>' +
    '.adw{display:flex;flex-direction:column;gap:6px;width:100%;min-width:0;font-variant-numeric:tabular-nums}' +
    '.adw *{box-sizing:border-box}' +
    '.adw .adw-head{display:flex;align-items:center;justify-content:space-between;gap:8px;min-width:0}' +
    '.adw .adw-label{font-size:10px;letter-spacing:.08em;text-transform:uppercase;color:var(--gh-text-muted,#94a3b8);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}' +
    '.adw .adw-big{font-size:clamp(20px,8cqw,34px);font-weight:650;line-height:1;color:var(--w-text,var(--gh-text,#f8fafc));letter-spacing:-.02em}' +
    '.adw.adw-clock{align-items:flex-start;justify-content:center;gap:2px}' +
    '.adw.adw-clock[data-pos="top"]{align-items:center;justify-content:flex-start}' +
    '.adw.adw-clock[data-pos="bottom"]{align-items:center;justify-content:flex-end}' +
    '.adw.adw-clock[data-pos="left"]{align-items:flex-start;justify-content:center}' +
    '.adw.adw-clock[data-pos="right"]{align-items:flex-end;justify-content:center}' +
    '.adw .adw-clock-time{font-size:calc(clamp(26px,11cqw,54px) * var(--adw-clock-scale,1));font-weight:300;line-height:.95;letter-spacing:.01em;color:var(--w-text,var(--gh-text,#f8fafc));font-variant-numeric:tabular-nums;white-space:nowrap}' +
    '.adw .adw-clock-date{font-size:calc(clamp(11px,3.2cqw,16px) * var(--adw-clock-scale,1));line-height:1.2;color:var(--w-text-secondary,var(--gh-text-muted,#94a3b8));white-space:nowrap;overflow:hidden;text-overflow:ellipsis}' +
    '.adw .adw-unit{font-size:.48em;font-weight:500;color:var(--w-text-secondary,var(--gh-text-muted,#94a3b8));margin-left:3px}' +
    '.adw .adw-sub{font-size:11px;color:var(--w-text-secondary,var(--w-text,var(--gh-text-muted,#94a3b8)));white-space:nowrap;overflow:hidden;text-overflow:ellipsis}' +
    '.adw .adw-ico{width:24px;height:24px;display:inline-flex;color:var(--ad-accent,#38bdf8);flex:none}' +
    '.adw .adw-ico svg{width:100%;height:100%}' +
    '.adw .adw-weather-ico svg{filter:drop-shadow(0 0 9px rgba(96,165,250,.35))}' +
    '.adw .adw-sun{width:100%;min-width:0}' +
    '.adw .adw-sun-head{display:flex;align-items:center;gap:11px;min-width:0}' +
    '.adw .adw-sun-ico{width:34px;height:34px;color:#d9a441;filter:drop-shadow(0 0 8px rgba(251,191,36,.32))}' +
    '.adw .adw-sun-times{display:flex;flex-direction:column;gap:3px;min-width:0}' +
    '.adw .adw-sun-row{display:flex;align-items:center;gap:6px;line-height:1.05;min-width:0}' +
    '.adw .adw-sun-arrow{font-size:14px;font-weight:700;color:#d9a441;line-height:1;flex:none}' +
    '.adw .adw-sun-time{font-size:clamp(15px,5.4cqw,20px);font-weight:700;color:var(--w-text,var(--gh-text,#f8fafc));font-variant-numeric:tabular-nums;letter-spacing:-.01em;white-space:nowrap}' +
    '.adw .adw-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:6px}' +
    '.adw .adw-cell{padding:6px 8px;border-radius:12px;background:rgba(255,255,255,.05);border:1px solid rgba(255,255,255,.06);min-width:0}' +
    '.adw .adw-cell b{display:block;font-size:15px;font-weight:650;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;color:var(--w-text,var(--gh-text,#f8fafc))}' +
    '.adw .adw-cell span{display:block;font-size:9.5px;color:var(--gh-text-muted,#94a3b8);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}' +
    '.adw .adw-list{display:flex;flex-direction:column;gap:3px;min-height:0;overflow:auto}' +
    '.adw .adw-row{display:flex;align-items:center;justify-content:space-between;gap:7px;padding:4px 2px;min-width:0}' +
    '.adw .adw-row .adw-nm{font-size:11.5px;color:var(--w-text,var(--gh-text,#f8fafc));white-space:nowrap;overflow:hidden;text-overflow:ellipsis;min-width:0}' +
    '.adw .adw-row .adw-val{font-size:11px;font-weight:600;color:var(--ad-accent,#38bdf8);white-space:nowrap}' +
    '.adw .adw-chip{display:inline-flex;align-items:center;gap:4px;padding:3px 7px;border-radius:999px;background:rgba(255,255,255,.07);font-size:10px;color:var(--gh-text-secondary,#cbd5e1);white-space:nowrap}' +
    '.adw.adw-hs{display:flex;flex-direction:column;align-items:flex-start;justify-content:center;gap:6px}' +
    '.adw.adw-hs[data-pos="top"]{flex-direction:column-reverse}' +
    '.adw.adw-hs[data-pos="right"]{flex-direction:row;align-items:center;gap:14px}' +
    '.adw.adw-hs[data-pos="left"]{flex-direction:row-reverse;align-items:center;gap:14px}' +
    '.adw .adw-hs-greet{min-width:0;font-size:calc(clamp(18px,7cqw,30px) * var(--adw-hs-scale,1));font-weight:650;line-height:1.05;color:var(--w-text,var(--gh-text,#f8fafc));letter-spacing:-.02em;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}' +
    '.adw .adw-hs-alert{min-width:0;font-size:calc(11.5px * var(--adw-hs-scale,1));line-height:1.25;color:var(--w-text-secondary,var(--gh-text-muted,#94a3b8));white-space:normal;overflow-wrap:anywhere}' +
    '.adw .adw-hs-alert[data-tone="alert"]{color:#fb7185}' +
    '.adw .adw-hs-alert[data-tone="ok"]{color:#34d399}' +
    '.adw button{font:inherit;color:inherit;cursor:pointer}' +
    '.adw .adw-btn{display:inline-flex;align-items:center;justify-content:center;gap:5px;padding:5px 9px;border-radius:999px;border:1px solid rgba(255,255,255,.12);background:rgba(255,255,255,.07);font-size:10.5px;color:var(--w-text,var(--gh-text,#f8fafc));min-width:0}' +
    '.adw .adw-btn svg{width:14px;height:14px;flex:none}' +
    '.adw .adw-btn.is-on{border-color:color-mix(in srgb,var(--ad-accent,#38bdf8) 50%,transparent);background:color-mix(in srgb,var(--ad-accent,#38bdf8) 18%,transparent);color:var(--ad-accent,#38bdf8)}' +
    '.adw .adw-btns{display:flex;flex-wrap:wrap;gap:5px;align-items:center}' +
    '.adw .adw-scenes{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:5px}' +
    '.adw .adw-scene{display:flex;align-items:center;gap:6px;padding:6px 7px;border-radius:12px;border:1px solid rgba(255,255,255,.08);background:rgba(255,255,255,.045);text-align:left;font-size:10.5px;min-width:0}' +
    '.adw .adw-scene svg{width:15px;height:15px;flex:none;color:var(--ad-accent,#38bdf8)}' +
    '.adw .adw-scene span{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}' +
    '.adw .adw-bar{height:6px;border-radius:999px;background:rgba(255,255,255,.09);overflow:hidden}' +
    '.adw .adw-bar i{display:block;height:100%;width:0;border-radius:999px;background:var(--ad-accent,#38bdf8);transition:width .45s cubic-bezier(.22,1,.36,1)}' +
    '.adw .adw-cams{display:grid;grid-template-columns:repeat(auto-fit,minmax(90px,1fr));gap:5px}' +
    '.adw .adw-cam{position:relative;border-radius:11px;overflow:hidden;background:rgba(0,0,0,.35);aspect-ratio:16/10;min-height:44px}' +
    '.adw .adw-cam img{width:100%;height:100%;object-fit:cover;display:block}' +
    '.adw .adw-cam span{position:absolute;left:5px;bottom:4px;font-size:9px;padding:1px 5px;border-radius:999px;background:rgba(0,0,0,.55);color:#fff;max-width:85%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}' +
    '.adw .adw-cam .adw-cam-off{display:flex;align-items:center;justify-content:center;width:100%;height:100%;color:#64748b;font-size:10px}' +
    '.adw .adw-empty{font-size:11px;color:var(--gh-text-muted,#94a3b8);padding:4px 0}' +
    '.adw .adw-sep{height:1px;background:rgba(255,255,255,.07);margin:1px 0}' +
    '.adw.adw-hero,.adw .adw-hero{width:100%;min-width:0;justify-content:center}' +
    '.adw .adw-hero-text{width:100%;min-width:0;font-size:calc(clamp(28px,15cqw,96px)*var(--hero-scale,1));font-weight:var(--hero-weight,700);line-height:.96;color:var(--w-text,var(--gh-text,#f8fafc));letter-spacing:calc(var(--hero-tracking,-2)*.01em);white-space:normal;overflow-wrap:anywhere;text-align:left}' +
    '.widget[data-hero-align="center"] .adw .adw-hero-text{text-align:center}' +
    '.widget[data-hero-align="right"] .adw .adw-hero-text{text-align:right}' +
    '.widget[data-hero-case="upper"] .adw .adw-hero-text{text-transform:uppercase}' +
    '.adw.adw-subwrap,.adw .adw-subwrap{width:100%;min-width:0}' +
    '.adw .adw-subtext{display:block;width:100%;font-size:calc(clamp(12px,4.2cqw,20px)*var(--sub-scale,1));font-weight:var(--sub-weight,600);line-height:1.1;color:var(--w-text,var(--gh-text,#f8fafc));letter-spacing:calc(var(--sub-tracking,6)*.01em);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;text-align:left}' +
    '.widget[data-sub-align="center"] .adw .adw-subtext{text-align:center}' +
    '.widget[data-sub-align="right"] .adw .adw-subtext{text-align:right}' +
    '.widget[data-sub-case="upper"] .adw .adw-subtext{text-transform:uppercase}' +
    '.adw .adw-chipcard{display:flex;align-items:center;justify-content:flex-start;gap:9px;width:100%;min-width:0}' +
    '.adw .adw-chipico{width:var(--chip-ico-size,20px);height:var(--chip-ico-size,20px);min-width:var(--chip-ico-size,20px);display:inline-flex;align-items:center;justify-content:center;color:var(--ad-accent,#38bdf8);flex:none}' +
    '.adw .adw-chipico svg,.adw .adw-chipico .ad-ha-icon,.adw .adw-chipico .ad-icon-img{width:100%;height:100%;display:block;--mdc-icon-size:var(--chip-ico-size,20px)}' +
    '.adw .adw-chipico .ad-icon-img{object-fit:contain}' +
    '.adw .adw-chiptext{display:flex;flex-direction:column;gap:1px;min-width:0;flex:1 1 auto;text-align:left}' +
    '.adw .adw-chiptitle{font-size:calc(10px*var(--chip-scale,1));line-height:1.1;color:var(--w-text-secondary,var(--gh-text-muted,#94a3b8));white-space:nowrap;overflow:hidden;text-overflow:ellipsis}' +
    '.adw .adw-chipval{font-size:calc(12.5px*var(--chip-scale,1));font-weight:700;line-height:1.1;color:var(--w-text,var(--gh-text,#f8fafc));white-space:nowrap;overflow:hidden;text-overflow:ellipsis}' +
    '.widget[data-chip-layout="icon-right"] .adw .adw-chipcard{flex-direction:row-reverse}' +
    '.widget[data-chip-layout="icon-top"] .adw .adw-chipcard,.widget[data-chip-layout="icon-bottom"] .adw .adw-chipcard{flex-direction:column;align-items:center}' +
    '.widget[data-chip-layout="icon-bottom"] .adw .adw-chipcard{flex-direction:column-reverse}' +
    '.widget[data-chip-layout="icon-top"] .adw .adw-chiptext,.widget[data-chip-layout="icon-bottom"] .adw .adw-chiptext{flex:0 1 auto;max-width:100%;align-items:center;text-align:center}' +
    '.widget[data-chip-align="center"] .adw .adw-chipcard{justify-content:center}' +
    '.widget[data-chip-align="right"] .adw .adw-chipcard{justify-content:flex-end}' +
    '.widget[data-chip-layout="icon-top"][data-chip-align="left"] .adw .adw-chipcard,.widget[data-chip-layout="icon-bottom"][data-chip-align="left"] .adw .adw-chipcard{align-items:flex-start}' +
    '.widget[data-chip-layout="icon-top"][data-chip-align="right"] .adw .adw-chipcard,.widget[data-chip-layout="icon-bottom"][data-chip-align="right"] .adw .adw-chipcard{align-items:flex-end}' +
    '.widget[data-chip-layout="icon-top"][data-chip-align="left"] .adw .adw-chiptext,.widget[data-chip-layout="icon-bottom"][data-chip-align="left"] .adw .adw-chiptext{align-items:flex-start;text-align:left}' +
    '.widget[data-chip-layout="icon-top"][data-chip-align="right"] .adw .adw-chiptext,.widget[data-chip-layout="icon-bottom"][data-chip-align="right"] .adw .adw-chiptext{align-items:flex-end;text-align:right}' +
    '.adw.adw-sec{flex-direction:row;align-items:center;justify-content:flex-start;gap:9px;width:100%;height:100%;min-width:0}' +
    '.adw .adw-sec-ico{width:clamp(24px,8cqw,34px);height:clamp(24px,8cqw,34px);display:inline-flex;align-items:center;justify-content:center;flex:none;color:#64748b;transition:color .3s}' +
    '.adw .adw-sec-ico svg{width:100%;height:100%}' +
    '@keyframes adw-sec-alarm-glow{0%,100%{opacity:1;filter:drop-shadow(0 0 8px rgba(255,82,82,.8))}50%{opacity:.5;filter:drop-shadow(0 0 2px rgba(255,82,82,.2))}}' +
    '@keyframes adw-sec-ok-glow{0%,100%{opacity:1;filter:drop-shadow(0 0 8px rgba(0,230,118,.8))}50%{opacity:.5;filter:drop-shadow(0 0 2px rgba(0,230,118,.2))}}' +
    '@keyframes adw-sec-night-glow{0%,100%{opacity:1;filter:drop-shadow(0 0 8px rgba(243,156,18,.8))}50%{opacity:.5;filter:drop-shadow(0 0 2px rgba(243,156,18,.2))}}' +
    '.widget[data-state="alert"] .adw .adw-sec-ico{color:#ff5252;animation:adw-sec-alarm-glow 3s ease-in-out infinite}' +
    '.widget[data-state="eco"] .adw .adw-sec-ico{color:#00e676;animation:adw-sec-ok-glow 4s ease-in-out infinite}' +
    '.widget[data-state="warm"] .adw .adw-sec-ico{color:#f39c12;animation:adw-sec-night-glow 3s ease-in-out infinite}' +
    '.widget[data-state="off"] .adw .adw-sec-ico{color:#64748b;animation:none}' +
    '.widget[data-state="alert"] .adw .adw-sec-state{color:#ff5252}' +
    '.widget[data-state="eco"] .adw .adw-sec-state{color:#00e676}' +
    '.widget[data-state="warm"] .adw .adw-sec-state{color:#f39c12}' +
    '.adw .adw-sec-text{display:flex;flex-direction:column;gap:2px;min-width:0;flex:1 1 auto}' +
    '.adw .adw-sec-title{font-size:clamp(13px,4.6cqw,17px);font-weight:600;line-height:1.1;color:var(--w-text,var(--gh-text,#f8fafc));white-space:nowrap;overflow:hidden;text-overflow:ellipsis}' +
    '.adw .adw-sec-state{font-size:clamp(10px,3.1cqw,12px);line-height:1.15;color:var(--w-text-secondary,var(--gh-text-muted,#94a3b8));white-space:nowrap;overflow:hidden;text-overflow:ellipsis}' +
    '</style>';
  const domOf = id => String(id || '').split('.')[0];
  const resolve = (app, id) => id ? app._resolve(String(id).trim()) : '';
  const state = (app, id) => { const r = resolve(app, id); return r ? app._s(r) : null; };
  const name = (app, id) => app._fname(id);
  const ids = (raw, app) => {
    const arr = Array.isArray(raw) ? raw : String(raw == null ? '' : raw).split(/[\n,]+/);
    return arr.map(x => String(x || '').trim()).filter(Boolean).map(x => (app && resolve(app, x)) || x).filter((x, i, a) => x && a.indexOf(x) === i);
  };
  const num = (v) => { const n = Number(v); return v !== '' && v !== null && v !== undefined && isFinite(n) ? n : null; };
  const fmt = (n, d) => {
    if (n === null || n === undefined || !isFinite(Number(n))) return '--';
    const v = Number(n);
    return Math.abs(v) >= 100 ? Math.round(v).toLocaleString('it-IT') : v.toLocaleString('it-IT', { maximumFractionDigits: d === undefined ? 1 : d });
  };
  const refs = el => { if (!el._adwRefs) { const m = {}; el.querySelectorAll('[data-ref]').forEach(n => { const k = n.getAttribute('data-ref'); if (k) m[k] = n; }); el._adwRefs = m; } return el._adwRefs; };
  const setText = (n, txt) => { if (n && n.textContent !== String(txt)) n.textContent = String(txt == null ? '' : txt); };
  const setAttr = (n, k, v) => { if (n && n.getAttribute(k) !== String(v)) n.setAttribute(k, String(v)); };
  const setDisplay = (n, show) => { if (!n) return; const v = show ? '' : 'none'; if (n.style.display !== v) n.style.display = v; };
  const mk = (tag, cls, txt, attrs) => {
    const n = document.createElement(tag);
    if (cls) n.className = cls;
    if (txt !== undefined && txt !== null) n.textContent = String(txt);
    if (attrs) Object.keys(attrs).forEach(k => n.setAttribute(k, attrs[k]));
    return n;
  };
  const setList = (node, key, builder) => {
    if (!node) return;
    if (node._adwKey === key) return;
    node._adwKey = key;
    const frag = document.createDocumentFragment();
    builder(frag);
    node.replaceChildren(frag);
  };
  const call = (app, domain, service, data) => {
    try { if (app && app._hass && app._hass.callService) app._hass.callService(domain, service, data || {}); } catch (e) {}
  };
  const toggle = (app, ent) => {
    const e = resolve(app, ent);
    if (!e) return;
    const s = app._s(e);
    const dom = domOf(e);
    if (dom === 'scene' || dom === 'script') call(app, dom, 'turn_on', { entity_id: e });
    else call(app, dom, s && s.state === 'on' ? 'turn_off' : 'turn_on', { entity_id: e });
  };
  const handleAction = (app, act, el) => {
    const parts = String(act || '').split('|');
    const kind = parts[0];
    const ent = resolve(app, parts[1] || '');
    if (kind === 'toggle') return toggle(app, ent);
    if (kind === 'scene' || kind === 'script') return call(app, kind, 'turn_on', { entity_id: ent });
    if (kind === 'media') {
      const action = parts[2] || 'playpause';
      const svc = action === 'prev' ? 'media_previous_track' : (action === 'next' ? 'media_next_track' : 'media_play_pause');
      return call(app, 'media_player', svc, { entity_id: ent });
    }
    if (kind === 'alarm') return call(app, 'alarm_control_panel', parts[2] || 'disarm', { entity_id: ent });
  };
  const activeTone = (s, onState) => s ? ((onState || 'on') === s.state ? 'warm' : 'off') : 'off';
  const defaultSanitize = (cfg, defaults) => {
    const out = Object.assign({}, defaults || {}, cfg || {});
    Object.keys(defaults || {}).forEach(k => {
      const d = defaults[k];
      if (Array.isArray(d)) out[k] = ids(out[k]);
      else if (typeof d === 'number') { const n = num(out[k]); out[k] = n === null ? d : n; }
      else if (typeof d === 'boolean') out[k] = !!out[k];
      else if (typeof d === 'string') out[k] = String(out[k] == null ? '' : out[k]);
    });
    return out;
  };
  const sceneIcon = (txt) => {
    const t = String(txt || '').toLowerCase();
    if (t.indexOf('relax') >= 0 || t.indexOf('spa') >= 0) return 'scenes';
    if (t.indexOf('film') >= 0 || t.indexOf('movie') >= 0 || t.indexOf('cinema') >= 0) return 'media';
    if (t.indexOf('lettura') >= 0 || t.indexOf('book') >= 0) return 'home';
    if (t.indexOf('notte') >= 0 || t.indexOf('night') >= 0) return 'shield';
    return 'bolt';
  };
  return { esc, icon, weatherIcon, css, ids, num, fmt, state, resolve, name, refs, setText, setAttr, setDisplay, mk, setList, call, toggle, handleAction, activeTone, defaultSanitize, sceneIcon, domOf };
})();

function adwIsFrigateEntity(app, id, s) {
  const eid = String(id || '');
  const a = (s && s.attributes) || {};
  const direct = (eid + ' ' + String(a.friendly_name || '') + ' ' + String(a.entity_picture || '')).toLowerCase();
  if (direct.indexOf('frigate') >= 0) return true;
  const hass = app && app._hass;
  if (!hass) return false;
  const isDev = dev => {
    if (!dev) return false;
    const txt = [dev.name, dev.name_by_user, dev.manufacturer, dev.model].map(v => String(v == null ? '' : v)).join(' ').toLowerCase();
    if (txt.indexOf('frigate') >= 0) return true;
    const ids = Array.isArray(dev.identifiers) ? dev.identifiers : [];
    for (let i = 0; i < ids.length; i++) {
      const pair = Array.isArray(ids[i]) ? ids[i] : [ids[i]];
      for (let j = 0; j < pair.length; j++) {
        if (String(pair[j] || '').toLowerCase().indexOf('frigate') >= 0) return true;
      }
    }
    return false;
  };
  const reg = hass.entities && hass.entities[eid];
  if (!reg) return false;
  if (String(reg.platform || '').toLowerCase().indexOf('frigate') >= 0) return true;
  const devices = hass.devices || {};
  const dev = reg.device_id ? devices[reg.device_id] : null;
  if (isDev(dev)) return true;
  if (dev && dev.via_device_id && isDev(devices[dev.via_device_id])) return true;
  return false;
}

(() => {
  const U = ADW_UI;
  const cfgSan = (cfg, defaults) => U.defaultSanitize(cfg, defaults);
  const weatherMap = { 'clear-night': 'Sereno', sunny: 'Soleggiato', partlycloudy: 'Parz. nuvoloso', cloudy: 'Nuvoloso', rainy: 'Piovoso', pouring: 'Pioggia forte', lightning: 'Temporale', fog: 'Nebbia', windy: 'Ventoso', snowy: 'Neve' };

  NEXUS_DASHBOARD_WIDGETS.register({
    id: 'lgt-master', label: 'Luci master', category: 'Illuminazione', icon: 'luci', desc: 'Interruttore generale luci', size: { w: 24, h: 16 }, tier: 'free', pack: 'lights',
    domain: 'light', defaults: { entity: '', label: 'Tutte le luci' },
    sanitizeConfig: c => cfgSan(c, { entity: '', label: 'Tutte le luci' }),
    render: () => U.css + '<div class="adw"><div class="adw-head"><div class="adw-ico" data-ref="ico"></div><div style="min-width:0;flex:1"><div class="adw-big" data-ref="val" style="font-size:clamp(17px,7cqw,26px)">--</div><div class="adw-sub" data-ref="sub"></div></div></div><div class="adw-btns"><button type="button" class="adw-btn" data-ref="btn" data-adw-act="">Accendi</button></div></div>',
    update: () => ({}),
    updateDom: (app, inst, ctx) => {
      const r = U.refs(ctx.node), cfg = inst.config || {};
      const id = U.resolve(app, cfg.entity) || (cfg.entity ? '' : app._pickDomain('light'));
      const s = U.state(app, id);
      if (!s) { U.setText(r.val, '--'); U.setText(r.sub, 'Seleziona luce o gruppo'); r.ico.innerHTML = U.icon('bulb'); r.btn.setAttribute('data-adw-act', ''); return; }
      const a = s.attributes || {}, on = s.state === 'on';
      U.setText(r.val, on ? 'Accese' : 'Spente');
      U.setText(r.sub, (cfg.label || app._fname(id)) + (Array.isArray(a.entity_id) ? ' · ' + a.entity_id.length + ' luci' : ''));
      r.ico.innerHTML = U.icon('luci');
      r.btn.setAttribute('data-adw-act', 'toggle|' + id);
      U.setText(r.btn, on ? 'Spegni' : 'Accendi');
      r.btn.classList.toggle('is-on', on);
      ctx.node.dataset.state = on ? 'warm' : 'off';
    },
    action: (app, inst, act) => U.handleAction(app, act),
    previewFixture: { state: 'warm' },
    settingsSchema: { tabs: [{ id: 'data', fields: [
      { key: 'entity', type: 'entity', domain: 'light', label: 'Luce / gruppo master' },
      { key: 'label', type: 'text', label: 'Etichetta' }
    ] }] }
  });

  NEXUS_DASHBOARD_WIDGETS.register({
    id: 'lgt-scenes', label: 'Scene luci', category: 'Illuminazione', icon: 'scenes', desc: 'Scene luminose one-tap', size: { w: 28, h: 18 }, tier: 'free', pack: 'lights',
    domain: 'scene', defaults: { scenes: [], title: 'Scene' },
    sanitizeConfig: c => cfgSan(c, { scenes: [], title: 'Scene' }),
    render: () => U.css + '<div class="adw"><div class="adw-scenes" data-ref="grid"></div></div>',
    update: () => ({}),
    updateDom: (app, inst, ctx) => {
      const r = U.refs(ctx.node), cfg = inst.config || {};
      const list = U.ids(cfg.scenes, app);
      U.setList(r.grid, list.join('|') + '|' + cfg.title, frag => {
        if (!list.length) { frag.appendChild(U.mk('div', 'adw-empty', 'Configura le scene nelle impostazioni')); return; }
        list.forEach(id => {
          const s = U.state(app, id);
          const nm = app._fname(id) || id;
          const b = U.mk('button', 'adw-scene', null, { type: 'button', 'data-adw-act': 'scene|' + id });
          const ico = U.mk('span', '', null);
          ico.innerHTML = U.icon(U.sceneIcon(nm));
          b.appendChild(ico);
          b.appendChild(U.mk('span', '', nm));
          if (s && s.state === 'on') b.classList.add('is-on');
          frag.appendChild(b);
        });
      });
      ctx.node.dataset.state = 'warm';
    },
    action: (app, inst, act) => U.handleAction(app, act),
    previewFixture: { state: 'warm' },
    settingsSchema: { tabs: [{ id: 'data', fields: [
      { key: 'title', type: 'text', label: 'Titolo' },
      { key: 'scenes', type: 'entities', domain: 'scene', label: 'Scene' }
    ] }] }
  });

  NEXUS_DASHBOARD_WIDGETS.register({
    id: 'lgt-rooms', label: 'Stanze luci', category: 'Illuminazione', icon: 'grid', desc: 'Gruppi luci per stanza con conteggio', size: { w: 28, h: 22 }, tier: 'free', pack: 'lights',
    domain: 'light', defaults: { rooms: [] },
    sanitizeConfig: c => cfgSan(c, { rooms: [] }),
    render: () => U.css + '<div class="adw"><div class="adw-list" data-ref="list"></div></div>',
    update: () => ({}),
    updateDom: (app, inst, ctx) => {
      const r = U.refs(ctx.node), cfg = inst.config || {};
      const list = U.ids(cfg.rooms, app);
      const rows = list.map(id => {
        const s = U.state(app, id), a = (s && s.attributes) || {};
        let on = 0;
        if (Array.isArray(a.entity_id) && a.entity_id.length) on = a.entity_id.map(m => U.state(app, m)).filter(x => x && x.state === 'on').length;
        else on = s && s.state === 'on' ? 1 : 0;
        return { id, name: app._fname(id), on, total: Array.isArray(a.entity_id) ? a.entity_id.length : 1, active: s && s.state === 'on' };
      });
      U.setList(r.list, JSON.stringify(rows), frag => {
        if (!rows.length) { frag.appendChild(U.mk('div', 'adw-empty', 'Configura gruppi o luci nelle impostazioni')); return; }
        rows.forEach(it => {
          const row = U.mk('button', 'adw-row', null, { type: 'button', 'data-adw-act': 'toggle|' + it.id, style: 'background:none;border:0;width:100%;text-align:left;cursor:pointer' });
          row.appendChild(U.mk('span', 'adw-nm', it.name));
          const badge = U.mk('span', 'adw-val', it.total > 1 ? it.on + '/' + it.total : (it.active ? 'On' : 'Off'));
          row.appendChild(badge);
          frag.appendChild(row);
        });
      });
      ctx.node.dataset.state = rows.some(x => x.on > 0) ? 'warm' : 'off';
    },
    action: (app, inst, act) => U.handleAction(app, act),
    previewFixture: { state: 'warm' },
    settingsSchema: { tabs: [{ id: 'data', fields: [{ key: 'rooms', type: 'entities', domain: 'light', label: 'Gruppi / luci' }] }] }
  });

  NEXUS_DASHBOARD_WIDGETS.register({
    id: 'lgt-chart', label: 'Grafico luci', category: 'Illuminazione', icon: 'chart', desc: 'Potenza o consumo impianto luci', size: { w: 26, h: 20 }, tier: 'free', pack: 'lights',
    domain: 'sensor', defaults: { entity: '', max: '', unit: '' },
    sanitizeConfig: c => cfgSan(c, { entity: '', max: '', unit: '' }),
    render: () => U.css + '<div class="adw"><div class="adw-head"><div style="min-width:0;flex:1"><div class="adw-big" data-ref="val">--</div><div class="adw-sub" data-ref="sub"></div></div><div class="adw-ico">' + U.icon('chart') + '</div></div><div class="adw-bar"><i data-ref="bar"></i></div></div>',
    update: () => ({}),
    updateDom: (app, inst, ctx) => {
      const r = U.refs(ctx.node), cfg = inst.config || {};
      const id = U.resolve(app, cfg.entity), s = U.state(app, id);
      if (!s) { U.setText(r.val, '--'); U.setText(r.sub, 'Seleziona sensore potenza'); r.bar.style.width = '0%'; return; }
      const n = U.num(s.state), a = s.attributes || {};
      const unit = cfg.unit || a.unit_of_measurement || '';
      let max = U.num(cfg.max); if (max === null || max <= 0) max = Math.max(100, n ? Math.abs(n) * 1.5 : 100);
      U.setText(r.val, (n === null ? s.state : U.fmt(n, 1)) + (unit ? ' ' + unit : ''));
      U.setText(r.sub, app._fname(id));
      r.bar.style.width = (n === null ? 0 : Math.max(0, Math.min(100, n / max * 100))).toFixed(1) + '%';
      ctx.node.dataset.state = n !== null && n > 0 ? 'warm' : 'off';
    },
    previewFixture: { state: 'warm' },
    settingsSchema: { tabs: [{ id: 'data', fields: [
      { key: 'entity', type: 'entity', domain: 'sensor', label: 'Sensore potenza/consumo' },
      { key: 'max', type: 'number', label: 'Valore massimo barra', min: 0, placeholder: 'auto' },
      { key: 'unit', type: 'text', label: 'Unità personalizzata', placeholder: 'auto' }
    ] }] }
  });

  NEXUS_DASHBOARD_WIDGETS.register({
    id: 'lgt-weather', label: 'Meteo luci', category: 'Illuminazione', icon: 'weather', desc: 'Meteo per la pagina luci', size: { w: 22, h: 14 }, tier: 'free', pack: 'lights',
    domain: 'weather', defaults: { entity: '', weatherAlign: 'left', weatherLayout: 'icon-left', weatherTextMode: 'minimal', weatherTextSize: 100, weatherIconSize: 40, hideHeader: true, opacity: 0, blur: 0, radius: 4, borderWidth: 0, glowStrength: 0 },
    sanitizeConfig: c => {
      const out = cfgSan(c, { entity: '', weatherAlign: 'left', weatherLayout: 'icon-left', weatherTextMode: 'minimal', weatherTextSize: 100, weatherIconSize: 40, hideHeader: true, opacity: 0, blur: 0, radius: 4, borderWidth: 0, glowStrength: 0 });
      out.weatherAlign = ['left', 'center', 'right'].indexOf(out.weatherAlign) >= 0 ? out.weatherAlign : 'left';
      out.weatherLayout = ['icon-left', 'icon-right', 'icon-top', 'icon-bottom'].indexOf(out.weatherLayout) >= 0 ? out.weatherLayout : 'icon-left';
      out.weatherTextMode = out.weatherTextMode === 'extended' ? 'extended' : 'minimal';
      const ts = U.num(out.weatherTextSize);
      out.weatherTextSize = ts === null ? 100 : Math.round(Math.min(200, Math.max(60, ts)));
      const isz = U.num(out.weatherIconSize);
      out.weatherIconSize = isz === null ? 40 : Math.round(Math.min(64, Math.max(14, isz)));
      return out;
    },
    render: () => U.css + '<div class="adw adw-weather"><div class="adw-weather-head"><div class="adw-ico adw-weather-ico" data-ref="ico"></div><div class="adw-weather-text"><div class="adw-big" data-ref="val">--</div><div class="adw-sub" data-ref="sub"></div></div></div></div>',
    update: () => ({}),
    updateDom: (app, inst, ctx) => {
      const r = U.refs(ctx.node), cfg = inst.config || {};
      const align = ['left', 'center', 'right'].indexOf(cfg.weatherAlign) >= 0 ? cfg.weatherAlign : 'left';
      const layout = ['icon-left', 'icon-right', 'icon-top', 'icon-bottom'].indexOf(cfg.weatherLayout) >= 0 ? cfg.weatherLayout : 'icon-left';
      const textMode = cfg.weatherTextMode === 'extended' ? 'extended' : 'minimal';
      const tsRaw = U.num(cfg.weatherTextSize);
      const ts = tsRaw === null ? 100 : Math.round(Math.min(200, Math.max(60, tsRaw)));
      const icoRaw = U.num(cfg.weatherIconSize);
      const icoSz = icoRaw === null ? 40 : Math.round(Math.min(64, Math.max(14, icoRaw)));
      ctx.node.dataset.weatherAlign = align;
      ctx.node.dataset.weatherLayout = layout;
      ctx.node.dataset.weatherTextMode = textMode;
      if (ts !== 100) ctx.node.style.setProperty('--wx-text-scale', String(ts / 100));
      else ctx.node.style.removeProperty('--wx-text-scale');
      ctx.node.style.setProperty('--wx-ico-size', icoSz + 'px');
      const id = U.resolve(app, cfg.entity) || (cfg.entity ? '' : app._pickDomain('weather'));
      const s = U.state(app, id);
      if (!s) { U.setText(r.val, '--'); U.setText(r.sub, 'Seleziona entità meteo'); const ph = 'Select'; if (r.ico._adwIco !== ph) { r.ico._adwIco = ph; r.ico.innerHTML = U.weatherIcon('cloudy'); } return; }
      const a = s.attributes || {};
      U.setText(r.val, a.temperature != null ? Math.round(Number(a.temperature)) + '°C' : '--');
      const cond = weatherMap[s.state] || s.state || '--';
      U.setText(r.sub, textMode === 'extended'
        ? cond + (a.humidity != null ? ' · ' + a.humidity + '%' : '') + (id ? ' · ' + app._fname(id) : '')
        : cond);
      const icoKey = String(s.state || 'cloudy');
      if (r.ico._adwIco !== icoKey) { r.ico._adwIco = icoKey; r.ico.innerHTML = U.weatherIcon(s.state); }
      ctx.node.dataset.state = 'cool';
    },
    previewFixture: { state: 'cool' },
    settingsSchema: { tabs: [{ id: 'data', fields: [{ key: 'entity', type: 'entity', domain: 'weather', label: 'Entità meteo' }] }] }
  });
})();

(() => {
  const U = ADW_UI;
  const cfgSan = (cfg, defaults) => U.defaultSanitize(cfg, defaults);
  const clampNum = (v, def, min, max) => {
    const n = U.num(v);
    return n === null ? def : Math.round(Math.min(max, Math.max(min, n)));
  };
  const strVal = (v, def) => (v === undefined || v === null) ? def : String(v);
  const capTxt = v => {
    const t = String(v == null ? '' : v).replace(/[_-]+/g, ' ').trim();
    return t ? t.charAt(0).toUpperCase() + t.slice(1) : '--';
  };
  const pickAutoSensor = (app, kind) => {
    const st = (app && app._hass && app._hass.states) || {};
    const ids = Object.keys(st).filter(id => id.indexOf('sensor.') === 0).sort();
    const info = id => {
      const a = (st[id] && st[id].attributes) || {};
      return { u: String(a.unit_of_measurement || '').trim(), dc: String(a.device_class || '').toLowerCase(), txt: (id + ' ' + String(a.friendly_name || '')).toLowerCase() };
    };
    const find = fn => ids.find(id => fn(info(id), id)) || '';
    if (kind === 'temp') return find(x => x.dc === 'temperature' || /°\s*[cf]/i.test(x.u) || /^[cf]$/i.test(x.u) || /temp/.test(x.txt));
    if (kind === 'humidity') return find(x => x.dc === 'humidity' || /humid|umid|moist/.test(x.txt));
    if (kind === 'air') return find(x => /air|aria|aqi|pm2|pm10|pm25|voc|co2|quality|qualit/.test(x.txt) || /^(aqi|µg\/m³|ug\/m³)$/i.test(x.u));
    return '';
  };
  const HERO_DEFAULTS = {
    hideHeader: true, transparent: true, heroAlign: 'left', heroSize: 100, heroWeight: 700, heroCase: 'none', heroTracking: -2
  };
  const COMFORT_DEFAULTS = {
    entity: '', hideHeader: true, transparent: true,
    subAlign: 'left', subSize: 100, subWeight: 600, subCase: 'upper', subTracking: 6,
    comfortMin: 18, comfortMax: 26, coldLabel: 'Cold', comfortLabel: 'Comfortable', hotLabel: 'Hot',
    tempSeparator: ' - ', tempUnit: '°', tempDecimals: 0
  };
  const CHIP_BASE_DEFAULTS = {
    entity: '', hideHeader: true, opacity: 65, blur: 14, radius: 40, borderWidth: 0, glowStrength: 0,
    chipLayout: 'icon-left', chipAlign: 'left', chipTextSize: 100, chipIconSize: 20
  };
  const HUMIDITY_DEFAULTS = Object.assign({}, CHIP_BASE_DEFAULTS, {
    humidityHigh: 65, humidityLow: 35,
    humidityHighLabel: 'High', humidityMidLabel: 'Normal', humidityLowLabel: 'Low',
    humidityShowNumber: false
  });
  const AIR_DEFAULTS = Object.assign({}, CHIP_BASE_DEFAULTS, {
    airExcellentMax: 50, airGoodMax: 100, airModerateMax: 150,
    airExcellentLabel: 'Excellent', airGoodLabel: 'Good', airModerateLabel: 'Moderate', airPoorLabel: 'Poor',
    airShowNumber: false
  });
  const sanChipBase = out => {
    out.chipLayout = ['icon-left', 'icon-right', 'icon-top', 'icon-bottom'].indexOf(out.chipLayout) >= 0 ? out.chipLayout : 'icon-left';
    out.chipAlign = ['left', 'center', 'right'].indexOf(out.chipAlign) >= 0 ? out.chipAlign : 'left';
    out.chipTextSize = clampNum(out.chipTextSize, 100, 60, 200);
    out.chipIconSize = clampNum(out.chipIconSize, 20, 14, 64);
    return out;
  };
  const weatherMap = {
    'clear-night': 'Sereno', sunny: 'Soleggiato', partlycloudy: 'Parz. nuvoloso', cloudy: 'Nuvoloso',
    rainy: 'Piovoso', pouring: 'Pioggia forte', lightning: 'Temporale', fog: 'Nebbia', windy: 'Ventoso', snowy: 'Neve'
  };
  const sceneActs = app => 0;
  const ADW_FONT_OPTIONS = [
    ['modern', 'Moderno', 'system-ui,-apple-system,"Segoe UI",Roboto,Helvetica,Arial,sans-serif'],
    ['elegant', 'Elegante', 'Georgia,"Times New Roman",serif'],
    ['round', 'Arrotondato', '"Trebuchet MS",Verdana,Tahoma,sans-serif'],
    ['classic', 'Classico', 'Palatino,"Book Antiqua","URW Palladio L",serif'],
    ['mono', 'Digitale', 'ui-monospace,"SFMono-Regular",Menlo,Consolas,"Courier New",monospace']
  ];
  const ADW_FONT_STACKS = ADW_FONT_OPTIONS.reduce((acc, f) => { acc[f[0]] = f[2]; return acc; }, {});
  const ADW_FONT_OPTS = ADW_FONT_OPTIONS.map(f => [f[0], f[1]]);
  const adwFont = k => ADW_FONT_STACKS[k] || ADW_FONT_STACKS.modern;

  NEXUS_DASHBOARD_WIDGETS.register({
    id: 'ov-clock', label: 'Orologio', category: 'Overview', icon: 'clock', desc: 'Ora e data correnti', size: { w: 18, h: 14 }, tier: 'free', pack: 'overview',
    defaults: { locale: 'it-IT', showDate: true, position: 'left', font: 'modern', textSize: 100 },
    sanitizeConfig: c => { const out = cfgSan(c, { locale: 'it-IT', showDate: true, position: 'left', font: 'modern', textSize: 100 }); out.textSize = clampNum(out.textSize, 100, 50, 250); return out; },
    render: () => U.css + '<div class="adw adw-clock" data-ref="root" data-pos="left"><div class="adw-clock-time" data-ref="clock"></div><div class="adw-clock-date" data-ref="date"></div></div>',
    update: () => ({}),
    updateDom: (app, inst, ctx) => {
      const r = U.refs(ctx.node), cfg = inst.config || {};
      const now = new Date();
      let loc = cfg.locale || 'it-IT';
      const cap = t => String(t || '').replace(/(^|\s)(\S)/g, (m, a, b) => a + b.toUpperCase());
      const pos = ['top', 'bottom', 'right', 'left'].indexOf(cfg.position) >= 0 ? cfg.position : 'left';
      if (r.root && r.root.dataset.pos !== pos) r.root.dataset.pos = pos;
      const font = adwFont(cfg.font);
      if (r.root && r.root._adwFont !== font) { r.root._adwFont = font; r.root.style.fontFamily = font; }
      const scale = clampNum(cfg.textSize, 100, 50, 250) / 100;
      if (r.root && r.root._adwScale !== scale) { r.root._adwScale = scale; r.root.style.setProperty('--adw-clock-scale', scale); }
      try { U.setText(r.clock, now.toLocaleTimeString(loc, { hour: '2-digit', minute: '2-digit', hour12: false })); } catch (e) { U.setText(r.clock, now.toTimeString().slice(0, 5)); }
      try { U.setText(r.date, cfg.showDate === false ? '' : cap(now.toLocaleDateString(loc, { weekday: 'long', day: 'numeric', month: 'long' }))); } catch (e) { U.setText(r.date, cap(now.toLocaleDateString())); }
    },
    previewFixture: { state: 'cool' },
    settingsSchema: { tabs: [{ id: 'data', fields: [
      { key: 'locale', type: 'select', label: 'Lingua / formato', options: [['it-IT', 'Italiano'], ['en-GB', 'English']] },
      { key: 'position', type: 'select', label: 'Posizione', options: [['top', 'Sopra'], ['bottom', 'Sotto'], ['right', 'Destra'], ['left', 'Sinistra']] },
      { key: 'font', type: 'select', label: 'Font orologio', options: ADW_FONT_OPTS },
      { key: 'textSize', type: 'number', label: 'Dimensione testo (%)', min: 50, max: 250 },
      { key: 'showDate', type: 'checkbox', label: 'Mostra data' }
    ] }] }
  });

  NEXUS_DASHBOARD_WIDGETS.register({
    id: 'ov-greeting', label: 'Saluto', category: 'Overview', icon: 'home', desc: 'Saluto in base all’ora', size: { w: 20, h: 14 }, tier: 'free', pack: 'overview',
    defaults: { name: '', morning: 'Buongiorno', afternoon: 'Buon pomeriggio', evening: 'Buonasera', night: 'Buonanotte', font: 'modern', textSize: 100 },
    sanitizeConfig: c => { const out = cfgSan(c, { name: '', morning: 'Buongiorno', afternoon: 'Buon pomeriggio', evening: 'Buonasera', night: 'Buonanotte', font: 'modern', textSize: 100 }); out.textSize = clampNum(out.textSize, 100, 50, 250); return out; },
    render: () => U.css + '<div class="adw" data-ref="root"><div class="adw-big" data-ref="greet" style="font-size:calc(clamp(16px,6.5cqw,26px) * var(--adw-greet-scale,1))"></div><div class="adw-sub" data-ref="sub"></div></div>',
    update: () => ({}),
    updateDom: (app, inst, ctx) => {
      const r = U.refs(ctx.node), cfg = inst.config || {};
      const h = new Date().getHours();
      const key = h >= 5 && h < 12 ? 'morning' : (h >= 12 && h < 18 ? 'afternoon' : (h >= 18 && h < 23 ? 'evening' : 'night'));
      const font = adwFont(cfg.font);
      if (r.root && r.root._adwFont !== font) { r.root._adwFont = font; r.root.style.fontFamily = font; }
      const scale = clampNum(cfg.textSize, 100, 50, 250) / 100;
      if (r.root && r.root._adwScale !== scale) { r.root._adwScale = scale; r.root.style.setProperty('--adw-greet-scale', scale); }
      U.setText(r.greet, String(cfg[key] || '') + (cfg.name ? ', ' + cfg.name : ''));
      U.setText(r.sub, new Date().toLocaleDateString('it-IT', { weekday: 'long', day: 'numeric', month: 'long' }));
    },
    previewFixture: { state: 'warm' },
    settingsSchema: { tabs: [{ id: 'data', fields: [
      { key: 'name', type: 'text', label: 'Nome (opzionale)' },
      { key: 'morning', type: 'text', label: 'Mattina' },
      { key: 'afternoon', type: 'text', label: 'Pomeriggio' },
      { key: 'evening', type: 'text', label: 'Sera' },
      { key: 'night', type: 'text', label: 'Notte' },
      { key: 'font', type: 'select', label: 'Font saluto', options: ADW_FONT_OPTS },
      { key: 'textSize', type: 'number', label: 'Dimensione testo (%)', min: 50, max: 250 }
    ] }] }
  });

  NEXUS_DASHBOARD_WIDGETS.register({
    id: 'ov-greeting-status', label: 'Saluto e stato casa', category: 'Overview', icon: 'home', desc: 'Saluto con stato della casa', size: { w: 40, h: 14 }, tier: 'free', pack: 'overview',
    defaults: { name: '', morning: 'Buongiorno', afternoon: 'Buon pomeriggio', evening: 'Buonasera', night: 'Buonanotte', show_status: true, status_pos: 'bottom', windows: [], font: 'modern', textSize: 100 },
    sanitizeConfig: c => { const out = cfgSan(c, { name: '', morning: 'Buongiorno', afternoon: 'Buon pomeriggio', evening: 'Buonasera', night: 'Buonanotte', show_status: true, status_pos: 'bottom', windows: [], font: 'modern', textSize: 100 }); out.textSize = clampNum(out.textSize, 100, 50, 250); return out; },
    render: () => U.css + '<div class="adw adw-hs" data-ref="root" data-pos="bottom">' +
      '<div class="adw-hs-greet" data-ref="greet"></div>' +
      '<div class="adw-hs-alert" data-ref="alert"></div>' +
    '</div>',
    update: () => ({}),
    updateDom: (app, inst, ctx) => {
      const r = U.refs(ctx.node), cfg = inst.config || {};
      const h = new Date().getHours();
      const key = h >= 5 && h < 12 ? 'morning' : (h >= 12 && h < 18 ? 'afternoon' : (h >= 18 && h < 23 ? 'evening' : 'night'));
      U.setText(r.greet, String(cfg[key] || '') + (cfg.name ? ', ' + cfg.name : ''));
      const font = adwFont(cfg.font);
      if (r.root && r.root._adwFont !== font) { r.root._adwFont = font; r.root.style.fontFamily = font; }
      const scale = clampNum(cfg.textSize, 100, 50, 250) / 100;
      if (r.root && r.root._adwScale !== scale) { r.root._adwScale = scale; r.root.style.setProperty('--adw-hs-scale', scale); }
      const pos = ['top', 'bottom', 'right', 'left'].indexOf(cfg.status_pos) >= 0 ? cfg.status_pos : 'bottom';
      if (r.root && r.root.dataset.pos !== pos) r.root.dataset.pos = pos;
      const showStatus = cfg.show_status !== false;
      if (r.alert) r.alert.style.display = showStatus ? '' : 'none';
      if (!showStatus) {
        U.setText(r.alert, '');
        ctx.node.dataset.state = 'cool';
        return;
      }
      const ws = U.ids(cfg.windows, app);
      let winOpen = 0, winTotal = 0;
      const counted = {};
      ws.forEach(id => {
        const s = U.state(app, id);
        if (!s) return;
        const a = s.attributes || {};
        const members = Array.isArray(a.entity_id) && a.entity_id.length ? a.entity_id : [id];
        members.forEach(m => {
          if (counted[m]) return;
          counted[m] = 1;
          const ms = m === id ? s : U.state(app, m);
          if (!ms) return;
          winTotal++;
          const d = String(m).split('.')[0];
          const open = d === 'cover' ? (ms.state === 'open' || ms.state === 'opening' || ms.state === 'closing') : (ms.state === 'on' || ms.state === 'open');
          if (open) winOpen++;
        });
      });
      let alertText = 'Configura lo stato della casa', alertTone = 'off';
      if (winOpen > 0) {
        alertText = 'Attenzione: ' + winOpen + (winOpen === 1 ? ' finestra o porta aperta' : ' finestre o porte aperte');
        alertTone = 'alert';
      } else if (winTotal) {
        alertText = 'Tutto tranquillo in casa';
        alertTone = 'ok';
      }
      U.setText(r.alert, alertText);
      if (r.alert && r.alert.dataset.tone !== alertTone) r.alert.dataset.tone = alertTone;
      ctx.node.dataset.state = alertTone === 'alert' ? 'alert' : (alertTone === 'ok' ? 'eco' : 'off');
    },
    previewFixture: { state: 'warm' },
    settingsSchema: { tabs: [
      { id: 'saluto', label: 'Saluto', fields: [
        { key: 'name', type: 'text', label: 'Nome (opzionale)' },
        { key: 'morning', type: 'text', label: 'Mattina' },
        { key: 'afternoon', type: 'text', label: 'Pomeriggio' },
        { key: 'evening', type: 'text', label: 'Sera' },
        { key: 'night', type: 'text', label: 'Notte' },
        { key: 'font', type: 'select', label: 'Font saluto', options: ADW_FONT_OPTS },
        { key: 'textSize', type: 'number', label: 'Dimensione testo (%)', min: 50, max: 250 }
      ] },
      { id: 'stato', label: 'Stato casa', fields: [
        { key: 'show_status', type: 'checkbox', label: 'Mostra stato della casa' },
        { key: 'status_pos', type: 'select', label: 'Posizione stato casa', options: [['top', 'Sopra'], ['bottom', 'Sotto'], ['right', 'Destra'], ['left', 'Sinistra']] },
        { key: 'windows', type: 'entities', domain: ['binary_sensor', 'cover'], label: 'Finestre / porte / cover' }
      ] }
    ] }
  });

  const SEC_EXCLUDE_RE = /(?:^|[^a-z])(leapmotor|tesla|bmw|audi|volkswagen|volvo|ford|toyota|renault|peugeot|citroen|fiat|jeep|mercedes|hyundai|kia|skoda|dacia|opel|seat|cupra|byd|polestar|rivian|lucid|xpeng|nio|vehicle|veicolo|auto|car|moto|scooter|camper|caravan|trailer|rimorchio|frigate|gate|cancello|cancelli|cancell|asciugatrice|lavatrice|lavastoviglie|lavapiatti|frigorifero|frigo|forno|microonde|dishwasher|washer|dryer|refrigerator|fridge|oven|microwave|television|telecomando|aspirapolvere|vacuum|purificatore|deumidificatore|umidificatore|caldaia|boiler)(?:[^a-z]|$)/i;
  const secEntityMatch = (id, s, group, app) => {
    if (!s) return false;
    if (adwIsFrigateEntity(app, id, s)) return false;
    const dom = String(id || '').split('.')[0];
    if (dom !== 'binary_sensor' && dom !== 'cover') return false;
    const st = String(s.state || '').trim().toLowerCase();
    const a = s.attributes || {};
    const dc = String(a.device_class || '').toLowerCase();
    const txt = (String(id || '') + ' ' + String(a.friendly_name || '')).toLowerCase();
    if (SEC_EXCLUDE_RE.test(txt)) return false;
    if (dom === 'binary_sensor' && st !== 'on' && st !== 'off') return false;
    if (dom === 'cover' && ['open', 'closed', 'opening', 'closing'].indexOf(st) < 0) return false;
    if (group === 'doors') {
      if (dom === 'binary_sensor') {
        if (['door', 'garage_door'].indexOf(dc) >= 0) return true;
        return (!dc || dc === 'opening') && /door|porta|portone|portoncino|ingresso/.test(txt);
      }
      if (['door', 'garage'].indexOf(dc) >= 0) return true;
      return !dc && /door|porta|portone|garage/.test(txt);
    }
    if (group === 'windows') {
      if (dom === 'binary_sensor') {
        if (dc === 'window') return true;
        return (!dc || dc === 'opening') && /window|finestra|finestre/.test(txt);
      }
      if (['window', 'shutter', 'blind', 'curtain', 'awning', 'shade'].indexOf(dc) >= 0) return true;
      return !dc && /window|finestra|finestre|tapparella|persiana/.test(txt);
    }
    if (dom !== 'binary_sensor') return false;
    if (['motion', 'occupancy', 'presence'].indexOf(dc) >= 0) return true;
    if (dc) return false;
    return /motion|movimento|pir|presen|occup|rilevamento/.test(txt);
  };

  NEXUS_DASHBOARD_WIDGETS.register({
    id: 'ov-security', label: 'Sicurezza', category: 'Sicurezza', icon: 'shield', desc: 'Stato allarme con comandi e popup sicurezza', size: { w: 20, h: 14 }, tier: 'free', pack: 'overview',
    domain: 'alarm_control_panel',
    defaults: { entity: '', hideHeader: true, doors: [], windows: [], sensors: [], pin_enabled: false, pin_code: '' },
    sanitizeConfig: c => {
      const out = cfgSan(c, { entity: '', hideHeader: true, doors: [], windows: [], sensors: [], pin_enabled: false, pin_code: '' });
      out.pin_enabled = !!out.pin_enabled;
      out.pin_code = String(out.pin_code || '').trim().slice(0, 64);
      out.quickButtons = [];
      return out;
    },
    render: () => U.css + '<div class="adw adw-sec" data-ref="root"><span class="adw-sec-ico" data-ref="ico">' + U.icon('shield') + '</span><span class="adw-sec-text"><span class="adw-sec-title" data-ref="title">Sicurezza</span><span class="adw-sec-state" data-ref="state">--</span></span></div>',
    update: () => ({}),
    updateDom: (app, inst, ctx) => {
      const r = U.refs(ctx.node), cfg = inst.config || {};
      const isPrev = String(inst.id || '').indexOf('cat-prev-') === 0;
      const customIco = cfg.customIcon && validIconVal(cfg.customIcon) ? cfg.customIcon : '';
      const applyIcon = key => {
        const iconKey = customIco || key;
        if (r.ico && r.ico._adwIco !== iconKey) {
          r.ico._adwIco = iconKey;
          r.ico.innerHTML = app._renderIcon(iconKey, 'shield');
        }
      };
      U.setText(r.title, inst.title || 'Sicurezza');
      const id = U.resolve(app, cfg.entity) || (cfg.entity ? '' : app._pickDomain('alarm_control_panel'));
      const s = U.state(app, id);
      if (!s) {
        applyIcon('shield');
        if (isPrev) { U.setText(r.state, 'Disattivo'); ctx.node.dataset.state = 'eco'; return; }
        U.setText(r.state, cfg.entity ? 'Non disponibile' : 'Seleziona allarme');
        ctx.node.dataset.state = 'off';
        return;
      }
      const st = String(s.state || '').trim().toLowerCase();
      let lbl = 'Disattivo', ds = 'eco', iconKey = 'shield';
      if (st === 'triggered') { lbl = 'ALLARME'; ds = 'alert'; iconKey = 'shield-lock'; }
      else if (st === 'pending') { lbl = 'In attesa'; ds = 'warm'; iconKey = 'shield-home'; }
      else if (st === 'arming') { lbl = 'Inserimento…'; ds = 'warm'; iconKey = 'shield-home'; }
      else if (st === 'armed_home' || st === 'armed_night') { lbl = 'Parziale'; ds = 'warm'; iconKey = 'shield-home'; }
      else if (st.indexOf('armed') === 0) { lbl = 'Attivo'; ds = 'alert'; iconKey = 'shield-lock'; }
      else if (st === 'disarmed') { lbl = 'Disattivo'; ds = 'eco'; iconKey = 'shield'; }
      else if (st === 'unavailable' || st === 'unknown' || !st) { lbl = 'Non disponibile'; ds = 'off'; iconKey = 'shield'; }
      else { lbl = st.charAt(0).toUpperCase() + st.slice(1); ds = 'cool'; iconKey = 'shield'; }
      applyIcon(iconKey);
      U.setText(r.state, lbl);
      ctx.node.dataset.state = ds;
    },
    previewFixture: { state: 'eco' },
    settingsSchema: { tabs: [
      { id: 'sensors', label: 'Sensori nel popup', fields: [
        { key: 'doors', type: 'entities', domain: ['binary_sensor', 'cover'], label: 'Porte', filter: (id, s, app) => secEntityMatch(id, s, 'doors', app) },
        { key: 'windows', type: 'entities', domain: ['binary_sensor', 'cover'], label: 'Finestre', filter: (id, s, app) => secEntityMatch(id, s, 'windows', app) },
        { key: 'sensors', type: 'entities', domain: ['binary_sensor'], label: 'Sensori movimento / presenza (PIR)', filter: (id, s, app) => secEntityMatch(id, s, 'sensors', app) }
      ] },
      { id: 'pin', label: 'PIN', fields: [
        { key: 'pin_enabled', type: 'checkbox', label: 'Richiedi il PIN per i comandi allarme' }
      ] }
    ] }
  });

  NEXUS_DASHBOARD_WIDGETS.register({
    id: 'ov-weather', label: 'Meteo overview', category: 'Overview', icon: 'weather', desc: 'Meteo compatto con temperatura e umidità', size: { w: 22, h: 16 }, tier: 'free', pack: 'overview',
    domain: 'weather', defaults: { entity: '', weatherAlign: 'left', weatherLayout: 'icon-left', weatherTextMode: 'minimal', weatherTextSize: 100, weatherIconSize: 40, hideHeader: true, opacity: 0, blur: 0, radius: 4, borderWidth: 0, glowStrength: 0 },
    sanitizeConfig: c => {
      const out = cfgSan(c, { entity: '', weatherAlign: 'left', weatherLayout: 'icon-left', weatherTextMode: 'minimal', weatherTextSize: 100, weatherIconSize: 40, hideHeader: true, opacity: 0, blur: 0, radius: 4, borderWidth: 0, glowStrength: 0 });
      out.weatherAlign = ['left', 'center', 'right'].indexOf(out.weatherAlign) >= 0 ? out.weatherAlign : 'left';
      out.weatherLayout = ['icon-left', 'icon-right', 'icon-top', 'icon-bottom'].indexOf(out.weatherLayout) >= 0 ? out.weatherLayout : 'icon-left';
      out.weatherTextMode = out.weatherTextMode === 'extended' ? 'extended' : 'minimal';
      const ts = U.num(out.weatherTextSize);
      out.weatherTextSize = ts === null ? 100 : Math.round(Math.min(200, Math.max(60, ts)));
      const isz = U.num(out.weatherIconSize);
      out.weatherIconSize = isz === null ? 40 : Math.round(Math.min(64, Math.max(14, isz)));
      return out;
    },
    render: () => U.css + '<div class="adw adw-weather"><div class="adw-weather-head"><div class="adw-ico adw-weather-ico" data-ref="ico"></div><div class="adw-weather-text"><div class="adw-big" data-ref="val">--</div><div class="adw-sub" data-ref="sub"></div></div></div></div>',
    update: () => ({}),
    updateDom: (app, inst, ctx) => {
      const r = U.refs(ctx.node), cfg = inst.config || {};
      const align = ['left', 'center', 'right'].indexOf(cfg.weatherAlign) >= 0 ? cfg.weatherAlign : 'left';
      const layout = ['icon-left', 'icon-right', 'icon-top', 'icon-bottom'].indexOf(cfg.weatherLayout) >= 0 ? cfg.weatherLayout : 'icon-left';
      const textMode = cfg.weatherTextMode === 'extended' ? 'extended' : 'minimal';
      const tsRaw = U.num(cfg.weatherTextSize);
      const ts = tsRaw === null ? 100 : Math.round(Math.min(200, Math.max(60, tsRaw)));
      const icoRaw = U.num(cfg.weatherIconSize);
      const icoSz = icoRaw === null ? 40 : Math.round(Math.min(64, Math.max(14, icoRaw)));
      ctx.node.dataset.weatherAlign = align;
      ctx.node.dataset.weatherLayout = layout;
      ctx.node.dataset.weatherTextMode = textMode;
      if (ts !== 100) ctx.node.style.setProperty('--wx-text-scale', String(ts / 100));
      else ctx.node.style.removeProperty('--wx-text-scale');
      ctx.node.style.setProperty('--wx-ico-size', icoSz + 'px');
      const id = U.resolve(app, cfg.entity) || (cfg.entity ? '' : app._pickDomain('weather'));
      const s = U.state(app, id);
      if (!s) { U.setText(r.val, '--'); U.setText(r.sub, 'Seleziona entità meteo'); const ph = 'Select'; if (r.ico._adwIco !== ph) { r.ico._adwIco = ph; r.ico.innerHTML = U.weatherIcon('cloudy'); } return; }
      const a = s.attributes || {};
      U.setText(r.val, a.temperature != null ? Math.round(Number(a.temperature)) + '°C' : '--');
      const cond = weatherMap[s.state] || s.state || '-';
      U.setText(r.sub, textMode === 'extended'
        ? cond + (a.humidity != null ? ' · ' + a.humidity + '%' : '') + (id ? ' · ' + app._fname(id) : '')
        : cond);
      const icoKey = String(s.state || 'cloudy');
      if (r.ico._adwIco !== icoKey) { r.ico._adwIco = icoKey; r.ico.innerHTML = U.weatherIcon(s.state); }
      ctx.node.dataset.state = 'cool';
    },
    previewFixture: { state: 'cool' },
    settingsSchema: { tabs: [{ id: 'data', fields: [{ key: 'entity', type: 'entity', domain: 'weather', label: 'Entità meteo' }] }] }
  });

  NEXUS_DASHBOARD_WIDGETS.register({
    id: 'ov-agenda', label: 'Agenda', category: 'Overview', icon: 'calendar', desc: 'Prossimi eventi dai calendari', size: { w: 26, h: 18 }, tier: 'free', pack: 'overview',
    defaults: { calendar_entities: [], maxEvents: 3 },
    sanitizeConfig: c => cfgSan(c, { calendar_entities: [], maxEvents: 3 }),
    render: () => U.css + '<div class="adw"><div class="adw-list" data-ref="list"></div></div>',
    update: () => ({}),
    updateDom: (app, inst, ctx) => {
      const cfg = inst.config || {}, r = U.refs(ctx.node);
      const list = U.ids(cfg.calendar_entities, app);
      const rows = [];
      list.forEach(id => {
        const s = U.state(app, id);
        if (!s) return;
        const a = s.attributes || {};
        let title = a.message || a.next_event || a.friendly_name || app._fname(id);
        let when = a.start_time || a.start || '';
        if (when) { const d = new Date(when); if (!isNaN(d.getTime())) when = d.toLocaleString('it-IT', { weekday: 'short', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }); }
        rows.push({ id, title, when: when || s.state || '' });
      });
      rows.sort((x, y) => String(x.when).localeCompare(String(y.when)));
      const show = rows.slice(0, Math.max(1, Math.round(U.num(cfg.maxEvents) || 3)));
      U.setList(r.list, JSON.stringify(show), frag => {
        if (!show.length) { frag.appendChild(U.mk('div', 'adw-empty', list.length ? 'Nessun evento in programma' : 'Configura i calendari nelle impostazioni')); return; }
        show.forEach(it => {
          const row = U.mk('div', 'adw-row');
          const left = U.mk('div', '', null, { style: 'min-width:0;flex:1' });
          left.appendChild(U.mk('div', 'adw-nm', it.title));
          left.appendChild(U.mk('div', 'adw-sub', it.when));
          row.appendChild(left);
          frag.appendChild(row);
        });
      });
    },
    previewFixture: { state: 'cool' },
    settingsSchema: { tabs: [{ id: 'data', fields: [
      { key: 'calendar_entities', type: 'entities', domain: 'calendar', label: 'Calendari' },
      { key: 'maxEvents', type: 'number', label: 'Numero eventi', min: 1, max: 10 }
    ] }] }
  });

  NEXUS_DASHBOARD_WIDGETS.register({
    id: 'ov-alarm', label: 'Allarme', category: 'Overview', icon: 'shield', desc: 'Stato sistema antifurto', size: { w: 22, h: 18 }, tier: 'free', pack: 'overview',
    domain: 'alarm_control_panel', defaults: { alarm_entity: '' },
    sanitizeConfig: c => cfgSan(c, { alarm_entity: '' }),
    render: () => U.css + '<div class="adw"><div class="adw-head"><div class="adw-ico" data-ref="ico"></div><div style="min-width:0;flex:1"><div class="adw-big" data-ref="val" style="font-size:clamp(16px,6.5cqw,24px)">--</div><div class="adw-sub" data-ref="sub"></div></div></div><div class="adw-btns" data-ref="btns"></div></div>',
    update: () => ({}),
    updateDom: (app, inst, ctx) => {
      const r = U.refs(ctx.node), cfg = inst.config || {};
      const id = U.resolve(app, cfg.alarm_entity) || (cfg.alarm_entity ? '' : app._pickDomain('alarm_control_panel'));
      const s = U.state(app, id);
      const labels = { disarmed: 'Disinserito', armed_home: 'In casa', armed_away: 'Fuori casa', armed_night: 'Notte', armed_vacation: 'Vacanza', arming: 'Inserimento…', pending: 'In attesa', triggered: 'ALLARME', unavailable: 'Non disponibile' };
      if (!s) { U.setText(r.val, '--'); U.setText(r.sub, 'Seleziona allarme'); r.ico.innerHTML = U.icon('shield'); U.setList(r.btns, '', () => {}); return; }
      const st = s.state || '';
      U.setText(r.val, labels[st] || st);
      U.setText(r.sub, app._fname(id));
      ctx.node.dataset.state = st === 'triggered' || st === 'pending' ? 'alert' : (st.indexOf('armed') === 0 ? 'warm' : 'eco');
      U.setList(r.btns, st + '|' + id, frag => {
        if (st.indexOf('armed') === 0 || st === 'pending') {
          const b = U.mk('button', 'adw-btn', 'Disinserisci', { type: 'button', 'data-adw-act': 'alarm|' + id + '|disarm' });
          frag.appendChild(b);
        } else if (st === 'disarmed') {
          frag.appendChild(U.mk('button', 'adw-btn', 'Inserisci', { type: 'button', 'data-adw-act': 'alarm|' + id + '|arm_away' }));
        } else if (st === 'triggered') {
          frag.appendChild(U.mk('button', 'adw-btn', 'Riconosci', { type: 'button', 'data-adw-act': 'alarm|' + id + '|alarm_disarm' }));
        }
      });
    },
    action: (app, inst, act) => U.handleAction(app, act),
    previewFixture: { state: 'warm' },
    settingsSchema: { tabs: [{ id: 'data', fields: [{ key: 'alarm_entity', type: 'entity', domain: 'alarm_control_panel', label: 'Entità allarme' }] }] }
  });

  NEXUS_DASHBOARD_WIDGETS.register({
    id: 'ov-status', label: 'Stato casa', category: 'Overview', icon: 'grid', desc: 'Riepilogo rapido luci, prese, clima e finestre', size: { w: 28, h: 20 }, tier: 'free', pack: 'overview',
    defaults: { lights: [], plugs: [], climate_entities: [], windows: [] },
    sanitizeConfig: c => cfgSan(c, { lights: [], plugs: [], climate_entities: [], windows: [] }),
    render: () => U.css + '<div class="adw"><div class="adw-grid">' +
      '<div class="adw-cell"><b data-ref="lights">--</b><span>Luci accese</span></div>' +
      '<div class="adw-cell"><b data-ref="plugs">--</b><span>Prese attive</span></div>' +
      '<div class="adw-cell"><b data-ref="climate">--</b><span>Clima acceso</span></div>' +
      '<div class="adw-cell"><b data-ref="windows">--</b><span>Finestre aperte</span></div></div></div>',
    update: () => ({}),
    updateDom: (app, inst, ctx) => {
      const r = U.refs(ctx.node), cfg = inst.config || {};
      const count = (raw, dom, onVal) => U.ids(raw, app).map(id => U.state(app, id)).filter(s => s && s.state === (onVal || 'on')).length;
      const total = raw => U.ids(raw, app).length;
      const ls = U.ids(cfg.lights, app), ps = U.ids(cfg.plugs, app), cs = U.ids(cfg.climate_entities, app), ws = U.ids(cfg.windows, app);
      const lightsOn = ls.map(id => U.state(app, id)).filter(s => s && s.state === 'on').length;
      const plugsOn = ps.map(id => U.state(app, id)).filter(s => s && s.state === 'on').length;
      const climOn = cs.map(id => U.state(app, id)).filter(s => s && s.state && s.state !== 'off').length;
      const winOpen = ws.map(id => U.state(app, id)).filter(s => s && s.state === 'on').length;
      U.setText(r.lights, ls.length ? lightsOn + '/' + ls.length : '--');
      U.setText(r.plugs, ps.length ? plugsOn + '/' + ps.length : '--');
      U.setText(r.climate, cs.length ? climOn + '/' + cs.length : '--');
      U.setText(r.windows, ws.length ? String(winOpen) : '--');
      ctx.node.dataset.state = (winOpen > 0 || climOn > 0 || lightsOn > 0) ? 'warm' : 'cool';
    },
    previewFixture: { state: 'warm' },
    settingsSchema: { tabs: [{ id: 'data', fields: [
      { key: 'lights', type: 'entities', domain: 'light', label: 'Luci' },
      { key: 'plugs', type: 'entities', domain: 'switch', label: 'Prese' },
      { key: 'climate_entities', type: 'entities', domain: 'climate', label: 'Clima' },
      { key: 'windows', type: 'entities', domain: 'binary_sensor', label: 'Finestre / porte' }
    ] }] }
  });

  NEXUS_DASHBOARD_WIDGETS.register({
    id: 'ov-energy', label: 'Energia overview', category: 'Overview', icon: 'bolt', desc: 'Carico, solare, rete e batteria', size: { w: 30, h: 22 }, tier: 'free', pack: 'overview',
    defaults: { load_entity: '', solar_entity: '', grid_entity: '', battery_entity: '' },
    sanitizeConfig: c => cfgSan(c, { load_entity: '', solar_entity: '', grid_entity: '', battery_entity: '' }),
    render: () => U.css + '<div class="adw"><div class="adw-grid">' +
      [[ 'load', 'Carico', 'bolt'], ['solar', 'Solare', 'sun'], ['grid', 'Rete', 'grid'], ['battery', 'Batteria', 'plug']].map(x =>
        '<div class="adw-cell"><span>' + x[1] + '</span><b data-ref="' + x[0] + '">--</b></div>').join('') +
      '</div></div>',
    update: () => ({}),
    updateDom: (app, inst, ctx) => {
      const r = U.refs(ctx.node), cfg = inst.config || {};
      const keys = [['load', 'load_entity'], ['solar', 'solar_entity'], ['grid', 'grid_entity'], ['battery', 'battery_entity']];
      let active = 0;
      keys.forEach(pair => {
        const id = U.resolve(app, cfg[pair[1]]);
        const s = U.state(app, id);
        if (!s) { U.setText(r[pair[0]], '--'); return; }
        const a = s.attributes || {}, n = U.num(s.state);
        const unit = a.unit_of_measurement || '';
        U.setText(r[pair[0]], (n === null ? s.state : U.fmt(n, 1)) + (unit ? ' ' + unit : ''));
        if (n !== null && Math.abs(n) > 0.01) active++;
      });
      ctx.node.dataset.state = active ? 'cool' : 'off';
    },
    previewFixture: { state: 'cool' },
    settingsSchema: { tabs: [{ id: 'data', fields: [
      { key: 'load_entity', type: 'entity', domain: 'sensor', label: 'Carico casa' },
      { key: 'solar_entity', type: 'entity', domain: 'sensor', label: 'Produzione solare' },
      { key: 'grid_entity', type: 'entity', domain: 'sensor', label: 'Rete' },
      { key: 'battery_entity', type: 'entity', domain: 'sensor', label: 'Batteria' }
    ] }] }
  });

  NEXUS_DASHBOARD_WIDGETS.register({
    id: 'ov-water', label: 'Acqua', category: 'Overview', icon: 'drop', desc: 'Consumo acqua giornaliero', size: { w: 24, h: 18 }, tier: 'free', pack: 'overview',
    defaults: { water_entity: '', water_total_entity: '', water_daily_max_l: 300 },
    sanitizeConfig: c => cfgSan(c, { water_entity: '', water_total_entity: '', water_daily_max_l: 300 }),
    render: () => U.css + '<div class="adw"><div class="adw-head"><div class="adw-ico">' + U.icon('drop') + '</div><div style="min-width:0;flex:1"><div class="adw-big" data-ref="val">--</div><div class="adw-sub" data-ref="sub"></div></div></div><div class="adw-bar"><i data-ref="bar"></i></div><div class="adw-sub" data-ref="tot"></div></div>',
    update: () => ({}),
    updateDom: (app, inst, ctx) => {
      const r = U.refs(ctx.node), cfg = inst.config || {};
      const id = U.resolve(app, cfg.water_entity), s = U.state(app, id);
      const max = Math.max(1, U.num(cfg.water_daily_max_l) || 300);
      if (!s) { U.setText(r.val, '--'); U.setText(r.sub, 'Seleziona contatore acqua'); U.setText(r.tot, ''); r.bar.style.width = '0%'; return; }
      const n = U.num(s.state), unit = (s.attributes && s.attributes.unit_of_measurement) || 'L';
      U.setText(r.val, (n === null ? s.state : U.fmt(n, 1)) + unit);
      const pct = n === null ? 0 : Math.max(0, Math.min(100, n / max * 100));
      r.bar.style.width = pct.toFixed(1) + '%';
      U.setText(r.sub, app._fname(id) + ' · max ' + U.fmt(max, 0) + ' ' + unit);
      const tid = U.resolve(app, cfg.water_total_entity), ts = U.state(app, tid);
      U.setText(r.tot, ts ? 'Totale: ' + ts.state + ((ts.attributes && ts.attributes.unit_of_measurement) || '') : '');
      ctx.node.dataset.state = pct > 90 ? 'alert' : (pct > 65 ? 'warm' : 'cool');
    },
    previewFixture: { state: 'cool' },
    settingsSchema: { tabs: [{ id: 'data', fields: [
      { key: 'water_entity', type: 'entity', domain: 'sensor', label: 'Consumo giornaliero' },
      { key: 'water_total_entity', type: 'entity', domain: 'sensor', label: 'Totale (opzionale)' },
      { key: 'water_daily_max_l', type: 'number', label: 'Massimo giornaliero', min: 1 }
    ] }] }
  });

  NEXUS_DASHBOARD_WIDGETS.register({
    id: 'ov-climate', label: 'Clima overview', category: 'Overview', icon: 'climate', desc: 'Stato dei termostati', size: { w: 26, h: 20 }, tier: 'free', pack: 'overview',
    defaults: { climate_entities: [] },
    sanitizeConfig: c => cfgSan(c, { climate_entities: [] }),
    render: () => U.css + '<div class="adw"><div class="adw-list" data-ref="list"></div></div>',
    update: () => ({}),
    updateDom: (app, inst, ctx) => {
      const r = U.refs(ctx.node), cfg = inst.config || {};
      const list = U.ids(cfg.climate_entities, app);
      const rows = list.map(id => { const s = U.state(app, id); if (!s) return { id, name: app._fname(id), val: '--', state: 'off', on: false }; const a = s.attributes || {}; const on = s.state && s.state !== 'off'; return { id, name: app._fname(id), val: (a.current_temperature != null ? Math.round(Number(a.current_temperature)) + '°' : '--') + (a.temperature != null ? ' → ' + a.temperature + '°' : ' · ' + s.state), state: on ? 'warm' : 'off', on }; });
      U.setList(r.list, JSON.stringify(rows), frag => {
        if (!rows.length) { frag.appendChild(U.mk('div', 'adw-empty', 'Configura i termostati nelle impostazioni')); return; }
        rows.forEach(it => {
          const row = U.mk('button', 'adw-row', null, { type: 'button', 'data-adw-act': 'toggle|' + it.id, style: 'background:none;border:0;width:100%;text-align:left;cursor:pointer' });
          row.appendChild(U.mk('span', 'adw-nm', it.name));
          row.appendChild(U.mk('span', 'adw-val', it.val));
          frag.appendChild(row);
        });
      });
      ctx.node.dataset.state = rows.some(x => x.on) ? 'warm' : 'cool';
    },
    action: (app, inst, act) => U.handleAction(app, act),
    previewFixture: { state: 'warm' },
    settingsSchema: { tabs: [{ id: 'data', fields: [{ key: 'climate_entities', type: 'entities', domain: 'climate', label: 'Termostati' }] }] }
  });

  NEXUS_DASHBOARD_WIDGETS.register({
    id: 'ov-windows', label: 'Finestre e porte', category: 'Overview', icon: 'window', desc: 'Contatti aperti in casa', size: { w: 26, h: 18 }, tier: 'free', pack: 'overview',
    defaults: { window_group: '', door_group: '', smart_window_group: '' },
    sanitizeConfig: c => cfgSan(c, { window_group: '', door_group: '', smart_window_group: '' }),
    render: () => U.css + '<div class="adw"><div class="adw-head"><div class="adw-ico">' + U.icon('window') + '</div><div style="min-width:0;flex:1"><div class="adw-big" data-ref="val">--</div><div class="adw-sub" data-ref="sub"></div></div></div><div class="adw-list" data-ref="list"></div></div>',
    update: () => ({}),
    updateDom: (app, inst, ctx) => {
      const r = U.refs(ctx.node), cfg = inst.config || {};
      const ents = U.ids([cfg.window_group, cfg.door_group, cfg.smart_window_group], app);
      let open = 0, total = 0, names = [];
      ents.forEach(id => {
        const s = U.state(app, id);
        if (!s) return;
        const a = s.attributes || {};
        const members = Array.isArray(a.entity_id) ? a.entity_id : [id];
        total += members.length;
        if (s.state === 'on') {
          if (members.length > 1) {
            members.forEach(m => { const ms = U.state(app, m); if (ms && ms.state === 'on') { open++; names.push(app._fname(m)); } });
          } else { open++; names.push(app._fname(id)); }
        }
      });
      U.setText(r.val, total ? (open === 0 ? 'Tutto chiuso' : open + ' aperte') : '--');
      U.setText(r.sub, total ? total + ' contatti monitorati' : 'Configura i sensori nelle impostazioni');
      U.setList(r.list, names.join('|'), frag => {
        names.slice(0, 6).forEach(n => {
          const row = U.mk('div', 'adw-row');
          row.appendChild(U.mk('span', 'adw-nm', n));
          row.appendChild(U.mk('span', 'adw-val', 'Aperta'));
          frag.appendChild(row);
        });
      });
      ctx.node.dataset.state = open ? 'alert' : (total ? 'eco' : 'off');
    },
    previewFixture: { state: 'alert' },
    settingsSchema: { tabs: [{ id: 'data', fields: [
      { key: 'window_group', type: 'entity', domain: 'binary_sensor', label: 'Gruppo finestre' },
      { key: 'door_group', type: 'entity', domain: 'binary_sensor', label: 'Gruppo porte' },
      { key: 'smart_window_group', type: 'entity', domain: 'binary_sensor', label: 'Gruppo finestre smart' }
    ] }] }
  });

  NEXUS_DASHBOARD_WIDGETS.register({
    id: 'ov-media', label: 'Media overview', category: 'Overview', icon: 'media', desc: 'Player multimediale principale', size: { w: 28, h: 20 }, tier: 'free', pack: 'overview',
    domain: 'media_player', defaults: { media_entity: '', media_list: [], media_exclude_regex: '' },
    sanitizeConfig: c => cfgSan(c, { media_entity: '', media_list: [], media_exclude_regex: '' }),
    render: () => U.css + '<div class="adw"><div class="adw-sub" data-ref="sub"></div><div class="adw-big" data-ref="val" style="font-size:clamp(15px,6cqw,23px)"></div><div class="adw-btns">' +
      '<button type="button" class="adw-btn" data-ref="prev" data-adw-act="">‹</button>' +
      '<button type="button" class="adw-btn" data-ref="play" data-adw-act="">Play</button>' +
      '<button type="button" class="adw-btn" data-ref="next" data-adw-act="">›</button></div></div>',
    update: () => ({}),
    updateDom: (app, inst, ctx) => {
      const r = U.refs(ctx.node), cfg = inst.config || {};
      let id = U.resolve(app, cfg.media_entity);
      if (!id) {
        let list = U.ids(cfg.media_list, app);
        const rx = cfg.media_exclude_regex ? (() => { try { return new RegExp(cfg.media_exclude_regex, 'i'); } catch (e) { return null; } })() : null;
        if (rx) list = list.filter(x => !rx.test(x));
        id = list[0] || '';
      }
      const s = U.state(app, id);
      if (!s) { U.setText(r.val, '--'); U.setText(r.sub, 'Seleziona media player'); ['prev', 'play', 'next'].forEach(k => { r[k].setAttribute('data-adw-act', ''); }); return; }
      const a = s.attributes || {};
      U.setText(r.val, s.state === 'playing' ? (a.media_title || 'In riproduzione') : (s.state === 'paused' ? 'In pausa' : (s.state || 'Off')));
      U.setText(r.sub, [a.media_artist, a.media_album_name, a.app_name || app._fname(id)].filter(Boolean).join(' · '));
      U.setAttr(r.prev, 'data-adw-act', 'media|' + id + '|prev');
      U.setAttr(r.play, 'data-adw-act', 'media|' + id + '|playpause');
      U.setAttr(r.next, 'data-adw-act', 'media|' + id + '|next');
      U.setText(r.play, s.state === 'playing' ? 'Pausa' : 'Play');
      r.play.classList.toggle('is-on', s.state === 'playing');
      ctx.node.dataset.state = s.state === 'playing' ? 'eco' : 'off';
    },
    action: (app, inst, act) => U.handleAction(app, act),
    previewFixture: { state: 'eco' },
    settingsSchema: { tabs: [{ id: 'data', fields: [
      { key: 'media_entity', type: 'entity', domain: 'media_player', label: 'Player principale' },
      { key: 'media_list', type: 'entities', domain: 'media_player', label: 'Player ammessi' },
      { key: 'media_exclude_regex', type: 'text', label: 'Escludi (regex)', placeholder: 'es. tv_camera' }
    ] }] }
  });

  NEXUS_DASHBOARD_WIDGETS.register({
    id: 'ov-cameras', label: 'Telecamere overview', category: 'Overview', icon: 'camera', desc: 'Griglia telecamere con istantanee', size: { w: 32, h: 24 }, tier: 'free', pack: 'overview',
    defaults: { camera_entities: [], camera_count: 4 },
    sanitizeConfig: c => cfgSan(c, { camera_entities: [], camera_count: 4 }),
    render: () => U.css + '<div class="adw"><div class="adw-cams" data-ref="grid"></div></div>',
    update: () => ({}),
    updateDom: (app, inst, ctx) => {
      const r = U.refs(ctx.node), cfg = inst.config || {};
      let list = U.ids(cfg.camera_entities, app);
      if (!list.length && app._autoOn()) list = Object.keys((app._hass && app._hass.states) || {}).filter(x => x.indexOf('camera.') === 0).sort();
      list = list.slice(0, Math.max(1, Math.min(16, Math.round(U.num(cfg.camera_count) || 4))));
      U.setList(r.grid, list.map(id => {
        const s = U.state(app, id);
        return id + ':' + (s && s.attributes && s.attributes.entity_picture || '');
      }).join('|'), frag => {
        if (!list.length) { frag.appendChild(U.mk('div', 'adw-empty', 'Seleziona telecamere nelle impostazioni')); return; }
        list.forEach(id => {
          const s = U.state(app, id);
          const cell = U.mk('div', 'adw-cam');
          const pic = s && s.attributes && s.attributes.entity_picture;
          if (pic) {
            const img = U.mk('img', '', null, { src: pic, alt: app._fname(id), loading: 'lazy' });
            cell.appendChild(img);
          } else {
            cell.appendChild(U.mk('div', 'adw-cam-off', s ? s.state : 'n/d'));
          }
          cell.appendChild(U.mk('span', '', app._fname(id)));
          frag.appendChild(cell);
        });
      });
      ctx.node.dataset.state = 'night';
    },
    previewFixture: { state: 'night' },
    settingsSchema: { tabs: [{ id: 'data', fields: [
      { key: 'camera_entities', type: 'entities', domain: 'camera', label: 'Telecamere' },
      { key: 'camera_count', type: 'number', label: 'Numero massimo', min: 1, max: 16 }
    ] }] }
  });

  NEXUS_DASHBOARD_WIDGETS.register({
    id: 'ov-people', label: 'Persone', category: 'Overview', icon: 'people', desc: 'Presenza persone in casa', size: { w: 24, h: 18 }, tier: 'free', pack: 'overview',
    defaults: { people_entities: [] },
    sanitizeConfig: c => cfgSan(c, { people_entities: [] }),
    render: () => U.css + '<div class="adw"><div class="adw-big" data-ref="val" style="font-size:clamp(16px,6cqw,24px)">--</div><div class="adw-list" data-ref="list"></div></div>',
    update: () => ({}),
    updateDom: (app, inst, ctx) => {
      const r = U.refs(ctx.node), cfg = inst.config || {};
      const list = U.ids(cfg.people_entities, app);
      const rows = list.map(id => { const s = U.state(app, id); return { id, name: app._fname(id), state: s ? s.state : 'n/d', home: s && s.state === 'home' }; });
      const home = rows.filter(x => x.home).length;
      U.setText(r.val, rows.length ? home + ' a casa' : '--');
      U.setList(r.list, JSON.stringify(rows), frag => {
        if (!rows.length) { frag.appendChild(U.mk('div', 'adw-empty', 'Seleziona le persone nelle impostazioni')); return; }
        rows.forEach(it => {
          const row = U.mk('div', 'adw-row');
          row.appendChild(U.mk('span', 'adw-nm', it.name));
          row.appendChild(U.mk('span', 'adw-val', it.home ? 'Casa' : it.state));
          frag.appendChild(row);
        });
      });
      ctx.node.dataset.state = home ? 'eco' : 'night';
    },
    previewFixture: { state: 'eco' },
    settingsSchema: { tabs: [{ id: 'data', fields: [{ key: 'people_entities', type: 'entities', domain: 'person', label: 'Persone' }] }] }
  });

  NEXUS_DASHBOARD_WIDGETS.register({
    id: 'ov-temp', label: 'Temperature', category: 'Overview', icon: 'temp', desc: 'Temperature interne ed esterne', size: { w: 26, h: 18 }, tier: 'free', pack: 'overview',
    defaults: { temp_lower_entity: '', temp_upper_entity: '', ambiente_entity: '', temp_entities: [] },
    sanitizeConfig: c => cfgSan(c, { temp_lower_entity: '', temp_upper_entity: '', ambiente_entity: '', temp_entities: [] }),
    render: () => U.css + '<div class="adw"><div class="adw-grid">' +
      '<div class="adw-cell"><span>Piano inferiore</span><b data-ref="lower">--</b></div>' +
      '<div class="adw-cell"><span>Piano superiore</span><b data-ref="upper">--</b></div></div><div class="adw-list" data-ref="list"></div></div>',
    update: () => ({}),
    updateDom: (app, inst, ctx) => {
      const r = U.refs(ctx.node), cfg = inst.config || {};
      const val = id => { const s = U.state(app, U.resolve(app, id)); if (!s) return '--'; const n = U.num(s.state); return n === null ? s.state : U.fmt(n, 1) + '°'; };
      U.setText(r.lower, val(cfg.temp_lower_entity));
      U.setText(r.upper, val(cfg.temp_upper_entity));
      const rows = [];
      const amb = U.resolve(app, cfg.ambiente_entity);
      if (amb) rows.push({ name: app._fname(amb) || 'Ambiente', v: val(amb) });
      U.ids(cfg.temp_entities, app).forEach(id => { if (id !== amb) rows.push({ name: app._fname(id), v: val(id) }); });
      U.setList(r.list, JSON.stringify(rows), frag => {
        rows.forEach(it => {
          const row = U.mk('div', 'adw-row');
          row.appendChild(U.mk('span', 'adw-nm', it.name));
          row.appendChild(U.mk('span', 'adw-val', it.v));
          frag.appendChild(row);
        });
      });
      ctx.node.dataset.state = 'cool';
    },
    previewFixture: { state: 'cool' },
    settingsSchema: { tabs: [{ id: 'data', fields: [
      { key: 'temp_lower_entity', type: 'entity', domain: 'sensor', label: 'Piano inferiore' },
      { key: 'temp_upper_entity', type: 'entity', domain: 'sensor', label: 'Piano superiore' },
      { key: 'ambiente_entity', type: 'entity', domain: 'sensor', label: 'Ambiente' },
      { key: 'temp_entities', type: 'entities', domain: 'sensor', label: 'Altri sensori temperatura' }
    ] }] }
  });

  NEXUS_DASHBOARD_WIDGETS.register({
    id: 'ov-sun', label: 'Alba e tramonto', category: 'Overview', icon: 'sun', desc: 'Orari di alba e tramonto', size: { w: 20, h: 14 }, tier: 'free', pack: 'overview',
    domain: 'sun', defaults: { sun_entity: '', sunAlign: 'left', sunLayout: 'icon-left', sunTextMode: 'minimal', sunTextSize: 100, sunIconSize: 34, hideHeader: true, opacity: 0, blur: 0, radius: 4, borderWidth: 0, glowStrength: 0 },
    sanitizeConfig: c => {
      const out = cfgSan(c, { sun_entity: '', sunAlign: 'left', sunLayout: 'icon-left', sunTextMode: 'minimal', sunTextSize: 100, sunIconSize: 34, hideHeader: true, opacity: 0, blur: 0, radius: 4, borderWidth: 0, glowStrength: 0 });
      out.sunAlign = ['left', 'center', 'right'].indexOf(out.sunAlign) >= 0 ? out.sunAlign : 'left';
      out.sunLayout = ['icon-left', 'icon-right', 'icon-top', 'icon-bottom'].indexOf(out.sunLayout) >= 0 ? out.sunLayout : 'icon-left';
      out.sunTextMode = out.sunTextMode === 'extended' ? 'extended' : 'minimal';
      const ts = U.num(out.sunTextSize);
      out.sunTextSize = ts === null ? 100 : Math.round(Math.min(200, Math.max(60, ts)));
      const isz = U.num(out.sunIconSize);
      out.sunIconSize = isz === null ? 34 : Math.round(Math.min(64, Math.max(14, isz)));
      return out;
    },
    render: () => U.css + '<div class="adw adw-sun"><div class="adw-sun-head"><div class="adw-ico adw-sun-ico">' + U.icon('sunrise') + '</div><div class="adw-sun-times"><div class="adw-sun-row"><span class="adw-sun-arrow">↑</span><span class="adw-sun-lbl">Alba</span><span class="adw-sun-time" data-ref="rise">--:--</span></div><div class="adw-sun-row"><span class="adw-sun-arrow">↓</span><span class="adw-sun-lbl">Tramonto</span><span class="adw-sun-time" data-ref="set">--:--</span></div></div></div></div>',
    update: () => ({}),
    updateDom: (app, inst, ctx) => {
      const r = U.refs(ctx.node), cfg = inst.config || {};
      const align = ['left', 'center', 'right'].indexOf(cfg.sunAlign) >= 0 ? cfg.sunAlign : 'left';
      const layout = ['icon-left', 'icon-right', 'icon-top', 'icon-bottom'].indexOf(cfg.sunLayout) >= 0 ? cfg.sunLayout : 'icon-left';
      const textMode = cfg.sunTextMode === 'extended' ? 'extended' : 'minimal';
      const tsRaw = U.num(cfg.sunTextSize);
      const ts = tsRaw === null ? 100 : Math.round(Math.min(200, Math.max(60, tsRaw)));
      const icoRaw = U.num(cfg.sunIconSize);
      const icoSz = icoRaw === null ? 34 : Math.round(Math.min(64, Math.max(14, icoRaw)));
      ctx.node.dataset.sunAlign = align;
      ctx.node.dataset.sunLayout = layout;
      ctx.node.dataset.sunTextMode = textMode;
      if (ts !== 100) ctx.node.style.setProperty('--sun-text-scale', String(ts / 100));
      else ctx.node.style.removeProperty('--sun-text-scale');
      ctx.node.style.setProperty('--sun-ico-size', icoSz + 'px');
      const id = U.resolve(app, cfg.sun_entity) || (cfg.sun_entity ? '' : app._pickDomain('sun'));
      const s = U.state(app, id), a = (s && s.attributes) || {};
      const hm = v => { if (!v) return '--:--'; const d = new Date(v); return isNaN(d.getTime()) ? '--:--' : d.toLocaleTimeString('it-IT', { hour: '2-digit', minute: '2-digit' }); };
      U.setText(r.rise, hm(a.next_rising));
      U.setText(r.set, hm(a.next_setting));
      ctx.node.dataset.state = s ? 'warm' : 'off';
    },
    previewFixture: { state: 'warm' },
    settingsSchema: { tabs: [{ id: 'data', fields: [{ key: 'sun_entity', type: 'entity', domain: 'sun', label: 'Entità sole' }] }] }
  });

  NEXUS_DASHBOARD_WIDGETS.register({
    id: 'ov-diff', label: 'Differenziata', category: 'Overview', icon: 'calendar', desc: 'Prossimo ritiro rifiuti dal calendario', size: { w: 26, h: 16 }, tier: 'free', pack: 'overview',
    domain: 'calendar', defaults: { waste_calendar_entity: '' },
    sanitizeConfig: c => cfgSan(c, { waste_calendar_entity: '' }),
    render: () => U.css + '<div class="adw"><div class="adw-head"><div class="adw-ico" data-ref="ico"></div><div style="min-width:0;flex:1"><div class="adw-big" data-ref="msg" style="font-size:clamp(15px,6cqw,22px)">Differenziata</div><div class="adw-sub" data-ref="sub">Configura il calendario</div></div></div></div>',
    update: () => ({}),
    updateDom: (app, inst, ctx) => {
      const r = U.refs(ctx.node), cfg = inst.config || {};
      const id = U.resolve(app, cfg.waste_calendar_entity) || (cfg.waste_calendar_entity ? '' : app._pickDomain('calendar'));
      const s = U.state(app, id), a = (s && s.attributes) || {};
      if (!s) { U.setText(r.msg, 'Differenziata'); U.setText(r.sub, 'Configura il calendario'); return; }
      const name = a.message || 'Differenziata';
      U.setText(r.msg, name);
      if (r.ico._adwDiff !== name) { r.ico._adwDiff = name; r.ico.innerHTML = U.icon('calendar'); }
      if (!a.start_time) { U.setText(r.sub, 'Calendario aggiornato'); ctx.node.dataset.state = 'eco'; return; }
      const dt = new Date(String(a.start_time).replace(' ', 'T'));
      if (isNaN(dt.getTime())) { U.setText(r.sub, String(a.start_time)); ctx.node.dataset.state = 'eco'; return; }
      const today = new Date(); today.setHours(0, 0, 0, 0);
      const day = new Date(dt.getFullYear(), dt.getMonth(), dt.getDate());
      const days = Math.round((day - today) / 864e5);
      const hh = String(dt.getHours()).padStart(2, '0') + ':' + String(dt.getMinutes()).padStart(2, '0');
      const date = dt.toLocaleDateString('it-IT', { day: '2-digit', month: '2-digit' });
      let sub, st;
      if (days === 0) { sub = 'Ritiro OGGI dalle ' + hh; st = 'alert'; }
      else if (days === 1) { sub = 'Esponi STASERA · domani ' + hh; st = 'warm'; }
      else if (days < 0) { sub = 'Ultimo ritiro ' + date; st = 'off'; }
      else { sub = 'Prossimo ritiro ' + date + ' alle ' + hh; st = 'eco'; }
      U.setText(r.sub, sub);
      ctx.node.dataset.state = st;
    },
    previewFixture: { state: 'eco' },
    settingsSchema: { tabs: [{ id: 'data', fields: [{ key: 'waste_calendar_entity', type: 'entity', domain: 'calendar', label: 'Calendario differenziata' }] }] }
  });

  NEXUS_DASHBOARD_WIDGETS.register({
    id: 'ov-lights', label: 'Luci accese', category: 'Overview', icon: 'luci', desc: 'Conteggio rapido luci accese', size: { w: 20, h: 14 }, tier: 'free', pack: 'overview',
    defaults: { lights: [] },
    sanitizeConfig: c => cfgSan(c, { lights: [] }),
    render: () => U.css + '<div class="adw"><div class="adw-big" data-ref="val">--</div><div class="adw-sub" data-ref="sub">Luci accese</div></div>',
    update: () => ({}),
    updateDom: (app, inst, ctx) => {
      const r = U.refs(ctx.node), cfg = inst.config || {};
      let list = U.ids(cfg.lights, app);
      if (!list.length && app._autoOn()) list = Object.keys((app._hass && app._hass.states) || {}).filter(x => x.indexOf('light.') === 0).sort();
      const on = list.map(id => U.state(app, id)).filter(s => s && s.state === 'on').length;
      U.setText(r.val, list.length ? String(on) : '--');
      U.setText(r.sub, list.length ? 'su ' + list.length + ' luci' : 'Configura le luci');
      ctx.node.dataset.state = on ? 'warm' : 'off';
    },
    previewFixture: { state: 'warm' },
    settingsSchema: { tabs: [{ id: 'data', fields: [{ key: 'lights', type: 'entities', domain: 'light', label: 'Luci' }] }] }
  });

  NEXUS_DASHBOARD_WIDGETS.register({
    id: 'ov-plugs', label: 'Prese attive', category: 'Overview', icon: 'prese', desc: 'Conteggio rapido prese accese', size: { w: 20, h: 14 }, tier: 'free', pack: 'overview',
    defaults: { plugs: [] },
    sanitizeConfig: c => cfgSan(c, { plugs: [] }),
    render: () => U.css + '<div class="adw"><div class="adw-big" data-ref="val">--</div><div class="adw-sub" data-ref="sub">Prese attive</div></div>',
    update: () => ({}),
    updateDom: (app, inst, ctx) => {
      const r = U.refs(ctx.node), cfg = inst.config || {};
      let list = U.ids(cfg.plugs, app);
      if (!list.length && app._autoOn()) list = Object.keys((app._hass && app._hass.states) || {}).filter(x => x.indexOf('switch.') === 0).sort();
      const on = list.map(id => U.state(app, id)).filter(s => s && s.state === 'on').length;
      U.setText(r.val, list.length ? String(on) : '--');
      U.setText(r.sub, list.length ? 'su ' + list.length + ' prese' : 'Configura le prese');
      ctx.node.dataset.state = on ? 'eco' : 'off';
    },
    previewFixture: { state: 'eco' },
    settingsSchema: { tabs: [{ id: 'data', fields: [{ key: 'plugs', type: 'entities', domain: 'switch', label: 'Prese' }] }] }
  });

  NEXUS_DASHBOARD_WIDGETS.register({
    id: 'ov-hero-text', label: 'Testo grande', category: 'Overview', icon: 'edit', desc: 'Titolo hero grande personalizzabile', size: { w: 40, h: 14 }, tier: 'free', pack: 'overview',
    defaults: HERO_DEFAULTS,
    sanitizeConfig: c => {
      const out = cfgSan(c, HERO_DEFAULTS);
      out.heroAlign = ['left', 'center', 'right'].indexOf(out.heroAlign) >= 0 ? out.heroAlign : 'left';
      out.heroSize = clampNum(out.heroSize, 100, 60, 200);
      const w = Math.round(Number(out.heroWeight));
      out.heroWeight = [300, 400, 500, 600, 700, 800, 900].indexOf(w) >= 0 ? w : 700;
      out.heroCase = out.heroCase === 'upper' ? 'upper' : 'none';
      out.heroTracking = clampNum(out.heroTracking, -2, -10, 20);
      return out;
    },
    render: () => U.css + '<div class="adw adw-hero"><div class="adw-hero-text" data-ref="hero">--</div></div>',
    update: () => ({}),
    updateDom: (app, inst, ctx) => {
      const r = U.refs(ctx.node), cfg = inst.config || {};
      const isPrev = String(inst.id || '').indexOf('cat-prev-') === 0;
      const align = ['left', 'center', 'right'].indexOf(cfg.heroAlign) >= 0 ? cfg.heroAlign : 'left';
      const caseVal = cfg.heroCase === 'upper' ? 'upper' : 'none';
      const size = clampNum(cfg.heroSize, 100, 60, 200);
      const rawW = Math.round(Number(cfg.heroWeight));
      const weight = [300, 400, 500, 600, 700, 800, 900].indexOf(rawW) >= 0 ? rawW : 700;
      const tracking = clampNum(cfg.heroTracking, -2, -10, 20);
      ctx.node.dataset.heroAlign = align;
      ctx.node.dataset.heroCase = caseVal;
      ctx.node.style.setProperty('--hero-scale', String(size / 100));
      ctx.node.style.setProperty('--hero-weight', String(weight));
      ctx.node.style.setProperty('--hero-tracking', String(tracking));
      U.setText(r.hero, isPrev ? 'Living Room' : (inst.title || 'Testo grande'));
      ctx.node.dataset.state = 'cool';
    },
    previewFixture: { state: 'cool' }
  });

  NEXUS_DASHBOARD_WIDGETS.register({
    id: 'ov-comfort-text', label: 'Testo piccolo', category: 'Overview', icon: 'temp', desc: 'Temperatura e comfort da sensore', size: { w: 22, h: 10 }, tier: 'free', pack: 'overview',
    domain: 'sensor', defaults: COMFORT_DEFAULTS,
    sanitizeConfig: c => {
      const out = cfgSan(c, COMFORT_DEFAULTS);
      out.subAlign = ['left', 'center', 'right'].indexOf(out.subAlign) >= 0 ? out.subAlign : 'left';
      out.subSize = clampNum(out.subSize, 100, 60, 200);
      const w = Math.round(Number(out.subWeight));
      out.subWeight = [300, 400, 500, 600, 700, 800, 900].indexOf(w) >= 0 ? w : 600;
      out.subCase = out.subCase === 'upper' ? 'upper' : 'none';
      out.subTracking = clampNum(out.subTracking, 6, -10, 20);
      out.comfortMin = clampNum(out.comfortMin, 18, -50, 80);
      out.comfortMax = clampNum(out.comfortMax, 26, -50, 80);
      if (out.comfortMin > out.comfortMax) { const t = out.comfortMin; out.comfortMin = out.comfortMax; out.comfortMax = t; }
      out.tempDecimals = clampNum(out.tempDecimals, 0, 0, 2);
      out.tempSeparator = strVal(out.tempSeparator, ' - ');
      out.tempUnit = strVal(out.tempUnit, '°');
      out.coldLabel = strVal(out.coldLabel, 'Cold');
      out.comfortLabel = strVal(out.comfortLabel, 'Comfortable');
      out.hotLabel = strVal(out.hotLabel, 'Hot');
      return out;
    },
    render: () => U.css + '<div class="adw adw-subwrap"><div class="adw-subtext" data-ref="sub">--</div></div>',
    update: () => ({}),
    updateDom: (app, inst, ctx) => {
      const r = U.refs(ctx.node), cfg = inst.config || {};
      const isPrev = String(inst.id || '').indexOf('cat-prev-') === 0;
      const align = ['left', 'center', 'right'].indexOf(cfg.subAlign) >= 0 ? cfg.subAlign : 'left';
      const caseVal = cfg.subCase === 'upper' ? 'upper' : 'none';
      const size = clampNum(cfg.subSize, 100, 60, 200);
      const rawW = Math.round(Number(cfg.subWeight));
      const weight = [300, 400, 500, 600, 700, 800, 900].indexOf(rawW) >= 0 ? rawW : 600;
      const tracking = clampNum(cfg.subTracking, 6, -10, 20);
      ctx.node.dataset.subAlign = align;
      ctx.node.dataset.subCase = caseVal;
      ctx.node.style.setProperty('--sub-scale', String(size / 100));
      ctx.node.style.setProperty('--sub-weight', String(weight));
      ctx.node.style.setProperty('--sub-tracking', String(tracking));
      const minT = clampNum(cfg.comfortMin, 18, -50, 80);
      const maxT = clampNum(cfg.comfortMax, 26, -50, 80);
      const sep = strVal(cfg.tempSeparator, ' - ');
      const unitLbl = strVal(cfg.tempUnit, '°');
      const dec = clampNum(cfg.tempDecimals, 0, 0, 2);
      const coldLbl = strVal(cfg.coldLabel, 'Cold');
      const comfortLbl = strVal(cfg.comfortLabel, 'Comfortable');
      const hotLbl = strVal(cfg.hotLabel, 'Hot');
      let id = U.resolve(app, cfg.entity);
      if (!id && !cfg.entity && !isPrev && app._autoOn()) id = pickAutoSensor(app, 'temp');
      const s = U.state(app, id);
      if (!s || s.state === 'unavailable' || s.state === 'unknown') {
        if (isPrev) {
          U.setText(r.sub, '71' + unitLbl + sep + comfortLbl);
          ctx.node.dataset.state = 'eco';
        } else {
          U.setText(r.sub, '--' + unitLbl + sep + (cfg.entity ? 'Non disponibile' : 'Seleziona temperatura'));
          ctx.node.dataset.state = 'off';
        }
        return;
      }
      const n = U.num(s.state);
      if (n === null) {
        U.setText(r.sub, capTxt(s.state));
        ctx.node.dataset.state = 'off';
        return;
      }
      const unit = String(((s.attributes || {}).unit_of_measurement) || '');
      const tempC = /f/i.test(unit) ? (n - 32) * 5 / 9 : n;
      const valStr = dec > 0 ? n.toFixed(dec) : String(Math.round(n));
      let lbl = comfortLbl, st = 'eco';
      if (tempC < minT) { lbl = coldLbl; st = 'cool'; }
      else if (tempC > maxT) { lbl = hotLbl; st = 'warm'; }
      U.setText(r.sub, valStr + unitLbl + sep + lbl);
      ctx.node.dataset.state = st;
    },
    previewFixture: { state: 'eco' },
    settingsSchema: { tabs: [{ id: 'data', fields: [
      { key: 'comfortMin', type: 'number', label: 'Soglia comfort minima (°C)', min: -20, max: 50 },
      { key: 'comfortMax', type: 'number', label: 'Soglia comfort massima (°C)', min: -20, max: 50 },
      { key: 'coldLabel', type: 'text', label: 'Etichetta sotto soglia' },
      { key: 'comfortLabel', type: 'text', label: 'Etichetta comfort' },
      { key: 'hotLabel', type: 'text', label: 'Etichetta sopra soglia' },
      { key: 'tempSeparator', type: 'text', label: 'Separatore temperatura / stato' },
      { key: 'tempUnit', type: 'text', label: 'Unità visualizzata' },
      { key: 'tempDecimals', type: 'number', label: 'Decimali temperatura', min: 0, max: 2 }
    ] }] }
  });

  NEXUS_DASHBOARD_WIDGETS.register({
    id: 'ov-chip-humidity', label: 'Chip Umidità', category: 'Overview', icon: 'drop', desc: 'Chip umidità con etichetta e soglie', size: { w: 14, h: 10 }, tier: 'free', pack: 'overview',
    domain: 'sensor', defaults: HUMIDITY_DEFAULTS,
    sanitizeConfig: c => {
      const out = sanChipBase(cfgSan(c, HUMIDITY_DEFAULTS));
      out.humidityHigh = clampNum(out.humidityHigh, 65, 0, 100);
      out.humidityLow = clampNum(out.humidityLow, 35, 0, 100);
      if (out.humidityLow > out.humidityHigh) { const t = out.humidityLow; out.humidityLow = out.humidityHigh; out.humidityHigh = t; }
      out.humidityHighLabel = strVal(out.humidityHighLabel, 'High');
      out.humidityMidLabel = strVal(out.humidityMidLabel, 'Normal');
      out.humidityLowLabel = strVal(out.humidityLowLabel, 'Low');
      out.humidityShowNumber = !!out.humidityShowNumber;
      return out;
    },
    render: () => U.css + '<div class="adw"><div class="adw-chipcard"><span class="adw-chipico" data-ref="ico"></span><span class="adw-chiptext"><span class="adw-chiptitle" data-ref="title"></span><span class="adw-chipval" data-ref="val">--</span></span></div></div>',
    update: () => ({}),
    updateDom: (app, inst, ctx) => {
      const r = U.refs(ctx.node), cfg = inst.config || {};
      const isPrev = String(inst.id || '').indexOf('cat-prev-') === 0;
      const layout = ['icon-left', 'icon-right', 'icon-top', 'icon-bottom'].indexOf(cfg.chipLayout) >= 0 ? cfg.chipLayout : 'icon-left';
      const align = ['left', 'center', 'right'].indexOf(cfg.chipAlign) >= 0 ? cfg.chipAlign : 'left';
      const ts = clampNum(cfg.chipTextSize, 100, 60, 200);
      const icoSz = clampNum(cfg.chipIconSize, 20, 14, 64);
      ctx.node.dataset.chipLayout = layout;
      ctx.node.dataset.chipAlign = align;
      ctx.node.style.setProperty('--chip-scale', String(ts / 100));
      ctx.node.style.setProperty('--chip-ico-size', icoSz + 'px');
      U.setText(r.title, inst.title || 'Humidity');
      const iconKey = String(cfg.customIcon || 'drop') + '|drop';
      if (r.ico && r.ico._adwIco !== iconKey) {
        r.ico._adwIco = iconKey;
        r.ico.innerHTML = app._renderIcon(cfg.customIcon || 'drop', 'drop');
      }
      const high = clampNum(cfg.humidityHigh, 65, 0, 100);
      const low = clampNum(cfg.humidityLow, 35, 0, 100);
      const showNum = !!cfg.humidityShowNumber;
      let id = U.resolve(app, cfg.entity);
      if (!id && !cfg.entity && !isPrev && app._autoOn()) id = pickAutoSensor(app, 'humidity');
      const s = U.state(app, id);
      if (!s || s.state === 'unavailable' || s.state === 'unknown') {
        U.setText(r.val, isPrev ? strVal(cfg.humidityHighLabel, 'High') : '--');
        ctx.node.dataset.state = isPrev ? 'cool' : 'off';
        return;
      }
      const n = U.num(s.state);
      if (n === null) {
        U.setText(r.val, capTxt(s.state));
        ctx.node.dataset.state = 'cool';
        return;
      }
      let lbl, st;
      if (n >= high) { lbl = strVal(cfg.humidityHighLabel, 'High'); st = 'cool'; }
      else if (n <= low) { lbl = strVal(cfg.humidityLowLabel, 'Low'); st = 'warm'; }
      else { lbl = strVal(cfg.humidityMidLabel, 'Normal'); st = 'eco'; }
      if (showNum) {
        const u = String(((s.attributes || {}).unit_of_measurement) || '%').trim() || '%';
        lbl += ' · ' + Math.round(n) + u;
      }
      U.setText(r.val, lbl);
      ctx.node.dataset.state = st;
    },
    previewFixture: { state: 'cool' },
    settingsSchema: { tabs: [{ id: 'data', fields: [
      { key: 'humidityHigh', type: 'number', label: 'Soglia alta (%)', min: 0, max: 100 },
      { key: 'humidityLow', type: 'number', label: 'Soglia bassa (%)', min: 0, max: 100 },
      { key: 'humidityHighLabel', type: 'text', label: 'Etichetta alta' },
      { key: 'humidityMidLabel', type: 'text', label: 'Etichetta intermedia' },
      { key: 'humidityLowLabel', type: 'text', label: 'Etichetta bassa' },
      { key: 'humidityShowNumber', type: 'checkbox', label: 'Mostra valore numerico accanto all’etichetta' }
    ] }] }
  });

  NEXUS_DASHBOARD_WIDGETS.register({
    id: 'ov-chip-air', label: 'Chip Air Quality', category: 'Overview', icon: 'wind', desc: 'Chip qualità aria con etichetta e soglie', size: { w: 14, h: 10 }, tier: 'free', pack: 'overview',
    domain: 'sensor', defaults: AIR_DEFAULTS,
    sanitizeConfig: c => {
      const out = sanChipBase(cfgSan(c, AIR_DEFAULTS));
      out.airExcellentMax = clampNum(out.airExcellentMax, 50, 0, 1000);
      out.airGoodMax = clampNum(out.airGoodMax, 100, 0, 1000);
      out.airModerateMax = clampNum(out.airModerateMax, 150, 0, 1000);
      out.airGoodMax = Math.max(out.airGoodMax, out.airExcellentMax);
      out.airModerateMax = Math.max(out.airModerateMax, out.airGoodMax);
      out.airExcellentLabel = strVal(out.airExcellentLabel, 'Excellent');
      out.airGoodLabel = strVal(out.airGoodLabel, 'Good');
      out.airModerateLabel = strVal(out.airModerateLabel, 'Moderate');
      out.airPoorLabel = strVal(out.airPoorLabel, 'Poor');
      out.airShowNumber = !!out.airShowNumber;
      return out;
    },
    render: () => U.css + '<div class="adw"><div class="adw-chipcard"><span class="adw-chipico" data-ref="ico"></span><span class="adw-chiptext"><span class="adw-chiptitle" data-ref="title"></span><span class="adw-chipval" data-ref="val">--</span></span></div></div>',
    update: () => ({}),
    updateDom: (app, inst, ctx) => {
      const r = U.refs(ctx.node), cfg = inst.config || {};
      const isPrev = String(inst.id || '').indexOf('cat-prev-') === 0;
      const layout = ['icon-left', 'icon-right', 'icon-top', 'icon-bottom'].indexOf(cfg.chipLayout) >= 0 ? cfg.chipLayout : 'icon-left';
      const align = ['left', 'center', 'right'].indexOf(cfg.chipAlign) >= 0 ? cfg.chipAlign : 'left';
      const ts = clampNum(cfg.chipTextSize, 100, 60, 200);
      const icoSz = clampNum(cfg.chipIconSize, 20, 14, 64);
      ctx.node.dataset.chipLayout = layout;
      ctx.node.dataset.chipAlign = align;
      ctx.node.style.setProperty('--chip-scale', String(ts / 100));
      ctx.node.style.setProperty('--chip-ico-size', icoSz + 'px');
      U.setText(r.title, inst.title || 'Air Quality');
      const iconKey = String(cfg.customIcon || 'wind') + '|wind';
      if (r.ico && r.ico._adwIco !== iconKey) {
        r.ico._adwIco = iconKey;
        r.ico.innerHTML = app._renderIcon(cfg.customIcon || 'wind', 'wind');
      }
      const excMax = clampNum(cfg.airExcellentMax, 50, 0, 1000);
      const goodMax = Math.max(clampNum(cfg.airGoodMax, 100, 0, 1000), excMax);
      const modMax = Math.max(clampNum(cfg.airModerateMax, 150, 0, 1000), goodMax);
      const showNum = !!cfg.airShowNumber;
      const applyLbl = (key, def, st, numVal) => {
        let lbl = strVal(cfg[key], def);
        if (showNum && numVal !== null) lbl += ' · ' + Math.round(numVal);
        U.setText(r.val, lbl);
        ctx.node.dataset.state = st;
      };
      let id = U.resolve(app, cfg.entity);
      if (!id && !cfg.entity && !isPrev && app._autoOn()) id = pickAutoSensor(app, 'air');
      const s = U.state(app, id);
      if (!s || s.state === 'unavailable' || s.state === 'unknown') {
        if (isPrev) applyLbl('airExcellentLabel', 'Excellent', 'eco', null);
        else { U.setText(r.val, '--'); ctx.node.dataset.state = 'off'; }
        return;
      }
      const n = U.num(s.state);
      if (n !== null) {
        if (n <= excMax) applyLbl('airExcellentLabel', 'Excellent', 'eco', n);
        else if (n <= goodMax) applyLbl('airGoodLabel', 'Good', 'eco', n);
        else if (n <= modMax) applyLbl('airModerateLabel', 'Moderate', 'warm', n);
        else applyLbl('airPoorLabel', 'Poor', 'alert', n);
        return;
      }
      const t = String(s.state || '').trim().toLowerCase();
      if (!t) { U.setText(r.val, '--'); ctx.node.dataset.state = 'off'; return; }
      if (/excellent|ottim|eccell/.test(t)) applyLbl('airExcellentLabel', 'Excellent', 'eco', null);
      else if (/good|buon/.test(t)) applyLbl('airGoodLabel', 'Good', 'eco', null);
      else if (/moderate|fair|average|med/.test(t)) applyLbl('airModerateLabel', 'Moderate', 'warm', null);
      else if (/poor|unhealthy|bad|scar|pessim/.test(t)) applyLbl('airPoorLabel', 'Poor', 'alert', null);
      else { U.setText(r.val, capTxt(t)); ctx.node.dataset.state = 'cool'; }
    },
    previewFixture: { state: 'eco' },
    settingsSchema: { tabs: [{ id: 'data', fields: [
      { key: 'airExcellentMax', type: 'number', label: 'Soglia massima eccellente', min: 0, max: 1000 },
      { key: 'airGoodMax', type: 'number', label: 'Soglia massima buona', min: 0, max: 1000 },
      { key: 'airModerateMax', type: 'number', label: 'Soglia massima moderata', min: 0, max: 1000 },
      { key: 'airExcellentLabel', type: 'text', label: 'Etichetta eccellente' },
      { key: 'airGoodLabel', type: 'text', label: 'Etichetta buona' },
      { key: 'airModerateLabel', type: 'text', label: 'Etichetta moderata' },
      { key: 'airPoorLabel', type: 'text', label: 'Etichetta scarsa' },
      { key: 'airShowNumber', type: 'checkbox', label: 'Mostra valore numerico accanto all’etichetta' }
    ] }] }
  });

})();

NEXUS_DASHBOARD_WIDGETS.register({
  id: 'plug',
  label: 'Presa smart',
  category: 'Energia',
  icon: 'prese',
  desc: 'Presa con stato e consumo',
  size: { w: 24, h: 22 },
  tier: 'free',
  pack: 'base',
  domain: 'switch',
  defaults: {
    entity: '',
    graph: 'auto',
    min: '',
    max: ''
  },
  sanitizeConfig: function (cfg) {
    return cfg;
  },
  render: function (app, inst) {
    const controls = '<div class="w-controls"><button type="button" class="w-toggle" data-widget-toggle>Attiva</button></div>';
    return app._widgetStandardBodyHtml(inst, controls);
  },
  update: function (app, inst, ctx) {
    const s = ctx.stateObj;
    const a = ctx.attrs;
    const ent = ctx.ent;
    const on = s.state === 'on';
    const value = on ? 'On' : 'Off';
    const toggle = true;
    const state = on ? 'eco' : 'off';
    let numeric = null;
    let histVal = null;
    let sub = '';
    const pw = a.current_power != null ? Number(a.current_power) : (a.power != null ? Number(a.power) : NaN);
    if (isFinite(pw)) {
      numeric = pw;
      histVal = pw;
      sub = pw + ' W';
    } else {
      sub = app._fname(ent);
    }
    return {
      value: value,
      unit: '',
      sub: sub,
      state: state,
      toggle: toggle,
      numeric: numeric,
      histVal: histVal,
      pctVal: null
    };
  },
  graphMode: function (app, inst, info) {
    return info.numeric !== null && info.histCount >= 2 ? 'sparkline' : 'value';
  },
  previewFixture: {
    state: 'eco',
    value: '42',
    unit: 'W',
    sub: 'Lavatrice',
    toggle: 'Accendi'
  },
  settingsSchema: {
    tabs: [
      {
        id: 'data',
        fields: [
          { key: 'entity', type: 'entity', domain: 'switch' }
        ]
      },
      {
        id: 'graphics',
        fields: [
          { key: 'graph', type: 'select', options: [['auto', 'Automatica'], ['gauge', 'Gauge 240°'], ['sparkline', 'Sparkline'], ['value', 'Solo valore']] },
          { key: 'min', type: 'number', placeholder: 'auto' },
          { key: 'max', type: 'number', placeholder: 'auto' }
        ]
      }
    ]
  }
});

(() => {
  const U = ADW_UI;
  const cfgSan = (cfg, defaults) => U.defaultSanitize(cfg, defaults);
  const weatherMap = { 'clear-night': 'Sereno', sunny: 'Soleggiato', partlycloudy: 'Parz. nuvoloso', cloudy: 'Nuvoloso', rainy: 'Piovoso', pouring: 'Pioggia forte', lightning: 'Temporale', fog: 'Nebbia', windy: 'Ventoso', snowy: 'Neve' };

  NEXUS_DASHBOARD_WIDGETS.register({
    id: 'plg-summary', label: 'Riepilogo prese', category: 'Energia', icon: 'prese', desc: 'Prese attive e potenza totale', size: { w: 28, h: 20 }, tier: 'free', pack: 'plugs',
    defaults: { plugs: [], power_entities: [] },
    sanitizeConfig: c => cfgSan(c, { plugs: [], power_entities: [] }),
    render: () => U.css + '<div class="adw"><div class="adw-grid">' +
      '<div class="adw-cell"><span>Prese attive</span><b data-ref="on">--</b></div>' +
      '<div class="adw-cell"><span>Potenza totale</span><b data-ref="pw">--</b></div></div>' +
      '<div class="adw-list" data-ref="list"></div></div>',
    update: () => ({}),
    updateDom: (app, inst, ctx) => {
      const r = U.refs(ctx.node), cfg = inst.config || {};
      const plugs = U.ids(cfg.plugs, app);
      const rows = plugs.map(id => { const s = U.state(app, id), a = (s && s.attributes) || {}; const pw = U.num(a.current_power != null ? a.current_power : a.power); return { id, name: app._fname(id), on: s && s.state === 'on', pw }; });
      const on = rows.filter(x => x.on).length;
      let total = 0, hasPw = false;
      U.ids(cfg.power_entities, app).forEach(id => { const s = U.state(app, id), n = s ? U.num(s.state) : null; if (n !== null) { total += n; hasPw = true; } });
      rows.forEach(x => { if (x.pw !== null) { total += x.pw; hasPw = true; } });
      U.setText(r.on, plugs.length ? on + '/' + plugs.length : '--');
      U.setText(r.pw, hasPw ? U.fmt(total, 0) + ' W' : '--');
      U.setList(r.list, JSON.stringify(rows), frag => {
        if (!rows.length) { frag.appendChild(U.mk('div', 'adw-empty', 'Configura le prese nelle impostazioni')); return; }
        rows.slice(0, 8).forEach(it => {
          const row = U.mk('button', 'adw-row', null, { type: 'button', 'data-adw-act': 'toggle|' + it.id, style: 'background:none;border:0;width:100%;text-align:left;cursor:pointer' });
          row.appendChild(U.mk('span', 'adw-nm', it.name));
          row.appendChild(U.mk('span', 'adw-val', it.on ? (it.pw !== null ? U.fmt(it.pw, 0) + ' W' : 'On') : 'Off'));
          frag.appendChild(row);
        });
      });
      ctx.node.dataset.state = on ? 'eco' : 'off';
    },
    action: (app, inst, act) => U.handleAction(app, act),
    previewFixture: { state: 'eco' },
    settingsSchema: { tabs: [{ id: 'data', fields: [
      { key: 'plugs', type: 'entities', domain: 'switch', label: 'Prese' },
      { key: 'power_entities', type: 'entities', domain: 'sensor', label: 'Sensori potenza aggiuntivi' }
    ] }] }
  });

  NEXUS_DASHBOARD_WIDGETS.register({
    id: 'plg-scenes', label: 'Azioni rapide prese', category: 'Energia', icon: 'scenes', desc: 'Scene e script per le prese', size: { w: 28, h: 18 }, tier: 'free', pack: 'plugs',
    defaults: { scenes: [], scripts: [] },
    sanitizeConfig: c => cfgSan(c, { scenes: [], scripts: [] }),
    render: () => U.css + '<div class="adw"><div class="adw-scenes" data-ref="grid"></div></div>',
    update: () => ({}),
    updateDom: (app, inst, ctx) => {
      const r = U.refs(ctx.node), cfg = inst.config || {};
      const list = U.ids(cfg.scenes, app).map(id => ({ id, kind: 'scene' })).concat(U.ids(cfg.scripts, app).map(id => ({ id, kind: 'script' })));
      U.setList(r.grid, list.map(x => x.kind + ':' + x.id).join('|'), frag => {
        if (!list.length) { frag.appendChild(U.mk('div', 'adw-empty', 'Configura scene o script nelle impostazioni')); return; }
        list.forEach(it => {
          const nm = app._fname(it.id) || it.id;
          const b = U.mk('button', 'adw-scene', null, { type: 'button', 'data-adw-act': it.kind + '|' + it.id });
          const ico = U.mk('span', '', null);
          ico.innerHTML = U.icon(it.kind === 'script' ? 'bolt' : U.sceneIcon(nm));
          b.appendChild(ico);
          b.appendChild(U.mk('span', '', nm));
          frag.appendChild(b);
        });
      });
      ctx.node.dataset.state = 'eco';
    },
    action: (app, inst, act) => U.handleAction(app, act),
    previewFixture: { state: 'eco' },
    settingsSchema: { tabs: [{ id: 'data', fields: [
      { key: 'scenes', type: 'entities', domain: 'scene', label: 'Scene' },
      { key: 'scripts', type: 'entities', domain: 'script', label: 'Script' }
    ] }] }
  });

  NEXUS_DASHBOARD_WIDGETS.register({
    id: 'plg-chart', label: 'Grafico prese', category: 'Energia', icon: 'chart', desc: 'Potenza o consumo prese', size: { w: 26, h: 20 }, tier: 'free', pack: 'plugs',
    domain: 'sensor', defaults: { entity: '', max: '', unit: '' },
    sanitizeConfig: c => cfgSan(c, { entity: '', max: '', unit: '' }),
    render: () => U.css + '<div class="adw"><div class="adw-head"><div style="min-width:0;flex:1"><div class="adw-big" data-ref="val">--</div><div class="adw-sub" data-ref="sub"></div></div><div class="adw-ico">' + U.icon('chart') + '</div></div><div class="adw-bar"><i data-ref="bar"></i></div></div>',
    update: () => ({}),
    updateDom: (app, inst, ctx) => {
      const r = U.refs(ctx.node), cfg = inst.config || {};
      const id = U.resolve(app, cfg.entity), s = U.state(app, id);
      if (!s) { U.setText(r.val, '--'); U.setText(r.sub, 'Seleziona sensore potenza'); r.bar.style.width = '0%'; return; }
      const n = U.num(s.state), a = s.attributes || {};
      const unit = cfg.unit || a.unit_of_measurement || '';
      let max = U.num(cfg.max); if (max === null || max <= 0) max = Math.max(100, n ? Math.abs(n) * 1.5 : 100);
      U.setText(r.val, (n === null ? s.state : U.fmt(n, 1)) + (unit ? ' ' + unit : ''));
      U.setText(r.sub, app._fname(id));
      r.bar.style.width = (n === null ? 0 : Math.max(0, Math.min(100, n / max * 100))).toFixed(1) + '%';
      ctx.node.dataset.state = n !== null && n > 0 ? 'eco' : 'off';
    },
    previewFixture: { state: 'eco' },
    settingsSchema: { tabs: [{ id: 'data', fields: [
      { key: 'entity', type: 'entity', domain: 'sensor', label: 'Sensore potenza/consumo' },
      { key: 'max', type: 'number', label: 'Valore massimo barra', min: 0, placeholder: 'auto' },
      { key: 'unit', type: 'text', label: 'Unità personalizzata', placeholder: 'auto' }
    ] }] }
  });

  NEXUS_DASHBOARD_WIDGETS.register({
    id: 'plg-weather', label: 'Meteo prese', category: 'Energia', icon: 'weather', desc: 'Meteo per la pagina prese', size: { w: 22, h: 14 }, tier: 'free', pack: 'plugs',
    domain: 'weather', defaults: { entity: '' },
    sanitizeConfig: c => cfgSan(c, { entity: '' }),
    render: () => U.css + '<div class="adw"><div class="adw-head"><div class="adw-ico" data-ref="ico"></div><div style="min-width:0;flex:1"><div class="adw-big" data-ref="val" style="font-size:clamp(18px,7cqw,28px)">--</div><div class="adw-sub" data-ref="sub"></div></div></div></div>',
    update: () => ({}),
    updateDom: (app, inst, ctx) => {
      const r = U.refs(ctx.node), cfg = inst.config || {};
      const id = U.resolve(app, cfg.entity) || (cfg.entity ? '' : app._pickDomain('weather'));
      const s = U.state(app, id);
      if (!s) { U.setText(r.val, '--'); U.setText(r.sub, 'Seleziona entità meteo'); r.ico.innerHTML = U.icon('weather'); return; }
      const a = s.attributes || {};
      U.setText(r.val, a.temperature != null ? Math.round(Number(a.temperature)) + '°' : '--');
      U.setText(r.sub, weatherMap[s.state] || s.state || '--');
      const ico = String(s.state || '').indexOf('sun') >= 0 ? 'sun' : 'weather';
      if (r.ico._adwIco !== ico) { r.ico._adwIco = ico; r.ico.innerHTML = U.icon(ico); }
      ctx.node.dataset.state = 'cool';
    },
    previewFixture: { state: 'cool' },
    settingsSchema: { tabs: [{ id: 'data', fields: [{ key: 'entity', type: 'entity', domain: 'weather', label: 'Entità meteo' }] }] }
  });
})();

NEXUS_DASHBOARD_WIDGETS.register({
  id: 'sensor',
  label: 'Sensore numerico',
  category: 'Sensori',
  icon: 'energy',
  desc: 'Valore numerico con grafico',
  size: { w: 22, h: 20 },
  tier: 'free',
  pack: 'base',
  domain: 'sensor',
  defaults: {
    entity: '',
    graph: 'auto',
    min: '',
    max: ''
  },
  sanitizeConfig: function (cfg) {
    return cfg;
  },
  render: function (app, inst) {
    return app._widgetStandardBodyHtml(inst, '');
  },
  update: function (app, inst, ctx) {
    const s = ctx.stateObj;
    const a = ctx.attrs;
    const ent = ctx.ent;
    const value = s.state;
    const unit = a.unit_of_measurement || '';
    const sub = app._fname(ent);
    const state = 'cool';
    let numeric = null;
    let histVal = null;
    const n = Number(s.state);
    if (s.state !== '' && s.state !== null && s.state !== undefined && isFinite(n)) {
      numeric = n;
      histVal = n;
    }
    return {
      value: value,
      unit: unit,
      sub: sub,
      state: state,
      toggle: false,
      numeric: numeric,
      histVal: histVal,
      pctVal: null
    };
  },
  graphMode: function (app, inst, info) {
    if (info.unit === '%') return 'gauge';
    if (info.numeric !== null) return info.histCount >= 2 ? 'sparkline' : 'value';
    return 'value';
  },
  previewFixture: {
    state: 'cool',
    value: '21.4',
    unit: '°C',
    sub: 'Soggiorno'
  },
  settingsSchema: {
    tabs: [
      {
        id: 'data',
        fields: [
          { key: 'entity', type: 'entity', domain: 'sensor' }
        ]
      },
      {
        id: 'graphics',
        fields: [
          { key: 'graph', type: 'select', options: [['auto', 'Automatica'], ['gauge', 'Gauge 240°'], ['sparkline', 'Sparkline'], ['value', 'Solo valore']] },
          { key: 'min', type: 'number', placeholder: 'auto' },
          { key: 'max', type: 'number', placeholder: 'auto' }
        ]
      }
    ]
  }
});

NEXUS_DASHBOARD_WIDGETS.register({
  id: 'window',
  label: 'Contatto finestra',
  category: 'Sicurezza',
  icon: 'finestre',
  desc: 'Stato aperta/chiusa',
  size: { w: 22, h: 20 },
  tier: 'free',
  pack: 'base',
  domain: 'binary_sensor',
  defaults: {
    entity: '',
    graph: 'auto',
    min: '',
    max: ''
  },
  sanitizeConfig: function (cfg) {
    return cfg;
  },
  render: function (app, inst) {
    return app._widgetStandardBodyHtml(inst, '');
  },
  update: function (app, inst, ctx) {
    const s = ctx.stateObj;
    const ent = ctx.ent;
    const opened = s.state === 'on';
    return {
      value: opened ? 'Aperta' : 'Chiusa',
      unit: '',
      sub: app._fname(ent),
      state: opened ? 'alert' : 'off',
      toggle: false,
      numeric: null,
      histVal: null,
      pctVal: null
    };
  },
  graphMode: function () {
    return 'value';
  },
  previewFixture: {
    state: 'alert',
    value: 'Aperta',
    unit: '',
    sub: 'Finestra cucina'
  },
  settingsSchema: {
    tabs: [
      {
        id: 'data',
        fields: [
          { key: 'entity', type: 'entity', domain: 'binary_sensor' }
        ]
      },
      {
        id: 'graphics',
        fields: [
          { key: 'graph', type: 'select', options: [['auto', 'Automatica'], ['gauge', 'Gauge 240°'], ['sparkline', 'Sparkline'], ['value', 'Solo valore']] },
          { key: 'min', type: 'number', placeholder: 'auto' },
          { key: 'max', type: 'number', placeholder: 'auto' }
        ]
      }
    ]
  }
});

const TAG = 'nexus-dashboard';
const APP_VERSION = '1.2.29';
const SCHEMA_VERSION = 1;
const SHARED_DOC = '_shared';
const LOCAL_PREFIX = 'nexus-dashboard:';
const WS_PREFIX = 'nexus_dashboard:v1:';
const BC_NAME = 'nexus-dashboard-sync';
const GRID_SIZE = 0.1;
const GRID_FORMATS = [5, 10, 15, 20, 30, 40, 50, 60, 70, 80, 90, 100];
const AUTO_SYNC_DELAY = 800;
let kioskConnectedCount = 0;
let kioskCleanupTimer = null;

const SIDEBAR_DEFS = [
  { id: 'home', label: 'Home' },
  { id: 'luci', label: 'Luci' },
  { id: 'prese', label: 'Prese' },
  { id: 'energy', label: 'Energia' },
  { id: 'clima', label: 'Clima' },
  { id: 'media', label: 'Multimedia' },
  { id: 'cctv', label: 'Telecamere' },
  { id: 'ev', label: 'Veicoli' },
  { id: 'finestre', label: 'Finestre' }
];

const SIDEBAR_THEMES = [
  { id: 'glass', label: 'Glass (predefinito)' }
];

const LAYOUT_PRESETS = [
  { id: '3-6_wall_micro', label: '3"–6" · Wall micro (1 colonna)' },
  { id: '3-6_mobile_flow', label: '3"–6" · Mobile flow (dock inferiore)' },
  { id: '3-6_mini_landscape', label: '3"–6" · Mini landscape' },
  { id: '7-10_kiosk_balanced', label: '7"–10" · Kiosk balanced (2 colonne)' },
  { id: '7-10_hero_split', label: '7"–10" · Hero split' },
  { id: '7-10_portrait_wall', label: '7"–10" · Portrait wall (verticale)' },
  { id: '11-27_bento_3col', label: '11"–27" · Bento 3 colonne' },
  { id: '11-27_control_room', label: '11"–27" · Control room (4 colonne)' },
  { id: '11-27_ultrawide_master', label: '11"–27" · Ultrawide master' }
];
const LAYOUT_PRESET_OPTIONS = [['auto', 'Automatico (in base allo schermo)']]
  .concat(LAYOUT_PRESETS.map(p => [p.id, p.label]));
const DENSITY_VALUES = ['auto', 'compact', 'standard', 'expanded'];
const DENSITY_OPTIONS = [
  ['auto', 'Automatica (in base allo schermo)'],
  ['compact', 'Compatta (3"–6")'],
  ['standard', 'Standard (7"–10")'],
  ['expanded', 'Espansa (11"–27")']
];
const SETTINGS_TABS = [
  ['theme', 'Tema & Sfondi'],
  ['agenda', 'Agenda & Entità'],
  ['kiosk', 'Kiosk Mode'],
  ['effects', 'Effetti & Gesture'],
  ['users', 'Utenti']
];
const WF_GAP = 0.02;
const WIREFRAME_CATEGORIES = [
  { id: 'all', label: 'Tutti' },
  { id: 'generali', label: 'Generali' },
  { id: 'bento', label: 'Bento / Hero' },
  { id: 'tablet', label: 'Tablet / Wall' },
  { id: 'media', label: 'Media & Energia' },
  { id: 'personalizzati', label: 'Personalizzati' }
];
function wfSlot(x, y, w, h, label) {
  const r = n => Math.round(n * 1000) / 1000;
  return { x: r(x), y: r(y), w: r(w), h: r(h), label: label || '' };
}
function wfUniform(cols, rows, labels) {
  const g = WF_GAP;
  const w = (1 - g * (cols - 1)) / cols;
  const h = (1 - g * (rows - 1)) / rows;
  const out = [];
  let i = 0;
  for (let row = 0; row < rows; row++) {
    for (let col = 0; col < cols; col++) {
      out.push(wfSlot(col * (w + g), row * (h + g), w, h, labels && labels[i]));
      i++;
    }
  }
  return out;
}
function sanitizeWireframeSlots(raw) {
  if (!Array.isArray(raw)) return null;
  const out = [];
  raw.slice(0, 60).forEach((s, i) => {
    if (!s || typeof s !== 'object') return;
    const nx = Number(s.x), ny = Number(s.y), nw = Number(s.w), nh = Number(s.h);
    if (![nx, ny, nw, nh].every(isFinite)) return;
    const x = clamp(nx, 0, 0.98);
    const y = clamp(ny, 0, 0.98);
    const w = clamp(nw, 0.02, 1 - x);
    const h = clamp(nh, 0.02, 1 - y);
    if (!(w >= 0.02) || !(h >= 0.02)) return;
    let label = typeof s.label === 'string' ? s.label.trim().slice(0, 40) : '';
    if (!label) label = 'Slot ' + (i + 1);
    out.push({
      x: Math.round(x * 1000) / 1000,
      y: Math.round(y * 1000) / 1000,
      w: Math.round(w * 1000) / 1000,
      h: Math.round(h * 1000) / 1000,
      label: label
    });
  });
  return out;
}
function sanitizeWireframeCustomSchemas(raw) {
  const out = [];
  if (!Array.isArray(raw)) return out;
  const seen = {};
  raw.forEach(item => {
    if (!item || typeof item !== 'object') return;
    const id = typeof item.id === 'string' ? item.id.trim() : '';
    if (!/^custom_[a-z0-9_]+$/i.test(id) || id.length > 64 || seen[id]) return;
    const slots = sanitizeWireframeSlots(item.slots);
    if (!Array.isArray(slots)) return;
    let label = typeof item.label === 'string' ? item.label.trim().slice(0, 60) : '';
    if (!label) label = 'Schema personalizzato';
    const cat = WIREFRAME_CATEGORIES.some(c => c.id === item.cat && c.id !== 'all') ? item.cat : 'personalizzati';
    const origin = item.origin === 'blank' ? 'blank' : 'clone';
    seen[id] = 1;
    out.push({ id: id, label: label, cat: cat, slots: slots, origin: origin });
  });
  return out.slice(0, 30);
}
function sanitizeWireframeSavedSchemas(raw, extraIds) {
  const out = {};
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return out;
  const allowed = {};
  WIREFRAME_SCHEMAS.forEach(schema => { allowed[schema.id] = 1; });
  (extraIds || []).forEach(id => { allowed[id] = 1; });
  Object.keys(allowed).forEach(id => {
    if (!Object.prototype.hasOwnProperty.call(raw, id)) return;
    const slots = sanitizeWireframeSlots(raw[id]);
    if (Array.isArray(slots)) out[id] = slots;
  });
  return out;
}
const WIREFRAME_SCHEMAS = [
  { id: 'standard_3col', label: 'Standard 3 colonne', cat: 'generali', slots: wfUniform(3, 2) },
  { id: 'asymmetric_multispan', label: 'Multi-span asimmetrico', cat: 'generali', slots: [
    wfSlot(0, 0, 0.5, 1, 'Hero'), wfSlot(0.52, 0, 0.48, 0.32, 'Widget 2'), wfSlot(0.52, 0.34, 0.48, 0.32, 'Widget 3'), wfSlot(0.52, 0.68, 0.48, 0.32, 'Widget 4')
  ] },
  { id: 'split_2x2_wide', label: 'Split 2×2 con fascia', cat: 'generali', slots: [
    wfSlot(0, 0, 0.64, 0.48, 'Hero'), wfSlot(0.66, 0, 0.34, 0.48, 'Widget 2'), wfSlot(0, 0.5, 0.34, 0.5, 'Widget 3'), wfSlot(0.36, 0.5, 0.64, 0.5, 'Widget 4')
  ] },
  { id: 'infographic_hero', label: 'Hero informativo', cat: 'bento', slots: [
    wfSlot(0, 0, 0.38, 1, 'Hero'), wfSlot(0.4, 0, 0.186, 0.49, 'KPI 1'), wfSlot(0.606, 0, 0.186, 0.49, 'KPI 2'), wfSlot(0.812, 0, 0.186, 0.49, 'KPI 3'),
    wfSlot(0.4, 0.51, 0.186, 0.49, 'KPI 4'), wfSlot(0.606, 0.51, 0.186, 0.49, 'KPI 5'), wfSlot(0.812, 0.51, 0.186, 0.49, 'KPI 6')
  ] },
  { id: 'sidebar_wide_3col', label: 'Sidebar + area ampia', cat: 'tablet', slots: [
    wfSlot(0, 0, 0.2, 1, 'Sidebar'), wfSlot(0.22, 0, 0.38, 0.58, 'Hero'), wfSlot(0.22, 0.6, 0.38, 0.4, 'Widget 3'),
    wfSlot(0.62, 0, 0.38, 0.32, 'Widget 4'), wfSlot(0.62, 0.34, 0.38, 0.32, 'Widget 5'), wfSlot(0.62, 0.68, 0.38, 0.32, 'Widget 6')
  ] },
  { id: 'tablet_wall_4col', label: 'Tablet wall 4 colonne', cat: 'tablet', slots: wfUniform(4, 2) },
  { id: 'bento_modern_3col', label: 'Bento moderno', cat: 'bento', slots: [
    wfSlot(0, 0, 0.48, 0.58, 'Hero'), wfSlot(0.5, 0, 0.48, 0.27, 'Widget 2'), wfSlot(0.5, 0.29, 0.23, 0.29, 'Widget 3'), wfSlot(0.75, 0.29, 0.23, 0.29, 'Widget 4'),
    wfSlot(0, 0.6, 0.48, 0.4, 'Widget 5'), wfSlot(0.5, 0.6, 0.48, 0.4, 'Widget 6')
  ] },
  { id: 'energy_focus', label: 'Focus energia', cat: 'media', slots: [
    wfSlot(0, 0, 0.4, 1, 'Energia'), wfSlot(0.42, 0, 0.28, 0.49, 'Consumo'), wfSlot(0.72, 0, 0.28, 0.49, 'Produzione'),
    wfSlot(0.42, 0.51, 0.28, 0.49, 'Batteria'), wfSlot(0.72, 0.51, 0.28, 0.49, 'Rete')
  ] },
  { id: 'cctv_wall', label: 'Muro telecamere', cat: 'media', slots: wfUniform(4, 2, ['Camera 1', 'Camera 2', 'Camera 3', 'Camera 4', 'Camera 5', 'Camera 6', 'Camera 7', 'Camera 8']) },
  { id: 'balanced_2col', label: 'Bilanciato 2 colonne', cat: 'generali', slots: wfUniform(2, 2) },
  { id: 'dense_4col', label: 'Denso 4 colonne', cat: 'generali', slots: wfUniform(4, 3) },
  { id: 'hero_top_4x2', label: 'Hero superiore 4×2', cat: 'bento', slots: [
    wfSlot(0, 0, 1, 0.4, 'Hero'), wfSlot(0, 0.42, 0.235, 0.58, 'Widget 2'), wfSlot(0.255, 0.42, 0.235, 0.58, 'Widget 3'),
    wfSlot(0.51, 0.42, 0.235, 0.58, 'Widget 4'), wfSlot(0.765, 0.42, 0.235, 0.58, 'Widget 5')
  ] },
  { id: 'room_focus', label: 'Focus stanze', cat: 'bento', slots: [
    wfSlot(0, 0, 0.46, 1, 'Stanza'), wfSlot(0.48, 0, 0.25, 0.32, 'Widget 2'), wfSlot(0.75, 0, 0.25, 0.32, 'Widget 3'),
    wfSlot(0.48, 0.34, 0.25, 0.32, 'Widget 4'), wfSlot(0.75, 0.34, 0.25, 0.32, 'Widget 5'), wfSlot(0.48, 0.68, 0.25, 0.32, 'Widget 6'), wfSlot(0.75, 0.68, 0.25, 0.32, 'Widget 7')
  ] },
  { id: 'portrait_tablet', label: 'Tablet verticale', cat: 'tablet', slots: wfUniform(2, 3) },
  { id: 'home_page_4_3_4', label: 'HOME PAGE · 4-3-4', cat: 'generali', slots: [
    wfSlot(0.016, 0.405, 0.149, 0.12, 'Widget 1'), wfSlot(0.186, 0.405, 0.14, 0.12, 'Widget 2'),
    wfSlot(0.345, 0.405, 0.139, 0.12, 'Widget 3'), wfSlot(0.5, 0.405, 0.157, 0.12, 'Widget 4'),
    wfSlot(0.011, 0.555, 0.351, 0.325, 'Widget 5'), wfSlot(0.377, 0.555, 0.316, 0.325, 'Widget 6'),
    wfSlot(0.713, 0.555, 0.275, 0.325, 'Widget 7'), wfSlot(0.011, 0.902, 0.235, 0.087, 'Widget 8'),
    wfSlot(0.259, 0.902, 0.222, 0.087, 'Widget 9'), wfSlot(0.491, 0.902, 0.332, 0.087, 'Widget 10'),
    wfSlot(0.836, 0.902, 0.152, 0.087, 'Widget 11')
  ] },
  { id: 'mydash_hero_right', label: 'MyDash · Hero a destra', cat: 'bento', slots: [
    wfSlot(0.005, 0.273, 0.102, 0.102, 'KPI 1'), wfSlot(0.112, 0.273, 0.083, 0.102, 'KPI 2'),
    wfSlot(0.203, 0.273, 0.088, 0.102, 'KPI 3'), wfSlot(0.296, 0.273, 0.086, 0.102, 'KPI 4'),
    wfSlot(0.389, 0.273, 0.086, 0.102, 'KPI 5'),
    wfSlot(0.005, 0.384, 0.324, 0.392, 'Widget ampio'), wfSlot(0.336, 0.384, 0.26, 0.39, 'Widget centrale'),
    wfSlot(0.603, 0.192, 0.389, 0.597, 'Hero destra'),
    wfSlot(0.005, 0.809, 0.156, 0.179, 'Widget basso 1'), wfSlot(0.167, 0.809, 0.162, 0.179, 'Widget basso 2'),
    wfSlot(0.336, 0.809, 0.262, 0.179, 'Widget basso 3'), wfSlot(0.603, 0.809, 0.381, 0.179, 'Widget basso 4')
  ] },
  { id: 'glasshome_easy_4col', label: 'GlassHome Easy · 4 colonne', cat: 'tablet', slots: [
    wfSlot(0.017, 0.156, 0.233, 0.188, 'Menu alto'), wfSlot(0.262, 0.156, 0.231, 0.188, 'Widget alto'),
    wfSlot(0.505, 0.156, 0.233, 0.397, 'Hero sinistra'), wfSlot(0.75, 0.156, 0.233, 0.397, 'Hero destra'),
    wfSlot(0.017, 0.363, 0.233, 0.19, 'Menu centro'), wfSlot(0.262, 0.363, 0.231, 0.19, 'Widget centro'),
    wfSlot(0.017, 0.574, 0.233, 0.187, 'Menu basso'), wfSlot(0.262, 0.574, 0.231, 0.187, 'Widget basso'),
    wfSlot(0.505, 0.574, 0.233, 0.187, 'Widget basso 2'), wfSlot(0.75, 0.574, 0.233, 0.187, 'Widget basso 3'),
    wfSlot(0.318, 0.879, 0.365, 0.088, 'Dock azioni'), wfSlot(0.795, 0.778, 0.066, 0.122, 'Pulsante rapido')
  ] },
  { id: 'kpi_strip_focus', label: 'Fascia KPI + focus', cat: 'generali', slots: [
    wfSlot(0, 0, 0.235, 0.16, 'KPI 1'), wfSlot(0.255, 0, 0.235, 0.16, 'KPI 2'),
    wfSlot(0.51, 0, 0.235, 0.16, 'KPI 3'), wfSlot(0.765, 0, 0.235, 0.16, 'KPI 4'),
    wfSlot(0, 0.18, 0.56, 0.6, 'Hero'), wfSlot(0.58, 0.18, 0.42, 0.29, 'Widget 6'),
    wfSlot(0.58, 0.49, 0.42, 0.29, 'Widget 7'), wfSlot(0, 0.8, 1, 0.2, 'Fascia fondo')
  ] },
  { id: 'three_zone_mosaic', label: 'Mosaico 3 zone', cat: 'bento', slots: [
    wfSlot(0, 0, 0.4, 0.44, 'Hero largo'), wfSlot(0.42, 0, 0.28, 0.44, 'Widget 2'),
    wfSlot(0.72, 0, 0.28, 0.44, 'Widget 3'), wfSlot(0, 0.46, 0.5, 0.54, 'Widget 4'),
    wfSlot(0.52, 0.46, 0.24, 0.54, 'Widget 5'), wfSlot(0.78, 0.46, 0.22, 0.54, 'Widget 6')
  ] },
  { id: 'staggered_gallery', label: 'Galleria sfalsata', cat: 'bento', slots: [
    wfSlot(0, 0, 0.4, 1, 'Hero verticale'), wfSlot(0.42, 0, 0.58, 0.3, 'Widget 2'),
    wfSlot(0.42, 0.32, 0.28, 0.34, 'Widget 3'), wfSlot(0.72, 0.32, 0.28, 0.34, 'Widget 4'),
    wfSlot(0.42, 0.68, 0.58, 0.32, 'Widget 5')
  ] },
  { id: 'control_room_bands', label: 'Control room a fasce', cat: 'tablet', slots: [
    wfSlot(0, 0, 0.3, 0.49, 'Widget 1'), wfSlot(0, 0.51, 0.3, 0.49, 'Widget 2'),
    wfSlot(0.32, 0, 0.33, 0.49, 'Widget 3'), wfSlot(0.67, 0, 0.33, 0.49, 'Widget 4'),
    wfSlot(0.32, 0.51, 0.33, 0.49, 'Widget 5'), wfSlot(0.67, 0.51, 0.33, 0.49, 'Widget 6')
  ] },
  { id: 'media_wall_hero', label: 'Media wall + hero', cat: 'media', slots: [
    wfSlot(0, 0, 0.58, 0.56, 'Media'), wfSlot(0.6, 0, 0.4, 0.27, 'Camera 1'),
    wfSlot(0.6, 0.29, 0.4, 0.27, 'Camera 2'), wfSlot(0, 0.58, 0.32, 0.42, 'Widget 4'),
    wfSlot(0.34, 0.58, 0.32, 0.42, 'Widget 5'), wfSlot(0.68, 0.58, 0.32, 0.42, 'Widget 6')
  ] },
  { id: 'modern1_hero_strip', label: 'Modern1 · Hero + strip', cat: 'bento', slots: [
    wfSlot(0.075, 0.045, 0.85, 0.065, 'Barra superiore'),
    wfSlot(0.082, 0.305, 0.4, 0.052, 'Stato ambiente'),
    wfSlot(0.082, 0.36, 0.56, 0.105, 'Hero stanza'),
    wfSlot(0.082, 0.478, 0.09, 0.052, 'Chip 1'),
    wfSlot(0.18, 0.478, 0.08, 0.052, 'Chip 2'),
    wfSlot(0.075, 0.762, 0.177, 0.196, 'Card 1'),
    wfSlot(0.261, 0.762, 0.177, 0.196, 'Card 2'),
    wfSlot(0.447, 0.762, 0.177, 0.196, 'Card 3'),
    wfSlot(0.633, 0.762, 0.177, 0.196, 'Card 4'),
    wfSlot(0.819, 0.762, 0.177, 0.196, 'Card 5')
  ] },
  { id: 'modern1_hero_focus', label: 'Modern1 · Hero focus', cat: 'bento', slots: [
    wfSlot(0.082, 0.36, 0.56, 0.105, 'Hero stanza'),
    wfSlot(0.082, 0.478, 0.09, 0.052, 'Chip 1'),
    wfSlot(0.18, 0.478, 0.08, 0.052, 'Chip 2'),
    wfSlot(0.075, 0.762, 0.177, 0.196, 'Card 1'),
    wfSlot(0.261, 0.762, 0.177, 0.196, 'Card 2'),
    wfSlot(0.447, 0.762, 0.177, 0.196, 'Card 3'),
    wfSlot(0.633, 0.762, 0.177, 0.196, 'Card 4'),
    wfSlot(0.819, 0.762, 0.177, 0.196, 'Card 5')
  ] }
];
const WIDGET_TABS = [
  ['data', 'Entità & Dati'],
  ['look', 'Aspetto & Sfondo'],
  ['size', 'Posizione & Misure'],
  ['actions', 'Pulsanti & Azioni']
];
const BG_DB_NAME = 'nexus-dashboard-bg';
const BG_DB_STORE = 'images';
const BG_IDB_PREFIX = 'idb-bg:';
const QUICK_ACTION_PRESETS = [
  ['cover.open_cover', 'Apri copertura (cover.open_cover)'],
  ['cover.close_cover', 'Chiudi copertura (cover.close_cover)'],
  ['cover.toggle', 'Commuta copertura (cover.toggle)'],
  ['lock.unlock', 'Sblocca serratura (lock.unlock)'],
  ['lock.lock', 'Blocca serratura (lock.lock)'],
  ['switch.toggle', 'Commuta interruttore (switch.toggle)'],
  ['light.toggle', 'Commuta luce (light.toggle)'],
  ['button.press', 'Premi pulsante (button.press)'],
  ['script.turn_on', 'Esegui script (script.turn_on)'],
  ['scene.turn_on', 'Attiva scena (scene.turn_on)']
];
const QUICK_CORNERS = ['top-left', 'top-center', 'top-right', 'bottom-left', 'bottom-center', 'bottom-right'];
const QUICK_CORNER_OPTIONS = [
  ['top-left', 'Alto a sinistra'],
  ['top-center', 'Alto al centro'],
  ['top-right', 'Alto a destra'],
  ['bottom-left', 'Basso a sinistra'],
  ['bottom-center', 'Basso al centro'],
  ['bottom-right', 'Basso a destra']
];
const QUICK_SIZE_OPTIONS = [
  ['sm', 'S · Compatto'],
  ['md', 'M · Medio'],
  ['lg', 'L · Grande'],
  ['xl', 'XL · Extra']
];

const WIDGET_CATALOG = [
  { id: 'lights', label: 'Riepilogo luci', category: 'Illuminazione', icon: 'luci', desc: 'Conteggio e gruppi di luci', size: { w: 20, h: 12 } },
  { id: 'plugs', label: 'Riepilogo prese', category: 'Energia', icon: 'prese', desc: 'Conteggio e gruppi di prese switch', size: { w: 20, h: 12 } },
  { id: 'camera', label: 'Telecamera live', category: 'Sicurezza', icon: 'cctv', desc: 'Anteprima telecamera', size: { w: 32, h: 28 } },
  { id: 'energy', label: 'Consumi energia', category: 'Energia', icon: 'energy', desc: 'Potenza e consumi della casa', size: { w: 26, h: 24 } },
  NEXUS_DASHBOARD_WIDGETS.catalogEntry('ov-sun'),
  NEXUS_DASHBOARD_WIDGETS.catalogEntry('ov-weather'),
  NEXUS_DASHBOARD_WIDGETS.catalogEntry('ov-clock'),
  NEXUS_DASHBOARD_WIDGETS.catalogEntry('ov-greeting-status'),
  NEXUS_DASHBOARD_WIDGETS.catalogEntry('ov-security'),
  NEXUS_DASHBOARD_WIDGETS.catalogEntry('ov-hero-text'),
  NEXUS_DASHBOARD_WIDGETS.catalogEntry('ov-comfort-text'),
  NEXUS_DASHBOARD_WIDGETS.catalogEntry('ov-chip-humidity'),
  NEXUS_DASHBOARD_WIDGETS.catalogEntry('ov-chip-air')
].filter(Boolean);

function defaultWidgetInstance(typeId, index) {
  const def = WIDGET_CATALOG.find(w => w.id === typeId) || WIDGET_CATALOG[0];
  const col = (index || 0) % 3;
  const row = Math.floor((index || 0) / 3);
  const baseConfig = {
    entity: '', entities: [], graph: 'auto', min: '', max: '', background: '', backgroundPreset: '',
    cameraCount: 1, cameraGrid: 'auto', cameraView: 'live', cameraGap: 0, clean: false, density: 'auto',
    customIcon: '', iconSize: 0, opacity: 100, blur: 18, radius: '', textColor: '', textSecondary: '', accent: '', hideHeader: false, hideExtra: false, transparent: false,
    borderWidth: '', borderColor: '', glowStrength: '', glowColor: '', bgColor: '',
    quickLayout: 'group', quickCorner: 'bottom-center', quickGap: 5, quickCamCorners: {},
    quickDisplay: 'both', quickTransparent: false, quickBorderWidth: 1, quickBorderRadius: 32, quickBorderColor: '',
    quickBtnScale: 100, quickIconSize: 0,
    quickButtons: [], popupEnabled: true
  };
  if (def.id === 'lights') Object.assign(baseConfig, {
    lightGroups: [], lightsChips: false, lightsAlign: 'auto', lightsLayout: 'horizontal', lightsTextSize: 100
  });
  if (def.id === 'plugs') Object.assign(baseConfig, {
    plugGroups: [], plugsChips: false, plugsAlign: 'auto', plugsLayout: 'horizontal', plugsTextSize: 100
  });
  const titleMap = { 'ov-hero-text': 'Living Room', 'ov-chip-humidity': 'Humidity', 'ov-chip-air': 'Air Quality' };
  return {
    id: uid('w'),
    type: def.id,
    title: titleMap[def.id] || def.label,
    config: Object.assign(baseConfig, NEXUS_DASHBOARD_WIDGETS.defaultsFor(def.id)),
    layout: {
      x: 3 + col * 30,
      y: 3 + row * 27,
      w: def.size.w,
      h: def.size.h,
      z: 0,
      locked: false
    }
  };
}

const NAV_PATHS = {
  home: "<path d='M3 11.5 12 4l9 7.5'/><path d='M5.5 10.5V20h13v-9.5'/>",
  luci: "<path d='M9 18h6'/><path d='M10 21h4'/><path d='M12 3a6 6 0 0 0-4 10.5c.7.7 1 1.5 1 2.5h6c0-1 .3-1.8 1-2.5A6 6 0 0 0 12 3z'/>",
  prese: "<path d='M9 3v5M15 3v5'/><path d='M7 8h10v2a5 5 0 0 1-10 0z'/><path d='M12 15v6'/>",
  energy: "<path d='M4 19V5'/><path d='M4 19h16'/><path d='M7 15l4-4 3 3 5-6'/>",
  clima: "<path d='M14 14.8V5a2 2 0 1 0-4 0v9.8a4 4 0 1 0 4 0z'/><path d='M12 8v7'/>",
  temp: "<path d='M14 14.8V5a2 2 0 1 0-4 0v9.8a4 4 0 1 0 4 0z'/><path d='M14 9h2M14 12h2'/>",
  drop: "<path d='M12 3.5c3.4 4 6 6.8 6 10.1a6 6 0 0 1-12 0c0-3.3 2.6-6.1 6-10.1z'/>",
  media: "<rect x='3' y='5' width='18' height='14' rx='2'/><path d='m10 9 5 3-5 3z'/>",
  cctv: "<rect x='3' y='7' width='13' height='10' rx='2'/><path d='m16 10 5-3v10l-5-3z'/>",
  ev: "<path d='M5 17h14'/><path d='M6 17V9l2-4h8l2 4v8'/><circle cx='8.5' cy='17.5' r='1.5'/><circle cx='15.5' cy='17.5' r='1.5'/><path d='M7 11h10'/>",
  finestre: "<rect x='4' y='4' width='16' height='16' rx='1.5'/><path d='M12 4v16M4 12h16'/>",
  snapshots: "<path d='M4 7h16v13H4z'/><path d='M8 4h12v3'/><path d='M8 11h8M8 15h5'/>",
  themes: "<path d='M12 3a9 9 0 1 0 0 18h1.3a1.7 1.7 0 0 0 0-3.4h-.8a1.5 1.5 0 0 1 0-3h2.2A4.3 4.3 0 0 0 19 10.3 7.3 7.3 0 0 0 12 3z'/><circle cx='7.5' cy='11' r='.9'/><circle cx='10' cy='7.5' r='.9'/><circle cx='14.5' cy='7.5' r='.9'/>",
  calendar: "<rect x='3' y='5' width='18' height='16' rx='2'/><path d='M16 3v4M8 3v4M3 10h18'/>",
  settings: "<circle cx='12' cy='12' r='3'/><path d='M19.4 15a1.6 1.6 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.6 1.6 0 0 0-1.8-.3 1.6 1.6 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.6 1.6 0 0 0-1-1.5 1.6 1.6 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.6 1.6 0 0 0 .3-1.8 1.6 1.6 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.6 1.6 0 0 0 1.5-1 1.6 1.6 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.6 1.6 0 0 0 1.8.3H9a1.6 1.6 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.6 1.6 0 0 0 1 1.5 1.6 1.6 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.6 1.6 0 0 0 .3 1.8V9a1.6 1.6 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.6 1.6 0 0 0-1.5 1z'/>",
  bolt: "<path d='M13 2 4 14h7l-1 8 9-12h-7z'/>",
  gate: "<path d='M4 21V5l8-3 8 3v16'/><path d='M4 10h16M4 15h16M12 2v19'/>",
  shield: "<path d='M12 3.5 19 6v5.5c0 4.3-2.8 7.4-7 9-4.2-1.6-7-4.7-7-9V6l7-2.5z'/><path d='M9.5 12.2 11.2 14l3.5-3.8'/>",
  'shield-lock': "<path d='M12 3.5 19 6v5.5c0 4.3-2.8 7.4-7 9-4.2-1.6-7-4.7-7-9V6l7-2.5z'/><rect x='9' y='11' width='6' height='5' rx='1'/><path d='M10.5 11V9.5a1.5 1.5 0 0 1 3 0V11'/>",
  'shield-home': "<path d='M12 3.5 19 6v5.5c0 4.3-2.8 7.4-7 9-4.2-1.6-7-4.7-7-9V6l7-2.5z'/><path d='m8.8 11.8 3.2-2.4 3.2 2.4'/><path d='M9.8 11.6V15h4.4v-3.4'/>",
  'shield-off': "<path d='M12 3.5 19 6v5.5c0 4.3-2.8 7.4-7 9-4.2-1.6-7-4.7-7-9V6l7-2.5z'/><path d='m5 5 14 14'/>",
  lock: "<rect x='5' y='11' width='14' height='10' rx='2'/><path d='M8 11V8a4 4 0 0 1 8 0v3'/>",
  power: "<path d='M12 3v9'/><path d='M6.5 6.5a8 8 0 1 0 11 0'/>",
  weather: "<path d='M8 18h8a4 4 0 0 0 .7-7.9A5 5 0 0 0 7 10.5 3.5 3.5 0 0 0 8 18z'/>",
  wind: "<path d='M4 9h10a2 2 0 1 0-2-2M3 14h13a2 2 0 1 1-2 2M6 19h9'/>",
  play: "<path d='M8 5v14l11-7z'/>",
  refresh: "<path d='M20 11a8 8 0 0 0-14.9-2'/><path d='M4 4v5h5'/><path d='M4 13a8 8 0 0 0 14.9 2'/><path d='M20 20v-5h-5'/>",
  volume: "<path d='M4 9v6h4l5 4V5L8 9z'/><path d='M16.5 8.5a5 5 0 0 1 0 7'/><path d='M19 6a8.5 8.5 0 0 1 0 12'/>",
  edit: "<path d='M4 20h4L19 9l-4-4L4 16z'/><path d='m13.5 6.5 4 4'/>",
  clone: "<rect x='8' y='8' width='12' height='12' rx='2'/><path d='M16 8V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h2'/>"
};

function clone(v) {
  try { return JSON.parse(JSON.stringify(v)); } catch (e) { return v; }
}

function clamp(n, min, max) {
  n = Number(n);
  if (!isFinite(n)) return min;
  return Math.min(max, Math.max(min, n));
}

function toBool(v, def) {
  if (v === true || v === '1' || v === 1 || v === 'true') return true;
  if (v === false || v === '0' || v === 0 || v === 'false') return false;
  return def;
}

function uid(prefix) {
  return (prefix || 'id') + '_' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2, 8);
}

function validBgUrl(v) {
  if (typeof v !== 'string') return '';
  const s = v.trim();
  if (!s || s.length > 2000) return '';
  if (/^data:/i.test(s)) return '';
  if (/^idb-bg:[a-zA-Z0-9_-]{3,64}$/.test(s)) return s;
  if (/^(\/|https?:\/\/)[^\s"'<>]+$/i.test(s)) return s;
  if (/^linear-gradient\([^"'<>]+\)$/i.test(s)) return s;
  return '';
}

const ICON_PRESET_OPTIONS = [
  ['home', 'Home'], ['luci', 'Luce'], ['prese', 'Presa'], ['energy', 'Energia'],
  ['clima', 'Clima'], ['media', 'Media'], ['cctv', 'Telecamera'], ['ev', 'Auto'],
  ['finestre', 'Finestra'], ['bolt', 'Fulmine'], ['gate', 'Cancello'], ['shield', 'Scudo'], ['lock', 'Serratura'],
  ['power', 'Alimentazione'], ['weather', 'Meteo'], ['wind', 'Vento'],
  ['play', 'Riproduci'], ['refresh', 'Aggiorna'], ['volume', 'Audio'], ['calendar', 'Calendario']
];

function validIconVal(v) {
  if (typeof v !== 'string') return '';
  const s = v.trim();
  if (!s || s.length > 2000) return '';
  if (/^data:/i.test(s)) return '';
  if (Object.prototype.hasOwnProperty.call(NAV_PATHS, s)) return s;
  if (/^mdi:[a-z0-9][a-z0-9_-]{0,63}$/i.test(s)) return s;
  if (/^idb-bg:[a-zA-Z0-9_-]{3,64}$/.test(s)) return s;
  if (/^(\/|https?:\/\/)[^\s"'<>]+$/i.test(s)) return s;
  return '';
}

function compressIconImage(file, maxSide, quality) {
  return new Promise((resolve, reject) => {
    const load = () => {
      if (typeof createImageBitmap === 'function') {
        return createImageBitmap(file).catch(() => loadImg());
      }
      return loadImg();
    };
    const loadImg = () => new Promise((res, rej) => {
      const img = new Image();
      const u = URL.createObjectURL(file);
      img.onload = () => { URL.revokeObjectURL(u); res(img); };
      img.onerror = () => { URL.revokeObjectURL(u); rej(new Error('Icona non leggibile')); };
      img.src = u;
    });
    load().then(src => {
      const sw = src.width || src.naturalWidth || 0;
      const sh = src.height || src.naturalHeight || 0;
      if (!(sw > 0 && sh > 0)) throw new Error('Dimensioni icona non valide');
      const scale = Math.min(1, maxSide / Math.max(sw, sh));
      const cw = Math.max(1, Math.round(sw * scale));
      const ch = Math.max(1, Math.round(sh * scale));
      const canvas = document.createElement('canvas');
      canvas.width = cw;
      canvas.height = ch;
      const ctx = canvas.getContext('2d');
      if (!ctx) throw new Error('Canvas non disponibile');
      ctx.drawImage(src, 0, 0, cw, ch);
      if (src.close) { try { src.close(); } catch (e) {} }
      const toBlob = type => new Promise(res => canvas.toBlob(res, type, quality));
      return toBlob('image/webp').then(webp => {
        if (webp && /webp/i.test(webp.type || '')) return webp;
        return toBlob('image/png');
      });
    }).then(blob => {
      if (!blob) throw new Error('Compressione icona non riuscita');
      resolve(blob);
    }).catch(reject);
  });
}

function bgDbOpen() {
  if (typeof indexedDB === 'undefined') return Promise.reject(new Error('IndexedDB non disponibile'));
  return new Promise((resolve, reject) => {
    let req;
    try { req = indexedDB.open(BG_DB_NAME, 1); } catch (e) { reject(e); return; }
    req.onupgradeneeded = () => {
      const db = req.result;
      if (db && !db.objectStoreNames.contains(BG_DB_STORE)) db.createObjectStore(BG_DB_STORE);
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error || new Error('IndexedDB non disponibile'));
  });
}

function bgDbSet(id, blob) {
  return bgDbOpen().then(db => new Promise((resolve, reject) => {
    const tx = db.transaction(BG_DB_STORE, 'readwrite');
    tx.objectStore(BG_DB_STORE).put(blob, id);
    tx.oncomplete = () => { db.close(); resolve(); };
    tx.onerror = () => { db.close(); reject(tx.error || new Error('Salvataggio immagine non riuscito')); };
    tx.onabort = () => { db.close(); reject(tx.error || new Error('Salvataggio immagine annullato')); };
  }));
}

function bgDbGet(id) {
  return bgDbOpen().then(db => new Promise((resolve, reject) => {
    const tx = db.transaction(BG_DB_STORE, 'readonly');
    const req = tx.objectStore(BG_DB_STORE).get(id);
    req.onsuccess = () => resolve(req.result || null);
    req.onerror = () => reject(req.error || new Error('Lettura immagine non riuscita'));
  }));
}

function bgDbDel(id) {
  return bgDbOpen().then(db => new Promise(resolve => {
    const tx = db.transaction(BG_DB_STORE, 'readwrite');
    tx.objectStore(BG_DB_STORE).delete(id);
    tx.oncomplete = () => { db.close(); resolve(); };
    tx.onerror = () => { db.close(); resolve(); };
    tx.onabort = () => { db.close(); resolve(); };
  })).catch(() => {});
}

function compressBgImage(file, maxSide, quality) {
  return new Promise((resolve, reject) => {
    const load = () => {
      if (typeof createImageBitmap === 'function') {
        return createImageBitmap(file).catch(() => loadImg());
      }
      return loadImg();
    };
    const loadImg = () => new Promise((res, rej) => {
      const img = new Image();
      const u = URL.createObjectURL(file);
      img.onload = () => { URL.revokeObjectURL(u); res(img); };
      img.onerror = () => { URL.revokeObjectURL(u); rej(new Error('Immagine non leggibile')); };
      img.src = u;
    });
    load().then(src => {
      const sw = src.width || src.naturalWidth || 0;
      const sh = src.height || src.naturalHeight || 0;
      if (!(sw > 0 && sh > 0)) throw new Error('Dimensioni immagine non valide');
      const scale = Math.min(1, maxSide / Math.max(sw, sh));
      const cw = Math.max(1, Math.round(sw * scale));
      const ch = Math.max(1, Math.round(sh * scale));
      const canvas = document.createElement('canvas');
      canvas.width = cw;
      canvas.height = ch;
      const ctx = canvas.getContext('2d');
      if (!ctx) throw new Error('Compressione immagine non disponibile');
      ctx.drawImage(src, 0, 0, cw, ch);
      if (src.close) { try { src.close(); } catch (e) {} }
      const toBlob = type => new Promise(res => canvas.toBlob(res, type, quality));
      return toBlob('image/webp').then(webp => {
        if (webp && /webp/i.test(webp.type || '')) return webp;
        return toBlob('image/jpeg');
      });
    }).then(blob => {
      if (!blob) throw new Error('Compressione immagine non riuscita');
      resolve(blob);
    }).catch(reject);
  });
}

function isHexColor(v) {
  return typeof v === 'string' && /^#[0-9a-f]{3,8}$/i.test(v.trim());
}

function decodeSafe(s) {
  try { return decodeURIComponent(s); } catch (e) { return String(s || ''); }
}

function sanitizeEffects(raw) {
  const fx = raw && typeof raw === 'object' ? raw : {};
  const legacyEffect = NAV_EFFECTS.indexOf(fx.effect) >= 0 ? fx.effect : 'slide';
  const effectIn = NAV_EFFECTS.indexOf(fx.effectIn) >= 0 ? fx.effectIn : legacyEffect;
  const effectOut = NAV_EFFECTS.indexOf(fx.effectOut) >= 0 ? fx.effectOut : legacyEffect;
  const out = {
    transitionEnabled: toBool(fx.transitionEnabled, true),
    effect: effectIn,
    effectIn: effectIn,
    effectOut: effectOut,
    duration: 300,
    gestureEnabled: toBool(fx.gestureEnabled, true),
    gestureHorizontal: toBool(fx.gestureHorizontal, true),
    gestureVertical: toBool(fx.gestureVertical, false),
    gestureMouse: toBool(fx.gestureMouse, false),
    gestureThreshold: 80,
    overrideReducedMotion: toBool(fx.overrideReducedMotion, false)
  };
  const fxDur = Number(fx.duration);
  if (fx.duration !== undefined && fx.duration !== null && fx.duration !== '' && isFinite(fxDur)) {
    out.duration = Math.round(clamp(fxDur, 150, 3000));
  }
  const fxTh = Number(fx.gestureThreshold);
  if (fx.gestureThreshold !== undefined && fx.gestureThreshold !== null && fx.gestureThreshold !== '' && isFinite(fxTh)) {
    out.gestureThreshold = Math.round(clamp(fxTh, 70, 500));
  }
  return out;
}

function defaultSharedState() {
  return {
    schemaVersion: SCHEMA_VERSION,
    appliedSnapshotId: '',
    appliedSnapshotVersion: 0,
    appliedSnapshotSavedAt: '',
    dismissedSnapshotUpdate: '',
    sidebar: {
      enabled: true,
      format: 'minimal',
      autoFormat: true,
      position: 'left',
      phonePosition: 'auto',
      align: 'center',
      theme: 'glass',
      size: 64,
      gap: 12,
      opacity: 100,
      borderWidth: 1,
      borderColor: '',
      emboss: true,
      radius: 0,
      activeShape: 'rounded',
      activeRadius: 20,
      activeBorderWidth: 1,
      clockScale: 100,
      weatherScale: 100,
      agendaScale: 100,
      showClock: true,
      showMiniClock: true,
      miniClockPosition: 'above',
      showWeather: true,
      showSun: true,
      showAgenda: true,
      infoPosition: 'top',
      agendaPosition: 'bottom',
      navView: 'both',
      navTextFont: 'inherit',
      navTextSize: 0,
      navTextGap: 6,
      navTextWeight: 500,
      navTextUpper: false,
      navPrefix: '/dashboard-agent',
      weatherEntity: '',
      sunEntity: '',
      items: SIDEBAR_DEFS.map(def => ({
        id: def.id,
        label: def.label,
        icon: def.id,
        enabled: true,
        path: '/dashboard-agent/' + def.id
      }))
    },
    agenda: { calendars: [] },
    theme: {
      radius: 22,
      borderEnabled: true,
      borderOpacity: 70,
      glass: 100,
      accent: '#38bdf8'
    },
    kiosk: { enabled: false, mode: 'all' },
    effects: {
      transitionEnabled: true,
      effect: 'slide',
      effectIn: 'slide',
      effectOut: 'slide',
      duration: 300,
      gestureEnabled: true,
      gestureHorizontal: true,
      gestureVertical: false,
      gestureMouse: false,
      gestureThreshold: 80,
      overrideReducedMotion: false
    },
    backgrounds: { page: [], card: [] }
  };
}

function defaultPageState(key, config) {
  config = config || {};
  return {
    schemaVersion: SCHEMA_VERSION,
    storageKey: key,
    sidebarHidden: false,
    canvas: {
      snap: 'grid',
      gridSize: GRID_SIZE,
      gridCells: 10,
      gridShape: 'rect',
      gridOpacity: 100,
      showGrid: true,
      background: validBgUrl(config.background),
      backgroundPreset: '',
      backgroundTransparency: 80
    },
    wireframe: {
      wireframeId: '',
      showWireframeGuide: false,
      slots: null,
      schemaLocked: false,
      snapToSchema: true,
      savedSchemas: {},
      customSchemas: []
    },
    instances: []
  };
}

function sanitizeBgList(raw) {
  const out = [];
  if (!Array.isArray(raw)) return out;
  const seen = {};
  raw.forEach(item => {
    if (!item || typeof item !== 'object') return;
    const url = validBgUrl(item.url);
    if (!url) return;
    let id = typeof item.id === 'string' ? item.id.trim() : '';
    if (!/^[a-zA-Z0-9_-]{3,64}$/.test(id) || seen[id]) id = uid('bg');
    if (seen[id]) return;
    seen[id] = 1;
    let label = typeof item.label === 'string' ? item.label.trim().slice(0, 60) : '';
    if (!label) {
      const parts = url.split('/').filter(Boolean);
      label = parts.length ? decodeSafe(parts[parts.length - 1]).slice(0, 60) : 'Sfondo';
    }
    out.push({ id: id, label: label, url: url });
  });
  return out.slice(0, 50);
}

function sanitizeShared(raw) {
  const d = defaultSharedState();
  if (!raw || typeof raw !== 'object') return d;
  const out = clone(d);
  const s = raw.sidebar && typeof raw.sidebar === 'object' ? raw.sidebar : {};

  let prefix = typeof s.navPrefix === 'string' ? s.navPrefix.trim() : d.sidebar.navPrefix;
  if (!/^\/[A-Za-z0-9_\-/]*$/.test(prefix)) prefix = d.sidebar.navPrefix;
  prefix = prefix.replace(/\/+$/, '') || '/dashboard-agent';

  out.sidebar.enabled = toBool(s.enabled, true);
  out.sidebar.format = s.format === 'large' ? 'large' : 'minimal';
  out.sidebar.autoFormat = toBool(s.autoFormat, true);
  out.sidebar.position = ['left', 'right', 'top', 'bottom'].indexOf(s.position) >= 0 ? s.position : 'left';
  out.sidebar.phonePosition = ['auto', 'top', 'bottom'].indexOf(s.phonePosition) >= 0 ? s.phonePosition : 'auto';
  out.sidebar.align = ['top', 'center', 'bottom'].indexOf(s.align) >= 0 ? s.align : 'center';
  out.sidebar.theme = SIDEBAR_THEMES.some(t => t.id === s.theme) ? s.theme : 'glass';
  out.sidebar.size = s.size === undefined || s.size === null || s.size === '' ? 64 : clamp(s.size, 36, 96);
  out.sidebar.gap = s.gap === undefined || s.gap === null || s.gap === '' ? 12 : clamp(s.gap, 0, 40);
  out.sidebar.opacity = s.opacity === undefined || s.opacity === null || s.opacity === '' || !isFinite(Number(s.opacity)) ? 100 : clamp(Number(s.opacity), 0, 100);
  out.sidebar.borderWidth = s.borderWidth === undefined || s.borderWidth === null || s.borderWidth === '' || !isFinite(Number(s.borderWidth)) ? 1 : Math.round(clamp(Number(s.borderWidth), 0, 8));
  out.sidebar.borderColor = isHexColor(s.borderColor) ? s.borderColor.trim() : '';
  out.sidebar.emboss = toBool(s.emboss, true);
  out.sidebar.radius = s.radius === undefined || s.radius === null || s.radius === '' || !isFinite(Number(s.radius)) ? 0 : Math.round(clamp(Number(s.radius), 0, 40));
  out.sidebar.activeShape = ['rounded', 'circle', 'square'].indexOf(s.activeShape) >= 0 ? s.activeShape : 'rounded';
  out.sidebar.activeRadius = s.activeRadius === undefined || s.activeRadius === null || s.activeRadius === '' || !isFinite(Number(s.activeRadius)) ? 20 : Math.round(clamp(Number(s.activeRadius), 0, 40));
  out.sidebar.activeBorderWidth = s.activeBorderWidth === undefined || s.activeBorderWidth === null || s.activeBorderWidth === '' || !isFinite(Number(s.activeBorderWidth)) ? 1 : Math.round(clamp(Number(s.activeBorderWidth), 0, 6));
  out.sidebar.clockScale = s.clockScale === undefined || s.clockScale === null || s.clockScale === '' || !isFinite(Number(s.clockScale)) ? 100 : Math.round(clamp(Number(s.clockScale), 60, 150));
  out.sidebar.weatherScale = s.weatherScale === undefined || s.weatherScale === null || s.weatherScale === '' || !isFinite(Number(s.weatherScale)) ? 100 : Math.round(clamp(Number(s.weatherScale), 60, 150));
  out.sidebar.agendaScale = s.agendaScale === undefined || s.agendaScale === null || s.agendaScale === '' || !isFinite(Number(s.agendaScale)) ? 100 : Math.round(clamp(Number(s.agendaScale), 60, 150));
  out.sidebar.showClock = toBool(s.showClock, true);
  out.sidebar.showMiniClock = toBool(s.showMiniClock, true);
  out.sidebar.miniClockPosition = s.miniClockPosition === 'below' ? 'below' : 'above';
  out.sidebar.showWeather = toBool(s.showWeather, true);
  out.sidebar.showSun = toBool(s.showSun, true);
  out.sidebar.showAgenda = toBool(s.showAgenda, true);
  out.sidebar.infoPosition = s.infoPosition === 'bottom' ? 'bottom' : 'top';
  out.sidebar.agendaPosition = s.agendaPosition === 'top' ? 'top' : 'bottom';
  out.sidebar.navView = ['both', 'icons', 'text'].indexOf(s.navView) >= 0 ? s.navView : 'both';
  const navWeight = Math.round(Number(s.navTextWeight));
  out.sidebar.navTextWeight = [300, 400, 500, 600, 700, 800, 900].indexOf(navWeight) >= 0 ? navWeight : 500;
  out.sidebar.navTextUpper = toBool(s.navTextUpper, false);
  const SB_FONTS = ['inherit', 'Inter', 'Roboto', 'Montserrat', 'Poppins', 'Open Sans', 'Lato', 'Oswald', 'Playfair Display', 'Georgia', 'Courier New', 'techmono', 'digital7', 'orbitron', 'rajdhani', 'audiowide', 'exo2', 'sharetechmono', 'oxanium', 'michroma'];
  out.sidebar.navTextFont = SB_FONTS.indexOf(s.navTextFont) >= 0 ? s.navTextFont : 'inherit';
  const nts = Number(s.navTextSize);
  out.sidebar.navTextSize = (s.navTextSize === undefined || s.navTextSize === null || s.navTextSize === '' || !isFinite(nts) || nts <= 0) ? 0 : Math.round(clamp(nts, 9, 28));
  const ntg = Number(s.navTextGap);
  out.sidebar.navTextGap = (s.navTextGap === undefined || s.navTextGap === null || s.navTextGap === '' || !isFinite(ntg)) ? 6 : Math.round(clamp(ntg, 0, 32));
  out.sidebar.navPrefix = prefix;
  out.sidebar.weatherEntity = typeof s.weatherEntity === 'string' ? s.weatherEntity.trim() : '';
  out.sidebar.sunEntity = typeof s.sunEntity === 'string' ? s.sunEntity.trim() : '';

  const rawItems = Array.isArray(s.items) ? s.items : [];
  const seen = {};
  const items = [];
  rawItems.forEach(it => {
    if (!it || typeof it !== 'object') return;
    const id = typeof it.id === 'string' ? it.id : '';
    const def = SIDEBAR_DEFS.find(x => x.id === id);
    if (!def || seen[id]) return;
    seen[id] = 1;
    const label = typeof it.label === 'string' && it.label.trim() ? it.label.trim().slice(0, 50) : def.label;
    const _locSeg = (typeof window !== 'undefined' && window.location && window.location.pathname || '').split('/').filter(Boolean)[0];
    const dynPrefix = (_locSeg && /^[a-z0-9][a-z0-9_-]*$/i.test(_locSeg)) ? ('/' + _locSeg) : prefix;
    const rawCustomPath = typeof it.customPath === 'string' ? it.customPath.trim().slice(0, 200) : '';
    const customPath = /^\/[^\s"'<>]*$/.test(rawCustomPath) ? rawCustomPath : '';
    const badgeMode = ['none', 'domain', 'entity'].indexOf(it.badgeMode) >= 0 ? it.badgeMode : 'none';
    const badgeDomain = typeof it.badgeDomain === 'string' ? it.badgeDomain.trim().slice(0, 40) : '';
    const badgeEntity = typeof it.badgeEntity === 'string' ? it.badgeEntity.trim().slice(0, 120) : '';
    const color = isHexColor(it.color) ? it.color.trim() : '';
    items.push({
      id: id,
      label: label,
      icon: validIconVal(it.icon) || id,
      enabled: toBool(it.enabled, true),
      path: customPath || (dynPrefix + '/' + id),
      customPath: customPath,
      badgeMode: badgeMode,
      badgeDomain: badgeDomain,
      badgeEntity: badgeEntity,
      color: color,
      adminOnly: toBool(it.adminOnly, false),
      divider: toBool(it.divider, false)
    });
  });
  SIDEBAR_DEFS.forEach(def => {
    if (seen[def.id]) return;
    items.push({ id: def.id, label: def.label, icon: def.id, enabled: true, path: prefix + '/' + def.id });
  });
  out.sidebar.items = items;

  const ag = raw.agenda && typeof raw.agenda === 'object' ? raw.agenda : {};
  const seenCal = {};
  out.agenda.calendars = (Array.isArray(ag.calendars) ? ag.calendars : [])
    .filter(x => typeof x === 'string' && x.trim())
    .map(x => x.trim())
    .filter(x => (seenCal[x] ? false : (seenCal[x] = 1)));

  const t = raw.theme && typeof raw.theme === 'object' ? raw.theme : {};
  out.theme.radius = t.radius === undefined || t.radius === null || t.radius === '' ? 22 : clamp(t.radius, 1, 40);
  out.theme.borderEnabled = toBool(t.borderEnabled, true);
  out.theme.borderOpacity = t.borderOpacity === undefined || t.borderOpacity === null || t.borderOpacity === '' ? 70 : clamp(t.borderOpacity, 0, 100);
  out.theme.glass = t.glass === undefined || t.glass === null || t.glass === '' ? 100 : clamp(t.glass, 40, 100);
  out.theme.accent = isHexColor(t.accent) ? t.accent.trim() : '#38bdf8';

  const k = raw.kiosk && typeof raw.kiosk === 'object' ? raw.kiosk : {};
  out.kiosk.enabled = toBool(k.enabled, false);
  out.kiosk.mode = k.mode === 'non_admin' ? 'non_admin' : 'all';

  out.effects = sanitizeEffects(raw.effects);

  const bg = raw.backgrounds && typeof raw.backgrounds === 'object' ? raw.backgrounds : {};
  out.backgrounds.page = sanitizeBgList(bg.page);
  out.backgrounds.card = sanitizeBgList(bg.card);

  if (raw.onboardingCompleted === true) out.onboardingCompleted = true;
  out.appliedSnapshotId = typeof raw.appliedSnapshotId === 'string'
    ? raw.appliedSnapshotId.trim().slice(0, 120) : '';
  const appliedVer = Number(raw.appliedSnapshotVersion);
  out.appliedSnapshotVersion = isFinite(appliedVer) && appliedVer >= 1
    ? Math.min(1000000, Math.floor(appliedVer)) : 0;
  const appliedAtRaw = typeof raw.appliedSnapshotSavedAt === 'string' ? raw.appliedSnapshotSavedAt.trim() : '';
  const appliedAtMs = Date.parse(appliedAtRaw);
  out.appliedSnapshotSavedAt = isFinite(appliedAtMs) ? new Date(appliedAtMs).toISOString() : '';
  const dismissed = typeof raw.dismissedSnapshotUpdate === 'string' ? raw.dismissedSnapshotUpdate.trim().slice(0, 160) : '';
  out.dismissedSnapshotUpdate = /^[a-zA-Z0-9_-]{3,80}:\d+$/.test(dismissed) ? dismissed : '';

  return out;
}

function sanitizeSharedForSnapshot(raw) {
  const s = sanitizeShared(raw);
  delete s.onboardingCompleted;
  delete s.appliedSnapshotId;
  delete s.appliedSnapshotVersion;
  delete s.appliedSnapshotSavedAt;
  delete s.dismissedSnapshotUpdate;
  return s;
}

function snapshotVersionOf(raw) {
  if (!raw || typeof raw !== 'object') return 1;
  const n = Number(raw.snapshotVersion);
  return isFinite(n) && n >= 1 ? Math.min(1000000, Math.floor(n)) : 1;
}

function normalizeSnapshotKey(k) {
  if (typeof k !== 'string') return '';
  const s = k.trim();
  if (!s || s.length > 80) return '';
  if (s === SHARED_DOC || s.indexOf(':') >= 0) return '';
  if (/[\u0000-\u001f]/.test(s)) return '';
  return s;
}

function genSnapshotId() {
  return 'snap_' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2, 8);
}

function normalizeSnapshot(raw) {
  if (!raw || typeof raw !== 'object') return null;
  const id = typeof raw.id === 'string' ? raw.id.trim() : '';
  if (!/^[a-zA-Z0-9_-]{3,80}$/.test(id)) return null;
  let name = typeof raw.name === 'string' ? raw.name.trim().slice(0, 80) : '';
  if (!name) name = 'Snapshot';
  const savedAtRaw = typeof raw.savedAt === 'string' ? raw.savedAt.trim() : '';
  const savedAtMs = Date.parse(savedAtRaw);
  const savedAt = isFinite(savedAtMs) ? new Date(savedAtMs).toISOString() : '';
  const savedBy = typeof raw.savedBy === 'string' ? raw.savedBy.trim().slice(0, 80) : '';
  const pages = {};
  const rawPages = raw.pages && typeof raw.pages === 'object' && !Array.isArray(raw.pages) ? raw.pages : {};
  let count = 0;
  Object.keys(rawPages).forEach(k => {
    if (count >= 100) return;
    const key = normalizeSnapshotKey(k);
    if (!key) return;
    pages[key] = sanitizePage(rawPages[k], key, {});
    count++;
  });
  return {
    schemaVersion: SCHEMA_VERSION,
    id: id,
    name: name,
    snapshotVersion: snapshotVersionOf(raw),
    savedAt: savedAt,
    savedBy: savedBy,
    shared: sanitizeSharedForSnapshot(raw.shared),
    pages: pages
  };
}

function sanitizeQuickButtons(raw) {
  const out = [];
  if (!Array.isArray(raw)) return out;
  raw.forEach(item => {
    if (!item || typeof item !== 'object') return;
    const label = typeof item.label === 'string' ? item.label.trim().slice(0, 32) : '';
    const entity = typeof item.entity === 'string' ? item.entity.trim().slice(0, 120) : '';
    const service = typeof item.service === 'string' ? item.service.trim().slice(0, 120) : '';
    if (!label && !entity && !service) return;
    const icon = validIconVal(item.icon) || 'bolt';
    let data = {};
    if (item.data && typeof item.data === 'object' && !Array.isArray(item.data)) {
      const rawData = clone(item.data);
      let size = 0;
      try { size = JSON.stringify(rawData).length; } catch (e) { size = 0; }
      if (size > 0 && size <= 1000) data = rawData;
    }
    const btnSize = typeof item.size === 'string' && ['sm', 'md', 'lg', 'xl'].indexOf(item.size) >= 0 ? item.size : 'sm';
    const qx = item.x !== null && item.x !== undefined && item.x !== '' && isFinite(Number(item.x)) ? Math.round(clamp(Number(item.x), 0, 100) * 10) / 10 : null;
    const qy = item.y !== null && item.y !== undefined && item.y !== '' && isFinite(Number(item.y)) ? Math.round(clamp(Number(item.y), 0, 100) * 10) / 10 : null;
    const cam = item.cam !== null && item.cam !== undefined && item.cam !== '' && isFinite(Number(item.cam))
      ? String(Math.round(clamp(Number(item.cam), 0, 15))) : '';
    const display = typeof item.display === 'string' && ['both', 'icon', 'text', 'icon-transparent'].indexOf(item.display) >= 0
      ? item.display : '';
    out.push({ label: label || entity || service, icon: icon, entity: entity, service: service, data: data, size: btnSize, x: qx, y: qy, cam: cam, display: display });
  });
  return out.slice(0, 16);
}

function sanitizeLightGroups(raw) {
  const out = [];
  if (!Array.isArray(raw)) return out;
  raw.forEach(item => {
    if (!item || typeof item !== 'object') return;
    const title = typeof item.title === 'string' ? item.title.trim().slice(0, 60) : '';
    const entity = typeof item.entity === 'string' ? item.entity.trim().slice(0, 120) : '';
    if (!title && !entity) return;
    out.push({ title: title, entity: entity });
  });
  return out.slice(0, 24);
}

function normalizeInstanceId(v) {
  if (typeof v !== 'string') return '';
  let s = v.trim();
  if (!s) return '';
  if (!/^[a-zA-Z0-9_-]{1,64}$/.test(s)) {
    s = s.replace(/[^a-zA-Z0-9_-]+/g, '_').replace(/^_+|_+$/g, '').slice(0, 64);
  }
  return s;
}

function sanitizePage(raw, key, config) {
  const d = defaultPageState(key, config);
  if (!raw || typeof raw !== 'object') return d;
  const out = d;
  out.sidebarHidden = toBool(raw.sidebarHidden, false);
  const c = raw.canvas && typeof raw.canvas === 'object' ? raw.canvas : {};
  out.canvas.snap = c.snap === 'free' ? 'free' : 'grid';
  let gridCells = Number(c.gridCells);
  if (GRID_FORMATS.indexOf(gridCells) < 0) {
    const legacySize = Number(c.gridSize);
    gridCells = legacySize > 0 && legacySize < 1 ? Math.round(1 / legacySize) : 10;
  }
  if (GRID_FORMATS.indexOf(gridCells) < 0) gridCells = 10;
  out.canvas.gridCells = gridCells;
  out.canvas.gridSize = 1 / gridCells;
  out.canvas.gridShape = c.gridShape === 'square' ? 'square' : 'rect';
  out.canvas.gridOpacity = c.gridOpacity === undefined || c.gridOpacity === null || c.gridOpacity === '' || !isFinite(Number(c.gridOpacity))
    ? 100 : Math.round(clamp(Number(c.gridOpacity), 0, 100));
  out.canvas.showGrid = toBool(c.showGrid, true);
  out.canvas.background = validBgUrl(c.background);
  out.canvas.backgroundPreset = typeof c.backgroundPreset === 'string' ? c.backgroundPreset.trim() : '';
  out.canvas.backgroundTransparency = c.backgroundTransparency === undefined || c.backgroundTransparency === null || c.backgroundTransparency === '' || !isFinite(Number(c.backgroundTransparency))
    ? 80 : Math.round(clamp(Number(c.backgroundTransparency), 0, 100));
  const wfRaw = raw.wireframe && typeof raw.wireframe === 'object' ? raw.wireframe : {};
  let wfId = typeof wfRaw.wireframeId === 'string' ? wfRaw.wireframeId : '';
  const rawSaved = wfRaw.savedSchemas && typeof wfRaw.savedSchemas === 'object' && !Array.isArray(wfRaw.savedSchemas) ? wfRaw.savedSchemas : {};
  out.wireframe.customSchemas = sanitizeWireframeCustomSchemas(wfRaw.customSchemas);
  const customIds = out.wireframe.customSchemas.map(s => s.id);
  const legacyId = 'custom_legacy_zero';
  const legacyActive = wfId === 'custom_free';
  const legacySaved = sanitizeWireframeSlots(rawSaved.custom_free);
  const legacyCurrent = legacyActive ? sanitizeWireframeSlots(wfRaw.slots) : null;
  const legacySlots = Array.isArray(legacyCurrent) && legacyCurrent.length ? legacyCurrent : legacySaved;
  const savedInput = Object.assign({}, rawSaved);
  if (Array.isArray(legacySlots) && legacySlots.length) {
    if (customIds.indexOf(legacyId) < 0) {
      out.wireframe.customSchemas.push({ id: legacyId, label: 'Schema da zero', cat: 'personalizzati', slots: clone(legacySlots), origin: 'blank' });
      customIds.push(legacyId);
    }
    if (!Array.isArray(savedInput[legacyId])) savedInput[legacyId] = clone(legacySlots);
    if (legacyActive) wfId = legacyId;
  }
  delete savedInput.custom_free;
  out.wireframe.wireframeId = WIREFRAME_SCHEMAS.some(s => s.id === wfId) || customIds.indexOf(wfId) >= 0 ? wfId : '';
  out.wireframe.showWireframeGuide = toBool(wfRaw.showWireframeGuide, false);
  out.wireframe.slots = out.wireframe.wireframeId ? sanitizeWireframeSlots(wfRaw.slots) : null;
  out.wireframe.schemaLocked = toBool(wfRaw.schemaLocked, false);
  out.wireframe.snapToSchema = toBool(wfRaw.snapToSchema, true);
  out.wireframe.savedSchemas = sanitizeWireframeSavedSchemas(savedInput, customIds);
  if (out.wireframe.wireframeId && !Array.isArray(out.wireframe.slots) && Array.isArray(out.wireframe.savedSchemas[out.wireframe.wireframeId])) {
    out.wireframe.slots = clone(out.wireframe.savedSchemas[out.wireframe.wireframeId]);
  }
  if (out.wireframe.wireframeId && Array.isArray(out.wireframe.slots) && !Array.isArray(out.wireframe.savedSchemas[out.wireframe.wireframeId])) {
    out.wireframe.savedSchemas[out.wireframe.wireframeId] = clone(out.wireframe.slots);
  }
  if (Array.isArray(raw.instances)) {
    const seenIds = new Set();
    out.instances = raw.instances
      .filter(x => x && typeof x === 'object' && typeof x.id === 'string' && x.id.trim())
      .map(x => {
        const o = clone(x);
        const baseId = normalizeInstanceId(o.id);
        if (!baseId) return null;
        let id = baseId;
        let n = 2;
        while (seenIds.has(id)) {
          const suffix = '_' + n++;
          id = baseId.slice(0, Math.max(1, 64 - suffix.length)) + suffix;
        }
        seenIds.add(id);
        o.id = id;
        let c = o.config && typeof o.config === 'object' ? o.config : {};
        c.graph = ['auto', 'gauge', 'sparkline', 'value'].indexOf(c.graph) >= 0 ? c.graph : 'auto';
        c.min = c.min !== '' && c.min !== null && c.min !== undefined && isFinite(Number(c.min)) ? Number(c.min) : '';
        c.max = c.max !== '' && c.max !== null && c.max !== undefined && isFinite(Number(c.max)) ? Number(c.max) : '';
        c.entity = typeof c.entity === 'string' ? c.entity.trim() : '';
        c.entities = Array.isArray(c.entities)
          ? c.entities.filter(e => typeof e === 'string' && e.trim()).map(e => e.trim()).filter((e, i, a) => a.indexOf(e) === i).slice(0, 16)
          : [];
        c.cameraCount = c.cameraCount === undefined || c.cameraCount === null || c.cameraCount === '' || !isFinite(Number(c.cameraCount))
          ? Math.max(1, Math.min(16, c.entities.length || 1)) : Math.round(clamp(Number(c.cameraCount), 1, 16));
        c.cameraGrid = ['auto', 'horizontal', 'vertical', '1x1', '2x2', '3x3', '4x4'].indexOf(c.cameraGrid) >= 0 ? c.cameraGrid : 'auto';
        c.cameraView = ['live', 'mjpeg', 'snapshot'].indexOf(c.cameraView) >= 0 ? c.cameraView : 'live';
        c.cameraGap = c.cameraGap === undefined || c.cameraGap === null || c.cameraGap === '' || !isFinite(Number(c.cameraGap))
          ? 0 : Math.round(clamp(Number(c.cameraGap), 0, 32));
        c.clean = toBool(c.clean, false);
        c.density = DENSITY_VALUES.indexOf(c.density) >= 0 ? c.density : 'auto';
        c.opacity = c.opacity === undefined || c.opacity === null || c.opacity === '' || !isFinite(Number(c.opacity)) ? 100 : Math.round(clamp(Number(c.opacity), 0, 100));
        c.blur = c.blur === undefined || c.blur === null || c.blur === '' || !isFinite(Number(c.blur)) ? 18 : Math.round(clamp(Number(c.blur), 0, 40));
        c.radius = c.radius === undefined || c.radius === null || c.radius === '' || !isFinite(Number(c.radius)) ? '' : Math.round(clamp(Number(c.radius), 0, 40));
        c.textColor = isHexColor(c.textColor) ? c.textColor.trim() : '';
        c.textSecondary = isHexColor(c.textSecondary) ? c.textSecondary.trim() : '';
        c.accent = isHexColor(c.accent) ? c.accent.trim() : '';
        c.borderWidth = (c.borderWidth === undefined || c.borderWidth === null || c.borderWidth === '' || !isFinite(Number(c.borderWidth)))
          ? '' : Math.round(clamp(Number(c.borderWidth), 0, 8));
        c.borderColor = isHexColor(c.borderColor) ? c.borderColor.trim() : '';
        c.glowStrength = (c.glowStrength === undefined || c.glowStrength === null || c.glowStrength === '' || !isFinite(Number(c.glowStrength)))
          ? '' : Math.round(clamp(Number(c.glowStrength), 0, 100));
        c.glowColor = isHexColor(c.glowColor) ? c.glowColor.trim() : '';
        c.bgColor = isHexColor(c.bgColor) ? c.bgColor.trim() : '';
        c.customIcon = validIconVal(c.customIcon);
        c.hideHeader = toBool(c.hideHeader, false);
        c.hideExtra = toBool(c.hideExtra, false);
        c.transparent = toBool(c.transparent, false);
        c.popupEnabled = toBool(c.popupEnabled, true);
        c.iconSize = c.iconSize === undefined || c.iconSize === null || c.iconSize === '' || !isFinite(Number(c.iconSize))
          ? 0 : (Number(c.iconSize) <= 0 ? 0 : Math.round(clamp(Number(c.iconSize), 10, 64)));
        if (o.type === 'plugs') {
          if (c.plugGroups === undefined && c.lightGroups !== undefined) c.plugGroups = c.lightGroups;
          if (c.plugsChips === undefined && c.lightsChips !== undefined) c.plugsChips = c.lightsChips;
          if (c.plugsAlign === undefined && c.lightsAlign !== undefined) c.plugsAlign = c.lightsAlign;
          if (c.plugsLayout === undefined && c.lightsLayout !== undefined) c.plugsLayout = c.lightsLayout;
          if (c.plugsTextSize === undefined && c.lightsTextSize !== undefined) c.plugsTextSize = c.lightsTextSize;
          delete c.lightGroups; delete c.lightsChips; delete c.lightsAlign; delete c.lightsLayout; delete c.lightsTextSize;
          c.plugGroups = sanitizeLightGroups(c.plugGroups);
          c.plugsChips = toBool(c.plugsChips, false);
          c.plugsAlign = ['auto', 'left', 'center', 'right'].indexOf(c.plugsAlign) >= 0 ? c.plugsAlign : 'auto';
          c.plugsLayout = ['horizontal', 'icon-top', 'icon-bottom'].indexOf(c.plugsLayout) >= 0 ? c.plugsLayout : 'horizontal';
          const plugTxtSz = c.plugsTextSize === undefined || c.plugsTextSize === null || c.plugsTextSize === '' || !isFinite(Number(c.plugsTextSize))
            ? 100 : Math.round(clamp(Number(c.plugsTextSize), 60, 200));
          c.plugsTextSize = plugTxtSz;
        } else if (o.type === 'lights') {
          c.lightGroups = sanitizeLightGroups(c.lightGroups);
          c.lightsChips = toBool(c.lightsChips, false);
          c.lightsAlign = ['auto', 'left', 'center', 'right'].indexOf(c.lightsAlign) >= 0 ? c.lightsAlign : 'auto';
          c.lightsLayout = ['horizontal', 'icon-top', 'icon-bottom'].indexOf(c.lightsLayout) >= 0 ? c.lightsLayout : 'horizontal';
          const lightTxtSz = c.lightsTextSize === undefined || c.lightsTextSize === null || c.lightsTextSize === '' || !isFinite(Number(c.lightsTextSize))
            ? 100 : Math.round(clamp(Number(c.lightsTextSize), 60, 200));
          c.lightsTextSize = lightTxtSz;
        }
        c.quickLayout = c.quickLayout === 'free' ? 'free' : 'group';
        c.quickCorner = QUICK_CORNERS.indexOf(c.quickCorner) >= 0 ? c.quickCorner : 'bottom-center';
        c.quickGap = c.quickGap === undefined || c.quickGap === null || c.quickGap === '' || !isFinite(Number(c.quickGap))
          ? 5 : Math.round(clamp(Number(c.quickGap), 0, 24));
        const rawCamCorners = c.quickCamCorners && typeof c.quickCamCorners === 'object' && !Array.isArray(c.quickCamCorners) ? c.quickCamCorners : {};
        const cleanCamCorners = {};
        Object.keys(rawCamCorners).forEach(k => {
          if (/^(?:[0-9]|1[0-5])$/.test(k) && QUICK_CORNERS.indexOf(rawCamCorners[k]) >= 0) {
            cleanCamCorners[k] = rawCamCorners[k];
          }
        });
        c.quickCamCorners = cleanCamCorners;
        c.quickDisplay = ['both', 'icon', 'text'].indexOf(c.quickDisplay) >= 0 ? c.quickDisplay : 'both';
        c.quickTransparent = toBool(c.quickTransparent, false);
        c.quickBorderWidth = c.quickBorderWidth === undefined || c.quickBorderWidth === null || c.quickBorderWidth === '' || !isFinite(Number(c.quickBorderWidth))
          ? 1 : Math.round(clamp(Number(c.quickBorderWidth), 0, 6));
        c.quickBorderRadius = c.quickBorderRadius === undefined || c.quickBorderRadius === null || c.quickBorderRadius === '' || !isFinite(Number(c.quickBorderRadius))
          ? 32 : Math.round(clamp(Number(c.quickBorderRadius), 0, 32));
        c.quickBorderColor = isHexColor(c.quickBorderColor) ? c.quickBorderColor.trim() : '';
        c.quickBtnScale = c.quickBtnScale === undefined || c.quickBtnScale === null || c.quickBtnScale === '' || !isFinite(Number(c.quickBtnScale))
          ? 100 : Math.round(clamp(Number(c.quickBtnScale), 60, 220));
        c.quickIconSize = c.quickIconSize === undefined || c.quickIconSize === null || c.quickIconSize === '' || !isFinite(Number(c.quickIconSize))
          ? 0 : (Number(c.quickIconSize) <= 0 ? 0 : Math.round(clamp(Number(c.quickIconSize), 12, 64)));
        c.quickButtons = o.type === 'ov-sun' ? [] : sanitizeQuickButtons(c.quickButtons);
        c.background = validBgUrl(c.background);
        c.backgroundPreset = typeof c.backgroundPreset === 'string' ? c.backgroundPreset.trim() : '';
        const widgetDef = NEXUS_DASHBOARD_WIDGETS.get(o.type);
        if (widgetDef && typeof widgetDef.sanitizeConfig === 'function') {
          const nextCfg = widgetDef.sanitizeConfig(c);
          if (nextCfg && typeof nextCfg === 'object') c = nextCfg;
        }
        o.config = c;
        if (!o.layout || typeof o.layout !== 'object') o.layout = { x: 4, y: 4, w: 26, h: 24, z: 0, locked: false };
        o.layout.z = isFinite(Number(o.layout.z)) ? clamp(Number(o.layout.z), -999, 999) : 0;
        o.layout.locked = toBool(o.layout.locked, false);
        o.layout.freeFromSchema = toBool(o.layout.freeFromSchema, false);
        return o;
      }).filter(Boolean);
  }
  return out;
}

function makeEnvelope(state, revision, ts) {
  return {
    schemaVersion: SCHEMA_VERSION,
    revision: revision,
    updatedAt: new Date(ts).toISOString(),
    updatedAtMs: ts,
    state: state
  };
}

function envelopeTs(env) {
  if (!env || typeof env !== 'object') return 0;
  const n = Number(env.updatedAtMs);
  if (isFinite(n) && n > 0) return n;
  const p = Date.parse(env.updatedAt || '');
  if (isFinite(p) && p > 0) return p;
  const t = Number(env.ts);
  return isFinite(t) && t > 0 ? t : 0;
}

function readLocalJson(key) {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return null;
    const o = JSON.parse(raw);
    return o && typeof o === 'object' ? o : null;
  } catch (e) { return null; }
}

function writeLocalJson(key, val) {
  try { localStorage.setItem(key, JSON.stringify(val)); return true; } catch (e) { return false; }
}

const CLONE_GENERIC_STYLE_KEYS = [
  'opacity', 'blur', 'radius', 'borderWidth', 'borderColor', 'glowStrength', 'glowColor',
  'textColor', 'textSecondary', 'accent', 'transparent', 'density', 'clean',
  'hideHeader', 'hideExtra', 'bgColor', 'background', 'backgroundPreset',
  'quickLayout', 'quickCorner', 'quickGap', 'quickCamCorners', 'quickDisplay',
  'quickTransparent', 'quickBorderWidth', 'quickBorderRadius', 'quickBorderColor',
  'quickBtnScale', 'quickIconSize'
];
const CLONE_TYPE_STYLE_KEYS = {
  lights: ['lightsChips', 'lightsAlign', 'lightsLayout'],
  plugs: ['plugsChips', 'plugsAlign', 'plugsLayout'],
  camera: ['cameraGrid', 'cameraView', 'cameraGap'],
  energy: ['graph', 'min', 'max'],
  plug: ['graph', 'min', 'max'],
  sensor: ['graph', 'min', 'max'],
  window: ['graph', 'min', 'max'],
  'ov-weather': ['weatherAlign', 'weatherLayout', 'weatherTextMode'],
  'lgt-weather': ['weatherAlign', 'weatherLayout', 'weatherTextMode'],
  'ov-sun': ['sunAlign', 'sunLayout', 'sunTextMode'],
  'ov-chip-humidity': ['chipLayout', 'chipAlign', 'humidityShowNumber'],
  'ov-chip-air': ['chipLayout', 'chipAlign', 'airShowNumber']
};
const CLONE_TYPE_TEXT_KEYS = {
  lights: ['lightsTextSize'],
  plugs: ['plugsTextSize'],
  'ov-clock': ['locale', 'showDate'],
  'ov-greeting': ['morning', 'afternoon', 'evening', 'night'],
  'lgt-scenes': ['title'],
  'ov-weather': ['weatherTextSize'],
  'lgt-weather': ['weatherTextSize'],
  'ov-sun': ['sunTextSize'],
  'ov-hero-text': ['heroAlign', 'heroSize', 'heroWeight', 'heroCase', 'heroTracking'],
  'ov-comfort-text': ['subAlign', 'subSize', 'subWeight', 'subCase', 'subTracking', 'tempSeparator', 'tempUnit', 'tempDecimals', 'coldLabel', 'comfortLabel', 'hotLabel'],
  'ov-chip-humidity': ['chipTextSize', 'humidityHighLabel', 'humidityMidLabel', 'humidityLowLabel'],
  'ov-chip-air': ['chipTextSize', 'airExcellentLabel', 'airGoodLabel', 'airModerateLabel', 'airPoorLabel']
};
const CLONE_TYPE_ICON_KEYS = {
  'ov-weather': ['weatherIconSize'],
  'lgt-weather': ['weatherIconSize'],
  'ov-sun': ['sunIconSize'],
  'ov-chip-humidity': ['chipIconSize'],
  'ov-chip-air': ['chipIconSize']
};
const CLONE_TYPE_GROUPS = {
  summary: ['lights', 'plugs'],
  weather: ['ov-weather', 'lgt-weather'],
  text: ['ov-hero-text', 'ov-comfort-text'],
  chip: ['ov-chip-humidity', 'ov-chip-air']
};
const CLONE_TYPE_GROUP_OF = {};
Object.keys(CLONE_TYPE_GROUPS).forEach(group => {
  CLONE_TYPE_GROUPS[group].forEach(typeId => { CLONE_TYPE_GROUP_OF[typeId] = group; });
});
const CLONE_TYPE_ALIASES = {
  lights: { plugs: { lightsChips: 'plugsChips', lightsAlign: 'plugsAlign', lightsLayout: 'plugsLayout', lightsTextSize: 'plugsTextSize' } },
  plugs: { lights: { plugsChips: 'lightsChips', plugsAlign: 'lightsAlign', plugsLayout: 'lightsLayout', plugsTextSize: 'lightsTextSize' } },
  'ov-hero-text': { 'ov-comfort-text': { heroAlign: 'subAlign', heroSize: 'subSize', heroWeight: 'subWeight', heroCase: 'subCase', heroTracking: 'subTracking' } },
  'ov-comfort-text': { 'ov-hero-text': { subAlign: 'heroAlign', subSize: 'heroSize', subWeight: 'heroWeight', subCase: 'heroCase', subTracking: 'heroTracking' } }
};
const CLONE_OPTS_DEFAULT = { size: true, style: true, icon: true, text: true };
const CLONE_OPTS_KEY = LOCAL_PREFIX + 'clone_opts_v2';
const NAV_EFFECTS = ['none', 'fade', 'slide', 'slide-fade', 'zoom', 'fade-zoom', 'slide-zoom', 'rotate-fade', 'push-back'];
const NAV_TRANSITION_KEY = LOCAL_PREFIX + 'nav_transition';
const NAV_TRANSITION_MAX_AGE = 5000;
const GLOBAL_EFFECTS_KEY = LOCAL_PREFIX + 'global_effects_v1';
const PAGE_DOC_CACHE = {};
let AD_PREFETCH_PAGES_AT = 0;
let adNavOverlay = null;
let adNavOverlayTimer = null;
let adNavOverlayCleanup = null;
const AD_INSTANCES = new Set();

export class NexusDashboard extends HTMLElement {
  constructor() {
    super();
    this.attachShadow({ mode: 'open' });
    this._id = uid('tab');
    this._uid = uid('ad');
    this._hist = {};
    this._camTick = 0;
    this._camAt = 0;
    this._camHelperRequested = false;
    this._config = {};
    this._hass = null;
    this._storageReady = false;
    this._activeKey = '';
    this._pageKeyEpoch = 0;
    this._built = false;
    this._state = null;
    this._shared = null;
    this._pageRev = 0;
    this._pageTs = 0;
    this._sharedRev = 0;
    this._sharedTs = 0;
    this._hasLocalPage = false;
    this._hasLocalShared = false;
    this._pulling = { page: false, shared: false };
    this._pushTimers = { page: null, shared: null };
    this._pushing = { page: false, shared: false };
    this._liveRaf = 0;
    this._liveTimer = null;
    this._liveAt = 0;
    this._liveForce = false;
    this._livePass = false;
    this._pullTimer = null;
    this._wCache = new Map();
    this._sbBadgeNodes = new Map();
    this._lastSbBadgeTs = 0;
    this._sbBadgeTimer = null;
    this._syncPulled = false;
    this._syncError = false;
    this._docSubs = { page: null, shared: null };
    this._docSubKeys = { page: '', shared: '' };
    this._docHydrated = { page: false, shared: false };
    this._pendingPush = { page: false, shared: false };
    this._agendaEvents = [];
    this._agendaAt = 0;
    this._agendaLoading = false;
    this._ar = null;
    this._modalKind = null;
    this._securityInstId = '';
    this._sunInstId = '';
    this._sunEntityId = '';
    this._sunDayKey = '';
    this._sunPlot = null;
    this._sunSyncAt = 0;
    this._sunTab = 'sun';
    this._settingsTab = 'theme';
    this._layoutTab = '';
    this._widgetTab = 'data';
    this._wireframeCat = 'all';
    this._wireframeUndoStack = [];
    this._wireframeEditing = false;
    this._bgObjUrls = {};
    this._bgLoads = {};
    this._layoutEditing = false;
    this._bc = null;
    this._timer = null;
    this._ro = null;
    this._onResize = null;
    this._respTimer = null;
    this._respW = 0;
    this._respH = 0;
    this._resp = null;
    this._effFormat = '';
    this._effPos = '';
    this._sidebarEditing = false;
    this._sidebarDraft = null;
    this._sidebarDragKey = null;
    this._sidebarDragHandle = null;
    this._sidebarDragPointerId = 0;
    this._sidebarDropBeforeKey = null;
    this._sidebarMarker = null;
    this._sidebarDragMove = ev => this._onSidebarDragMove(ev);
    this._sidebarDragUp = ev => this._onSidebarDragUp(ev);
    this._quickTimers = new Set();
    this._navTimers = new Set();
    this._activeDragCleanup = null;
    this._swipe = null;
    this._swipeMove = ev => this._onSwipeMove(ev);
    this._swipeUp = ev => this._onSwipeUp(ev);
    this._swipeCancel = ev => this._onSwipeCancel(ev);
    this._swipeTouchEnd = ev => { if (!this._swipe) return; this._onSwipeUp(ev); };
    this._swipeTouchCancel = () => { if (!this._swipe) return; this._onSwipeCancel(); };
    this._swipeSuppressClickUntil = 0;
    this._swipePreviewEl = null;
    this._swipePreviewPath = '';
    this._swipePreviewDir = 1;
    this._swipePreviewW = 0;
    this._swipePreviewInTransition = false;
    this._swipePreloadTimer = null;
    this._transitionBusy = false;
    this._navExitTimer = null;
    this._navAnimTimer = null;
    this._liveDeferTimer = null;
    this._readyPending = false;
    this._navConsumePending = false;
    this._lastEnterToken = 0;
    this._navSoftUntil = 0;
    this._pageHadLocal = false;
    this._prefetchPagesAt = 0;
    this._prefetchPagesPromise = null;
    this._navReadyWait = false;
    this._navReadyTimer = null;
    this._pageSig = '';
    this._sidebarSig = '';
    this._snapshots = [];
    this._snapshotsLoaded = false;
    this._snapshotsLoading = null;
    this._snapshotsError = false;
    this._snapshotsReq = 0;
    this._snapshotsTried = false;
    this._snapTimer = null;
    this._snapshotQueue = Promise.resolve();
    this._onboardingShown = false;
    this._onboardingResolved = false;
    this._kioskRoots = [];
    this._globalKiosk = null;
    this._globalKioskSub = null;
    this._globalKioskConn = null;
    this._globalKioskLoading = null;
    this._globalKioskFetched = false;
    this._globalDefaultUsers = [];
    this._globalDefaultAll = false;
    this._globalDashboardPath = '/nexus-dashboard';
    this._globalEffects = null;
    this._haUsers = null;
    this._haUsersLoading = null;
    this._haUsersError = false;
  }

  static get version() {
    return APP_VERSION;
  }

  setConfig(config) {
    const prevKey = this._activeKey || (this._storageReady ? this._cardKey() : '');
    this._config = config || {};
    const nextKey = this._cardKey();
    const keyChanged = !!(this._storageReady && prevKey && prevKey !== nextKey);
    if (keyChanged) this._resetPageForKey();
    this._activeKey = nextKey;
    if (!this._storageReady) this._initStorage();
    else if (keyChanged) this._initStorage(true);
    if (this._hass && this._syncEnabled()) this._ensureDocSubscriptions();
    if (this._built) {
      if (keyChanged) this._transitionBusy = false;
      const pendingNav = (keyChanged && !this._isNavPreview) ? this._consumeNavTransition(this._cardKey(), window.location.pathname) : null;
      this._applyShared();
      this._renderPage();
      this._updateSidebarLive();
      if (keyChanged) {
        this._pendingNav = pendingNav;
        this._scheduleReadyNotify();
      }
    }
    if (keyChanged && this._hass && this._syncEnabled()) this._pullDoc('page');
    this._scheduleSnapshotsLoad(150);
  }

  _resetPageForKey() {
    if (this._pushTimers.page) { clearTimeout(this._pushTimers.page); this._pushTimers.page = null; }
    this._unsubscribeDoc('page');
    this._docHydrated.page = false;
    this._pendingPush.page = false;
    this._pageKeyEpoch += 1;
    this._pulling.page = false;
    this._pushing.page = false;
    this._state = null;
    this._pageRev = 0;
    this._pageTs = 0;
    this._hasLocalPage = false;
    this._hist = {};
    this._wCache = new Map();
    this._syncPulled = false;
    this._layoutEditing = false;
    this._wireframeEditing = false;
    this._camAt = 0;
    if (this._navReadyTimer) { clearTimeout(this._navReadyTimer); this._navReadyTimer = null; }
    this._navReadyWait = false;
    this._pageSig = '';
  }

  set hass(hass) {
    try {
      if (!hass) return;
      const prevAdmin = this._isAdmin();
      this._hass = hass;
      if (typeof this._refreshSidebarBadges === "function") this._refreshSidebarBadges();
      const nowAdmin = this._isAdmin();
      if (!this._isNavPreview) this._ensureGlobalKiosk();
      if (!this._storageReady) this._initStorage();
      if (!this._isNavPreview && this._syncEnabled()) this._ensureDocSubscriptions();
      if (!this._built) {
        this._renderSkeleton();
        if (!this._isNavPreview) {
          this._scheduleSnapshotsLoad(150);
          if (!this._syncPulled) {
            this._syncPulled = true;
            this._schedulePullAll(80);
          }
        }
        return;
      }
      if (prevAdmin !== nowAdmin) {
        if (!nowAdmin) {
          if (this._layoutEditing) this._layoutEditing = false;
          if (this._sidebarEditing) this._sidebarEditing = false;
        }
        this._renderSidebar();
        this._applyLayoutMode();
        this._applyKioskMode();
      }
      if (!this._isNavPreview) {
        if (!this._syncPulled) {
          this._syncPulled = true;
          this._schedulePullAll(80);
        }
        this._scheduleLiveUpdate();
        this._scheduleSnapshotsLoad(150);
      }
    } catch (e) {}
  }

  _schedulePullAll(delay) {
    if (this._pullTimer) clearTimeout(this._pullTimer);
    this._pullTimer = setTimeout(() => {
      this._pullTimer = null;
      this._pullAll();
    }, delay == null ? 80 : delay);
  }

  _navAnimBusy() {
    try {
      if (this._transitionBusy || this._swipePreviewInTransition) return true;
      if (this._navSoftUntil && Date.now() < this._navSoftUntil) return true;
      const page = this._q('page');
      if (page && (page.classList.contains('ad-nav-anim') || page.classList.contains('ad-swipe-drag'))) return true;
    } catch (e) {}
    return false;
  }

  _scheduleLiveUpdate() {
    if (!this._built) return;
    if (this._navAnimBusy()) {
      if (!this._liveDeferTimer) {
        this._liveDeferTimer = setTimeout(() => {
          this._liveDeferTimer = null;
          if (this.isConnected) this._scheduleLiveUpdate();
        }, 220);
      }
      return;
    }
    if (this._liveRaf || this._liveTimer) return;
    const run = () => {
      this._liveRaf = 0;
      this._liveTimer = null;
      if (!this._built) return;
      if (this._navAnimBusy()) {
        this._scheduleLiveUpdate();
        return;
      }
      const wait = 120 - (Date.now() - this._liveAt);
      if (wait > 0) {
        this._liveTimer = setTimeout(() => {
          this._liveTimer = null;
          this._runLiveUpdate();
        }, wait);
        return;
      }
      this._runLiveUpdate();
    };
    if (typeof requestAnimationFrame === 'function') {
      this._liveRaf = requestAnimationFrame(run);
    } else {
      this._liveTimer = setTimeout(run, 0);
    }
  }

  _runLiveUpdate() {
    if (!this._built || !this._hass) return;
    this._liveAt = Date.now();
    this._liveForce = false;
    this._livePass = true;
    try {
      if (typeof this._refreshSidebarBadges === "function") this._refreshSidebarBadges();
      this._updateSidebarLive();
    } finally {
      this._livePass = false;
    }
    this._applyKioskMode();
    this._updateWidgets();
    this._syncLightsModal();
    if (this._modalKind === 'security') this._syncSecurityModal();
    if (this._modalKind === 'sun' && Date.now() - (this._sunSyncAt || 0) >= 5000) this._syncSunModal();
  }

  connectedCallback() {
    this.dataset.appVersion = APP_VERSION;
    if (this._isNavPreview) return;
    AD_INSTANCES.add(this);
    kioskConnectedCount += 1;
    if (kioskCleanupTimer) { clearTimeout(kioskCleanupTimer); kioskCleanupTimer = null; }
    this._camAt = 0;
    this._timer = setInterval(() => {
      this._updateSidebarLive();
      this._applyKioskMode();
      if (this._built) this._updateWidgets();
      if (this._modalKind === 'security') this._syncSecurityModal();
      if (this._modalKind === 'sun') this._syncSunModal();
    }, 10000);
    if (this._built && this._hass && !this._navAnimBusy() && !this._pendingNav && !this._readyPending) this._refreshCameras(true);
    this._ensureResizeObserver();
    this._onResize = () => this._measureAndApply();
    try { window.addEventListener('resize', this._onResize); } catch (e) {}
    try {
      if (typeof window !== 'undefined' && window.visualViewport &&
          typeof window.visualViewport.addEventListener === 'function') {
        this._onVpResize = () => this._measureAndApply();
        window.visualViewport.addEventListener('resize', this._onVpResize);
        window.visualViewport.addEventListener('scroll', this._onVpResize);
      }
    } catch (e) {}
    this._onVis = () => {
      if (document.visibilityState === 'visible') {
        this._pullAll();
        this._updateSidebarLive();
        this._globalKioskFetched = false;
        this._ensureGlobalKiosk();
      }
    };
    this._onStorage = ev => {
      if (!ev || !ev.key) return;
      if (ev.key === this._docLocalKey('shared')) this._adoptLocalDoc('shared');
      else if (ev.key === this._docLocalKey('page')) this._adoptLocalDoc('page');
      else if (ev.key === this._localPrefKey('layout_preset') || ev.key === this._localPrefKey('density')) this._applyResponsive(true);
    };
    this._onDoc = ev => this._onBroadcast(ev && ev.detail);
    this._onLoc = () => {
      if (!this._isKioskActive()) return;
      this._applyKioskMode();
      [120, 400].forEach(delay => setTimeout(() => { if (this.isConnected) this._applyKioskMode(); }, delay));
    };
    this._onKey = ev => {
      if (!ev || ev.key !== 'Escape') return;
      ev.preventDefault();
      if (this._clonePick) { this._cancelClonePick(); return; }
      if (this._q('clonePopover')) { this._closeClonePopover(); return; }
      if (this._modalKind) { this._closeModal(); return; }
      const menu = this._q('canvasMenu');
      if (menu && !menu.hidden) { this._closeCanvasMenu(); return; }
      const sop = this._q('sidebarOptsPopup');
      if (sop && !sop.hidden) { this._closeSidebarOptions(); return; }
      if (this._sidebarEditing) this._setSidebarEditing(false);
    };
    try { document.addEventListener('visibilitychange', this._onVis); } catch (e) {}
    try { document.addEventListener('keydown', this._onKey); } catch (e) {}
    try { window.addEventListener('storage', this._onStorage); } catch (e) {}
    try { window.addEventListener('nexus-dashboard-doc', this._onDoc); } catch (e) {}
    try { window.addEventListener('location-changed', this._onLoc); } catch (e) {}
    try {
      if (typeof BroadcastChannel !== 'undefined') {
        this._bc = new BroadcastChannel(BC_NAME);
        this._bc.onmessage = ev => this._onBroadcast(ev && ev.data);
      }
    } catch (e) { this._bc = null; }
    if (this._hass) {
      this._syncPulled = true;
      if (this._syncEnabled()) this._ensureDocSubscriptions();
      this._schedulePullAll(50);
      this._ensureGlobalKiosk();
    }
    if (this._built) this._updateSidebarLive();
    this._applyKioskMode();
    this._scheduleSnapshotsLoad(150);
    this._measureAndApply();
    if (!this._isNavPreview && this._navConsumePending) {
      this._navConsumePending = false;
      const deferredPending = this._consumeNavTransition(this._cardKey(), window.location.pathname);
      if (deferredPending) this._pendingNav = deferredPending;
    }
    if (this._readyPending) {
      this._readyPending = false;
      this._scheduleReadyNotify();
    }
  }

  disconnectedCallback() {
    AD_INSTANCES.delete(this);
    if (this._swipePreviewEl && !this._swipePreviewInTransition) {
      try { if (this._swipePreviewEl.parentNode) this._swipePreviewEl.parentNode.removeChild(this._swipePreviewEl); } catch (e) {}
      this._swipePreviewEl = null;
    }
    this._cleanupListeners();
    if (!this._isNavPreview) kioskConnectedCount = Math.max(0, kioskConnectedCount - 1);
    if (kioskConnectedCount === 0) {
      if (kioskCleanupTimer) clearTimeout(kioskCleanupTimer);
      kioskCleanupTimer = setTimeout(() => {
        kioskCleanupTimer = null;
        if (kioskConnectedCount === 0) this._removeKioskStyles();
      }, 400);
    }
  }

  _cleanupListeners() {
    if (this._navExitTimer) { clearTimeout(this._navExitTimer); this._navExitTimer = null; }
    if (this._navAnimTimer) { clearTimeout(this._navAnimTimer); this._navAnimTimer = null; }
    if (this._liveDeferTimer) { clearTimeout(this._liveDeferTimer); this._liveDeferTimer = null; }
    this._readyPending = false;
    this._navConsumePending = false;
    this._navSoftUntil = 0;
    if (this._navReadyTimer) { clearTimeout(this._navReadyTimer); this._navReadyTimer = null; }
    if (this._swipePreloadTimer) { clearTimeout(this._swipePreloadTimer); this._swipePreloadTimer = null; }
    this._navReadyWait = false;
    this._setSwipeDragPerf(false);
    const navPageEl = this.shadowRoot ? this.shadowRoot.querySelector('#page') : null;
    if (navPageEl) this._clearNavAnim(navPageEl);
    if (this._swipeDragTimer) { clearTimeout(this._swipeDragTimer); this._swipeDragTimer = null; }
    try { this.style.removeProperty('background'); } catch (e) {}
    this._transitionBusy = false;
    this._detachSwipe();
    if (this._timer) { clearInterval(this._timer); this._timer = null; }
    if (this._respTimer) { clearTimeout(this._respTimer); this._respTimer = null; }
    if (this._liveTimer) { clearTimeout(this._liveTimer); this._liveTimer = null; }
    if (this._liveRaf && typeof cancelAnimationFrame === 'function') {
      try { cancelAnimationFrame(this._liveRaf); } catch (e) {}
    }
    this._liveRaf = 0;
    if (this._pullTimer) { clearTimeout(this._pullTimer); this._pullTimer = null; }
    if (this._snapTimer) { clearTimeout(this._snapTimer); this._snapTimer = null; }
    if (this._sbBadgeTimer) { clearTimeout(this._sbBadgeTimer); this._sbBadgeTimer = null; }
    if (this._pushTimers && typeof this._pushTimers === 'object') {
      Object.keys(this._pushTimers).forEach(k => {
        try { clearTimeout(this._pushTimers[k]); } catch (e) {}
        this._pushTimers[k] = null;
      });
    }
    if (typeof this._phoneTouchCleanup === 'function') {
      try { this._phoneTouchCleanup(); } catch (e) {}
    }
    this._phoneTouchCleanup = null;
    if (this._quickTimers && this._quickTimers.size) {
      this._quickTimers.forEach(t => { try { clearTimeout(t); } catch (e) {} });
      this._quickTimers.clear();
    }
    if (this._navTimers && this._navTimers.size) {
      this._navTimers.forEach(t => { try { clearTimeout(t); } catch (e) {} });
      this._navTimers.clear();
    }
    this._cancelActiveDrag();
    this._clearCloneToast();
    this._closeClonePopover();
    this._cancelClonePick();
    this._hoverScrollClear();
    if (this._ro) {
      try { this._ro.disconnect(); } catch (e) {}
      this._ro = null;
    }
    if (this._onResize) {
      try { window.removeEventListener('resize', this._onResize); } catch (e) {}
      this._onResize = null;
    }
    if (this._onVpResize) {
      try {
        if (window.visualViewport && typeof window.visualViewport.removeEventListener === 'function') {
          window.visualViewport.removeEventListener('resize', this._onVpResize);
          window.visualViewport.removeEventListener('scroll', this._onVpResize);
        }
      } catch (e) {}
      this._onVpResize = null;
    }
    if (this._onVis) {
      try { document.removeEventListener('visibilitychange', this._onVis); } catch (e) {}
      this._onVis = null;
    }
    if (this._onStorage) {
      try { window.removeEventListener('storage', this._onStorage); } catch (e) {}
      this._onStorage = null;
    }
    if (this._onDoc) {
      try { window.removeEventListener('nexus-dashboard-doc', this._onDoc); } catch (e) {}
      this._onDoc = null;
    }
    if (this._onLoc) {
      try { window.removeEventListener('location-changed', this._onLoc); } catch (e) {}
      this._onLoc = null;
    }
    if (this._sidebarDragMove) {
      try { window.removeEventListener('pointermove', this._sidebarDragMove); } catch (e) {}
    }
    if (this._sidebarDragUp) {
      try { window.removeEventListener('pointerup', this._sidebarDragUp); } catch (e) {}
      try { window.removeEventListener('pointercancel', this._sidebarDragUp); } catch (e) {}
    }
    this._sidebarDragKey = null;
    this._sidebarDragHandle = null;
    this._sidebarDragPointerId = 0;
    this._sidebarDropBeforeKey = null;
    if (this._sidebarMarker && this._sidebarMarker.parentNode) this._sidebarMarker.parentNode.removeChild(this._sidebarMarker);
    if (this.shadowRoot) {
      try { this.shadowRoot.querySelectorAll('.sb-is-dragging').forEach(n => n.classList.remove('sb-is-dragging')); } catch (e) {}
    }
    if (this._onKey) {
      try { document.removeEventListener('keydown', this._onKey); } catch (e) {}
      this._onKey = null;
    }
    if (this._bc) {
      try { this._bc.close(); } catch (e) {}
      this._bc = null;
    }
    this._unsubscribeDoc('shared');
    this._unsubscribeDoc('page');
    this._unsubGlobalKiosk();
    this._docHydrated = { page: false, shared: false };
  }

  _cardKey() {
    const cfg = this._config || {};
    for (let i = 0; i < 3; i++) {
      const raw = cfg[['storage_key', 'page', 'id'][i]];
      if (typeof raw === 'string' && raw.trim()) return raw.trim();
    }
    try {
      const segs = (window.location.pathname || '').split('/').filter(Boolean);
      if (segs.length >= 2) {
        const k = segs[segs.length - 1].toLowerCase().replace(/[^a-z0-9_-]/g, '');
        if (k) return k;
      }
    } catch (e) {}
    return 'home';
  }

  _syncEnabled() {
    return !(this._config && this._config.sync_server === false);
  }

  _docLocalKey(scope) {
    return LOCAL_PREFIX + (scope === 'shared' ? SHARED_DOC : this._cardKey());
  }

  _docWsKey(scope) {
    return WS_PREFIX + (scope === 'shared' ? SHARED_DOC : this._cardKey());
  }

  _initStorage(pageOnly) {
    if (this._storageReady && !pageOnly) return;
    const cfg = this._config || {};
    this._activeKey = this._cardKey();

    if (!pageOnly || !this._shared) {
      const sharedEnv = this._readEnvelope('shared');
      let shared = sharedEnv ? sanitizeShared(sharedEnv.state) : defaultSharedState();
      if (!sharedEnv) {
        if (cfg.sidebar_format === 'minimal' || cfg.sidebar_format === 'large') shared.sidebar.format = cfg.sidebar_format;
        if (typeof cfg.nav_prefix === 'string' && /^\/[A-Za-z0-9_\-/]*$/.test(cfg.nav_prefix.trim())) {
          const p = cfg.nav_prefix.trim().replace(/\/+$/, '') || '/dashboard-agent';
          shared.sidebar.navPrefix = p;
          shared.sidebar.items.forEach(it => { it.path = p + '/' + it.id; });
        }
        if (Array.isArray(cfg.default_calendars)) shared.agenda.calendars = cfg.default_calendars.slice();
        if (typeof cfg.weather_entity === 'string') shared.sidebar.weatherEntity = cfg.weather_entity.trim();
        shared = sanitizeShared(shared);
      }
      this._shared = shared;
      this._sharedRev = sharedEnv ? Number(sharedEnv.revision) || 0 : 0;
      this._sharedTs = sharedEnv ? envelopeTs(sharedEnv) : 0;
      this._hasLocalShared = !!sharedEnv;
    }

    let pageEnv = this._readEnvelope('page');
    if (!pageEnv) {
      const cached = PAGE_DOC_CACHE[this._cardKey()];
      if (cached && cached.state && typeof cached.state === 'object') {
        pageEnv = cached;
        try { writeLocalJson(this._docLocalKey('page'), pageEnv); } catch (e) {}
      }
    }
    this._state = pageEnv ? sanitizePage(pageEnv.state, this._cardKey(), cfg) : defaultPageState(this._cardKey(), cfg);
    this._pageRev = pageEnv ? Number(pageEnv.revision) || 0 : 0;
    this._pageTs = pageEnv ? envelopeTs(pageEnv) : 0;
    this._hasLocalPage = !!pageEnv;
    this._pageHadLocal = !!pageEnv;

    this._storageReady = true;
    try { this._prefetchAllPageDocs(false); } catch (e) {}
  }

  _readEnvelope(scope) {
    const o = readLocalJson(this._docLocalKey(scope));
    if (!o || typeof o !== 'object' || !o.state || typeof o.state !== 'object') return null;
    return o;
  }

  _writeEnvelope(scope, state, revision, ts) {
    const env = makeEnvelope(state, revision, ts);
    writeLocalJson(this._docLocalKey(scope), env);
    if (scope === 'page') {
      try { PAGE_DOC_CACHE[this._cardKey()] = env; } catch (e) {}
    }
    return env;
  }

  _currentEnvelope(scope) {
    const has = scope === 'shared' ? this._hasLocalShared : this._hasLocalPage;
    if (!has) return null;
    const state = scope === 'shared' ? this._shared : this._state;
    const rev = scope === 'shared' ? this._sharedRev : this._pageRev;
    const ts = scope === 'shared' ? this._sharedTs : this._pageTs;
    return makeEnvelope(state, rev, ts);
  }

  _commitDoc(scope, mutator, opts) {
    opts = opts || {};
    if (!this._isAdmin() && !opts.allowUser) return null;
    const src = scope === 'shared' ? this._shared : this._state;
    const next = clone(src);
    try { mutator(next); } catch (e) { return null; }
    const clean = scope === 'shared'
      ? sanitizeShared(next)
      : sanitizePage(next, this._cardKey(), this._config);
    const prevTs = scope === 'shared' ? this._sharedTs : this._pageTs;
    const prevRev = scope === 'shared' ? this._sharedRev : this._pageRev;
    const ts = Math.max(Date.now(), prevTs + 1);
    const rev = prevRev + 1;
    this._writeEnvelope(scope, clean, rev, ts);
    if (scope === 'shared') {
      this._shared = clean;
      this._sharedRev = rev;
      this._sharedTs = ts;
      this._hasLocalShared = true;
      this._applyShared(opts);
    } else {
      this._state = clean;
      this._pageRev = rev;
      this._pageTs = ts;
      this._hasLocalPage = true;
      this._renderPage();
    }
    this._postBroadcast(scope, ts);
    this._schedulePush(scope, AUTO_SYNC_DELAY);
    return clean;
  }

  _replaceDoc(scope, rawState) {
    if (!this._isAdmin()) return;
    const clean = scope === 'shared'
      ? sanitizeShared(rawState)
      : sanitizePage(rawState, this._cardKey(), this._config);
    const prevTs = scope === 'shared' ? this._sharedTs : this._pageTs;
    const prevRev = scope === 'shared' ? this._sharedRev : this._pageRev;
    const ts = Math.max(Date.now(), prevTs + 1);
    const rev = prevRev + 1;
    this._writeEnvelope(scope, clean, rev, ts);
    if (scope === 'shared') {
      this._shared = clean;
      this._sharedRev = rev;
      this._sharedTs = ts;
      this._hasLocalShared = true;
      this._applyShared();
    } else {
      this._state = clean;
      this._pageRev = rev;
      this._pageTs = ts;
      this._hasLocalPage = true;
      this._renderPage();
    }
    this._postBroadcast(scope, ts);
    this._schedulePush(scope, 150);
  }

  _adoptLocalDoc(scope) {
    const env = this._readEnvelope(scope);
    if (!env) return;
    const ts = envelopeTs(env);
    const curTs = scope === 'shared' ? this._sharedTs : this._pageTs;
    const rev = Number(env.revision) || 0;
    const curRev = Number(scope === 'shared' ? this._sharedRev : this._pageRev) || 0;
    if (rev < curRev || (rev === curRev && !(ts > curTs))) return;
    if (scope === 'shared') {
      this._shared = sanitizeShared(env.state);
      this._sharedTs = ts;
      this._sharedRev = rev;
      this._hasLocalShared = true;
      this._applyShared();
    } else {
      this._state = sanitizePage(env.state, this._cardKey(), this._config);
      this._pageTs = ts;
      this._pageRev = rev;
      this._hasLocalPage = true;
      this._renderPage();
    }
  }

  _postBroadcast(scope, ts, pageKey) {
    const msg = {
      type: 'doc',
      scope: scope,
      key: scope === 'page' ? (pageKey || this._cardKey()) : SHARED_DOC,
      ts: ts,
      src: this._id
    };
    if (this._bc) {
      try { this._bc.postMessage(msg); } catch (e) {}
    }
    try { window.dispatchEvent(new CustomEvent('nexus-dashboard-doc', { detail: msg })); } catch (e) {}
  }

  _onBroadcast(msg) {
    if (!msg || msg.type !== 'doc' || msg.src === this._id) return;
    if (msg.scope === 'shared') this._adoptLocalDoc('shared');
    else if (msg.scope === 'page' && msg.key === this._cardKey()) this._adoptLocalDoc('page');
  }

  _ensureDocSubscriptions() {
    if (!this._syncEnabled() || !this._hass || !this._hass.connection) return;
    if (typeof this._hass.connection.subscribeMessage !== 'function') return;
    this._subscribeDoc('shared');
    this._subscribeDoc('page');
  }

  _subscribeDoc(scope) {
    const conn = this._hass && this._hass.connection;
    if (!conn || typeof conn.subscribeMessage !== 'function') return;
    const wsKey = this._docWsKey(scope);
    if (this._docSubKeys[scope] === wsKey && this._docSubs[scope]) return;
    this._unsubscribeDoc(scope);
    this._docSubKeys[scope] = wsKey;
    const epoch = this._pageKeyEpoch;
    const stale = () => scope === 'page' && epoch !== this._pageKeyEpoch;
    let p;
    try {
      p = conn.subscribeMessage(ev => {
        if (stale() || this._docSubKeys[scope] !== wsKey) return;
        this._handleRemoteDoc(scope, ev);
      }, { type: 'frontend/subscribe_user_data', key: wsKey });
    } catch (e) {
      this._docSubKeys[scope] = '';
      this._syncError = true;
      this._updateSyncHint();
      return;
    }
    this._docSubs[scope] = p;
    Promise.resolve(p).then(unsub => {
      if (this._docSubKeys[scope] !== wsKey || stale()) {
        if (typeof unsub === 'function') { try { unsub(); } catch (e) {} }
        return;
      }
      this._docSubs[scope] = typeof unsub === 'function' ? unsub : p;
    }).catch(() => {
      if (this._docSubKeys[scope] !== wsKey || stale()) return;
      this._docSubs[scope] = null;
      this._docSubKeys[scope] = '';
      this._syncError = true;
      this._updateSyncHint();
    });
  }

  _unsubscribeDoc(scope) {
    const sub = this._docSubs[scope];
    this._docSubs[scope] = null;
    this._docSubKeys[scope] = '';
    if (!sub) return;
    if (typeof sub === 'function') {
      try { sub(); } catch (e) {}
      return;
    }
    if (typeof sub.then === 'function') {
      sub.then(unsub => {
        if (typeof unsub === 'function') { try { unsub(); } catch (e) {} }
      }).catch(() => {});
    }
  }

  _subDocValue(ev) {
    if (!ev || typeof ev !== 'object') return null;
    const candidates = [
      ev.value,
      ev.data && ev.data.value,
      ev.data,
      ev.event && ev.event.value,
      ev.event,
      ev
    ];
    for (let i = 0; i < candidates.length; i++) {
      const v = candidates[i];
      if (v && typeof v === 'object' && v.state && typeof v.state === 'object') return v;
    }
    return null;
  }

  _docHasContent(scope, state) {
    if (!state || typeof state !== 'object') return false;
    if (scope === 'page') {
      const c = state.canvas && typeof state.canvas === 'object' ? state.canvas : {};
      return !!(Array.isArray(state.instances) && state.instances.length) ||
        !!(c.background || c.backgroundPreset);
    }
    const sb = state.sidebar && typeof state.sidebar === 'object' ? state.sidebar : null;
    if (sb) {
      if (Array.isArray(sb.items) && sb.items.length) return true;
      if (typeof sb.navPrefix === 'string' && sb.navPrefix.trim()) return true;
      if (Object.keys(sb).length) return true;
    }
    const ag = state.agenda && typeof state.agenda === 'object' ? state.agenda : null;
    if (ag && Array.isArray(ag.calendars) && ag.calendars.length) return true;
    return !!(state.theme || state.backgrounds);
  }

  _hasLocalDoc(scope) {
    return scope === 'shared' ? this._hasLocalShared : this._hasLocalPage;
  }

  _preferRemoteDoc(scope, v) {
    if (!v || typeof v !== 'object' || !v.state || typeof v.state !== 'object') return false;
    const hasLocal = this._hasLocalDoc(scope);
    if (!hasLocal) return true;
    const remoteHas = this._docHasContent(scope, v.state);
    const localState = scope === 'shared' ? this._shared : this._state;
    const localHas = this._docHasContent(scope, localState);
    if (remoteHas && !localHas) return true;
    const localRev = Number(scope === 'shared' ? this._sharedRev : this._pageRev) || 0;
    const remoteRev = Number(v.revision) || 0;
    if (remoteRev !== localRev) return remoteRev > localRev;
    const localTs = scope === 'shared' ? this._sharedTs : this._pageTs;
    return envelopeTs(v) > localTs;
  }

  _localNeedsPush(scope, v) {
    if (!this._hasLocalDoc(scope)) return false;
    if (!v || typeof v !== 'object' || !v.state || typeof v.state !== 'object') return true;
    if (this._preferRemoteDoc(scope, v)) return false;
    const localRev = Number(scope === 'shared' ? this._sharedRev : this._pageRev) || 0;
    const localTs = scope === 'shared' ? this._sharedTs : this._pageTs;
    return localRev !== (Number(v.revision) || 0) || localTs !== envelopeTs(v);
  }

  _applyRemoteDoc(scope, v) {
    const rts = envelopeTs(v);
    const rev = Number(v.revision) || 0;
    const st = scope === 'shared'
      ? sanitizeShared(v.state)
      : sanitizePage(v.state, this._cardKey(), this._config);
    this._writeEnvelope(scope, st, rev, rts);
    if (scope === 'shared') {
      this._shared = st;
      this._sharedRev = rev;
      this._sharedTs = rts;
      this._hasLocalShared = true;
      this._applyShared();
    } else {
      this._state = st;
      this._pageRev = rev;
      this._pageTs = rts;
      this._hasLocalPage = true;
      this._renderPage();
    }
    this._docHydrated[scope] = true;
    this._pendingPush[scope] = false;
    this._syncError = false;
    this._updateSyncHint();
    this._scheduleSnapshotsLoad(180);
    this._checkOnboarding();
  }

  _finishRemoteSync(scope) {
    this._docHydrated[scope] = true;
    this._scheduleSnapshotsLoad(180);
    if (this._pendingPush[scope]) {
      this._pendingPush[scope] = false;
      this._schedulePush(scope, 120);
    }
    this._checkOnboarding();
  }

  _handleRemoteDoc(scope, ev) {
    if (!this._syncEnabled()) return;
    const v = this._subDocValue(ev);
    if (!v) {
      this._finishRemoteSync(scope);
      return;
    }
    if (this._preferRemoteDoc(scope, v)) {
      this._applyRemoteDoc(scope, v);
      return;
    }
    this._finishRemoteSync(scope);
    if (this._localNeedsPush(scope, v)) this._schedulePush(scope, 100);
  }

  _schedulePush(scope, delay) {
    if (!this._syncEnabled() || !this._hass || !this._hass.callWS) return;
    if (!this._docHydrated[scope]) {
      this._pendingPush[scope] = true;
      return;
    }
    this._pendingPush[scope] = false;
    if (this._pushTimers[scope]) clearTimeout(this._pushTimers[scope]);
    this._pushTimers[scope] = setTimeout(() => {
      this._pushTimers[scope] = null;
      this._pushDoc(scope);
    }, delay == null ? AUTO_SYNC_DELAY : delay);
  }

  _pushDoc(scope) {
    if (!this._syncEnabled() || !this._hass || !this._hass.callWS) return;
    if (!this._docHydrated[scope]) { this._pendingPush[scope] = true; return; }
    if (this._pushing[scope]) { this._pendingPush[scope] = true; return; }
    const env = this._currentEnvelope(scope);
    if (!env) return;
    this._pendingPush[scope] = false;
    this._pushing[scope] = true;
    const wsKey = this._docWsKey(scope);
    const sentTs = env.updatedAtMs;
    const epoch = this._pageKeyEpoch;
    const stale = () => scope === 'page' && epoch !== this._pageKeyEpoch;
    try {
      this._hass.callWS({ type: 'frontend/set_user_data', key: wsKey, value: env })
        .then(() => {
          if (stale()) return;
          this._pushing[scope] = false;
          this._syncError = false;
          this._updateSyncHint();
          const curTs = scope === 'shared' ? this._sharedTs : this._pageTs;
          if (curTs > sentTs || this._pendingPush[scope]) this._schedulePush(scope, 300);
        })
        .catch(() => {
          if (stale()) return;
          this._pushing[scope] = false;
          this._syncError = true;
          this._updateSyncHint();
          this._pendingPush[scope] = true;
          this._schedulePush(scope, 3000);
        });
    } catch (e) {
      this._pushing[scope] = false;
      this._syncError = true;
      this._updateSyncHint();
      this._pendingPush[scope] = true;
      this._schedulePush(scope, 3000);
    }
  }

  _prefetchAllPageDocs(force) {
    if (this._isNavPreview) return Promise.resolve(false);
    if (!this._syncEnabled() || !this._hass || typeof this._hass.callWS !== 'function') return Promise.resolve(false);
    if (this._prefetchPagesPromise) return this._prefetchPagesPromise;
    const now = Date.now();
    if (!force && ((this._prefetchPagesAt && now - this._prefetchPagesAt < 15000) ||
        (AD_PREFETCH_PAGES_AT && now - AD_PREFETCH_PAGES_AT < 30000))) return Promise.resolve(false);
    this._prefetchPagesAt = now;
    AD_PREFETCH_PAGES_AT = now;
    const activeKey = this._cardKey();
    const keys = [];
    try {
      const items = (this._shared && this._shared.sidebar && Array.isArray(this._shared.sidebar.items)) ? this._shared.sidebar.items : [];
      items.forEach(it => { if (it && it.id) keys.push(String(it.id).trim()); });
    } catch (e) {}
    SIDEBAR_DEFS.forEach(d => { if (d && d.id) keys.push(d.id); });
    const uniq = keys.filter((k, i, a) => k && k !== SHARED_DOC && k !== activeKey && a.indexOf(k) === i);
    const fetchOne = async k => {
      try {
        const res = await this._hass.callWS({ type: 'frontend/get_user_data', key: WS_PREFIX + k });
        const raw = res && res.value !== undefined ? res.value : res;
        const env = this._unwrapDocEnv(raw);
        if (!env || !env.state || typeof env.state !== 'object') return;
        const localEnv = this._readEnvelopeRaw(LOCAL_PREFIX + k);
        const revR = Number(env.revision) || 0;
        const revL = localEnv ? (Number(localEnv.revision) || 0) : 0;
        const tsR = envelopeTs(env);
        const tsL = localEnv ? envelopeTs(localEnv) : 0;
        if (!localEnv || revR > revL || (revR === revL && tsR > tsL)) {
          writeLocalJson(LOCAL_PREFIX + k, env);
          PAGE_DOC_CACHE[k] = env;
        } else if (localEnv) {
          PAGE_DOC_CACHE[k] = localEnv;
        }
      } catch (e) {}
    };
    this._prefetchPagesPromise = Promise.all(uniq.map(k => fetchOne(k))).then(() => {
      this._prefetchPagesPromise = null;
      return true;
    }).catch(() => {
      this._prefetchPagesPromise = null;
      return false;
    });
    return this._prefetchPagesPromise;
  }

  _pullAll() {
    if (this._syncEnabled()) this._ensureDocSubscriptions();
    this._pullDoc('shared');
    this._pullDoc('page');
  }

  _pullDoc(scope) {
    if (!this._syncEnabled() || !this._hass || !this._hass.callWS) return Promise.resolve(false);
    if (this._pulling[scope]) return Promise.resolve(false);
    const wsKey = this._docWsKey(scope);
    const epoch = this._pageKeyEpoch;
    const stale = () => scope === 'page' && epoch !== this._pageKeyEpoch;
    this._pulling[scope] = true;
    let p;
    try {
      p = this._hass.callWS({ type: 'frontend/get_user_data', key: wsKey });
    } catch (e) {
      this._pulling[scope] = false;
      return Promise.resolve(false);
    }
    return Promise.resolve(p).then(res => {
      if (stale()) { this._pulling[scope] = false; return false; }
      this._pulling[scope] = false;
      const v = res && res.value && typeof res.value === 'object' && res.value.state && typeof res.value.state === 'object' ? res.value : null;
      if (v) {
        if (this._preferRemoteDoc(scope, v)) {
          this._applyRemoteDoc(scope, v);
          return true;
        }
        this._finishRemoteSync(scope);
        if (this._localNeedsPush(scope, v)) this._schedulePush(scope, 100);
        this._syncError = false;
        this._updateSyncHint();
        return false;
      }
      this._finishRemoteSync(scope);
      if (this._hasLocalDoc(scope)) this._schedulePush(scope, 100);
      this._syncError = false;
      this._updateSyncHint();
      return false;
    }).catch(() => {
      if (stale()) { this._pulling[scope] = false; return false; }
      this._pulling[scope] = false;
      this._syncError = true;
      this._updateSyncHint();
      return false;
    });
  }

  _unwrapDocEnv(v) {
    let cur = v;
    for (let i = 0; i < 4; i++) {
      if (!cur || typeof cur !== 'object') return null;
      if (cur.state && typeof cur.state === 'object') return cur;
      if (cur.value && typeof cur.value === 'object') cur = cur.value;
      else return null;
    }
    return cur && typeof cur === 'object' && cur.state && typeof cur.state === 'object' ? cur : null;
  }

  _fetchUserDataMap() {
    if (!this._hass || !this._hass.callWS) return Promise.resolve(null);
    let p;
    try {
      p = this._hass.callWS({ type: 'frontend/get_user_data' });
    } catch (e) {
      return Promise.resolve(null);
    }
    return Promise.resolve(p).then(res => {
      const out = {};
      const add = (k, v) => {
        if (typeof k !== 'string' || !k) return;
        const env = this._unwrapDocEnv(v);
        if (env) out[k] = env;
      };
      if (Array.isArray(res)) {
        res.forEach(item => {
          if (item && typeof item === 'object') add(item.key, item.value !== undefined ? item.value : item);
        });
      } else if (res && typeof res === 'object') {
        if (Array.isArray(res.values)) res.values.forEach(item => { if (item) add(item.key, item.value); });
        else if (Array.isArray(res.data)) res.data.forEach(item => { if (item) add(item.key, item.value); });
        else if (res.values && typeof res.values === 'object') {
          Object.keys(res.values).forEach(k => add(k, res.values[k]));
        } else if (res.data && typeof res.data === 'object' && !res.data.state) {
          Object.keys(res.data).forEach(k => add(k, res.data[k]));
        } else if (res.value && typeof res.value === 'object' && !res.value.state) {
          Object.keys(res.value).forEach(k => add(k, res.value[k]));
        } else {
          Object.keys(res).forEach(k => add(k, res[k]));
        }
      }
      return out;
    }).catch(() => null);
  }

  _localPagesMap() {
    const pages = {};
    try {
      for (let i = 0; i < localStorage.length; i++) {
        const k = localStorage.key(i);
        if (!k || k.indexOf(LOCAL_PREFIX) !== 0) continue;
        const key = normalizeSnapshotKey(k.slice(LOCAL_PREFIX.length));
        if (!key) continue;
        const env = this._readEnvelopeRaw(k);
        if (!env) continue;
        pages[key] = env.state;
      }
    } catch (e) {}
    const active = this._cardKey();
    if (this._state) pages[active] = this._state;
    return pages;
  }

  _readEnvelopeRaw(storageKey) {
    const o = readLocalJson(storageKey);
    if (!o || typeof o !== 'object' || !o.state || typeof o.state !== 'object') return null;
    return o;
  }

  _collectAllDocs() {
    const localPages = this._localPagesMap();
    return this._fetchUserDataMap().then(map => {
      const wsError = !map;
      const src = map || {};
      const pages = {};
      Object.keys(localPages).forEach(k => { pages[k] = localPages[k]; });
      Object.keys(src).forEach(k => {
        if (k.indexOf(WS_PREFIX) !== 0) return;
        const key = normalizeSnapshotKey(k.slice(WS_PREFIX.length));
        if (!key) return;
        const env = src[k];
        if (!env || !env.state || typeof env.state !== 'object') return;
        const localEnv = this._readEnvelopeRaw(LOCAL_PREFIX + key);
        if (localEnv && envelopeTs(localEnv) > envelopeTs(env)) return;
        pages[key] = env.state;
      });
      const active = this._cardKey();
      if (this._state) pages[active] = this._state;
      return { wsError: wsError, pages: pages };
    });
  }

  _hasWidgetsState(st) {
    return !!(st && typeof st === 'object' && Array.isArray(st.instances) && st.instances.length);
  }

  _hasAnyWidgetsEverywhere() {
    if (this._hasWidgetsState(this._state)) return Promise.resolve(true);
    const localPages = this._localPagesMap();
    for (const k in localPages) {
      if (this._hasWidgetsState(localPages[k])) return Promise.resolve(true);
    }
    return this._fetchUserDataMap().then(map => {
      if (map === null) return true;
      for (const k in map) {
        if (k.indexOf(WS_PREFIX) !== 0) continue;
        const key = normalizeSnapshotKey(k.slice(WS_PREFIX.length));
        if (!key) continue;
        const env = map[k];
        if (env && this._hasWidgetsState(env.state)) return true;
      }
      return false;
    }).catch(() => true);
  }

  _lovelaceUrlPath() {
    try {
      const segs = (window.location.pathname || '').split('/').filter(Boolean);
      if (!segs.length) return null;
      const first = segs[0];
      if (!first || first === 'lovelace') return null;
      return first;
    } catch (e) {
      return null;
    }
  }

  _findSnapshotCard(views) {
    let found = null;
    const walk = (node, depth) => {
      if (found || !node || depth > 16) return;
      if (Array.isArray(node)) {
        node.forEach(n => walk(n, depth + 1));
        return;
      }
      if (typeof node !== 'object') return;
      const tc = typeof node.type === 'string' ? node.type.trim().toLowerCase() : '';
      if (tc === 'custom:nexus-dashboard' || tc === 'nexus-dashboard') {
        found = node;
        return;
      }
      if (node.sections) walk(node.sections, depth + 1);
      if (node.cards) walk(node.cards, depth + 1);
    };
    walk(views, 0);
    return found;
  }

  _readLovelaceConfig() {
    if (!this._hass || !this._hass.callWS) return Promise.reject(new Error('WS non disponibile'));
    const params = { type: 'lovelace/config' };
    const urlPath = this._lovelaceUrlPath();
    if (urlPath) params.url_path = urlPath;
    return Promise.resolve(this._hass.callWS(params)).then(res => {
      const cfg = res && typeof res === 'object' && res.config && typeof res.config === 'object' ? res.config : res;
      if (!cfg || typeof cfg !== 'object' || !Array.isArray(cfg.views)) throw new Error('Configurazione Lovelace non valida');
      return cfg;
    });
  }

  _writeLovelaceConfig(cfg) {
    if (!this._isAdmin()) return Promise.reject(new Error('Solo gli amministratori possono modificare la configurazione Lovelace.'));
    const params = { type: 'lovelace/config/save', config: cfg };
    const urlPath = this._lovelaceUrlPath();
    if (urlPath) params.url_path = urlPath;
    return Promise.resolve(this._hass.callWS(params));
  }

  _snapshotsWriteContainer(card, snaps) {
    if (!this._isAdmin()) return;
    card.shared_snapshots = snaps;
    if (card.config && typeof card.config === 'object' && !Array.isArray(card.config)) {
      card.config.shared_snapshots = snaps;
    }
  }

  _callSnapshotsWS(type, payload) {
    if (!this._hass || !this._hass.callWS) return Promise.reject(new Error('Connessione Home Assistant non disponibile.'));
    const msg = Object.assign({ type: type }, payload || {});
    try {
      return Promise.resolve(this._hass.callWS(msg));
    } catch (e) {
      return Promise.reject(e);
    }
  }

  _readBackendSnapshots() {
    return this._callSnapshotsWS('nexus_dashboard/get_snapshots').then(res => {
      const raw = res && Array.isArray(res.snapshots) ? res.snapshots : [];
      const out = [];
      raw.forEach(item => {
        const s = normalizeSnapshot(item);
        if (s) out.push(s);
      });
      return out;
    }).catch(() => null);
  }

  _readLovelaceSnapshots() {
    return this._readLovelaceConfig().then(cfg => {
      const card = this._findSnapshotCard(cfg.views);
      let raw = [];
      if (card) {
        if (Array.isArray(card.shared_snapshots)) raw = card.shared_snapshots;
        else if (card.config && Array.isArray(card.config.shared_snapshots)) raw = card.config.shared_snapshots;
      }
      const out = [];
      raw.forEach(item => {
        const s = normalizeSnapshot(item);
        if (s) out.push(s);
      });
      return out;
    }).catch(() => null);
  }

  _loadSnapshotsFromLovelace(force) {
    if (this._snapshotsLoading) return this._snapshotsLoading;
    if (!this._hass || !this._hass.callWS) return Promise.resolve([]);
    if (this._snapshotsTried && this._snapshotsLoaded && !force) return Promise.resolve(this._snapshots);
    this._snapshotsTried = true;
    this._snapshotsError = false;
    const req = ++this._snapshotsReq;
    this._snapshotsLoading = Promise.all([this._readBackendSnapshots(), this._readLovelaceSnapshots()])
      .then(results => {
        if (req !== this._snapshotsReq) return [];
        const backend = results[0];
        const lovelace = results[1];
        if (backend === null && lovelace === null) throw new Error('Lettura snapshot non riuscita.');
        const merged = [];
        const indexById = {};
        const add = list => {
          (list || []).forEach(s => {
            if (!s || !s.id) return;
            if (Object.prototype.hasOwnProperty.call(indexById, s.id)) {
              const prev = merged[indexById[s.id]];
              const pv = snapshotVersionOf(prev);
              const sv = snapshotVersionOf(s);
              const pt = Date.parse(prev.savedAt || '') || 0;
              const st = Date.parse(s.savedAt || '') || 0;
              if (sv > pv || (sv === pv && st > pt)) merged[indexById[s.id]] = s;
              return;
            }
            indexById[s.id] = merged.length;
            merged.push(s);
          });
        };
        add(backend);
        add(lovelace);
        this._snapshots = merged.slice(0, 100);
        this._snapshotsLoaded = true;
        this._snapshotsError = false;
        this._snapshotsLoading = null;
        this._refreshSnapshotUi();
        this._checkOnboarding();
        return this._snapshots;
      })
      .catch(() => {
        if (req !== this._snapshotsReq) return [];
        this._snapshotsLoading = null;
        this._snapshotsError = true;
        this._snapshotsLoaded = false;
        this._refreshSnapshotUi();
        this._checkOnboarding();
        return [];
      });
    return this._snapshotsLoading;
  }

  _scheduleSnapshotsLoad(delay) {
    if (this._isNavPreview) return;
    if (!this._hass || !this._hass.callWS) return;
    if (this._snapTimer) clearTimeout(this._snapTimer);
    this._snapTimer = setTimeout(() => {
      this._snapTimer = null;
      if (!this._hass || !this._hass.callWS) return;
      if (this._snapshotsLoading) return;
      if (this._snapshotsTried) return;
      this._loadSnapshotsFromLovelace(false);
    }, delay == null ? 250 : delay);
  }

  _updateEmptySnapshotUi() {
    const btn = this._q('emptyImport');
    if (btn) btn.hidden = !(this._snapshots.length > 0);
  }

  _refreshSnapshotUi() {
    this._updateEmptySnapshotUi();
    if (this._built && this._shared) {
      this._renderSidebar();
      this._refreshOpenSnapshotList();
    }
  }

  _snapshotUpdateInfo() {
    if (this._isAdmin() || !this._shared || !Array.isArray(this._snapshots)) return null;
    const id = typeof this._shared.appliedSnapshotId === 'string' ? this._shared.appliedSnapshotId.trim() : '';
    if (!id) return null;
    const snap = this._snapshots.find(s => s && s.id === id);
    if (!snap) return null;
    const version = snapshotVersionOf(snap);
    const appliedVersion = Number(this._shared.appliedSnapshotVersion) || 0;
    const snapAt = Date.parse(snap.savedAt || '');
    const appliedAt = Date.parse(this._shared.appliedSnapshotSavedAt || '');
    const newerVersion = version > appliedVersion;
    const newerSavedAt = isFinite(snapAt) && isFinite(appliedAt) && snapAt > appliedAt;
    if (!newerVersion && !newerSavedAt) return null;
    const key = id + ':' + version;
    if ((this._shared.dismissedSnapshotUpdate || '') === key) return null;
    return { id: id, version: version, key: key, snap: snap };
  }

  _queueSnapshotOp(fn) {
    const run = () => Promise.resolve().then(fn);
    this._snapshotQueue = this._snapshotQueue.then(run, run);
    return this._snapshotQueue;
  }

  _writeSnapshotToBackend(snapshot) {
    if (!this._isAdmin()) return Promise.reject(new Error('Solo gli amministratori possono salvare snapshot.'));
    return this._callSnapshotsWS('nexus_dashboard/save_snapshot', { snapshot: snapshot }).then(() => true);
  }

  _writeSnapshotToLovelace(snapshot) {
    if (!this._isAdmin()) return Promise.reject(new Error('Solo gli amministratori possono salvare snapshot.'));
    return this._readLovelaceConfig().then(cfg => {
      const card = this._findSnapshotCard(cfg.views);
      if (!card) throw new Error('Card nexus-dashboard non trovata nella dashboard Lovelace.');
      const existing = [];
      const raw = Array.isArray(card.shared_snapshots) ? card.shared_snapshots :
        (card.config && Array.isArray(card.config.shared_snapshots) ? card.config.shared_snapshots : []);
      raw.forEach(item => { const s = normalizeSnapshot(item); if (s) existing.push(s); });
      const prev = existing.find(s => s.id === snapshot.id) || null;
      const stored = Object.assign({}, snapshot);
      stored.snapshotVersion = prev ? Math.max(snapshotVersionOf(snapshot), snapshotVersionOf(prev) + 1) : 1;
      let replaced = false;
      for (let i = 0; i < existing.length; i++) {
        if (existing[i].id === stored.id) { existing[i] = stored; replaced = true; break; }
      }
      if (!replaced) existing.unshift(stored);
      this._snapshotsWriteContainer(card, existing.slice(0, 100));
      return this._writeLovelaceConfig(cfg).then(() => true);
    });
  }

  _deleteSnapshotFromBackend(id) {
    if (!this._isAdmin()) return Promise.reject(new Error('Solo gli amministratori possono eliminare snapshot.'));
    return this._callSnapshotsWS('nexus_dashboard/delete_snapshot', { snapshot_id: id })
      .then(res => !!(res && res.removed))
      .catch(err => err instanceof Error ? err : new Error('Eliminazione snapshot non riuscita.'));
  }

  _deleteSnapshotFromLovelace(id) {
    if (!this._isAdmin()) return Promise.reject(new Error('Solo gli amministratori possono eliminare snapshot.'));
    return this._readLovelaceConfig().then(cfg => {
      const card = this._findSnapshotCard(cfg.views);
      if (!card) throw new Error('Card nexus-dashboard non trovata nella dashboard Lovelace.');
      const raw = Array.isArray(card.shared_snapshots) ? card.shared_snapshots :
        (card.config && Array.isArray(card.config.shared_snapshots) ? card.config.shared_snapshots : []);
      const next = [];
      let removed = false;
      raw.forEach(item => {
        const s = normalizeSnapshot(item);
        if (!s) return;
        if (s.id === id) { removed = true; return; }
        next.push(s);
      });
      if (!removed) return false;
      this._snapshotsWriteContainer(card, next);
      return this._writeLovelaceConfig(cfg).then(() => true);
    });
  }

  _saveSnapshotToLovelace(opts) {
    opts = opts || {};
    return this._queueSnapshotOp(() => {
      if (!this._isAdmin()) return Promise.reject(new Error('Solo gli amministratori possono salvare snapshot.'));
      if (!this._hass || !this._hass.callWS) return Promise.reject(new Error('Connessione Home Assistant non disponibile.'));
      const name = typeof opts.name === 'string' ? opts.name.trim().slice(0, 80) : '';
      if (!name) return Promise.reject(new Error('Inserisci un nome per lo snapshot.'));
      const requestedId = typeof opts.id === 'string' && /^[a-zA-Z0-9_-]{3,80}$/.test(opts.id) ? opts.id : '';
      return this._collectAllDocs().then(result => {
        const pages = result.pages;
        const active = this._cardKey();
        const snapPages = {};
        Object.keys(pages).forEach(k => {
          const key = normalizeSnapshotKey(k);
          if (!key) return;
          if (key !== active && !this._docHasContent('page', pages[k])) return;
          snapPages[key] = sanitizePage(pages[k], key, key === active ? this._config : {});
        });
        if (!Object.prototype.hasOwnProperty.call(snapPages, active)) {
          snapPages[active] = sanitizePage(this._state, active, this._config);
        }
        const user = (this._hass && this._hass.user && (this._hass.user.name || this._hass.user.id)) || '';
        const savedBy = typeof user === 'string' ? user.slice(0, 80) : '';
        const prevSnap = requestedId ? (this._snapshots || []).find(s => s && s.id === requestedId) : null;
        const id = requestedId && opts.overwrite ? requestedId : (requestedId || genSnapshotId());
        const snap = {
          schemaVersion: SCHEMA_VERSION,
          id: id,
          name: name,
          snapshotVersion: prevSnap ? snapshotVersionOf(prevSnap) + 1 : 1,
          savedAt: new Date().toISOString(),
          savedBy: savedBy,
          shared: sanitizeSharedForSnapshot(this._shared),
          pages: snapPages
        };
        const backendAttempt = this._writeSnapshotToBackend(snap)
          .then(() => ({ ok: true }), err => ({ ok: false, err: err }));
        const lovelaceAttempt = this._writeSnapshotToLovelace(snap)
          .then(() => ({ ok: true }), err => ({ ok: false, err: err }));
        return Promise.all([backendAttempt, lovelaceAttempt]).then(results => {
          const backend = results[0];
          const lovelace = results[1];
          if (!backend.ok && !lovelace.ok) {
            const err = (lovelace.err && lovelace.err.message) ? lovelace.err : (backend.err || new Error('Salvataggio non riuscito.'));
            throw err;
          }
          const next = [snap].concat((this._snapshots || []).filter(s => s.id !== snap.id)).slice(0, 100);
          this._snapshots = next;
          this._snapshotsLoaded = true;
          this._snapshotsError = false;
          this._refreshSnapshotUi();
          return snap;
        });
      });
    });
  }

  _removeSnapshotFromLovelace(id) {
    return this._queueSnapshotOp(() => {
      if (!this._isAdmin()) return Promise.reject(new Error('Solo gli amministratori possono eliminare snapshot.'));
      if (!id) return Promise.reject(new Error('Snapshot non valido.'));
      return Promise.all([
        this._deleteSnapshotFromBackend(id),
        this._deleteSnapshotFromLovelace(id)
      ]).then(results => {
        const backend = results[0];
        const lovelace = results[1];
        const backendErr = backend instanceof Error;
        const lovelaceErr = lovelace instanceof Error;
        const backendRemoved = !backendErr && backend === true;
        const lovelaceRemoved = !lovelaceErr && lovelace === true;
        if (!backendRemoved && !lovelaceRemoved) {
          if (lovelaceErr) throw lovelace;
          if (backendErr) throw backend;
        }
        this._snapshots = (this._snapshots || []).filter(s => s.id !== id);
        this._snapshotsLoaded = true;
        this._snapshotsError = false;
        this._refreshSnapshotUi();
        return true;
      });
    });
  }

  _applySnapshot(snap, mode) {
    const s = normalizeSnapshot(snap);
    if (!s) return Promise.reject(new Error('Snapshot non valido.'));
    const pages = {};
    if (mode === 'page') {
      const key = this._cardKey();
      if (!Object.prototype.hasOwnProperty.call(s.pages, key)) {
        return Promise.reject(new Error('Questo snapshot non contiene la scheda corrente.'));
      }
      pages[key] = s.pages[key];
      return this._importDocs(this._shared, pages, { onboarding: false });
    }
    Object.keys(s.pages).forEach(k => { pages[k] = s.pages[k]; });
    return this._importDocs(s.shared, pages, {
      onboarding: true,
      snapshotId: s.id,
      snapshotVersion: snapshotVersionOf(s),
      snapshotSavedAt: s.savedAt || ''
    });
  }

  _importDocs(sharedState, pages, meta) {
    meta = meta || {};
    const active = this._cardKey();
    const rawPages = pages && typeof pages === 'object' && !Array.isArray(pages) ? pages : {};
    const cleanPages = {};
    Object.keys(rawPages).forEach(k => {
      const key = normalizeSnapshotKey(k);
      if (!key) return;
      cleanPages[key] = sanitizePage(rawPages[k], key, key === active ? this._config : {});
    });
    let shared = sanitizeShared(sharedState && typeof sharedState === 'object' ? sharedState : (this._shared || defaultSharedState()));
    if (meta.onboarding) {
      shared.onboardingCompleted = true;
      if (meta.snapshotId) {
        shared.appliedSnapshotId = String(meta.snapshotId).trim().slice(0, 120);
        const mv = Number(meta.snapshotVersion);
        shared.appliedSnapshotVersion = isFinite(mv) && mv >= 1 ? Math.min(1000000, Math.floor(mv)) : 1;
        const savedMs = Date.parse(meta.snapshotSavedAt || '');
        shared.appliedSnapshotSavedAt = isFinite(savedMs) ? new Date(savedMs).toISOString() : '';
        shared.dismissedSnapshotUpdate = '';
      }
    }
    return this._fetchUserDataMap().then(map => {
      const ws = map || {};
      const localShared = this._readEnvelope('shared');
      let prevSharedRev = Math.max(Number(this._sharedRev) || 0, Number(ws[WS_PREFIX + SHARED_DOC] && ws[WS_PREFIX + SHARED_DOC].revision) || 0);
      let prevSharedTs = Math.max(Number(this._sharedTs) || 0, envelopeTs(ws[WS_PREFIX + SHARED_DOC]), localShared ? envelopeTs(localShared) : 0);
      const sharedTs = Math.max(Date.now(), prevSharedTs + 1);
      const sharedRev = prevSharedRev + 1;
      this._writeEnvelope('shared', shared, sharedRev, sharedTs);
      this._shared = shared;
      this._sharedRev = sharedRev;
      this._sharedTs = sharedTs;
      this._hasLocalShared = true;
      this._docHydrated.shared = true;
      this._pendingPush.shared = false;
      const updates = [];
      const sharedWs = makeEnvelope(shared, sharedRev, sharedTs);
      updates.push({ key: WS_PREFIX + SHARED_DOC, env: sharedWs });
      this._postBroadcast('shared', sharedTs);
      Object.keys(cleanPages).forEach(key => {
        const st = cleanPages[key];
        const localEnv = this._readEnvelopeRaw(LOCAL_PREFIX + key);
        const wsEnv = ws[WS_PREFIX + key];
        const curRev = key === active ? (Number(this._pageRev) || 0) : 0;
        const curTs = key === active ? (Number(this._pageTs) || 0) : 0;
        const prevRev = Math.max(curRev, Number(wsEnv && wsEnv.revision) || 0, localEnv ? Number(localEnv.revision) || 0 : 0);
        const prevTs = Math.max(curTs, envelopeTs(wsEnv), localEnv ? envelopeTs(localEnv) : 0);
        const ts = Math.max(Date.now(), prevTs + 1);
        const rev = prevRev + 1;
        const env = makeEnvelope(st, rev, ts);
        writeLocalJson(LOCAL_PREFIX + key, env);
        if (key === active) {
          this._state = st;
          this._pageRev = rev;
          this._pageTs = ts;
          this._hasLocalPage = true;
          this._docHydrated.page = true;
          this._pendingPush.page = false;
        }
        updates.push({ key: WS_PREFIX + key, env: env });
        this._postBroadcast('page', ts, key);
      });
      if (Object.prototype.hasOwnProperty.call(cleanPages, active)) {
        this._renderPage();
      }
      this._applyShared();
      if (meta.onboarding) this._onboardingResolved = true;
      const calls = updates.map(u => {
        try {
          return Promise.resolve(this._hass.callWS({ type: 'frontend/set_user_data', key: u.key, value: u.env }));
        } catch (e) {
          return Promise.reject(e);
        }
      });
      return Promise.all(calls.map(p => p.then(() => true, () => false))).then(results => {
        this._syncError = results.some(ok => !ok);
        this._updateSyncHint();
        this._refreshSnapshotUi();
        return true;
      });
    });
  }

  _checkOnboarding() {
    if (!this._built || !this._storageReady || !this._shared || !this._hass) return;
    if (this._shared.onboardingCompleted === true) return;
    if (this._onboardingShown || this._onboardingResolved || this._onboardingChecking) return;
    if (this._modalKind) return;
    if (!this._snapshotsLoaded || !this._snapshots.length) return;
    if (this._syncEnabled() && (!this._docHydrated.shared || !this._docHydrated.page)) return;
    this._onboardingChecking = true;
    this._hasAnyWidgetsEverywhere().then(any => {
      this._onboardingChecking = false;
      if (any || this._shared.onboardingCompleted === true || this._onboardingResolved) return;
      if (this._modalKind || this._onboardingShown) return;
      this._onboardingShown = true;
      this._openOnboarding();
    }).catch(() => { this._onboardingChecking = false; });
  }

  _markOnboardingCompleted() {
    if (this._onboardingResolved) return;
    this._onboardingResolved = true;
    if (!this._shared) return;
    if (this._shared.onboardingCompleted === true) return;
    this._commitDoc('shared', s => { s.onboardingCompleted = true; }, { allowUser: true });
    if (this._syncEnabled() && this._docHydrated.shared) this._schedulePush('shared', 0);
  }

  _openOnboarding() {
    const items = this._snapshots.filter(s => s && s.id);
    if (!items.length) return;
    const rows = items.map(s => {
      const when = s.savedAt ? new Date(s.savedAt).toLocaleString('it-IT') : '';
      const by = s.savedBy ? ' · ' + s.savedBy : '';
      return '<div class="snap-row">' +
        '<div class="snap-info">' +
          '<div class="snap-name">' + this._esc(s.name) + '</div>' +
          '<div class="snap-meta">' + this._esc(when + by) + '</div>' +
        '</div>' +
        '<div class="snap-actions">' +
          '<button type="button" class="mini primary" data-onb-import="' + this._esc(s.id) + '">Usa questo layout</button>' +
        '</div>' +
      '</div>';
    }).join('');
    this._openModal('Benvenuto',
      '<div class="onb-wrap">' +
        '<div class="snap-desc">Scegli uno snapshot condiviso per iniziare oppure parti da una dashboard vuota.</div>' +
        '<div class="snap-list">' + rows + '</div>' +
        '<div class="err" id="onbErr"></div>' +
        '<div class="set-actions">' +
          '<button type="button" class="mini" id="onbSkip">Parti da zero</button>' +
        '</div>' +
      '</div>', { kind: 'onboarding' });
    const body = this._q('mbody');
    if (!body) return;
    body.querySelectorAll('[data-onb-import]').forEach(b => b.addEventListener('click', () => {
      const id = b.getAttribute('data-onb-import');
      const snap = this._snapshots.find(s => s.id === id);
      if (!snap) return;
      if (b.disabled) return;
      b.disabled = true;
      this._applySnapshot(snap, 'all').then(() => {
        this._onboardingResolved = true;
        this._closeModal();
      }).catch(err => {
        b.disabled = false;
        const el = this._q('onbErr');
        if (el) el.textContent = (err && err.message) || 'Importazione non riuscita.';
      });
    }));
    const skip = this._q('onbSkip');
    if (skip) skip.addEventListener('click', () => {
      this._markOnboardingCompleted();
      this._closeModal();
    });
  }

  _snapListHtml() {
    const admin = this._isAdmin();
    const updateInfo = admin ? null : this._snapshotUpdateInfo();
    const warn = this._snapshotsError
      ? '<div class="snap-warn">' + (admin ? 'Impossibile leggere gli snapshot condivisi. Riprova tra qualche istante.' : 'Impossibile leggere le plance condivise. Riprova tra qualche istante.') + '</div>'
      : '';
    if (!this._snapshots.length) return warn + '<div class="empty-note">' + (admin ? 'Nessuno snapshot condiviso disponibile.' : 'Nessuna plancia condivisa disponibile.') + '</div>';
    return warn + this._snapshots.map(s => {
      const when = s.savedAt ? new Date(s.savedAt).toLocaleString('it-IT') : '';
      const by = s.savedBy ? ' · ' + s.savedBy : '';
      const pageKeys = s.pages && typeof s.pages === 'object' ? Object.keys(s.pages) : [];
      const pageCount = pageKeys.length;
      const pageList = pageKeys.slice(0, 12).map(k => this._esc(k)).join(', ') + (pageCount > 12 ? '…' : '');
      const version = snapshotVersionOf(s);
      const isUpdate = !!(updateInfo && updateInfo.id === s.id);
      let actions = '';
      if (admin) {
        actions = '<div class="snap-actions">' +
            '<button type="button" class="mini primary" data-snap-import="all">Importa tutto</button>' +
            '<button type="button" class="mini" data-snap-import="page">Solo questa scheda</button>' +
            '<button type="button" class="mini" data-snap-update="' + this._esc(s.id) + '">Aggiorna</button>' +
            '<button type="button" class="mini danger" data-snap-delete="' + this._esc(s.id) + '">Elimina</button>' +
          '</div>';
      } else if (isUpdate) {
        actions = '<div class="snap-actions">' +
            '<button type="button" class="mini primary" data-snap-apply-update="' + this._esc(s.id) + '">Aggiorna ora</button>' +
            '<button type="button" class="mini" data-snap-dismiss-update="' + this._esc(s.id + ':' + version) + '">Ignora questo aggiornamento</button>' +
          '</div>';
      } else {
        actions = '<div class="snap-actions">' +
            '<button type="button" class="mini primary" data-snap-import="all">Importa tutta la plancia</button>' +
            '<button type="button" class="mini" data-snap-import="page">Importa questa scheda</button>' +
          '</div>';
      }
      return '<div class="snap-row snap-clickable' + (isUpdate ? ' is-update' : '') + '" role="button" tabindex="0" data-snap-id="' + this._esc(s.id) + '" data-snap-name="' + this._esc(s.name) + '" aria-label="' + (admin ? 'Carica snapshot ' : (isUpdate ? 'Aggiorna plancia ' : 'Importa plancia ')) + this._esc(s.name) + '">' +
        '<div class="snap-info">' +
          (isUpdate ? '<div class="snap-update-tag">Aggiornamento disponibile · v' + version + '</div>' : '') +
          '<div class="snap-name">' + this._esc(s.name) + '</div>' +
          '<div class="snap-meta">' + this._esc(when + by + ' · ' + pageCount + ' schede · v' + version) + '</div>' +
          (!admin && pageList ? '<div class="snap-meta">Schede incluse: ' + pageList + '</div>' : '') +
          actions +
        '</div>' +
      '</div>';
    }).join('');
  }

  _openSnapshots() {
    const admin = this._isAdmin();
    const html = admin
      ? '<div class="snap-top">' +
          '<div class="snap-form">' +
            '<input type="text" class="set-input" id="snapName" maxlength="80" placeholder="Nome nuovo snapshot">' +
            '<button type="button" class="mini primary" id="snapSave">Salva snapshot</button>' +
          '</div>' +
          '<div class="snap-desc">Gli snapshot contengono sidebar, tema, agenda, sfondi e tutte le schede configurabili. Sono salvati sul server e condivisi con tutti gli utenti.</div>' +
          '<div class="snap-form">' +
            '<button type="button" class="mini" id="snapExportJson">Esporta JSON</button>' +
            '<button type="button" class="mini" id="snapImportJson">Importa JSON</button>' +
            '<input type="file" id="snapImportFile" accept="application/json,.json" hidden>' +
          '</div>' +
          '<div class="snap-msg" id="snapMsg"></div>' +
          '<div class="err" id="snapErr"></div>' +
        '</div>' +
        '<div class="snap-list" id="snapList">' + this._snapListHtml() + '</div>'
      : '<div class="snap-top">' +
          '<div class="snap-desc">Scegli una plancia salvata dall’amministratore e importala. La configurazione attuale verrà sostituita.</div>' +
          '<div class="snap-msg" id="snapMsg"></div>' +
          '<div class="err" id="snapErr"></div>' +
        '</div>' +
        '<div class="snap-list" id="snapList">' + this._snapListHtml() + '</div>';
    this._openModal(admin ? 'Snapshot & Condivisione' : 'Temi / Plance salvate', html, { kind: 'snapshots', panelClass: 'wide' });
    if (admin) this._bindSnapshots();
    this._bindSnapshotList();
    this._loadSnapshotsFromLovelace(true);
  }

  _setSnapMsg(text, isErr) {
    const err = this._q('snapErr');
    const msg = this._q('snapMsg');
    if (err) err.textContent = isErr ? (text || '') : '';
    if (msg) msg.textContent = isErr ? '' : (text || '');
  }

  _refreshOpenSnapshotList() {
    if (this._modalKind !== 'snapshots') return;
    const list = this._q('snapList');
    if (!list) return;
    list.innerHTML = this._snapListHtml();
    this._bindSnapshotList();
  }

  _bindSnapshotList() {
    const list = this._q('snapList');
    if (!list) return;
    const findSnap = row => {
      const id = row && row.getAttribute ? row.getAttribute('data-snap-id') : '';
      return this._snapshots.find(s => s.id === id) || null;
    };
    list.querySelectorAll('.snap-row[data-snap-id]').forEach(row => {
      const activate = e => {
        if (e && e.target && e.target.closest && e.target.closest('button')) return;
        const snap = findSnap(row);
        if (!snap) return;
        const updateInfo = this._snapshotUpdateInfo();
        if (updateInfo && updateInfo.id === snap.id) {
          this._applySnapshotUpdateFlow(snap);
          return;
        }
        this._applySnapshotFlow(snap, 'all', true);
      };
      row.addEventListener('click', activate);
      row.addEventListener('keydown', e => {
        if (e.key !== 'Enter' && e.key !== ' ') return;
        e.preventDefault();
        activate(e);
      });
    });
    list.querySelectorAll('[data-snap-import]').forEach(b => b.addEventListener('click', () => {
      const row = b.closest('.snap-row');
      const snap = findSnap(row);
      if (snap) this._applySnapshotFlow(snap, b.getAttribute('data-snap-import'));
    }));
    list.querySelectorAll('[data-snap-apply-update]').forEach(b => b.addEventListener('click', () => {
      const row = b.closest('.snap-row');
      const snap = findSnap(row);
      if (snap) this._applySnapshotUpdateFlow(snap);
    }));
    list.querySelectorAll('[data-snap-dismiss-update]').forEach(b => b.addEventListener('click', () => {
      const row = b.closest('.snap-row');
      const snap = findSnap(row);
      if (snap) this._dismissSnapshotUpdate(snap);
    }));
    if (!this._isAdmin()) return;
    list.querySelectorAll('[data-snap-update]').forEach(b => b.addEventListener('click', () => {
      const row = b.closest('.snap-row');
      const snap = findSnap(row);
      if (!snap) return;
      b.disabled = true;
      this._saveSnapshotToLovelace({ id: snap.id, name: snap.name, overwrite: true }).then(() => {
        this._setSnapMsg('Snapshot aggiornato.', false);
      }).catch(err => {
        const msg = (err && err.message) ? err.message + ' — ' : '';
        this._setSnapMsg(msg + "Se il problema persiste, ricarica l'integrazione Nexus Dashboard.", true);
      }).then(() => { b.disabled = false; });
    }));
    list.querySelectorAll('[data-snap-delete]').forEach(b => b.addEventListener('click', () => {
      const row = b.closest('.snap-row');
      const snap = findSnap(row);
      if (!snap) return;
      this._openConfirm('Elimina snapshot', 'Eliminare lo snapshot “' + snap.name + '”?', () => {
        this._removeSnapshotFromLovelace(snap.id).then(() => {
          this._openSnapshots();
        }).catch(err => {
          this._openSnapshots();
          const msg = (err && err.message) ? err.message + ' — ' : '';
          this._setSnapMsg(msg + "Se il problema persiste, ricarica l'integrazione Nexus Dashboard.", true);
        });
      });
    }));
  }

  _applySnapshotFlow(snap, mode, forceConfirm) {
    if (mode === 'page' && !Object.prototype.hasOwnProperty.call(snap.pages || {}, this._cardKey())) {
      this._setSnapMsg(this._isAdmin() ? 'Questo snapshot non contiene la scheda corrente.' : 'Questa plancia non contiene la scheda corrente.', true);
      return;
    }
    const run = () => {
      this._applySnapshot(snap, mode).then(() => {
        this._openSnapshots();
        this._setSnapMsg(this._isAdmin() ? 'Snapshot caricato correttamente.' : 'Plancia importata correttamente.', false);
      }).catch(err => {
        this._setSnapMsg((err && err.message) || 'Importazione non riuscita.', true);
      });
    };
    if (forceConfirm || this._hasWidgetsState(this._state)) {
      this._openConfirm('Carica snapshot',
        mode === 'page' ? 'Sostituire i widget della scheda corrente con quelli dello snapshot?' :
          'Caricare lo snapshot “' + snap.name + '”? La configurazione attuale verrà sostituita.',
        run);
      return;
    }
    run();
  }

  _applySnapshotUpdateFlow(snap) {
    if (this._isAdmin()) return;
    if (!snap || !snap.id) {
      this._setSnapMsg('Snapshot non valido.', true);
      return;
    }
    const run = () => {
      this._applySnapshot(snap, 'all').then(() => {
        this._openSnapshots();
        this._setSnapMsg('Plancia aggiornata correttamente.', false);
        this._renderSidebar();
      }).catch(err => {
        this._setSnapMsg((err && err.message) || 'Aggiornamento non riuscito.', true);
      });
    };
    if (this._hasWidgetsState(this._state)) {
      this._openConfirm('Aggiorna plancia',
        'Ci sono già dati in questa plancia. Sostituirli con la versione aggiornata di “' + snap.name + '”?',
        run);
      return;
    }
    run();
  }

  _dismissSnapshotUpdate(snap) {
    if (this._isAdmin()) return;
    const id = snap && typeof snap.id === 'string' ? snap.id.trim() : '';
    if (!id) return;
    const key = id + ':' + snapshotVersionOf(snap);
    const clean = this._commitDoc('shared', sh => {
      sh.dismissedSnapshotUpdate = key;
    }, { allowUser: true });
    if (!clean) return;
    this._setSnapMsg('Aggiornamento ignorato.', false);
    this._renderSidebar();
    this._refreshOpenSnapshotList();
    if (this._syncEnabled() && this._docHydrated.shared) this._schedulePush('shared', 0);
  }

  _bindSnapshots() {
    if (!this._isAdmin()) return;
    const save = this._q('snapSave');
    if (save) save.addEventListener('click', () => {
      const nameEl = this._q('snapName');
      const name = nameEl ? nameEl.value.trim() : '';
      if (!name) { this._setSnapMsg('Inserisci un nome per lo snapshot.', true); return; }
      save.disabled = true;
      this._setSnapMsg('Salvataggio in corso…', false);
      this._saveSnapshotToLovelace({ name: name }).then(() => {
        if (nameEl) nameEl.value = '';
        this._setSnapMsg('Snapshot salvato.', false);
      }).catch(err => {
        const msg = (err && err.message) ? err.message + ' — ' : '';
        this._setSnapMsg(msg + "Se il problema persiste, ricarica l'integrazione Nexus Dashboard.", true);
      }).then(() => { save.disabled = false; });
    });
    const exp = this._q('snapExportJson');
    if (exp) exp.addEventListener('click', () => {
      const stamp = new Date().toISOString().slice(0, 10);
      exp.disabled = true;
      this._buildExportPayload().then(payload => {
        this._downloadJson('nexus-dashboard-' + stamp + '.json', payload);
      }).catch(err => {
        this._setSnapMsg((err && err.message) || 'Esportazione non riuscita.', true);
      }).then(() => { exp.disabled = false; });
    });
    const imp = this._q('snapImportJson');
    const file = this._q('snapImportFile');
    if (imp && file) imp.addEventListener('click', () => { try { file.click(); } catch (e) {} });
    if (file) file.addEventListener('change', () => {
      const f = file.files && file.files[0];
      if (!f) return;
      const read = f.text ? f.text() : new Promise((resolve, reject) => {
        try {
          const r = new FileReader();
          r.onload = () => resolve(String(r.result || ''));
          r.onerror = () => reject(new Error('Lettura file non riuscita'));
          r.readAsText(f);
        } catch (e) { reject(e); }
      });
      read.then(txt => {
        let obj = null;
        try { obj = JSON.parse(txt); } catch (e) { obj = null; }
        if (!obj || typeof obj !== 'object') throw new Error('File JSON non valido.');
        return this._importJsonObject(obj);
      }).then(ok => {
        if (!ok) throw new Error('Il file non contiene dati importabili.');
        this._setSnapMsg('JSON importato.', false);
      }).catch(err => {
        this._setSnapMsg((err && err.message) || 'Importazione non riuscita.', true);
      }).then(() => {
        try { file.value = ''; } catch (e) {}
      });
    });
  }

  _buildExportPayload() {
    const active = this._cardKey();
    return this._collectAllDocs().then(res => {
      const pages = {};
      const src = (res && res.pages) || {};
      Object.keys(src).forEach(k => {
        const key = normalizeSnapshotKey(k);
        if (!key) return;
        pages[key] = sanitizePage(src[k], key, key === active ? this._config : {});
      });
      pages[active] = sanitizePage(this._state, active, this._config);
      return {
        schemaVersion: SCHEMA_VERSION,
        exportedAt: new Date().toISOString(),
        shared: sanitizeSharedForSnapshot(this._shared),
        pages: pages
      };
    });
  }

  _downloadJson(filename, obj) {
    let json = '{}';
    try { json = JSON.stringify(obj, null, 2); } catch (e) { return; }
    try {
      const blob = new Blob([json], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = filename || 'nexus-dashboard.json';
      try { this.shadowRoot.appendChild(a); } catch (e) { document.body.appendChild(a); }
      a.click();
      try { a.remove(); } catch (e) {}
      setTimeout(() => { try { URL.revokeObjectURL(url); } catch (e) {} }, 1000);
    } catch (e) {}
  }

  _importJsonObject(obj) {
    if (!this._isAdmin()) return Promise.resolve(false);
    if (!obj || typeof obj !== 'object') return Promise.resolve(false);
    let sharedRaw = null;
    if (obj._shared && typeof obj._shared === 'object') sharedRaw = obj._shared;
    else if (obj.shared && typeof obj.shared === 'object') sharedRaw = obj.shared;
    const pages = {};
    const active = this._cardKey();
    if (obj.pages && typeof obj.pages === 'object' && !Array.isArray(obj.pages)) {
      Object.keys(obj.pages).forEach(k => {
        const key = normalizeSnapshotKey(k);
        if (key) pages[key] = obj.pages[k];
      });
    } else if (obj.page && typeof obj.page === 'object') {
      pages[active] = obj.page;
    }
    if (!sharedRaw && !Object.keys(pages).length) {
      if (obj.canvas && Array.isArray(obj.instances)) {
        pages[active] = obj;
      } else if (obj.sidebar && (obj.theme || obj.agenda)) {
        sharedRaw = obj;
      } else {
        return Promise.resolve(false);
      }
    }
    if (!sharedRaw) sharedRaw = this._shared || defaultSharedState();
    return this._importDocs(sharedRaw, pages, { onboarding: true }).then(() => true).catch(() => false);
  }

  _syncHintText() {
    if (!this._syncEnabled()) return 'Solo locale (sync_server: false).';
    if (this._syncError) return 'Server non raggiungibile: modifiche salvate in locale, nuovo tentativo alla prossima modifica.';
    return 'Sincronizzazione server attiva per l’utente corrente · Sidebar, tema, agenda e sfondi sono condivisi tra tutte le schede.';
  }

  _updateSyncHint() {
    if (!this._built) return;
    const body = this._q('mbody');
    const el = body && body.querySelector('[data-ref="syncHint"]');
    if (el) el.textContent = this._syncHintText();
  }

  _applyTheme() {
    if (!this._shared) return;
    const t = this._shared.theme || {};
    this.style.setProperty('--ad-radius', t.radius + 'px');
    this.style.setProperty('--ad-border-width', t.borderEnabled ? '1px' : '0px');
    this.style.setProperty('--ad-border-strength', String(clamp(t.borderOpacity, 0, 100) / 100));
    this.style.setProperty('--ad-glass-alpha', String(clamp(t.glass, 40, 100) / 100));
    this.style.setProperty('--ad-accent', t.accent);
    this.style.setProperty('--gh-state-color', t.accent);
  }

  _applyShared() {
    if (!this._shared || !this._built) return;
    if (!this._isNavPreview) { try { this._prefetchAllPageDocs(false); } catch (e) {} }
    this._applyTheme();
    this._renderSidebar();
    this._updateSidebarLive();
    this._applyResponsive();
    this._applyEffectsSettings();
    this._syncKioskUi();
    this._syncDefaultUsersUi();
    this._applyKioskMode();
  }

  _getEffectsCfg() {
    if (this._globalEffects) return sanitizeEffects(this._globalEffects);
    const cachedGlobal = readLocalJson(GLOBAL_EFFECTS_KEY);
    if (cachedGlobal && typeof cachedGlobal === 'object') return sanitizeEffects(cachedGlobal);
    return sanitizeEffects(this._shared && this._shared.effects);
  }

  _syncEffectsUi() {
    if (!this._built) return;
    const fx = this._getEffectsCfg();
    try {
      const setChk = (id, val) => { const el = this._q(id); if (el) el.checked = !!val; };
      const setVal = (id, val) => { const el = this._q(id); if (el) el.value = String(val); };
      const setTxt = (id, val) => { const el = this._q(id); if (el) el.textContent = val; };
      setChk('setFxEnabled', fx.transitionEnabled);
      setVal('setFxEffect', fx.effectIn);
      setVal('setFxDuration', fx.duration);
      setTxt('setFxDurationVal', fx.duration + ' ms');
      setChk('setFxGestures', fx.gestureEnabled);
      setChk('setFxHoriz', fx.gestureHorizontal);
      setChk('setFxVert', fx.gestureVertical);
      setChk('setFxMouse', fx.gestureMouse);
      setVal('setFxThreshold', fx.gestureThreshold);
      setTxt('setFxThresholdVal', fx.gestureThreshold + ' px');
      setChk('setFxOverrideMotion', fx.overrideReducedMotion);
    } catch (e) {}
  }

  _applyGlobalEffects(raw, persistLocal) {
    const fx = sanitizeEffects(raw);
    this._globalEffects = fx;
    try { writeLocalJson(GLOBAL_EFFECTS_KEY, fx); } catch (e) {}
    if (this._shared) {
      this._shared.effects = Object.assign({}, fx);
      if (persistLocal !== false) {
        try { this._writeEnvelope('shared', this._shared, this._sharedRev, this._sharedTs); } catch (e) {}
      }
    }
    if (this._built) {
      this._applyEffectsSettings();
      this._syncEffectsUi();
    }
  }

  _saveEffectsGlobal(effects) {
    const clean = sanitizeEffects(effects);
    const prev = this._globalEffects
      ? sanitizeEffects(this._globalEffects)
      : sanitizeEffects(this._shared && this._shared.effects);
    this._applyGlobalEffects(clean);
    if (!this._hass || !this._hass.callWS) return Promise.resolve(false);
    return Promise.resolve(this._hass.callWS({ type: 'nexus_dashboard/set_effects', effects: clean }))
      .then(res => {
        if (res && res.effects) this._applyGlobalEffects(res.effects);
        return true;
      })
      .catch(() => {
        this._applyGlobalEffects(prev);
        return false;
      });
  }

  _prefersReducedMotion() {
    try {
      return !!(typeof window !== 'undefined' && window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
    } catch (e) { return false; }
  }

  _motionAllowsTransitions(fx) {
    return !this._prefersReducedMotion() || !!(fx && fx.overrideReducedMotion);
  }

  _applyEffectsSettings() {
    const canvas = this._q('canvas');
    if (!canvas) return;
    const fx = this._getEffectsCfg();
    let ta = 'auto';
    if (fx.gestureEnabled) {
      if (fx.gestureHorizontal && fx.gestureVertical) ta = 'none';
      else if (fx.gestureHorizontal) ta = 'pan-y';
      else if (fx.gestureVertical) ta = 'pan-x';
    }
    canvas.style.touchAction = ta;
  }

  _unsubGlobalKiosk() {
    const sub = this._globalKioskSub;
    this._globalKioskSub = null;
    this._globalKioskConn = null;
    this._globalKioskLoading = null;
    this._globalKioskFetched = false;
    if (!sub) return;
    if (typeof sub === 'function') { try { sub(); } catch (e) {} return; }
    if (typeof sub.then === 'function') {
      sub.then(unsub => { if (typeof unsub === 'function') { try { unsub(); } catch (e) {} } }).catch(() => {});
    }
  }

  _syncKioskUi() {
    if (!this._built) return;
    const k = this._globalKiosk || (this._shared && this._shared.kiosk) || { enabled: false, mode: 'all' };
    try {
      const cb = this._q('setKioskEnabled');
      if (cb) cb.checked = !!k.enabled;
      const sel = this._q('setKioskMode');
      if (sel) sel.value = k.mode === 'non_admin' ? 'non_admin' : 'all';
    } catch (e) {}
  }

  _applyGlobalKiosk(kiosk) {
    const k = {
      enabled: !!(kiosk && kiosk.enabled),
      mode: kiosk && kiosk.mode === 'non_admin' ? 'non_admin' : 'all'
    };
    const prev = this._globalKiosk;
    this._globalKiosk = k;
    if (this._shared) this._shared.kiosk = { enabled: k.enabled, mode: k.mode };
    this._syncKioskUi();
    if (!prev || prev.enabled !== k.enabled || prev.mode !== k.mode) this._applyKioskMode();
  }

  _applyDefaultUsers(users, all, path) {
    this._globalDefaultUsers = Array.isArray(users)
      ? users.filter(u => typeof u === 'string' && u).slice(0, 500)
      : [];
    this._globalDefaultAll = all === true;
    if (typeof path === 'string' && path.charAt(0) === '/') this._globalDashboardPath = path;
    this._syncDefaultUsersUi();
    try {
      if (typeof window !== 'undefined' && typeof window.agentDashboardMaybeRedirect === 'function') {
        window.agentDashboardMaybeRedirect();
      }
    } catch (e) {}
  }

  _applyGlobalSettings(res) {
    if (!res || typeof res !== 'object') return;
    if (res.kiosk && typeof res.kiosk === 'object') this._applyGlobalKiosk(res.kiosk);
    if (res.effects && typeof res.effects === 'object') this._applyGlobalEffects(res.effects);
    if (Array.isArray(res.default_dashboard_users) || typeof res.default_dashboard_all === 'boolean') {
      this._applyDefaultUsers(res.default_dashboard_users, res.default_dashboard_all, res.dashboard_path);
    } else if (typeof res.dashboard_path === 'string' && res.dashboard_path.charAt(0) === '/') {
      this._globalDashboardPath = res.dashboard_path;
    }
  }

  _ensureGlobalKiosk() {
    if (!this._hass || !this._hass.callWS) return;
    const conn = this._hass.connection;
    if (this._globalKioskConn !== conn) {
      this._unsubGlobalKiosk();
      this._globalKioskConn = conn;
    }
    if (!this._globalKioskFetched && !this._globalKioskLoading) {
      this._globalKioskLoading = Promise.resolve(this._hass.callWS({ type: 'nexus_dashboard/get_settings' }))
        .then(res => {
          this._globalKioskLoading = null;
          this._globalKioskFetched = true;
          this._applyGlobalSettings(res);
        })
        .catch(() => { this._globalKioskLoading = null; this._globalKioskFetched = false; });
    }
    if (!this._globalKioskSub && conn && typeof conn.subscribeEvents === 'function') {
      try {
        this._globalKioskSub = Promise.resolve(conn.subscribeEvents(ev => {
          const data = ev && ev.data ? ev.data : {};
          this._applyGlobalSettings(data);
        }, 'nexus_dashboard_settings_updated')).catch(() => { this._globalKioskSub = null; });
      } catch (e) { this._globalKioskSub = null; }
    }
  }

  _saveKioskGlobal(kiosk) {
    const k = {
      enabled: !!(kiosk && kiosk.enabled),
      mode: kiosk && kiosk.mode === 'non_admin' ? 'non_admin' : 'all'
    };
    this._applyGlobalKiosk(k);
    this._globalKioskFetched = true;
    if (!this._hass || !this._hass.callWS) return Promise.resolve(false);
    return Promise.resolve(this._hass.callWS({ type: 'nexus_dashboard/set_kiosk', kiosk: k }))
      .then(res => {
        this._applyGlobalSettings(res && res.kiosk ? res : { kiosk: k });
        return true;
      })
      .catch(() => false);
  }

  _syncDefaultUsersUi() {
    if (!this._built) return;
    try {
      const allCb = this._q('setDefaultAll');
      if (allCb) allCb.checked = !!this._globalDefaultAll;
    } catch (e) {}
    this._renderDefaultUsersList();
  }

  _loadHaUsers(force) {
    if (!this._isAdmin() || !this._hass || !this._hass.callWS) return Promise.resolve([]);
    if (this._haUsers && !force) {
      this._renderDefaultUsersList();
      return Promise.resolve(this._haUsers);
    }
    if (this._haUsersLoading) return this._haUsersLoading;
    this._haUsersError = false;
    this._renderDefaultUsersList();
    this._haUsersLoading = Promise.resolve(this._hass.callWS({ type: 'config/auth/list' }))
      .then(res => {
        this._haUsersLoading = null;
        const raw = Array.isArray(res) ? res : (res && Array.isArray(res.users) ? res.users : []);
        this._haUsers = raw.filter(u => u && u.id && u.system_generated !== true).map(u => ({
          id: String(u.id),
          name: String(u.name || u.id),
          is_admin: !!u.is_admin,
          is_active: u.is_active !== false
        }));
        this._renderDefaultUsersList();
        return this._haUsers;
      })
      .catch(() => {
        this._haUsersLoading = null;
        this._haUsersError = true;
        this._renderDefaultUsersList();
        return [];
      });
    return this._haUsersLoading;
  }

  _renderDefaultUsersList() {
    if (!this._built) return;
    const box = this._q('setDefaultUsersList');
    if (!box) return;
    if (this._haUsersLoading) {
      box.innerHTML = '<div class="muted">Caricamento utenti…</div>';
      return;
    }
    if (this._haUsersError) {
      box.innerHTML = '<div class="muted">Impossibile leggere gli utenti di Home Assistant.</div>';
      return;
    }
    if (!this._haUsers || !this._haUsers.length) {
      box.innerHTML = '<div class="muted">Nessun utente trovato in Home Assistant.</div>';
      return;
    }
    const all = !!this._globalDefaultAll;
    box.innerHTML = this._haUsers.map(u => {
      const checked = all || this._globalDefaultUsers.indexOf(u.id) >= 0;
      const disabled = all || !u.is_active;
      return '<label class="set-check"><input type="checkbox" data-default-user="' + this._esc(u.id) + '"' +
        (checked ? ' checked' : '') + (disabled ? ' disabled' : '') + '><span>' +
        this._esc(u.name) + (u.is_admin ? ' (Admin)' : '') + (!u.is_active ? ' — inattivo' : '') + '</span></label>';
    }).join('');
  }

  _saveDefaultUsers(users, all) {
    const payload = {
      users: Array.isArray(users) ? users.filter(u => typeof u === 'string' && u).slice(0, 500) : [],
      all: all === true
    };
    this._applyDefaultUsers(payload.users, payload.all, this._globalDashboardPath);
    this._globalKioskFetched = true;
    if (!this._hass || !this._hass.callWS) return Promise.resolve(false);
    return Promise.resolve(this._hass.callWS({
      type: 'nexus_dashboard/set_default_dashboard_users',
      users: payload.users,
      all: payload.all
    }))
      .then(res => {
        this._applyGlobalSettings(res || payload);
        return true;
      })
      .catch(() => false);
  }

  _isKioskActive() {
    const k = this._globalKiosk || (this._shared && this._shared.kiosk);
    if (!k || !k.enabled) return false;
    if (k.mode === 'non_admin') return !this._isAdmin();
    return true;
  }

  _kioskCss() {
    return [
      'ha-sidebar, ha-drawer > aside, ha-drawer aside, aside, .mdc-drawer, .mdc-drawer--dismissible, .mdc-drawer--modal, #sidebar { display: none !important; visibility: hidden !important; width: 0 !important; min-width: 0 !important; max-width: 0 !important; pointer-events: none !important; }',
      'ha-drawer { --ha-drawer-width: 0px !important; --mdc-drawer-width: 0px !important; --drawer-width: 0px !important; --sidebar-width: 0px !important; }',
      '.mdc-drawer-app-content, .mdc-drawer-app-content > main, #content, main { margin-left: 0 !important; margin-right: 0 !important; padding-left: 0 !important; padding-right: 0 !important; }',
      'app-header, ha-top-app-bar, .header, #header, ha-menu-button, .toolbar { display: none !important; }',
      'html, body { overflow: hidden !important; margin: 0 !important; padding: 0 !important; width: 100% !important; height: 100% !important; }',
      ':host { --header-height: 0px !important; width: 100vw !important; max-width: none !important; height: 100vh !important; height: 100dvh !important; min-height: 100vh !important; max-height: none !important; margin: 0 !important; padding: 0 !important; }',
      'home-assistant, home-assistant-main, ha-drawer, partial-panel-resolver, ha-panel-lovelace, hui-root { width: 100% !important; max-width: none !important; margin: 0 !important; padding: 0 !important; height: 100vh !important; height: 100dvh !important; min-height: 100vh !important; max-height: none !important; transform: none !important; filter: none !important; perspective: none !important; }',
      'hui-root > #view, #view, hui-view, hui-panel-view { padding: 0 !important; margin: 0 !important; max-width: none !important; width: 100% !important; height: 100% !important; }',
      'hui-panel-view > * { margin: 0 !important; padding: 0 !important; width: 100% !important; height: 100% !important; }'
    ].join('\n');
  }

  _applyKioskMode() {
    if (this._isNavPreview) return;
    if (typeof document === 'undefined') return;
    const active = this._isKioskActive();
    try { this.setAttribute('data-kiosk', active ? 'on' : 'off'); } catch (e) {}
    try {
      if (document.documentElement) document.documentElement.setAttribute('data-agent-kiosk', active ? 'on' : 'off');
    } catch (e) {}
    if (!active) {
      this._removeKioskStyles();
      return;
    }
    const css = this._kioskCss();
    const roots = [];
    let node = this;
    for (let i = 0; i < 12 && node; i++) {
      let root = null;
      try { root = node.getRootNode ? node.getRootNode() : null; } catch (e) {}
      if (!root) break;
      if (roots.indexOf(root) < 0) roots.push(root);
      if (root === document) break;
      node = root.host || null;
    }
    if (roots.indexOf(document) < 0) roots.push(document);
    const all = NexusDashboard._kioskRoots || (NexusDashboard._kioskRoots = new Set());
    roots.forEach(root => {
      try {
        let st = root.querySelector ? root.querySelector('style[data-ad-kiosk="1"]') : null;
        if (!st) {
          st = document.createElement('style');
          st.setAttribute('data-ad-kiosk', '1');
          st.textContent = css;
          const target = root === document ? (document.head || document.documentElement) : root;
          if (target) target.appendChild(st);
        } else if (st.textContent !== css) {
          st.textContent = css;
        }
        all.add(root);
        if (this._kioskRoots.indexOf(root) < 0) this._kioskRoots.push(root);
      } catch (e) {}
    });
  }

  _removeKioskStyles() {
    const all = NexusDashboard._kioskRoots;
    const list = [];
    if (all && all.size) all.forEach(r => { if (list.indexOf(r) < 0) list.push(r); });
    (this._kioskRoots || []).forEach(r => { if (list.indexOf(r) < 0) list.push(r); });
    if (typeof document !== 'undefined' && list.indexOf(document) < 0) list.push(document);
    list.forEach(root => {
      try {
        if (!root || !root.querySelectorAll) return;
        root.querySelectorAll('style[data-ad-kiosk="1"]').forEach(st => {
          if (st.parentNode) st.parentNode.removeChild(st);
        });
      } catch (e) {}
    });
    if (all) all.clear();
    this._kioskRoots = [];
    try { this.setAttribute('data-kiosk', 'off'); } catch (e) {}
    try {
      if (typeof document !== 'undefined' && document.documentElement) document.documentElement.setAttribute('data-agent-kiosk', 'off');
    } catch (e) {}
  }

  _localPrefKey(name) {
    return this._docLocalKey('page') + ':' + name;
  }

  _localPref(name) {
    try { return localStorage.getItem(this._localPrefKey(name)) || ''; } catch (e) { return ''; }
  }

  _setLocalPref(name, value) {
    try {
      if (value == null || value === '') localStorage.removeItem(this._localPrefKey(name));
      else localStorage.setItem(this._localPrefKey(name), String(value));
    } catch (e) {}
  }

  _layoutPresetSelection() {
    const local = this._localPref('layout_preset');
    if (local === 'auto' || LAYOUT_PRESETS.some(p => p.id === local)) return local;
    const cfg = this._config && this._config.layout_preset;
    if (cfg === 'auto' || LAYOUT_PRESETS.some(p => p.id === cfg)) return cfg;
    return 'auto';
  }

  _densitySelection() {
    const local = this._localPref('density');
    if (DENSITY_VALUES.indexOf(local) >= 0) return local;
    const cfg = this._config && this._config.density;
    if (DENSITY_VALUES.indexOf(cfg) >= 0) return cfg;
    return 'auto';
  }

  _autoPresetId(w, h) {
    if (w <= 480) {
      if (w <= 360) return '3-6_wall_micro';
      if (h > w * 1.05) return '3-6_mobile_flow';
      return '3-6_mini_landscape';
    }
    if (w <= 1024) {
      if (h > w * 1.1) return '7-10_portrait_wall';
      if (w <= 820) return '7-10_kiosk_balanced';
      return '7-10_hero_split';
    }
    const ratio = h > 0 ? w / h : 16 / 9;
    if (ratio >= 2.1) return '11-27_ultrawide_master';
    if (w >= 1500 || (w >= 1200 && h >= 720)) return '11-27_control_room';
    return '11-27_bento_3col';
  }

  _isPhoneViewport(w, h) {
    if (!(w > 0)) return false;
    if (w <= 600) return true;
    if (!(h > 0) || h > 600 || w > 1000 || w / h < 1.5) return false;
    try {
      if (typeof window !== 'undefined' && typeof window.matchMedia === 'function' &&
          window.matchMedia('(pointer: coarse)').matches) return true;
      if (typeof window !== 'undefined' && window.screen) {
        const sw = Number(window.screen.width) || 0;
        const sh = Number(window.screen.height) || 0;
        if (sw > 0 && sh > 0 && Math.min(sw, sh) <= 600) return true;
      }
    } catch (e) {}
    return false;
  }

  _isPhoneFlow() {
    return !!(this._resp && this._resp.phone);
  }

  _phoneOrderMap() {
    const list = ((this._state && this._state.instances) || []).slice();
    list.sort((a, b) => {
      const la = (a && a.layout) || {};
      const lb = (b && b.layout) || {};
      const ay = Number(la.y) || 0, by = Number(lb.y) || 0;
      if (ay !== by) return ay - by;
      const ax = Number(la.x) || 0, bx = Number(lb.x) || 0;
      if (ax !== bx) return ax - bx;
      const az = Number(la.z) || 0, bz = Number(lb.z) || 0;
      if (az !== bz) return az - bz;
      return String(a && a.id || '').localeCompare(String(b && b.id || ''));
    });
    const map = {};
    list.forEach((it, i) => { if (it && it.id) map[it.id] = i; });
    return map;
  }

  _getResponsive() {
    const rect = this.getBoundingClientRect ? this.getBoundingClientRect() : null;
    let w = this._respW || this.clientWidth || (rect && rect.width) || 0;
    let h = this._respH || this.clientHeight || (rect && rect.height) || 0;
    if (!(w > 0) && typeof window !== 'undefined') w = window.innerWidth || 1024;
    if (!(h > 0) && typeof window !== 'undefined') h = window.innerHeight || 768;
    const s = (this._shared && this._shared.sidebar) || defaultSharedState().sidebar;
    const phone = this._isPhoneViewport(w, h);
    const orientation = h > w * 1.05 ? 'portrait' : 'landscape';

    const presetSel = this._layoutPresetSelection();
    const presetManual = presetSel !== 'auto';
    const preset = presetManual ? presetSel : this._autoPresetId(w, h);

    const densitySel = this._densitySelection();
    const autoDensity = phone ? 'standard' : (w <= 480 ? 'compact' : (w <= 1024 ? 'standard' : 'expanded'));
    const density = densitySel === 'auto' ? autoDensity : densitySel;

    const autoAdapt = s.autoFormat !== false;
    let format = s.format === 'large' ? 'large' : 'minimal';
    let position = ['left', 'right', 'top', 'bottom'].indexOf(s.position) >= 0 ? s.position : 'left';
    if (phone) {
      format = 'minimal';
      const phonePref = s.phonePosition;
      position = phonePref === 'top' || phonePref === 'bottom'
        ? phonePref
        : (orientation === 'portrait' ? 'bottom' : 'top');
    } else if (autoAdapt) {
      if (w <= 480) {
        format = 'minimal';
        if (position === 'left' || position === 'right') {
          position = preset === '3-6_mobile_flow' ? 'bottom' : 'top';
        }
      } else if (w <= 1024) {
        format = 'minimal';
        if (preset === '7-10_portrait_wall' && (position === 'left' || position === 'right')) position = 'top';
      } else {
        format = 'large';
        if (h > 0 && h < 420) format = 'minimal';
      }
    }
    return {
      w: w,
      h: h,
      orientation: orientation,
      preset: preset,
      presetManual: presetManual,
      density: density,
      densityManual: densitySel !== 'auto',
      format: format,
      position: position,
      phone: phone,
      layoutMode: phone ? 'phone' : 'grid'
    };
  }

  _respInfoText() {
    const r = this._getResponsive();
    return 'Contenitore ' + Math.round(r.w) + '×' + Math.round(r.h) + ' px (' + r.orientation + ')' +
      (r.phone ? ' · smartphone (card a colonna)' : '') +
      ' · preset ' + r.preset + (r.presetManual ? ' (forzato)' : ' (auto)') +
      ' · densità ' + r.density + ' · sidebar ' + r.format + '/' + r.position;
  }

  _updateRespInfo() {
    if (!this._built || !this.shadowRoot) return;
    const el = this.shadowRoot.querySelector('[data-ref="respInfo"]');
    if (el) el.textContent = this._respInfoText();
  }

  _syncPhoneHostHeight(rect) {
    try {
      if (typeof window === 'undefined') return;
      const vv = window.visualViewport;
      const vh = (vv && vv.height > 0) ? vv.height : (window.innerHeight || 0);
      const w = (rect && rect.width) || this.clientWidth || window.innerWidth || 0;
      const phone = this._isPhoneViewport(w, vh || (rect && rect.height) || 0);
      if (!phone) {
        if (this.style.height) this.style.height = '';
        return;
      }
      if (!(vh > 100)) return;
      const top = rect && isFinite(rect.top) ? Math.max(0, rect.top) : 0;
      const target = Math.max(240, Math.round(vh - top));
      const cur = rect && rect.height ? rect.height : 0;
      const curCss = this.style.height;
      if (Math.abs(cur - target) > 1 || (curCss && curCss !== target + 'px')) {
        this.style.height = target + 'px';
      }
    } catch (e) {}
  }

  _applyResponsive(force) {
    if (!this._built) return;
    const pre = this.getBoundingClientRect ? this.getBoundingClientRect() : null;
    this._syncPhoneHostHeight(pre);
    const fresh = this.getBoundingClientRect ? this.getBoundingClientRect() : pre;
    if (fresh && fresh.width > 0 && fresh.height > 0) {
      this._respW = fresh.width;
      this._respH = fresh.height;
    }
    const r = this._getResponsive();
    this._resp = r;
    const modeChanged = this._effMode !== r.layoutMode;
    this._effMode = r.layoutMode;
    if (modeChanged && r.phone) this._cancelActiveDrag();
    const setAttrs = el => {
      if (!el) return;
      el.setAttribute('data-density', r.density);
      el.setAttribute('data-layout-preset', r.preset);
      el.setAttribute('data-layout-preset-mode', r.presetManual ? 'manual' : 'auto');
      el.setAttribute('data-layout-mode', r.layoutMode);
      el.setAttribute('data-orientation', r.orientation);
    };
    setAttrs(this);
    const page = this._q('page');
    setAttrs(page);
    if (page) {
      page.setAttribute('data-resp-w', String(Math.round(r.w)));
      page.setAttribute('data-resp-h', String(Math.round(r.h)));
    }
    const card = this.shadowRoot ? this.shadowRoot.querySelector('.empty-card') : null;
    if (card) card.setAttribute('data-density', r.density);
    if (force || modeChanged || this._effFormat !== r.format || this._effPos !== r.position) {
      this._renderSidebar();
      this._updateSidebarLive();
    }
    if (modeChanged) this._updateWidgets();
    this._syncGridMetrics();
    this._renderWireframeGuide();
    this._updateRespInfo();
  }

  _measureAndApply() {
    const pre = this.getBoundingClientRect ? this.getBoundingClientRect() : null;
    this._syncPhoneHostHeight(pre);
    this._syncModalViewport();
    const rect = this.getBoundingClientRect ? this.getBoundingClientRect() : pre;
    if (rect) {
      this._respW = rect.width || this.clientWidth || 0;
      this._respH = rect.height || this.clientHeight || 0;
    }
    this._applyResponsive();
  }

  _ensureResizeObserver() {
    if (this._ro || typeof ResizeObserver === 'undefined') return;
    try {
      this._ro = new ResizeObserver(entries => {
        const e = entries && entries[0];
        if (!e || !e.contentRect) return;
        const w = e.contentRect.width;
        const h = e.contentRect.height;
        if (Math.abs(w - this._respW) < 0.5 && Math.abs(h - this._respH) < 0.5) return;
        this._respW = w;
        this._respH = h;
        if (this._respTimer) return;
        this._respTimer = setTimeout(() => {
          this._respTimer = null;
          if (!this._built || !this.isConnected) return;
          this._applyResponsive();
        }, 0);
      });
      this._ro.observe(this);
    } catch (e) { this._ro = null; }
  }

  _q(id) {
    return this.shadowRoot.getElementById(id);
  }

  _esc(v) {
    return String(v == null ? '' : v).replace(/[&<>"']/g, c => ({
      '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
    }[c]));
  }

  _setRefs(name, value) {
    const txt = String(value == null ? '' : value);
    this.shadowRoot.querySelectorAll('[data-ref="' + name + '"]').forEach(n => {
      if (n.textContent !== txt) n.textContent = txt;
    });
  }

  _setNodeText(n, value) {
    if (!n) return;
    const txt = String(value == null ? '' : value);
    if (n.textContent !== txt) n.textContent = txt;
  }

  _setHtml(name, html) {
    const s = String(html == null ? '' : html);
    this.shadowRoot.querySelectorAll('[data-ref="' + name + '"]').forEach(n => {
      if (n._adHtml !== s) { n._adHtml = s; n.innerHTML = s; }
    });
  }

  _bgResolved(url) {
    const raw = validBgUrl(url);
    if (!raw) return '';
    if (raw.indexOf(BG_IDB_PREFIX) === 0) return this._bgObjUrls[raw] || '';
    return raw;
  }

  _ensureBgResolved(url) {
    const raw = validBgUrl(url);
    if (!raw || raw.indexOf(BG_IDB_PREFIX) !== 0) return Promise.resolve(raw || '');
    if (this._bgObjUrls[raw]) return Promise.resolve(this._bgObjUrls[raw]);
    if (this._bgLoads[raw]) return this._bgLoads[raw];
    const id = raw.slice(BG_IDB_PREFIX.length);
    const load = bgDbGet(id).then(blob => {
      delete this._bgLoads[raw];
      if (!blob) return '';
      const objUrl = URL.createObjectURL(blob);
      this._bgObjUrls[raw] = objUrl;
      this._refreshBgUsage();
      return objUrl;
    }).catch(() => {
      delete this._bgLoads[raw];
      return '';
    });
    this._bgLoads[raw] = load;
    return load;
  }

  _refreshBgUsage() {
    if (!this._built || !this._state) return;
    this._applyPageBackground();
    this._updateWidgets();
    if (!this.shadowRoot) return;
    this.shadowRoot.querySelectorAll('[data-bg-url]').forEach(el => {
      const raw = validBgUrl(el.getAttribute('data-bg-url'));
      const resolved = this._bgResolved(raw);
      el.style.backgroundImage = resolved ? this._bgCss(resolved) : '';
    });
    this.shadowRoot.querySelectorAll('[data-icon-url]').forEach(el => {
      const raw = validIconVal(el.getAttribute('data-icon-url'));
      const resolved = this._bgResolved(raw);
      if (resolved && el.getAttribute('src') !== resolved) el.setAttribute('src', resolved);
    });
  }

  _bgCss(url) {
    const raw = validBgUrl(url);
    if (!raw) return '';
    if (/^linear-gradient\(/i.test(raw)) return raw;
    const resolved = this._bgResolved(raw);
    if (!resolved) return '';
    return 'url("' + String(resolved).replace(/"/g, '%22') + '")';
  }

  _applyPageBackground() {
    const page = this._q('page');
    if (!page) return;
    if (!this._state) return;
    const rawUrl = validBgUrl(this._state.canvas.background || validBgUrl(this._config && this._config.background) || '');
    if (rawUrl.indexOf(BG_IDB_PREFIX) === 0) this._ensureBgResolved(rawUrl);
    const url = this._bgResolved(rawUrl);
    if (url) {
      const trRaw = Number(this._state.canvas.backgroundTransparency);
      const tr = isFinite(trRaw) ? clamp(trRaw, 0, 100) : 80;
      const veil = 1 - tr / 100;
      const veilRgba = a => 'rgba(8,12,22,' + (a * veil).toFixed(3) + ')';
      page.style.setProperty('--page-veil', veil.toFixed(3));
      page.style.backgroundImage = 'linear-gradient(90deg, ' + veilRgba(0.72) + ' 0%, ' + veilRgba(0.32) + ' 45%, ' + veilRgba(0.06) + ' 72%, ' + veilRgba(0.42) + ' 100%), ' + this._bgCss(url);
      page.style.backgroundSize = 'cover';
      page.style.backgroundPosition = 'center';
      page.classList.add('has-bg');
    } else {
      page.style.removeProperty('--page-veil');
      page.style.backgroundImage = '';
      page.style.backgroundSize = '';
      page.style.backgroundPosition = '';
      page.classList.remove('has-bg');
    }
    this._applyLayoutMode();
  }

  _wireframeCustomSchemas() {
    const wf = (this._state && this._state.wireframe) || {};
    return Array.isArray(wf.customSchemas) ? wf.customSchemas : [];
  }

  _wireframeById(id) {
    return WIREFRAME_SCHEMAS.find(s => s.id === id) || this._wireframeCustomSchemas().find(s => s.id === id) || null;
  }

  _wireframeActive() {
    const wf = (this._state && this._state.wireframe) || {};
    const base = this._wireframeById(wf.wireframeId);
    if (!base) return null;
    const custom = Array.isArray(wf.slots);
    const slots = custom ? clone(wf.slots) : clone(base.slots || []);
    return Object.assign({}, base, { slots: slots, custom: custom });
  }

  _wireframeCatLabel(cat) {
    const c = WIREFRAME_CATEGORIES.find(x => x.id === cat);
    return c ? c.label : cat;
  }

  _wireframePreviewSvg(schema) {
    const gid = 'wf-grad-' + schema.id;
    const rects = (schema.slots || []).map(s => {
      const x = 4 + s.x * 152;
      const y = 4 + s.y * 88;
      const w = Math.max(2, s.w * 152);
      const h = Math.max(2, s.h * 88);
      return '<rect x="' + x.toFixed(1) + '" y="' + y.toFixed(1) + '" width="' + w.toFixed(1) + '" height="' + h.toFixed(1) + '" rx="3" fill="url(#' + gid + ')" fill-opacity="0.55" stroke="rgba(186,230,253,0.75)" stroke-width="0.9"/>';
    }).join('');
    return '<svg class="wf-svg" viewBox="0 0 160 96" aria-hidden="true" focusable="false">' +
      '<defs><linearGradient id="' + gid + '" x1="0" y1="0" x2="1" y2="1">' +
        '<stop offset="0" stop-color="#38bdf8"/><stop offset="1" stop-color="#6366f1"/>' +
      '</linearGradient></defs>' +
      '<rect x="1" y="1" width="158" height="94" rx="7" fill="rgba(8,13,24,0.55)" stroke="rgba(148,163,184,0.2)"/>' +
      rects + '</svg>';
  }

  _wireframeCardHtml(schema, active) {
    const n = (schema.slots || []).length;
    const tag = schema.origin === 'blank' ? ' · da zero' : (schema.cloned ? ' · clonato' : (schema.custom ? ' · personalizzato' : ''));
    return '<button type="button" class="wf-card' + (active ? ' active' : '') + '" data-wf-pick="' + this._esc(schema.id) + '" aria-pressed="' + (active ? 'true' : 'false') + '">' +
      '<span class="wf-thumb">' + this._wireframePreviewSvg(schema) + '</span>' +
      '<span class="wf-meta"><span class="wf-name">' + this._esc(schema.label) + '</span>' +
      '<span class="wf-sub">' + n + ' slot · ' + this._esc(this._wireframeCatLabel(schema.cat)) + tag + '</span></span>' +
    '</button>';
  }

  _wireframeGalleryHtml() {
    const cat = this._wireframeCat || 'all';
    const wf = (this._state && this._state.wireframe) || {};
    const saved = wf.savedSchemas && typeof wf.savedSchemas === 'object' ? wf.savedSchemas : {};
    const customList = this._wireframeCustomSchemas();
    const customIds = {};
    customList.forEach(s => { customIds[s.id] = 1; });
    const list = WIREFRAME_SCHEMAS.concat(customList).filter(s => cat === 'all' || s.cat === cat);
    return list.map(s => {
      const isCustomSchema = !!customIds[s.id];
      const hasCustom = Array.isArray(saved[s.id]);
      const eff = Object.assign({}, s,
        hasCustom ? { slots: saved[s.id], custom: true } : {},
        isCustomSchema ? { custom: true, cloned: s.origin !== 'blank', origin: s.origin || 'clone' } : {});
      return this._wireframeCardHtml(eff, s.id === wf.wireframeId);
    }).join('');
  }

  _refreshWireframeGallery() {
    const cats = this._q('setWireframeCats');
    if (cats) cats.innerHTML = this._wireframeCatsHtml();
    const gal = this._q('setWireframeGallery');
    if (gal) gal.innerHTML = this._wireframeGalleryHtml();
    this._syncWireframeSettingsUi();
  }

  _wireframeCatsHtml() {
    const cat = this._wireframeCat || 'all';
    const allSchemas = WIREFRAME_SCHEMAS.concat(this._wireframeCustomSchemas());
    return WIREFRAME_CATEGORIES.map(c => {
      const count = c.id === 'all' ? allSchemas.length : allSchemas.filter(s => s.cat === c.id).length;
      const active = c.id === cat;
      return '<button type="button" class="wf-cat' + (active ? ' active' : '') + '" data-wf-cat="' + c.id + '" aria-pressed="' + (active ? 'true' : 'false') + '">' +
        this._esc(c.label) + ' <span>' + count + '</span></button>';
    }).join('');
  }

  _wireframeMsg(text, isErr) {
    const el = this._q('setWireframeMsg');
    if (!el) return;
    el.textContent = text || '';
    el.classList.toggle('warn', !!isErr);
  }

  _syncWireframeSettingsUi() {
    const body = this.shadowRoot;
    if (!body) return;
    const wf = (this._state && this._state.wireframe) || {};
    const schema = this._wireframeById(wf.wireframeId);
    const active = this._wireframeActive();
    const guide = body.querySelector('#setWireframeGuide');
    if (guide) guide.checked = !!wf.showWireframeGuide;
    const cur = body.querySelector('#setWireframeCurrent');
    if (cur) cur.textContent = active ? active.label + (active.custom ? ' · personalizzato' : '') : 'Nessuna guida / Libero';
    body.querySelectorAll('[data-wf-cat]').forEach(btn => {
      const activeCat = btn.getAttribute('data-wf-cat') === (this._wireframeCat || 'all');
      btn.classList.toggle('active', activeCat);
      btn.setAttribute('aria-pressed', activeCat ? 'true' : 'false');
    });
    body.querySelectorAll('[data-wf-pick]').forEach(card => {
      const activeCard = !!schema && card.getAttribute('data-wf-pick') === schema.id;
      card.classList.toggle('active', activeCard);
      card.setAttribute('aria-pressed', activeCard ? 'true' : 'false');
    });
    const free = body.querySelector('#setWireframeFree');
    if (free) free.disabled = !schema && !wf.showWireframeGuide;
    const snap = body.querySelector('#setWireframeSnap');
    if (snap) {
      snap.checked = wf.snapToSchema !== false;
      snap.disabled = !schema;
    }
    const lock = body.querySelector('#setWireframeSchemaLock');
    if (lock) {
      lock.checked = !!wf.schemaLocked;
      lock.disabled = !schema;
    }
    const edit = body.querySelector('#setWireframeEdit');
    if (edit) {
      edit.disabled = !schema || (!!wf.schemaLocked && !this._wireframeEditing);
      edit.classList.toggle('active', !!this._wireframeEditing);
      edit.setAttribute('aria-pressed', this._wireframeEditing ? 'true' : 'false');
      edit.textContent = this._wireframeEditing ? 'Fine modifica schema' : 'Modifica schema';
      edit.title = !schema ? 'Seleziona prima uno schema wireframe' : (wf.schemaLocked ? 'Sblocca lo schema per modificarne gli slot' : 'Sposta, ridimensiona, aggiungi o elimina gli slot della guida');
    }
    const newSchema = body.querySelector('#setWireframeNew');
    if (newSchema) {
      newSchema.disabled = this._wireframeCustomSchemas().length >= 30;
      newSchema.title = newSchema.disabled ? 'Limite massimo di 30 schemi personalizzati raggiunto' : 'Crea un nuovo schema vuoto in “Personalizzati” da compilare con Aggiungi riquadro';
    }
    const cloneSchema = body.querySelector('#setWireframeClone');
    if (cloneSchema) {
      cloneSchema.disabled = !schema;
      cloneSchema.title = !schema ? 'Seleziona prima uno schema wireframe da clonare' : 'Crea una copia personalizzabile di questo schema senza modificare l\'originale';
    }
    const deleteSchema = body.querySelector('#setWireframeDelete');
    if (deleteSchema) {
      const isClonedActive = !!schema && this._wireframeCustomSchemas().some(s => s.id === schema.id);
      const savedMap = wf.savedSchemas && typeof wf.savedSchemas === 'object' ? wf.savedSchemas : {};
      const isModifiedPreset = !!schema && !isClonedActive && (Array.isArray(wf.slots) || Array.isArray(savedMap[schema.id]));
      deleteSchema.disabled = !isClonedActive && !isModifiedPreset;
      deleteSchema.title = isClonedActive
        ? 'Elimina definitivamente questo schema personalizzato'
        : (isModifiedPreset
          ? 'Elimina la personalizzazione e ripristina il preset originale'
          : 'Seleziona uno schema personalizzato o clonato da eliminare');
    }
    const addSlot = body.querySelector('#setWireframeAdd');
    if (addSlot) {
      addSlot.disabled = !active || !!wf.schemaLocked;
      addSlot.title = !active ? 'Seleziona prima uno schema wireframe' : (wf.schemaLocked ? 'Sblocca lo schema per aggiungere riquadri' : 'Inserisci un nuovo riquadro nella guida');
    }
    const saveSlots = body.querySelector('#setWireframeSave');
    if (saveSlots) {
      saveSlots.disabled = !active || !!wf.schemaLocked;
      saveSlots.title = !active ? 'Seleziona prima uno schema wireframe' : (wf.schemaLocked ? 'Sblocca lo schema per salvare i riquadri personalizzati' : 'Salva i riquadri personalizzati per questo schema');
    }
    const reset = body.querySelector('#setWireframeReset');
    if (reset) {
      reset.disabled = !active || !active.custom || !!wf.schemaLocked;
      reset.title = !active || !active.custom ? 'Lo schema selezionato usa già il preset originale' : (wf.schemaLocked ? 'Sblocca lo schema per ripristinare il preset' : 'Ripristina gli slot originali dello schema');
    }
    const apply = body.querySelector('#setWireframeApply');
    if (apply) {
      const hasWidgets = !!(this._state && (this._state.instances || []).length);
      apply.disabled = !schema || !hasWidgets;
      apply.title = !schema ? 'Seleziona prima uno schema wireframe' : (!hasWidgets ? 'Aggiungi almeno un widget alla scheda' : 'Riorganizza i widget secondo lo schema selezionato');
    }
    const undo = body.querySelector('#setWireframeUndo');
    if (undo) undo.disabled = !this._wireframeUndoAvailable();
  }

  _wireframeUndoAvailable() {
    const key = this._cardKey();
    return this._wireframeUndoStack.some(e => e && e.key === key);
  }

  _selectWireframe(id) {
    if (!this._isAdmin()) return;
    const schema = this._wireframeById(id);
    const prevId = this._state && this._state.wireframe ? this._state.wireframe.wireframeId : '';
    const same = !!schema && prevId === schema.id;
    if (!schema) this._wireframeEditing = false;
    const savedMap = (this._state && this._state.wireframe && this._state.wireframe.savedSchemas) || {};
    let restoredCustom = false;
    this._commitDoc('page', p => {
      p.wireframe = p.wireframe || { wireframeId: '', showWireframeGuide: false, savedSchemas: {} };
      const saved = schema && Array.isArray(savedMap[schema.id]) ? clone(savedMap[schema.id]) : null;
      if (!schema || !same) p.wireframe.schemaLocked = false;
      if (!schema) {
        p.wireframe.slots = null;
      } else if (same && Array.isArray(p.wireframe.slots)) {
        p.wireframe.slots = clone(p.wireframe.slots);
        restoredCustom = true;
      } else if (saved) {
        p.wireframe.slots = saved;
        restoredCustom = true;
      } else {
        p.wireframe.slots = null;
      }
      p.wireframe.wireframeId = schema ? schema.id : '';
      p.wireframe.showWireframeGuide = !!schema;
      if (schema && Array.isArray(p.wireframe.slots)) {
        p.wireframe.savedSchemas = Object.assign({}, p.wireframe.savedSchemas || {});
        p.wireframe.savedSchemas[schema.id] = clone(p.wireframe.slots);
      }
    });
    this._syncWireframeSettingsUi();
    this._renderWireframeGuide();
    if (schema) this._wireframeMsg('Schema selezionato: ' + schema.label + (restoredCustom ? ' (riquadri personalizzati ripristinati)' : '') + '. Premi “Applica schema ai widget” per riorganizzare.', false);
    else this._wireframeMsg('Guida rimossa: layout libero.', false);
  }

  _newWireframeSchema() {
    if (!this._isAdmin() || !this._state) return;
    const existing = this._wireframeCustomSchemas();
    if (existing.length >= 30) {
      this._wireframeMsg('Limite massimo di 30 schemi personalizzati raggiunto.', true);
      this._syncWireframeSettingsUi();
      return;
    }
    const id = uid('custom');
    const labels = {};
    existing.forEach(s => { if (s && s.label) labels[s.label] = 1; });
    let label = 'Nuovo schema';
    let n = 2;
    while (labels[label]) label = 'Nuovo schema ' + (n++);
    this._wireframeEditing = false;
    this._wireframeCat = 'personalizzati';
    this._commitDoc('page', p => {
      const w = p.wireframe = p.wireframe || { wireframeId: '', showWireframeGuide: false, savedSchemas: {}, customSchemas: [] };
      const customList = Array.isArray(w.customSchemas) ? clone(w.customSchemas) : [];
      customList.push({ id: id, label: label, cat: 'personalizzati', slots: [], origin: 'blank' });
      w.customSchemas = customList;
      w.savedSchemas = Object.assign({}, w.savedSchemas || {});
      w.savedSchemas[id] = [];
      w.wireframeId = id;
      w.slots = [];
      w.showWireframeGuide = true;
      w.schemaLocked = false;
    });
    this._applyLayoutMode();
    this._refreshWireframeGallery();
    this._renderWireframeGuide();
    this._wireframeMsg('Nuovo schema “' + label + '” creato da zero. Premi “Aggiungi riquadro” per inserire gli slot, poi salva.', false);
  }

  _cloneWireframeSchema() {
    if (!this._isAdmin() || !this._state) return;
    const active = this._wireframeActive();
    if (!active) {
      this._wireframeMsg('Seleziona prima uno schema wireframe da clonare.', true);
      this._syncWireframeSettingsUi();
      return;
    }
    const wf = this._state.wireframe || {};
    const existing = this._wireframeCustomSchemas();
    if (existing.length >= 30) {
      this._wireframeMsg('Limite massimo di 30 schemi clonati raggiunto.', true);
      return;
    }
    const slots = clone(active.slots || []);
    const id = uid('custom');
    const baseLabel = String(active.label || 'Schema').replace(/\s*\(copia(?:\s*\d+)?\)$/i, '').trim().slice(0, 44) || 'Schema';
    const labels = {};
    existing.forEach(s => { if (s && s.label) labels[s.label] = 1; });
    let label = baseLabel + ' (copia)';
    let n = 2;
    while (labels[label]) label = baseLabel + ' (copia ' + (n++) + ')';
    this._wireframeEditing = false;
    this._wireframeCat = 'personalizzati';
    this._commitDoc('page', p => {
      const w = p.wireframe = p.wireframe || { wireframeId: '', showWireframeGuide: false, savedSchemas: {}, customSchemas: [] };
      const customList = Array.isArray(w.customSchemas) ? clone(w.customSchemas) : [];
      customList.push({ id: id, label: label, cat: 'personalizzati', slots: clone(slots), origin: 'clone' });
      w.customSchemas = customList;
      w.savedSchemas = Object.assign({}, w.savedSchemas || {});
      w.savedSchemas[id] = clone(slots);
      w.wireframeId = id;
      w.slots = clone(slots);
      w.showWireframeGuide = true;
      w.schemaLocked = false;
    });
    this._applyLayoutMode();
    this._refreshWireframeGallery();
    this._renderWireframeGuide();
    this._wireframeMsg('Schema clonato come “' + label + '”. Modificalo con “Modifica schema” e salva i riquadri personalizzati.', false);
  }

  _deleteWireframeSchema() {
    if (!this._isAdmin() || !this._state) return;
    const wf = this._state.wireframe || {};
    const id = wf.wireframeId || '';
    const customList = this._wireframeCustomSchemas();
    const target = customList.find(s => s.id === id);
    const savedMap = wf.savedSchemas && typeof wf.savedSchemas === 'object' ? wf.savedSchemas : {};
    const hasPresetCustom = !target && !!id && (Array.isArray(wf.slots) || Array.isArray(savedMap[id]));
    if (!target && !hasPresetCustom) {
      this._wireframeMsg('Seleziona uno schema personalizzato o clonato da eliminare.', true);
      this._syncWireframeSettingsUi();
      return;
    }
    this._wireframeEditing = false;
    if (target) {
      const remaining = customList.filter(s => s.id !== id).length;
      if (!remaining) this._wireframeCat = 'all';
      this._commitDoc('page', p => {
        const w = p.wireframe = p.wireframe || { wireframeId: '', showWireframeGuide: false, savedSchemas: {}, customSchemas: [] };
        w.customSchemas = (Array.isArray(w.customSchemas) ? w.customSchemas : []).filter(s => s && s.id !== id);
        if (w.savedSchemas && typeof w.savedSchemas === 'object') delete w.savedSchemas[id];
        w.wireframeId = '';
        w.slots = null;
        w.showWireframeGuide = false;
        w.schemaLocked = false;
      });
      this._applyLayoutMode();
      this._refreshWireframeGallery();
      this._renderWireframeGuide();
      this._wireframeMsg('Schema clonato “' + target.label + '” eliminato. Guida rimossa: layout libero.', false);
      return;
    }
    const preset = this._wireframeById(id);
    this._commitDoc('page', p => {
      const w = p.wireframe = p.wireframe || { wireframeId: '', showWireframeGuide: false, savedSchemas: {}, customSchemas: [] };
      if (w.savedSchemas && typeof w.savedSchemas === 'object') delete w.savedSchemas[id];
      w.slots = null;
    });
    this._applyLayoutMode();
    this._refreshWireframeGallery();
    this._renderWireframeGuide();
    this._wireframeMsg('Personalizzazione eliminata: ripristinato il preset “' + ((preset && preset.label) || id) + '”.', false);
  }

  _setWireframeGuide(on) {
    if (!this._isAdmin()) return;
    this._commitDoc('page', p => {
      p.wireframe = p.wireframe || { wireframeId: '', showWireframeGuide: false };
      p.wireframe.showWireframeGuide = !!on;
    });
    this._syncWireframeSettingsUi();
    this._renderWireframeGuide();
    if (on && !(this._state && this._state.wireframe && this._state.wireframe.wireframeId)) {
      this._wireframeMsg('Seleziona uno schema per visualizzare la guida in modifica layout.', true);
    }
  }

  _setWireframeSnap(on) {
    if (!this._isAdmin()) return;
    this._commitDoc('page', p => {
      p.wireframe = p.wireframe || { wireframeId: '', showWireframeGuide: false };
      p.wireframe.snapToSchema = !!on;
    });
    this._syncWireframeSettingsUi();
    this._wireframeMsg(on
      ? 'Vincolo agli slot attivo: i widget si agganciano allo schema al rilascio.'
      : 'Vincolo agli slot disattivato: i widget restano liberi (la guida rimane visibile).', false);
  }

  _setWireframeSchemaLock(on) {
    if (!this._isAdmin()) return;
    const wf = (this._state && this._state.wireframe) || {};
    if (on && !this._wireframeActive()) {
      this._wireframeMsg('Seleziona prima uno schema wireframe.', true);
      this._syncWireframeSettingsUi();
      return;
    }
    const next = !!on;
    if (next) this._wireframeEditing = false;
    this._commitDoc('page', p => {
      p.wireframe = p.wireframe || { wireframeId: '', showWireframeGuide: false };
      p.wireframe.schemaLocked = next;
    });
    this._syncWireframeSettingsUi();
    this._renderWireframeGuide();
    this._wireframeMsg(next
      ? 'Schema bloccato: gli slot non possono essere spostati o ridimensionati.'
      : 'Schema sbloccato: puoi modificare gli slot con “Modifica schema”.', false);
  }

  _toggleWireframeEdit() {
    if (!this._isAdmin() || !this._layoutEditing) return;
    const active = this._wireframeActive();
    const wf = (this._state && this._state.wireframe) || {};
    if (!active) {
      this._wireframeMsg('Seleziona prima uno schema wireframe.', true);
      this._syncWireframeSettingsUi();
      return;
    }
    if (!this._wireframeEditing && wf.schemaLocked) {
      this._wireframeMsg('Schema bloccato: sbloccalo per modificarne gli slot.', true);
      this._syncWireframeSettingsUi();
      return;
    }
    this._cancelActiveDrag();
    this._cancelClonePick();
    this._closeClonePopover();
    this._wireframeEditing = !this._wireframeEditing;
    this._applyLayoutMode();
    this._wireframeMsg(this._wireframeEditing
      ? 'Modifica schema attiva: trascina un riquadro per spostarlo, ridimensionalo dalla maniglia, eliminalo con × oppure usa “Aggiungi riquadro”.'
      : 'Modifica schema conclusa.', false);
  }

  _resetWireframeSchema() {
    if (!this._isAdmin()) return;
    const active = this._wireframeActive();
    const wf = (this._state && this._state.wireframe) || {};
    if (!active || !active.custom) return;
    if (wf.schemaLocked) {
      this._wireframeMsg('Schema bloccato: sbloccalo per ripristinare il preset.', true);
      this._syncWireframeSettingsUi();
      return;
    }
    this._wireframeEditing = false;
    this._commitDoc('page', p => {
      p.wireframe = p.wireframe || { wireframeId: '', showWireframeGuide: false, savedSchemas: {} };
      p.wireframe.slots = null;
      if (p.wireframe.savedSchemas && typeof p.wireframe.savedSchemas === 'object') {
        delete p.wireframe.savedSchemas[active.id];
      }
    });
    this._renderWireframeGuide();
    this._refreshWireframeGallery();
    this._wireframeMsg('Slot ripristinati al preset “' + active.label + '”.', false);
  }

  _commitWireframeSlots(nextSlots, msg, isErr) {
    const active = this._wireframeActive();
    if (!active || !this._isAdmin()) return;
    const slots = clone(nextSlots || []);
    this._commitDoc('page', p => {
      const wf = p.wireframe = p.wireframe || { wireframeId: '', showWireframeGuide: false, savedSchemas: {} };
      wf.slots = clone(slots);
      wf.savedSchemas = Object.assign({}, wf.savedSchemas || {});
      wf.savedSchemas[active.id] = clone(slots);
    });
    this._syncWireframeSettingsUi();
    this._renderWireframeGuide();
    if (msg) this._wireframeMsg(msg, isErr);
  }

  _addWireframeSlot() {
    if (!this._isAdmin() || !this._state) return;
    const active = this._wireframeActive();
    if (!active) {
      this._wireframeMsg('Seleziona prima uno schema wireframe dalla galleria.', true);
      this._syncWireframeSettingsUi();
      return;
    }
    const wf = this._state.wireframe || {};
    if (wf.schemaLocked) {
      this._wireframeMsg('Schema bloccato: sbloccalo per aggiungere riquadri.', true);
      this._syncWireframeSettingsUi();
      return;
    }
    if (!this._wireframeEditing) {
      this._cancelActiveDrag();
      this._cancelClonePick();
      this._closeClonePopover();
      this._wireframeEditing = true;
      this._applyLayoutMode();
    }
    const base = Array.isArray(wf.slots) ? clone(wf.slots) : clone(active.slots || []);
    if (base.length >= 60) {
      this._wireframeMsg('Limite massimo di 60 riquadri raggiunto.', true);
      return;
    }
    const used = {};
    base.forEach(s => { if (s && s.label) used[s.label] = 1; });
    let num = base.length + 1;
    while (used['Riquadro ' + num]) num++;
    const w = 0.28;
    const h = 0.22;
    const step = base.length % 6;
    const shift = (step - 2.5) * 0.03;
    const r = v => Math.round(v * 1000) / 1000;
    base.push({
      x: r(clamp(0.5 - w / 2 + shift, 0, 1 - w)),
      y: r(clamp(0.5 - h / 2 + shift, 0, 1 - h)),
      w: w, h: h, label: 'Riquadro ' + num
    });
    this._commitWireframeSlots(base, 'Riquadro ' + num + ' aggiunto: trascinalo e ridimensionalo dalla maniglia. Salva i riquadri per mantenerlo.', false);
    this._refreshWireframeGallery();
  }

  _deleteWireframeSlot(idx) {
    if (!this._isAdmin() || !this._state) return;
    const wf = this._state.wireframe || {};
    if (wf.schemaLocked) {
      this._wireframeMsg('Schema bloccato: sbloccalo per eliminare riquadri.', true);
      this._syncWireframeSettingsUi();
      return;
    }
    if (!this._wireframeEditing) return;
    const active = this._wireframeActive();
    if (!active) return;
    const base = Array.isArray(wf.slots) ? clone(wf.slots) : clone(active.slots || []);
    if (!Number.isFinite(idx) || idx < 0 || idx >= base.length) return;
    const label = (base[idx] && base[idx].label) || ('Slot ' + (idx + 1));
    base.splice(idx, 1);
    this._commitWireframeSlots(base, 'Riquadro “' + label + '” eliminato.' + (base.length ? '' : ' Nessun riquadro rimasto: usa “Aggiungi riquadro” per crearne uno nuovo.'), false);
    this._refreshWireframeGallery();
  }

  _saveWireframeCustom() {
    if (!this._isAdmin() || !this._state) return;
    const active = this._wireframeActive();
    if (!active) {
      this._wireframeMsg('Seleziona prima uno schema wireframe.', true);
      this._syncWireframeSettingsUi();
      return;
    }
    const wf = this._state.wireframe || {};
    if (wf.schemaLocked) {
      this._wireframeMsg('Schema bloccato: sbloccalo per salvare i riquadri personalizzati.', true);
      this._syncWireframeSettingsUi();
      return;
    }
    const slots = clone(active.slots || []);
    const isCloned = this._wireframeCustomSchemas().some(s => s.id === active.id);
    this._commitWireframeSlots(slots, isCloned
      ? 'Schema “' + active.label + '” salvato (' + slots.length + ' riquadri).'
      : 'Riquadri personalizzati salvati per “' + active.label + '” (' + slots.length + ' riquadri).', false);
    this._refreshWireframeGallery();
  }

  _commitWireframeSlot(idx, box) {
    if (!this._isAdmin() || !this._state || !this._wireframeEditing) return;
    const wf = this._state.wireframe || {};
    if (wf.schemaLocked) return;
    const active = this._wireframeActive();
    if (!active) return;
    const base = Array.isArray(wf.slots) ? clone(wf.slots) : clone(active.slots || []);
    if (!base[idx] || !box) return;
    base[idx] = Object.assign({}, base[idx], {
      x: Math.round(clamp(Number(box.x) || 0, 0, 1) * 1000) / 1000,
      y: Math.round(clamp(Number(box.y) || 0, 0, 1) * 1000) / 1000,
      w: Math.round(clamp(Number(box.w) || 0.02, 0.02, 1) * 1000) / 1000,
      h: Math.round(clamp(Number(box.h) || 0.02, 0.02, 1) * 1000) / 1000
    });
    this._commitDoc('page', p => {
      const w = p.wireframe = Object.assign({}, p.wireframe || {}, { slots: base });
      w.savedSchemas = Object.assign({}, w.savedSchemas || {});
      w.savedSchemas[active.id] = clone(base);
    });
    this._syncWireframeSettingsUi();
    this._wireframeMsg('Riquadro ' + (idx + 1) + ' aggiornato. Applica lo schema o trascina i widget per allinearli.', false);
  }

  _onWireframeGuidePointerDown(ev) {
    if (!this._isAdmin() || !this._layoutEditing || !this._wireframeEditing) return;
    if (this._isPhoneFlow() || this._effMode === 'phone') return;
    if (ev.button !== undefined && ev.button !== 0) return;
    const wf = (this._state && this._state.wireframe) || {};
    if (wf.schemaLocked) return;
    const active = this._wireframeActive();
    if (!active || !active.slots || !active.slots.length) return;
    const target = ev.target && ev.target.closest ? ev.target : null;
    if (target && target.closest('[data-wf-slot-del]')) return;
    const slotEl = target ? target.closest('.wf-slot[data-wf-slot]') : null;
    if (!slotEl) return;
    const idx = Number(slotEl.getAttribute('data-wf-slot'));
    const base = Array.isArray(wf.slots) && wf.slots.length ? clone(wf.slots) : clone(active.slots);
    const s = base[idx];
    if (!s || !isFinite(idx)) return;
    const handle = target.closest('[data-wf-slot-handle]');
    const canvas = this._q('canvas');
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    ev.preventDefault();
    ev.stopPropagation();
    this._cancelActiveDrag();
    slotEl.classList.add(handle ? 'is-resizing' : 'is-moving');
    const start = { x: Number(s.x) * 100, y: Number(s.y) * 100, w: Number(s.w) * 100, h: Number(s.h) * 100 };
    const sx = ev.clientX, sy = ev.clientY;
    const MIN = 2;
    const roundHalf = v => Math.round(v * 2) / 2;
    const clampBox = (box, resize) => {
      if (resize) {
        const x = clamp(roundHalf(box.x), 0, 100 - MIN);
        const y = clamp(roundHalf(box.y), 0, 100 - MIN);
        return {
          x: x, y: y,
          w: clamp(roundHalf(box.w), MIN, 100 - x),
          h: clamp(roundHalf(box.h), MIN, 100 - y)
        };
      }
      const w = clamp(roundHalf(box.w), MIN, 100);
      const h = clamp(roundHalf(box.h), MIN, 100);
      return {
        x: clamp(roundHalf(box.x), 0, 100 - w),
        y: clamp(roundHalf(box.y), 0, 100 - h),
        w: w, h: h
      };
    };
    let moved = false;
    let last = clampBox(start, !!handle);
    const apply = box => {
      slotEl.style.left = box.x + '%';
      slotEl.style.top = box.y + '%';
      slotEl.style.width = box.w + '%';
      slotEl.style.height = box.h + '%';
    };
    const cleanup = () => {
      window.removeEventListener('pointermove', move);
      window.removeEventListener('pointerup', up);
      window.removeEventListener('pointercancel', up);
      slotEl.classList.remove('is-moving', 'is-resizing');
      if (this._activeDragCleanup === cleanup) this._activeDragCleanup = null;
    };
    const move = e => {
      if (!moved && Math.abs(e.clientX - sx) + Math.abs(e.clientY - sy) <= 2) return;
      moved = true;
      const dx = (e.clientX - sx) / rect.width * 100;
      const dy = (e.clientY - sy) / rect.height * 100;
      if (handle) {
        last = clampBox({ x: start.x, y: start.y, w: Math.max(MIN, start.w + dx), h: Math.max(MIN, start.h + dy) }, true);
      } else {
        last = clampBox({ x: start.x + dx, y: start.y + dy, w: start.w, h: start.h }, false);
      }
      apply(last);
    };
    const up = () => {
      cleanup();
      if (!moved) return;
      this._commitWireframeSlot(idx, { x: last.x / 100, y: last.y / 100, w: last.w / 100, h: last.h / 100 });
    };
    this._activeDragCleanup = cleanup;
    window.addEventListener('pointermove', move);
    window.addEventListener('pointerup', up);
    window.addEventListener('pointercancel', up);
  }

  _gridCells() {
    const raw = this._state && this._state.canvas && this._state.canvas.gridCells;
    const n = Number(raw);
    return GRID_FORMATS.indexOf(n) >= 0 ? n : 10;
  }

  _gridMetrics() {
    const canvas = (this._state && this._state.canvas) || {};
    const cols = this._gridCells();
    const shape = canvas.gridShape === 'square' ? 'square' : 'rect';
    let aspect = 1.6;
    if (shape === 'square') {
      const el = this._q('canvas');
      const rect = el && el.getBoundingClientRect ? el.getBoundingClientRect() : null;
      const w = el && el.clientWidth ? el.clientWidth : (rect ? rect.width : 0);
      const h = el && el.clientHeight ? el.clientHeight : (rect ? rect.height : 0);
      if (w > 0 && h > 0) aspect = clamp(w / h, 0.35, 4);
    }
    const rows = shape === 'square' ? Math.max(1, cols / aspect) : cols;
    return { shape: shape, cols: cols, rows: rows, stepX: 100 / cols, stepY: 100 / rows };
  }

  _syncGridMetrics() {
    const page = this._q('page');
    if (!page) return;
    const m = this._gridMetrics();
    const rawOpacity = this._state && this._state.canvas ? this._state.canvas.gridOpacity : 100;
    const opacity = isFinite(Number(rawOpacity)) ? clamp(Number(rawOpacity), 0, 100) : 100;
    page.setAttribute('data-grid-shape', m.shape);
    page.style.setProperty('--ad-grid-cols', String(m.cols));
    page.style.setProperty('--ad-grid-rows', m.rows.toFixed(4));
    page.style.setProperty('--ad-grid-step-x', m.stepX.toFixed(4) + '%');
    page.style.setProperty('--ad-grid-step-y', m.stepY.toFixed(4) + '%');
    page.style.setProperty('--ad-grid-opacity', (opacity / 100).toFixed(2));
  }

  _snapLayoutToGrid(layout) {
    if (!this._state || !this._layoutEditing) return layout;
    const canvas = this._state.canvas || {};
    if (canvas.snap === 'free') return layout;
    const metrics = this._gridMetrics();
    const stepX = metrics.stepX;
    const stepY = metrics.stepY;
    const snapX = v => Math.round((Number(v) || 0) / stepX) * stepX;
    const snapY = v => Math.round((Number(v) || 0) / stepY) * stepY;
    const x = clamp(snapX(layout.x), 0, 100 - stepX);
    const w = clamp(Math.max(stepX, snapX(layout.w)), stepX, Math.max(stepX, 100 - x));
    const y = Math.max(0, snapY(layout.y));
    const h = Math.max(stepY, snapY(layout.h));
    const r = v => Math.round(v * 100) / 100;
    return { x: r(x), y: r(y), w: r(w), h: r(h) };
  }

  _snapLayoutToWireframe(layout, inst) {
    if (!this._state || !this._layoutEditing) return layout;
    const wf = this._state.wireframe || {};
    if (!wf.showWireframeGuide) return layout;
    if (wf.snapToSchema === false) return layout;
    if (inst && inst.layout && inst.layout.freeFromSchema) return layout;
    const schema = this._wireframeActive();
    if (!schema || !schema.slots || !schema.slots.length) return layout;
    const cx = (Number(layout.x) || 0) + (Number(layout.w) || 0) / 2;
    const cy = (Number(layout.y) || 0) + (Number(layout.h) || 0) / 2;
    let best = null;
    let bestD = Infinity;
    schema.slots.forEach(s => {
      if (!s) return;
      const sx = (s.x + s.w / 2) * 100;
      const sy = (s.y + s.h / 2) * 100;
      const d = Math.pow(cx - sx, 2) + Math.pow(cy - sy, 2);
      if (d < bestD) { bestD = d; best = s; }
    });
    if (!best) return layout;
    return {
      x: Math.round(best.x * 1000) / 10,
      y: Math.round(best.y * 1000) / 10,
      w: Math.round(best.w * 1000) / 10,
      h: Math.round(best.h * 1000) / 10
    };
  }

  _applyWireframeSchema() {
    if (!this._isAdmin() || !this._state) return;
    const schema = this._wireframeActive();
    if (!schema) {
      this._wireframeMsg('Seleziona prima uno schema wireframe dalla galleria.', true);
      return;
    }
    const before = clone(this._state.instances || []);
    if (!before.length) {
      this._wireframeMsg('Aggiungi almeno un widget alla scheda prima di applicare uno schema.', true);
      return;
    }
    const sorted = before.slice().sort((a, b) => {
      const la = (a && a.layout) || {};
      const lb = (b && b.layout) || {};
      const ay = Number(la.y) || 0, by = Number(lb.y) || 0;
      if (ay !== by) return ay - by;
      const ax = Number(la.x) || 0, bx = Number(lb.x) || 0;
      if (ax !== bx) return ax - bx;
      const az = Number(la.z) || 0, bz = Number(lb.z) || 0;
      if (az !== bz) return az - bz;
      return String(a && a.id || '').localeCompare(String(b && b.id || ''));
    });
    const slots = schema.slots || [];
    const maxBottom = slots.length ? slots.reduce((m, s) => Math.max(m, s.y + s.h), 0) : 0;
    const exCols = 3;
    const exW = (1 - WF_GAP * (exCols - 1)) / exCols;
    const exH = 0.24;
    const layouts = {};
    sorted.forEach((inst, idx) => {
      let x, y, w, h;
      if (idx < slots.length) {
        const s = slots[idx];
        x = s.x; y = s.y; w = s.w; h = s.h;
      } else {
        const k = idx - slots.length;
        const row = Math.floor(k / exCols);
        const col = k % exCols;
        x = col * (exW + WF_GAP);
        y = maxBottom + WF_GAP + row * (exH + WF_GAP);
        w = exW; h = exH;
      }
      const pct = v => Math.round(v * 1000) / 10;
      layouts[inst.id] = Object.assign({}, inst.layout || {}, {
        x: pct(x), y: pct(y), w: pct(w), h: pct(h)
      });
    });
    this._wireframeUndoStack.push({ key: this._cardKey(), instances: before });
    if (this._wireframeUndoStack.length > 10) this._wireframeUndoStack.shift();
    this._commitDoc('page', p => {
      (p.instances || []).forEach(it => {
        if (it && layouts[it.id]) it.layout = layouts[it.id];
      });
      p.wireframe = Object.assign({}, p.wireframe || {}, { showWireframeGuide: true });
    });
    const extra = Math.max(0, sorted.length - slots.length);
    this._syncWireframeSettingsUi();
    this._wireframeMsg('Schema “' + schema.label + '” applicato a ' + sorted.length + ' widget.' +
      (extra ? ' ' + extra + ' extra accodati sotto lo schema: scorri il canvas.' : ''), false);
  }

  _undoWireframeLayout() {
    if (!this._isAdmin()) return;
    const key = this._cardKey();
    let item = null;
    for (let i = this._wireframeUndoStack.length - 1; i >= 0; i--) {
      if (this._wireframeUndoStack[i] && this._wireframeUndoStack[i].key === key) {
        item = this._wireframeUndoStack.splice(i, 1)[0];
        break;
      }
    }
    if (!item) return;
    this._commitDoc('page', p => {
      p.instances = clone(item.instances || []);
    });
    this._syncWireframeSettingsUi();
    this._wireframeMsg('Layout precedente ripristinato.', false);
  }

  _renderWireframeGuide() {
    const guide = this._q('wireframeGuide');
    if (!guide) return;
    const page = this._q('page');
    const phone = this._isPhoneFlow() || this._effMode === 'phone' || !!(page && page.getAttribute('data-layout-mode') === 'phone');
    const on = !!this._layoutEditing && this._isAdmin();
    const wf = (this._state && this._state.wireframe) || {};
    const schema = this._wireframeActive();
    const show = on && !phone && !!wf.showWireframeGuide && !!schema;
    guide.hidden = !show;
    if (!show) {
      if (guide._adWfKey) { guide.innerHTML = ''; guide._adWfKey = ''; }
      guide.className = 'wireframe-guide';
      guide.setAttribute('aria-hidden', 'true');
      return;
    }
    const editing = !!this._wireframeEditing && !wf.schemaLocked;
    const slots = schema.slots || [];
    const sig = slots.map(s => [s.x, s.y, s.w, s.h, s.label || ''].join(',')).join(';');
    const key = schema.id + '|' + (schema.custom ? 'c' : 'p') + '|' + (editing ? '1' : '0') + '|' + (wf.schemaLocked ? '1' : '0') + '|' + sig;
    guide.className = 'wireframe-guide' + (editing ? ' is-editing' : '');
    guide.setAttribute('aria-hidden', editing ? 'false' : 'true');
    if (guide._adWfKey === key) return;
    guide._adWfKey = key;
    const html = slots.map((s, i) => {
      if (!s) return '';
      const left = (s.x * 100).toFixed(1);
      const top = (s.y * 100).toFixed(1);
      const width = (s.w * 100).toFixed(1);
      const height = (s.h * 100).toFixed(1);
      const label = s.label || ('Slot ' + (i + 1));
      return '<div class="wf-slot" data-wf-slot="' + i + '" style="left:' + left + '%;top:' + top + '%;width:' + width + '%;height:' + height + '%">' +
        '<span class="wf-slot-tag">' + (i + 1) + ' · ' + this._esc(label) + '</span>' +
        (editing ? '<button type="button" class="wf-slot-del" data-wf-slot-del="' + i + '" title="Elimina riquadro" aria-label="Elimina riquadro ' + (i + 1) + '">×</button>' : '') +
        (editing ? '<span class="wf-slot-handle" data-wf-slot-handle title="Ridimensiona slot" aria-hidden="true"></span>' : '') +
      '</div>';
    }).join('');
    guide.innerHTML = '<div class="wf-guide-badge">' + this._esc(schema.label) + (schema.custom ? ' · personalizzato' : '') + ' · ' + slots.length + ' slot</div>' + html;
  }

  _setLayoutTab(tab) {
    const valid = ['add', 'screen', 'grid', 'wireframe'];
    const t = valid.indexOf(tab) >= 0 ? tab : '';
    this._layoutTab = t;
    if (!this.shadowRoot) return;
    this.shadowRoot.querySelectorAll('[data-layout-tab]').forEach(btn => {
      const active = btn.getAttribute('data-layout-tab') === t;
      btn.classList.toggle('active', active);
      btn.setAttribute('aria-selected', active ? 'true' : 'false');
      btn.setAttribute('tabindex', active ? '0' : '-1');
    });
    this.shadowRoot.querySelectorAll('[data-layout-panel]').forEach(panel => {
      panel.hidden = panel.getAttribute('data-layout-panel') !== t;
    });
  }

  _toggleLayoutTab(tab) {
    this._setLayoutTab(this._layoutTab === tab ? '' : tab);
  }

  _syncLayoutBarControls() {
    const st = this._state || {};
    const sb = (this._shared && this._shared.sidebar) || {};
    const lp = this._q('setLayoutPreset');
    if (lp) lp.value = this._layoutPresetSelection();
    const dn = this._q('setDensity');
    if (dn) dn.value = this._densitySelection();
    const af = this._q('setSbAutoFormat');
    if (af) af.checked = sb.autoFormat !== false;
    const hideSb = this._q('setHideSidebar');
    if (hideSb) hideSb.checked = !!st.sidebarHidden;
    const grid = this._q('layoutShowGrid');
    if (grid) grid.checked = !st.canvas || st.canvas.showGrid !== false;
    const gf = this._q('layoutGridFormat');
    if (gf) gf.value = String(this._gridCells());
    const gs = this._q('layoutGridShape');
    if (gs) gs.value = st.canvas && st.canvas.gridShape === 'square' ? 'square' : 'rect';
    const gtr = this._q('layoutGridTransparency');
    const rawGridOpacity = st.canvas && isFinite(Number(st.canvas.gridOpacity)) ? clamp(Number(st.canvas.gridOpacity), 0, 100) : 100;
    const gtrVal = Math.round(100 - rawGridOpacity);
    if (gtr) gtr.value = String(gtrVal);
    const gtrLbl = this._q('layoutGridTransparencyVal');
    if (gtrLbl) gtrLbl.textContent = gtrVal + '%';
    const snap = this._q('layoutSnap');
    if (snap) snap.value = st.canvas && st.canvas.snap === 'free' ? 'free' : 'grid';
    this._syncWireframeSettingsUi();
    this._setLayoutTab(this._layoutTab);
  }

  _bindLayoutBar() {
    if (!this.shadowRoot) return;
    this.shadowRoot.querySelectorAll('[data-layout-tab]').forEach(btn => {
      btn.addEventListener('click', () => this._toggleLayoutTab(btn.getAttribute('data-layout-tab')));
    });
    const addPanel = this._q('layoutPanel-add');
    if (addPanel) addPanel.addEventListener('click', ev => {
      const target = ev.target && ev.target.closest ? ev.target.closest('[data-add-widget]') : null;
      if (target) this._addWidget(target.getAttribute('data-add-widget'));
    });
    const grid = this._q('layoutShowGrid');
    if (grid) grid.addEventListener('change', () => {
      if (!this._isAdmin()) return;
      this._commitDoc('page', p => { p.canvas.showGrid = !!grid.checked; });
      this._syncLayoutBarControls();
    });
    const gridFmt = this._q('layoutGridFormat');
    if (gridFmt) gridFmt.addEventListener('change', () => {
      if (!this._isAdmin()) return;
      const cells = Number(gridFmt.value);
      if (GRID_FORMATS.indexOf(cells) < 0) return;
      this._commitDoc('page', p => {
        p.canvas.gridCells = cells;
        p.canvas.gridSize = 1 / cells;
      });
      this._applyLayoutMode();
      this._syncLayoutBarControls();
    });
    const gridShape = this._q('layoutGridShape');
    if (gridShape) gridShape.addEventListener('change', () => {
      if (!this._isAdmin()) return;
      this._commitDoc('page', p => { p.canvas.gridShape = gridShape.value === 'square' ? 'square' : 'rect'; });
      this._applyLayoutMode();
      this._syncLayoutBarControls();
    });
    const gridTransparency = this._q('layoutGridTransparency');
    if (gridTransparency) gridTransparency.addEventListener('input', () => {
      if (!this._isAdmin()) return;
      const tr = Math.round(clamp(Number(gridTransparency.value) || 0, 0, 100));
      this._commitDoc('page', p => { p.canvas.gridOpacity = 100 - tr; });
      const lbl = this._q('layoutGridTransparencyVal');
      if (lbl) lbl.textContent = tr + '%';
      this._syncGridMetrics();
    });
    const snap = this._q('layoutSnap');
    if (snap) snap.addEventListener('change', () => {
      if (!this._isAdmin()) return;
      this._commitDoc('page', p => { p.canvas.snap = snap.value === 'free' ? 'free' : 'grid'; });
      this._syncLayoutBarControls();
    });
    const selLayoutPreset = this._q('setLayoutPreset');
    if (selLayoutPreset) selLayoutPreset.addEventListener('change', () => {
      if (!this._isAdmin()) return;
      this._setLocalPref('layout_preset', selLayoutPreset.value);
      this._applyResponsive(true);
      this._syncLayoutBarControls();
    });
    const selDensity = this._q('setDensity');
    if (selDensity) selDensity.addEventListener('change', () => {
      if (!this._isAdmin()) return;
      this._setLocalPref('density', selDensity.value);
      this._applyResponsive(true);
      this._syncLayoutBarControls();
    });
    const autoFmt = this._q('setSbAutoFormat');
    if (autoFmt) autoFmt.addEventListener('change', () => {
      if (!this._isAdmin()) return;
      this._commitDoc('shared', s => { s.sidebar.autoFormat = !!autoFmt.checked; });
      this._syncLayoutBarControls();
    });
    const hideSb = this._q('setHideSidebar');
    if (hideSb) hideSb.addEventListener('change', () => {
      if (!this._isAdmin()) return;
      this._commitDoc('page', p => { p.sidebarHidden = !!hideSb.checked; });
      this._renderSidebar();
      this._syncLayoutBarControls();
    });
    const resetResp = this._q('setResetResponsive');
    if (resetResp) resetResp.addEventListener('click', () => {
      if (!this._isAdmin()) return;
      this._setLocalPref('layout_preset', '');
      this._setLocalPref('density', '');
      this._applyResponsive(true);
      this._syncLayoutBarControls();
    });
    const guide = this._q('setWireframeGuide');
    if (guide) guide.addEventListener('change', e => this._setWireframeGuide(!!e.target.checked));
    const wfSnap = this._q('setWireframeSnap');
    if (wfSnap) wfSnap.addEventListener('change', e => this._setWireframeSnap(!!e.target.checked));
    const schemaLock = this._q('setWireframeSchemaLock');
    if (schemaLock) schemaLock.addEventListener('change', e => this._setWireframeSchemaLock(!!e.target.checked));
    const apply = this._q('setWireframeApply');
    if (apply) apply.addEventListener('click', () => this._applyWireframeSchema());
    const undo = this._q('setWireframeUndo');
    if (undo) undo.addEventListener('click', () => this._undoWireframeLayout());
    const wfGuide = this._q('wireframeGuide');
    if (wfGuide) {
      wfGuide.addEventListener('pointerdown', ev => this._onWireframeGuidePointerDown(ev));
      wfGuide.addEventListener('click', ev => {
        const del = ev.target && ev.target.closest ? ev.target.closest('[data-wf-slot-del]') : null;
        if (!del) return;
        ev.preventDefault();
        ev.stopPropagation();
        this._deleteWireframeSlot(Number(del.getAttribute('data-wf-slot-del')));
      });
    }
    const newWf = this._q('setWireframeNew');
    if (newWf) newWf.addEventListener('click', () => this._newWireframeSchema());
    const cloneWf = this._q('setWireframeClone');
    if (cloneWf) cloneWf.addEventListener('click', () => this._cloneWireframeSchema());
    const deleteWf = this._q('setWireframeDelete');
    if (deleteWf) deleteWf.addEventListener('click', () => this._deleteWireframeSchema());
    const addSlot = this._q('setWireframeAdd');
    if (addSlot) addSlot.addEventListener('click', () => this._addWireframeSlot());
    const saveSlots = this._q('setWireframeSave');
    if (saveSlots) saveSlots.addEventListener('click', () => this._saveWireframeCustom());
    const wfPanel = this._q('setWireframePanel');
    if (wfPanel) wfPanel.addEventListener('click', ev => {
      const target = ev.target && ev.target.closest ? ev.target.closest('[data-wf-cat],[data-wf-pick],#setWireframeFree,#setWireframeEdit,#setWireframeReset') : null;
      if (!target) return;
      const cat = target.getAttribute('data-wf-cat');
      if (cat) {
        this._wireframeCat = cat || 'all';
        const cats = this._q('setWireframeCats');
        if (cats) cats.innerHTML = this._wireframeCatsHtml();
        const gal = this._q('setWireframeGallery');
        if (gal) gal.innerHTML = this._wireframeGalleryHtml();
        this._syncWireframeSettingsUi();
        return;
      }
      const pick = target.getAttribute('data-wf-pick');
      if (pick) { this._selectWireframe(pick); return; }
      if (target.id === 'setWireframeFree') this._selectWireframe('');
      else if (target.id === 'setWireframeEdit') this._toggleWireframeEdit();
      else if (target.id === 'setWireframeReset') this._resetWireframeSchema();
    });
    this._setLayoutTab(this._layoutTab);
  }

  _isAdmin() {
    const u = this._hass && this._hass.user;
    return !!(u && u.is_admin === true);
  }

  _applyLayoutMode() {
    const page = this._q('page');
    if (!page) return;
    const admin = this._isAdmin();
    const on = !!this._layoutEditing && admin;
    const sidebarOn = !!this._sidebarEditing && admin;
    const sbCfg = (this._shared && this._shared.sidebar) || {};
    const sbHidden = !!(this._state && this._state.sidebarHidden);
    const sbVisible = sbCfg.enabled !== false && !sbHidden;
    page.setAttribute('data-sb-enabled', sbVisible ? '1' : '0');
    page.setAttribute('data-sidebar-hidden', sbHidden ? 'on' : 'off');
    if (!on && this._layoutEditing) this._layoutEditing = false;
    const wfNow = (this._state && this._state.wireframe) || {};
    if (!on || wfNow.schemaLocked || !this._wireframeActive()) this._wireframeEditing = false;
    if (!sidebarOn && this._sidebarEditing) this._sidebarEditing = false;
    page.setAttribute('data-layout-edit', on ? 'on' : 'off');
    page.setAttribute('data-wf-edit', on && this._wireframeEditing ? 'on' : 'off');
    page.setAttribute('data-sidebar-edit', sidebarOn ? 'on' : 'off');
    page.setAttribute('data-user-readonly', admin ? 'off' : 'on');
    if (!on) {
      this._closeClonePopover();
      this._cancelClonePick();
    } else if (this._clonePick) {
      this._syncClonePickUi();
    }
    page.setAttribute('data-grid-cells', String(this._gridCells()));
    page.style.setProperty('--ad-grid-cells', String(this._gridCells()));
    const grid = on && (!this._state || this._state.canvas.showGrid !== false);
    page.setAttribute('data-grid', grid ? 'on' : 'off');
    const overflow = !!this._state && (this._state.instances || []).some(it => {
      const L = (it && it.layout) || {};
      return (Number(L.y) || 0) + (Number(L.h) || 0) > 100.5;
    });
    page.setAttribute('data-canvas-overflow', overflow ? 'on' : 'off');
    const emptyAdd = this._q('emptyAdd');
    if (emptyAdd) emptyAdd.hidden = !admin;
    const btn = this._q('layoutToggle');
    if (btn) {
      btn.classList.toggle('active', on);
      btn.setAttribute('aria-pressed', on ? 'true' : 'false');
      btn.title = 'Esci dalla modifica layout';
    }
    const seb = this._q('sidebarEditBar');
    if (seb) seb.hidden = !sidebarOn;
    if (!sidebarOn) this._closeSidebarOptions();
    const settingsBtn = this._q('canvasSettings');
    if (settingsBtn) settingsBtn.hidden = !admin || on || sidebarOn;
    const restoreBtn = this._q('sidebarRestore');
    if (restoreBtn) restoreBtn.hidden = !sbHidden || !sbVisible || on || sidebarOn;
    if (!admin || on || sidebarOn) this._closeCanvasMenu();
    this._syncGridMetrics();
    this._renderWireframeGuide();
    this._syncLayoutBarControls();
  }

  _commitSidebarDraft() {
    if (!this._isAdmin() || !this._sidebarDraft) return;
    const items = this._sidebarDraft.map(it => ({ ...it, enabled: !!it.enabled }));
    this._commitDoc('shared', s => { s.sidebar.items = items; });
  }

  _toggleSidebarItem(key, enabled) {
    if (!this._isAdmin() || !this._sidebarEditing || !this._sidebarDraft) return;
    const it = this._sidebarDraft.find(x => x.id === key);
    if (it) it.enabled = !!enabled;
    this._commitSidebarDraft();
  }

  _setSidebarEditing(on) {
    if (!this._isAdmin()) {
      this._sidebarEditing = false;
      this._layoutEditing = false;
      this._applyLayoutMode();
      return;
    }
    const want = !!on;
    if (want) {
      this._layoutEditing = false;
      this._sidebarDraft = JSON.parse(JSON.stringify(this._shared.sidebar.items || []));
    } else {
      if (this._sidebarDraft) this._commitSidebarDraft();
      this._sidebarDraft = null;
    }
    this._sidebarEditing = want;
    this._applyLayoutMode();
    this._renderSidebar();
    if (!want) this._syncSidebarActive();
  }

  _setLayoutEditing(on) {
    if (!this._isAdmin()) {
      this._layoutEditing = false;
      this._sidebarEditing = false;
      this._applyLayoutMode();
      return;
    }
    const wasSidebar = this._sidebarEditing;
    if (on && wasSidebar) {
      if (this._sidebarDraft) this._commitSidebarDraft();
      this._sidebarEditing = false;
      this._sidebarDraft = null;
    }
    this._layoutEditing = !!on;
    this._layoutTab = '';
    this._applyLayoutMode();
    if (wasSidebar) this._renderSidebar();
  }

  _ensureSidebarDropMarker() {
    if (!this._sidebarMarker) {
      this._sidebarMarker = document.createElement('div');
      this._sidebarMarker.className = 'sb-drop-marker';
      this._sidebarMarker.setAttribute('aria-hidden', 'true');
    }
    return this._sidebarMarker;
  }

  _startSidebarDrag(handle, ev) {
    if (!this._sidebarEditing || !this._sidebarDraft) return;
    const row = handle && handle.closest ? handle.closest('.sb-edit-row') : null;
    if (!row) return;
    const key = row.getAttribute('data-key');
    if (!key) return;
    if (ev.pointerType !== 'touch' && ev.button !== 0) return;
    ev.preventDefault();
    this._sidebarDragKey = key;
    this._sidebarDragHandle = handle;
    this._sidebarDragPointerId = ev.pointerId;
    this._sidebarDropBeforeKey = null;
    row.classList.add('sb-is-dragging');
    this._placeSidebarDropMarker(ev);
    try { window.addEventListener('pointermove', this._sidebarDragMove); } catch (e) {}
    try { window.addEventListener('pointerup', this._sidebarDragUp); } catch (e) {}
    try { window.addEventListener('pointercancel', this._sidebarDragUp); } catch (e) {}
  }

  _placeSidebarDropMarker(ev) {
    const sidebar = this._q('sidebar');
    if (!sidebar) return;
    const nav = sidebar.querySelector('.rail-nav');
    if (!nav) return;
    const position = sidebar.getAttribute('data-sb-position') || 'left';
    const vertical = position === 'left' || position === 'right';
    const rows = Array.from(nav.querySelectorAll('.sb-edit-row:not(.sb-is-dragging):not(.sb-drop-marker)'));
    let beforeRow = null;
    for (const row of rows) {
      const r = row.getBoundingClientRect();
      const center = vertical ? (r.top + r.bottom) / 2 : (r.left + r.right) / 2;
      const p = vertical ? ev.clientY : ev.clientX;
      if (p < center) { beforeRow = row; break; }
    }
    this._sidebarDropBeforeKey = beforeRow ? beforeRow.getAttribute('data-key') : null;
    const marker = this._ensureSidebarDropMarker();
    nav.insertBefore(marker, beforeRow || null);
  }

  _onSidebarDragMove(ev) {
    if (!this._sidebarDragKey) return;
    ev.preventDefault();
    this._placeSidebarDropMarker(ev);
  }

  _onSidebarDragUp(ev) {
    const pointerId = ev && ev.pointerId != null ? ev.pointerId : this._sidebarDragPointerId;
    const handle = this._sidebarDragHandle;
    if (handle) { try { handle.releasePointerCapture(pointerId); } catch (e) {} }
    try { window.removeEventListener('pointermove', this._sidebarDragMove); } catch (e) {}
    try { window.removeEventListener('pointerup', this._sidebarDragUp); } catch (e) {}
    try { window.removeEventListener('pointercancel', this._sidebarDragUp); } catch (e) {}
    const row = this._sidebarDragKey ? this.shadowRoot.querySelector('.sb-edit-row[data-key="' + this._sidebarDragKey + '"]') : null;
    if (row) row.classList.remove('sb-is-dragging');
    const marker = this._sidebarMarker;
    if (marker && marker.parentNode) marker.parentNode.removeChild(marker);
    const key = this._sidebarDragKey;
    const beforeKey = this._sidebarDropBeforeKey;
    this._sidebarDragKey = null;
    this._sidebarDragHandle = null;
    this._sidebarDragPointerId = 0;
    this._sidebarDropBeforeKey = null;
    if (key && this._sidebarEditing && this._sidebarDraft) {
      const dragged = this._sidebarDraft.find(x => x.id === key);
      const arr = this._sidebarDraft.filter(x => x.id !== key);
      if (dragged) {
        const idx = beforeKey ? arr.findIndex(x => x.id === beforeKey) : -1;
        if (idx >= 0) arr.splice(idx, 0, dragged);
        else arr.push(dragged);
      }
      this._sidebarDraft = arr;
      this._commitSidebarDraft();
    }
  }

  _toggleCanvasMenu() {
    if (!this._isAdmin()) return;
    const menu = this._q('canvasMenu');
    if (!menu) return;
    if (menu.hidden) {
      this._syncLayoutBarControls();
      menu.hidden = false;
    } else this._closeCanvasMenu();
  }

  _closeCanvasMenu() {
    const menu = this._q('canvasMenu');
    if (menu) menu.hidden = true;
  }

  _pageStructureSig(instances) {
    return JSON.stringify((instances || []).map(it => {
      const cfg = (it && it.config) || {};
      return [
        it && it.id, it && it.type, it && it.title || '', cfg.customIcon || '',
        cfg.quickButtons || null, cfg.quickLayout || '', cfg.quickCorner || '',
        cfg.quickCamCorners || null, cfg.quickGap, cfg.quickBorderWidth,
        cfg.quickBorderRadius, cfg.quickBtnScale, cfg.quickIconSize,
        cfg.quickBorderColor || '', cfg.quickDisplay || '', toBool(cfg.quickTransparent, false)
      ];
    }));
  }

  _hoverScrollClear() {
    const el = this._hoverScrollEl;
    this._hoverScrollEl = null;
    if (!el) return;
    try {
      el.classList.remove('ad-hs-scroll', 'ad-hs-run');
      el.style.removeProperty('--ad-hs-shift');
      el.style.removeProperty('--ad-hs-dur');
      el.style.removeProperty('text-indent');
    } catch (e) {}
  }

  _hoverScrollFind(target) {
    let el = target && target.nodeType === 1 ? target : (target && target.parentElement) || null;
    for (let depth = 0; el && depth < 5; depth++, el = el.parentElement) {
      if (el.nodeType !== 1) continue;
      const tag = String(el.tagName || '').toUpperCase();
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || tag === 'OPTION' || tag === 'SCRIPT' || tag === 'STYLE') return null;
      if (el.isContentEditable) return null;
      if (el.children && el.children.length > 0) continue;
      let cs = null;
      try { cs = window.getComputedStyle(el); } catch (e) { cs = null; }
      if (!cs) continue;
      if (cs.textOverflow !== 'ellipsis' || cs.whiteSpace !== 'nowrap') continue;
      if (cs.display === 'inline') continue;
      if (cs.overflowX !== 'hidden' && cs.overflow !== 'hidden') continue;
      if (String(el.textContent || '').trim().length < 2) continue;
      if (el.scrollWidth > el.clientWidth + 2) return el;
      return null;
    }
    return null;
  }

  _onHoverScrollOver(ev) {
    if (!ev || ev.pointerType === 'touch') return;
    const el = this._hoverScrollFind(ev.target);
    if (el && el === this._hoverScrollEl) return;
    this._hoverScrollClear();
    if (!el) return;
    const dist = el.scrollWidth - el.clientWidth;
    if (dist <= 2) return;
    const shift = Math.min(dist + 6, 1600);
    const dur = Math.max(1.2, Math.min(14, dist / 45)).toFixed(2);
    this._hoverScrollEl = el;
    el.classList.add('ad-hs-scroll');
    el.style.setProperty('--ad-hs-shift', '-' + Math.round(shift) + 'px');
    el.style.setProperty('--ad-hs-dur', dur + 's');
    void el.offsetWidth;
    el.classList.add('ad-hs-run');
  }

  _onHoverScrollOut(ev) {
    const el = this._hoverScrollEl;
    if (!el) return;
    const related = ev && ev.relatedTarget;
    if (related && (related === el || (el.contains && el.contains(related)))) return;
    this._hoverScrollClear();
  }

  _renderPage() {
    if (!this._built || !this._state) return;
    this._hoverScrollClear();
    this._applyPageBackground();
    this._applyTheme();
    const instances = this._state.instances || [];
    const empty = this._q('emptyState');
    const list = this._q('instances');
    if (empty) empty.style.display = instances.length ? 'none' : 'grid';
    const sig = this._pageStructureSig(instances);
    if (list && (sig !== this._pageSig || list.children.length !== instances.length)) {
      this._pageSig = sig;
      list.innerHTML = instances.map(it => this._widgetHtml(it)).join('');
      this._cacheWidgetNodes();
    }
    this._updateWidgets();
    this._bindCanvasInteractions();
    this._applyLayoutMode();
  }

  _cacheWidgetEntry(el) {
    if (!el) return null;
    const refs = {};
    el.querySelectorAll('[data-ref]').forEach(n => {
      const k = n.getAttribute('data-ref');
      if (k) refs[k] = n;
    });
    return {
      el: el,
      refs: refs,
      toggle: el.querySelector('[data-widget-toggle]'),
      range: el.querySelector('[data-widget-range]'),
      play: el.querySelector('.w-play'),
      graph: el.querySelector('.w-graph'),
      arc: el.querySelector('.w-gauge-arc'),
      camGrid: el.querySelector('[data-cam-grid]'),
      sparkLine: el.querySelector('.w-spark-line'),
      sparkArea: el.querySelector('.w-spark-area')
    };
  }

  _cacheWidgetNodes() {
    this._wCache = new Map();
    const list = this._q('instances');
    if (!list) return;
    list.querySelectorAll('.widget[data-widget]').forEach(el => {
      const id = el.getAttribute('data-widget');
      if (!id) return;
      const entry = this._cacheWidgetEntry(el);
      if (entry) this._wCache.set(id, entry);
    });
  }

  _widgetDomain(type) {
    const widgetDef = NEXUS_DASHBOARD_WIDGETS.get(type);
    if (widgetDef && widgetDef.domain) return widgetDef.domain;
    return {
      lights: 'light',
      plugs: 'switch',
      light: 'light',
      climate: 'climate',
      media: 'media_player',
      camera: 'camera',
      energy: 'sensor',
      ev: 'sensor'
    }[type] || '';
  }

  _cameraList(inst) {
    const cfg = (inst && inst.config) || {};
    let raw = Array.isArray(cfg.entities) ? cfg.entities.slice() : [];
    if (cfg.entity) {
      raw = raw.filter(x => x !== cfg.entity);
      raw.unshift(cfg.entity);
    }
    let ids = raw
      .filter(x => typeof x === 'string' && x.trim())
      .map(x => this._resolve(x.trim()))
      .filter((x, i, a) => x && a.indexOf(x) === i);
    const count = Math.round(clamp(Number(cfg.cameraCount) || ids.length || 1, 1, 16));
    if (!ids.length && this._autoOn()) {
      const st = (this._hass && this._hass.states) || {};
      ids = Object.keys(st).filter(x => x.indexOf('camera.') === 0).sort().slice(0, count);
    }
    return ids.slice(0, count);
  }

  _widgetEntity(inst) {
    if (inst && inst.type === 'camera') {
      const cams = this._cameraList(inst);
      if (cams.length) return cams[0];
    }
    const explicit = inst && inst.config && inst.config.entity;
    if (explicit) {
      const r = this._resolve(explicit);
      if (this._s(r)) return r;
    }
    if (!this._autoOn()) return '';
    const dom = this._widgetDomain(inst && inst.type);
    return dom ? this._pickDomain(dom) : '';
  }

  _widgetHtml(inst) {
    const def = WIDGET_CATALOG.find(w => w.id === inst.type) || {};
    const id = this._esc(inst.id);
    const title = this._esc(inst.title || def.label || inst.type || 'Widget');
    const L = inst.layout || { x: 4, y: 4, w: 26, h: 24 };
    const cfg = inst.config || {};
    const z = isFinite(Number(L.z)) ? clamp(Number(L.z), -999, 999) : 0;
    const density = DENSITY_VALUES.indexOf(cfg.density) >= 0 ? cfg.density : 'auto';
    const isSummary = inst.type === 'lights' || inst.type === 'plugs';
    const isPlugs = inst.type === 'plugs';
    const popupEnabled = toBool(cfg.popupEnabled, true);
    const sc = isSummary ? this._summaryCfg(inst) : null;
    return '<div class="widget' + (isSummary ? ' summary-card' : '') + '" data-widget="' + id + '" data-type="' + this._esc(inst.type) + '" ' +
      'data-clean="' + (toBool(cfg.clean, false) ? '1' : '0') + '" ' +
      'data-hide-head="' + (toBool(cfg.hideHeader, false) ? '1' : '0') + '" ' +
      'data-hide-extra="' + (toBool(cfg.hideExtra, false) ? '1' : '0') + '" ' +
      'data-transparent="' + (toBool(cfg.transparent, false) ? '1' : '0') + '" ' +
      'data-density="' + density + '" ' +
      'data-popup-enabled="' + (popupEnabled ? '1' : '0') + '" ' +
      (isSummary ? (popupEnabled ? 'data-summary-open ' : '') + 'data-summary-chips="' + (sc.chips ? '1' : '0') + '" data-summary-align="' + sc.align + '" data-summary-layout="' + sc.layout + '" ' : '') +
      'data-locked="' + (L.locked ? '1' : '0') + '" ' +
      'style="left:' + clamp(L.x, 0, 100) + '%;top:' + clamp(L.y, 0, 500) + '%;width:' + clamp(L.w, 10, 100) + '%;height:' + clamp(L.h, 10, 100) + '%;z-index:' + z + '">' +
      '<div class="widget-head">' +
        '<span class="w-ico">' + this._renderIcon(cfg.customIcon || def.icon || 'home', def.icon || 'home') + '</span>' +
        (isSummary
          ? '<span class="w-lights-headtext"><span class="w-title">' + title + '</span><span class="w-sub" data-ref="ws-' + id + '">' + (isPlugs ? 'Nessuna attiva' : 'Nessuna accesa') + '</span></span>'
          : '<span class="w-title">' + title + '</span>') +
      '</div>' +
      '<div class="widget-tools">' +
        '<button type="button" class="w-gear" data-widget-gear title="Impostazioni widget" aria-label="Impostazioni widget">' + this._navSvg('settings') + '</button>' +
        '<button type="button" class="w-clone" data-widget-clone title="Clona stile da un\'altra card" aria-label="Clona stile da un\'altra card">' + this._navSvg('clone') + '</button>' +
        '<button type="button" class="w-remove" data-widget-delete title="Rimuovi widget" aria-label="Rimuovi widget">×</button>' +
      '</div>' +
      '<div class="widget-body">' + this._widgetBodyHtml(inst) + '</div>' +
      '<span class="widget-resize" data-widget-resize title="Ridimensiona"></span>' +
    '</div>';
  }

  _quickPos(i, n) {
    const cols = Math.max(1, Math.min(4, n || 1));
    const rows = Math.max(1, Math.ceil((n || 1) / cols));
    const r = Math.min(rows - 1, Math.floor((i || 0) / cols));
    const c = Math.max(0, (i || 0) - r * cols);
    const inRow = r === rows - 1 ? (n || 1) - r * cols : cols;
    const x = inRow <= 1 ? 50 : 12 + (Math.min(c, inRow - 1) / (inRow - 1)) * 76;
    const y = 87 - r * 19;
    return { x: Math.round(x * 10) / 10, y: Math.round(y * 10) / 10 };
  }

  _renderQuickGroup(inst, entries, opts) {
    if (!entries || !entries.length) return '';
    opts = opts || {};
    const cfg = (inst && inst.config) || {};
    const free = !!opts.free;
    const overlay = !!opts.overlay;
    const corner = QUICK_CORNERS.indexOf(opts.corner) >= 0 ? opts.corner : 'bottom-center';
    const gap = cfg.quickGap === undefined || cfg.quickGap === null || cfg.quickGap === '' || !isFinite(Number(cfg.quickGap))
      ? 5 : Math.round(clamp(Number(cfg.quickGap), 0, 24));
    const bw = cfg.quickBorderWidth === undefined || cfg.quickBorderWidth === null || cfg.quickBorderWidth === '' || !isFinite(Number(cfg.quickBorderWidth))
      ? 1 : Math.round(clamp(Number(cfg.quickBorderWidth), 0, 6));
    const brRaw = cfg.quickBorderRadius === undefined || cfg.quickBorderRadius === null || cfg.quickBorderRadius === '' || !isFinite(Number(cfg.quickBorderRadius))
      ? 32 : Math.round(clamp(Number(cfg.quickBorderRadius), 0, 32));
    const br = brRaw >= 32 ? '999px' : (brRaw + 'px');
    const scale = cfg.quickBtnScale === undefined || cfg.quickBtnScale === null || cfg.quickBtnScale === '' || !isFinite(Number(cfg.quickBtnScale))
      ? 1 : Math.round(clamp(Number(cfg.quickBtnScale), 60, 220)) / 100;
    const icoSize = cfg.quickIconSize && isFinite(Number(cfg.quickIconSize)) && Number(cfg.quickIconSize) >= 12
      ? Math.round(clamp(Number(cfg.quickIconSize), 12, 64)) : 0;
    const bc = isHexColor(cfg.quickBorderColor) ? cfg.quickBorderColor.trim() : '';
    const globalDisp = ['both', 'icon', 'text'].indexOf(cfg.quickDisplay) >= 0 ? cfg.quickDisplay : 'both';
    const globalTransp = toBool(cfg.quickTransparent, false);

    let styleVars = '--wq-gap:' + gap + 'px;--wq-bw:' + bw + 'px;--wq-br:' + br + ';--wq-scale:' + scale + ';';
    if (bc) styleVars += '--wq-bc:' + bc + ';';
    if (icoSize) styleVars += '--wq-ico-custom:' + icoSize + 'px;';

    const cls = 'w-quick' + (overlay ? ' w-quick-overlay' : '') + (free ? ' w-quick-free' : ' w-quick-group corner-' + corner);
    const total = entries.length;
    return '<div class="' + cls + '" data-quick-list style="' + styleVars + '">' + entries.map((entry, posIdx) => {
      const q = entry.q;
      const idx = entry.idx;
      const label = q.label || q.entity || q.service;
      const icon = this._renderIcon(q.icon || 'bolt', 'bolt');
      const size = ['sm', 'md', 'lg', 'xl'].indexOf(q.size) >= 0 ? q.size : 'sm';
      const isPureIcon = q.display === 'icon-transparent';
      const disp = isPureIcon ? 'icon' : (['both', 'icon', 'text'].indexOf(q.display) >= 0 ? q.display : globalDisp);
      const transp = isPureIcon || globalTransp;
      let btnCls = 'w-quick-btn wq-size-' + size + ' wq-disp-' + disp;
      if (transp) btnCls += ' wq-transparent';
      if (isPureIcon) btnCls += ' wq-pure-icon';
      let posAttr = '', posStyle = '';
      if (free) {
        const def = this._quickPos(posIdx, total);
        const x = q.x !== null && q.x !== undefined ? q.x : def.x;
        const y = q.y !== null && q.y !== undefined ? q.y : def.y;
        posAttr = ' data-quick-x="' + x + '" data-quick-y="' + y + '"';
        posStyle = ' style="left:' + x + '%;top:' + y + '%"';
      }
      return '<button type="button" class="' + btnCls + '" data-quick-act="' + idx + '"' + posAttr + posStyle + ' title="' + this._esc(label) + '" aria-label="' + this._esc(label) + '">' +
        '<span class="wq-ico">' + icon + '</span>' +
        '<span class="wq-label">' + this._esc(label) + '</span>' +
      '</button>';
    }).join('') + '</div>';
  }

  _quickHtml(inst) {
    const cfg = (inst && inst.config) || {};
    const list = sanitizeQuickButtons(cfg.quickButtons);
    if (!list.length) return '';
    const free = cfg.quickLayout === 'free';
    const isCamera = inst && inst.type === 'camera';
    const entries = list
      .map((q, idx) => ({ q: q, idx: idx }))
      .filter(entry => !isCamera || free || entry.q.cam === '');
    if (!entries.length) return '';
    const corner = QUICK_CORNERS.indexOf(cfg.quickCorner) >= 0 ? cfg.quickCorner : 'bottom-center';
    return this._renderQuickGroup(inst, entries, { overlay: isCamera || free, free: free, corner: corner });
  }

  _syncCameraQuickOverlays(grid, inst, count) {
    if (!grid || !inst || inst.type !== 'camera') return;
    const cfg = inst.config || {};
    const list = sanitizeQuickButtons(cfg.quickButtons);
    const free = cfg.quickLayout === 'free';
    const camCorners = cfg.quickCamCorners || {};
    const fallbackCorner = QUICK_CORNERS.indexOf(cfg.quickCorner) >= 0 ? cfg.quickCorner : 'bottom-center';
    for (let i = 0; i < count; i++) {
      const cell = grid.children[i];
      if (!cell) continue;
      const key = String(i);
      const entries = free ? [] : list
        .map((q, idx) => ({ q: q, idx: idx }))
        .filter(entry => entry.q.cam === key);
      const corner = QUICK_CORNERS.indexOf(camCorners[key]) >= 0 ? camCorners[key] : fallbackCorner;
      const html = entries.length
        ? this._renderQuickGroup(inst, entries, { overlay: true, free: false, corner: corner })
        : '';
      if (cell._adQuickHtml !== html) {
        cell._adQuickHtml = html;
        const old = cell.querySelector(':scope > .w-quick');
        if (!html) {
          if (old) old.remove();
          continue;
        }
        if (old) {
          const tpl = document.createElement('template');
          tpl.innerHTML = html;
          const next = tpl.content.firstElementChild;
          if (next) {
            old.className = next.className;
            const st = next.getAttribute('style');
            if (st) old.setAttribute('style', st); else old.removeAttribute('style');
            old.replaceChildren(...Array.from(next.childNodes));
          }
        } else {
          cell.insertAdjacentHTML('beforeend', html);
        }
      }
    }
  }

  _widgetStandardBodyHtml(inst, controls, opts) {
    const id = this._esc(inst.id);
    const sid = String(inst.id).replace(/[^a-zA-Z0-9_-]/g, '_');
    const grad = 'gh-grad-' + this._uid + '-' + sid;
    const camera = !!(opts && opts.camera);
    const graph = camera ? '' :
      '<div class="w-graph" data-graph="value">' +
        '<svg class="w-gauge" viewBox="0 0 120 120" aria-hidden="true">' +
          '<circle class="g-track" cx="60" cy="60" r="48" fill="none" stroke-width="8" stroke-linecap="round" stroke-dasharray="201.06 301.59" transform="rotate(150 60 60)"/>' +
          '<circle class="g-arc w-gauge-arc" cx="60" cy="60" r="48" fill="none" stroke-width="8" stroke-linecap="round" stroke-dasharray="201.06 301.59" stroke-dashoffset="201.06" transform="rotate(150 60 60)"/>' +
        '</svg>' +
        '<svg class="w-spark" viewBox="0 0 220 56" preserveAspectRatio="none" aria-hidden="true">' +
          '<defs><linearGradient id="' + this._esc(grad) + '" x1="0" y1="0" x2="0" y2="1">' +
            '<stop offset="0%" class="sp-stop" stop-opacity="0.34"/>' +
            '<stop offset="100%" class="sp-stop" stop-opacity="0"/>' +
          '</linearGradient></defs>' +
          '<path class="w-spark-area" fill="url(#' + this._esc(grad) + ')" d=""/>' +
          '<path class="w-spark-line" d=""/>' +
        '</svg>' +
      '</div>';
    const cam = camera
      ? '<div class="w-cam-grid" data-cam-grid></div>'
      : '';
    return cam +
      '<div class="w-main"><span class="w-value" data-ref="wv-' + id + '">--</span>' +
      '<span class="w-unit" data-ref="wu-' + id + '"></span></div>' +
      '<div class="w-sub" data-ref="ws-' + id + '">Non configurato</div>' +
      graph + (controls || '') + this._quickHtml(inst);
  }

  _widgetBodyHtml(inst) {
    const type = inst.type || '';
    const widgetDef = NEXUS_DASHBOARD_WIDGETS.get(type);
    if (widgetDef && typeof widgetDef.render === 'function') {
      return widgetDef.render(this, inst);
    }
    if (type === 'lights' || type === 'plugs') {
      const id = this._esc(inst.id);
      return '<button type="button" class="w-lights-btn" aria-label="' + (type === 'plugs' ? 'Mostra le prese accese' : 'Mostra le luci accese') + '">' +
        '<span class="w-lights-chips" data-ref="wl-' + id + '"></span>' +
      '</button>';
    }
    let controls = '';
    if (type === 'light') {
      controls = '<div class="w-controls">' +
        '<button type="button" class="w-toggle" data-widget-toggle>Attiva</button>' +
        '<input type="range" class="w-range" data-widget-range min="0" max="100" step="1" value="0" aria-label="Luminosità">' +
      '</div>';
    } else if (type === 'climate') {
      controls = '<div class="w-controls">' +
        '<button type="button" class="w-mini" data-widget-step="-1" title="Riduci target">' + this._ctrlSvg('minus') + '</button>' +
        '<button type="button" class="w-toggle" data-widget-toggle>Attiva</button>' +
        '<button type="button" class="w-mini" data-widget-step="1" title="Aumenta target">' + this._ctrlSvg('plus') + '</button>' +
      '</div>';
    } else if (type === 'media') {
      controls = '<div class="w-controls">' +
        '<button type="button" class="w-mini" data-media-act="previous" title="Precedente">' + this._ctrlSvg('prev') + '</button>' +
        '<button type="button" class="w-mini w-play" data-media-act="playpause" title="Play/Pausa"><span class="mi-play">' + this._ctrlSvg('play') + '</span><span class="mi-pause">' + this._ctrlSvg('pause') + '</span></button>' +
        '<button type="button" class="w-mini" data-media-act="next" title="Successivo">' + this._ctrlSvg('next') + '</button>' +
      '</div>';
    }
    return this._widgetStandardBodyHtml(inst, controls, type === 'camera' ? { camera: true } : null);
  }

  _widgetGraph(inst, info) {
    if (!inst || inst.type === 'camera') return 'camera';
    const g = inst.config && inst.config.graph;
    if (g === 'gauge' || g === 'sparkline' || g === 'value') {
      if (g === 'gauge' && info.numeric === null) return 'value';
      if (g === 'sparkline' && info.histCount < 1 && info.numeric === null) return 'value';
      return g;
    }
    const widgetDef = NEXUS_DASHBOARD_WIDGETS.get(inst.type);
    if (widgetDef && typeof widgetDef.graphMode === 'function') return widgetDef.graphMode(this, inst, info);
    if (inst.type === 'light') return 'gauge';
    if (inst.type === 'climate') return info.numeric !== null ? 'gauge' : 'value';
    if (inst.type === 'energy' || inst.type === 'ev') {
      if (info.unit === '%') return 'gauge';
      if (info.numeric !== null) return info.histCount >= 2 ? 'sparkline' : 'value';
    }
    return 'value';
  }

  _gaugeRatio(inst, numeric, unit, attrs) {
    if (numeric === null || !isFinite(numeric)) return null;
    const cfg = inst.config || {};
    let min = cfg.min !== '' && cfg.min !== undefined && isFinite(Number(cfg.min)) ? Number(cfg.min) : null;
    let max = cfg.max !== '' && cfg.max !== undefined && isFinite(Number(cfg.max)) ? Number(cfg.max) : null;
    if (inst.type === 'light') {
      if (min === null) min = 0;
      if (max === null) max = 100;
    } else if (inst.type === 'climate') {
      if (min === null) min = isFinite(Number(attrs.min_temp)) ? Number(attrs.min_temp) : 7;
      if (max === null) max = isFinite(Number(attrs.max_temp)) ? Number(attrs.max_temp) : 35;
    } else {
      if (min === null) min = 0;
      if (max === null) {
        if (unit === '%') max = 100;
        else max = Math.abs(numeric) > 0 ? Math.abs(numeric) * 1.25 : 100;
      }
    }
    if (!(max > min)) max = min + 1;
    return clamp((numeric - min) / (max - min), 0, 1);
  }

  _renderSpark(el, hist, fallback, cached) {
    const line = (cached && cached.sparkLine) || el.querySelector('.w-spark-line');
    const area = (cached && cached.sparkArea) || el.querySelector('.w-spark-area');
    if (!line || !area) return;
    let vals = (hist || []).map(x => Number(x && x.v)).filter(v => isFinite(v));
    if (!vals.length && fallback !== null && fallback !== undefined && isFinite(Number(fallback))) vals = [Number(fallback)];
    if (!vals.length) {
      if (line.getAttribute('d') !== '') line.setAttribute('d', '');
      if (area.getAttribute('d') !== '') area.setAttribute('d', '');
      return;
    }
    if (vals.length === 1) vals = [vals[0], vals[0]];
    const n = vals.length;
    const min = Math.min.apply(null, vals);
    const max = Math.max.apply(null, vals);
    const span = (max - min) || Math.max(Math.abs(max), 1) * 0.1;
    const lo = min - span * 0.15;
    const hi = max + span * 0.15;
    const pts = vals.map((v, i) => {
      const x = 4 + i * 212 / (n - 1);
      const y = 50 - (v - lo) / (hi - lo) * 42;
      return [Math.round(x * 10) / 10, Math.round(y * 10) / 10];
    });
    const d = 'M' + pts.map(p => p[0] + ' ' + p[1]).join(' L');
    if (line.getAttribute('d') !== d) line.setAttribute('d', d);
    const first = pts[0];
    const last = pts[n - 1];
    const ad = d + ' L' + last[0] + ' 56 L' + first[0] + ' 56 Z';
    if (area.getAttribute('d') !== ad) area.setAttribute('d', ad);
  }

  _ensureCameraStreamElement(ent) {
    if (typeof customElements === 'undefined') return false;
    if (customElements.get('ha-camera-stream')) return true;
    if (!this._camHelperRequested) {
      this._camHelperRequested = true;
      try {
        customElements.whenDefined('ha-camera-stream').then(() => {
          if (this._built && this.isConnected) this._updateWidgets();
        });
      } catch (e) {}
      if (typeof window !== 'undefined' && typeof window.loadCardHelpers === 'function') {
        window.loadCardHelpers().then(h => {
          if (h && typeof h.createCardElement === 'function' && ent) {
            try { h.createCardElement({ type: 'picture-entity', entity: ent, camera_view: 'live' }); } catch (e) {}
          }
        }).catch(() => {});
      }
    }
    return false;
  }

  _cameraSrc(pic, state, mode, ent, attrs) {
    if (state === 'unavailable' || state === 'unknown') return '';
    let src = '';
    const tok = attrs && typeof attrs.access_token === 'string' ? attrs.access_token.trim() : '';
    if (ent && ent.indexOf('camera.') === 0 && tok) {
      src = '/api/camera_proxy/' + encodeURIComponent(ent) + '?token=' + encodeURIComponent(tok);
    } else if (pic) {
      src = String(pic);
    }
    if (!src) return '';
    if (mode === 'mjpeg' && src.indexOf('/api/camera_proxy/') >= 0) {
      src = src.replace('/api/camera_proxy/', '/api/camera_proxy_stream/');
    }
    if (src.charAt(0) === '/') {
      const h = this._hass;
      if (h && typeof h.hassUrl === 'function') {
        try {
          const abs = h.hassUrl(src);
          if (typeof abs === 'string' && abs) src = abs;
        } catch (e) {}
      } else if (h && typeof h.hassUrl === 'string' && h.hassUrl) {
        src = String(h.hassUrl).replace(/\/+$/, '') + src;
      }
    }
    if (mode === 'snapshot' && this._camTick) {
      src += (src.indexOf('?') >= 0 ? '&' : '?') + '_ad=' + this._camTick;
    }
    return src;
  }

  _refreshCameras(force) {
    if (!this._built || !this._state) return;
    const hasCam = (this._state.instances || []).some(x => x && x.type === 'camera');
    if (!hasCam) return;
    const now = Date.now();
    if (!force && this._camAt && now - this._camAt < 8000) return;
    this._camAt = now;
    this._camTick += 1;
    if (!this._livePass) this._updateWidgets();
  }

  _updateCameraGrid(el, inst, cams, cached) {
    const grid = (cached && cached.camGrid) || el.querySelector('[data-cam-grid]');
    if (!grid) return;
    if (this._camDrag && this._camDrag.grid === grid) return;
    const cfg = inst.config || {};
    const view = ['live', 'mjpeg', 'snapshot'].indexOf(cfg.cameraView) >= 0 ? cfg.cameraView : 'live';
    const preset = cfg.cameraGrid || 'auto';
    let cols = 0, rows = 0, cap = 0;
    const m = /^([1-4])x([1-4])$/.exec(preset);
    if (m) {
      cols = Number(m[1]);
      rows = Number(m[2]);
      cap = cols * rows;
    }
    const list = (cams || []).slice(0, cap || 16);
    const n = Math.max(1, list.length);
    if (preset === 'horizontal') {
      cols = n;
      rows = 1;
    } else if (preset === 'vertical') {
      cols = 1;
      rows = n;
    } else if (!cols) {
      cols = Math.ceil(Math.sqrt(n));
      rows = Math.ceil(n / cols);
    }
    grid.style.gridTemplateColumns = 'repeat(' + cols + ', minmax(0, 1fr))';
    grid.style.gridTemplateRows = 'repeat(' + rows + ', minmax(0, 1fr))';
    const camGap = Math.round(clamp(Number(cfg.cameraGap) || 0, 0, 32));
    grid.style.setProperty('--cam-clean-gap', camGap + 'px');
    const count = Math.max(1, list.length);
    while (grid.children.length < count) {
      const cell = document.createElement('div');
      cell.className = 'w-cam-wrap';
      cell.innerHTML = '<img class="w-cam" alt=""><div class="w-cam-off">Anteprima non disponibile</div>';
      grid.appendChild(cell);
    }
    while (grid.children.length > count) {
      const rem = grid.lastElementChild;
      const rImg = rem && rem.querySelector('.w-cam');
      if (rImg) rImg.removeAttribute('src');
      grid.removeChild(rem);
    }
    for (let i = 0; i < count; i++) {
      const cell = grid.children[i];
      if (!cell) continue;
      const ent = list[i] || '';
      const s = ent ? this._s(ent) : null;
      const a = (s && s.attributes) || {};
      const img = cell.querySelector('.w-cam');
      const off = cell.querySelector('.w-cam-off');
      cell.setAttribute('data-camera-entity', ent || '');
      const avail = !!(ent && s && s.state !== 'unavailable' && s.state !== 'unknown');
      const useStream = view === 'live' && avail && this._ensureCameraStreamElement(ent);

      if (useStream) {
        if (img && img.getAttribute('src')) img.removeAttribute('src');
        let stream = cell.querySelector('.w-cam-stream');
        if (!stream || cell._streamEnt !== ent) {
          if (stream) stream.remove();
          stream = document.createElement('ha-camera-stream');
          stream.className = 'w-cam-stream';
          stream.muted = true;
          stream.controls = false;
          stream.allowExoPlayer = true;
          stream.fitMode = 'cover';
          cell.insertBefore(stream, cell.firstChild);
          cell._streamEnt = ent;
        }
        stream.hass = this._hass;
        stream.stateObj = s;
        cell.classList.add('has-img', 'is-live');
        continue;
      }

      const oldStream = cell.querySelector('.w-cam-stream');
      if (oldStream) oldStream.remove();
      cell._streamEnt = '';
      cell.classList.remove('is-live');

      if (!img) continue;
      const imgMode = view === 'snapshot' ? 'snapshot' : 'mjpeg';
      const src = this._cameraSrc(a.entity_picture, s ? s.state : 'unavailable', imgMode, ent, a);
      if (src) {
        if (img.getAttribute('src') !== src) img.setAttribute('src', src);
      } else if (img.getAttribute('src')) {
        img.removeAttribute('src');
      }
      if (!src) cell.classList.remove('has-img');
      else if (img.complete && img.naturalWidth > 0) cell.classList.add('has-img');
      if (!cell._adBound) {
        cell._adBound = true;
        img.addEventListener('load', () => { if (img.getAttribute('src')) cell.classList.add('has-img'); });
        img.addEventListener('error', () => {
          cell.classList.remove('has-img');
          img.removeAttribute('src');
          this._camAt = 0;
        });
      }
      if (off) off.textContent = !ent ? 'Seleziona entità' : (!s ? 'Entità non trovata' : 'Anteprima non disponibile');
    }
    this._syncCameraQuickOverlays(grid, inst, count);
  }

  _runQuickButton(id, idx, btn) {
    const inst = (this._state.instances || []).find(x => x.id === id);
    if (!inst || !this._hass) return;
    const list = sanitizeQuickButtons(inst.config && inst.config.quickButtons);
    const q = list[Number(idx)];
    if (!q) return;
    if (btn) {
      btn.classList.remove('is-fired');
      void btn.offsetWidth;
      btn.classList.add('is-fired');
      if (btn._adQuickTimer) {
        clearTimeout(btn._adQuickTimer);
        this._quickTimers.delete(btn._adQuickTimer);
      }
      const qt = setTimeout(() => {
        this._quickTimers.delete(qt);
        if (btn._adQuickTimer === qt) btn._adQuickTimer = null;
        btn.classList.remove('is-fired');
      }, 480);
      btn._adQuickTimer = qt;
      this._quickTimers.add(qt);
    }
    let dom = '', srv = '';
    const entity = q.entity ? this._resolve(q.entity) : '';
    if (q.service) {
      const m = /^([a-z0-9_]+)\.([a-z0-9_]+)$/i.exec(q.service);
      if (!m) return;
      dom = m[1];
      srv = m[2];
    } else if (entity) {
      const d = entity.split('.')[0];
      const map = { scene: 'turn_on', script: 'turn_on', button: 'press' };
      dom = d;
      srv = map[d] || 'toggle';
    }
    if (!dom || !srv) return;
    const data = Object.assign({}, q.data || {});
    if (entity && data.entity_id === undefined) data.entity_id = entity;
    try { this._hass.callService(dom, srv, data); } catch (e) {}
  }

  _moveWidgetZ(id, dir) {
    if (!this._isAdmin()) return;
    const inst = (this._state.instances || []).find(x => x.id === id);
    if (!inst) return;
    const others = (this._state.instances || []).filter(x => x.id !== id);
    const zs = others.map(x => Number(x.layout && x.layout.z) || 0);
    let z = Number(inst.layout && inst.layout.z) || 0;
    if (dir > 0) z = (zs.length ? Math.max.apply(null, zs) : 0) + 1;
    else z = (zs.length ? Math.min.apply(null, zs) : 0) - 1;
    this._commitDoc('page', p => {
      const it = (p.instances || []).find(x => x.id === id);
      if (it) it.layout = Object.assign({}, it.layout || {}, { z: z });
    });
  }

  _updateWidgets() {
    if (!this._built || !this._state) return;
    const now = Date.now();
    const phone = this._effMode === 'phone' || this._isPhoneFlow();
    const phoneOrder = phone ? this._phoneOrderMap() : null;
    (this._state.instances || []).forEach(inst => {
      if (!inst || !inst.id) return;
      try {
      let c = this._wCache.get(inst.id);
      if (!c) {
        const rawId = String(inst.id);
        const escId = (typeof CSS !== 'undefined' && typeof CSS.escape === 'function')
          ? CSS.escape(rawId)
          : rawId.replace(/["\\]/g, '\\$&');
        const el = this.shadowRoot.querySelector('[data-widget="' + escId + '"]');
        if (!el) return;
        c = this._cacheWidgetEntry(el);
        if (!c) return;
        this._wCache.set(inst.id, c);
      }
      const el = c.el;
      if (!this._activeDragCleanup) {
        const L = inst.layout || {};
        const left = clamp(Number(L.x) || 0, 0, 100) + '%';
        const top = clamp(Number(L.y) || 0, 0, 500) + '%';
        const width = clamp(Number(L.w) || 26, 10, 100) + '%';
        const height = clamp(Number(L.h) || 24, 10, 100) + '%';
        const z = String(isFinite(Number(L.z)) ? clamp(Number(L.z), -999, 999) : 0);
        if (el.style.left !== left) el.style.left = left;
        if (el.style.top !== top) el.style.top = top;
        if (el.style.width !== width) el.style.width = width;
        if (el.style.height !== height) el.style.height = height;
        if (el.style.zIndex !== z) el.style.zIndex = z;
      }
      if (phoneOrder) {
        const ord = Object.prototype.hasOwnProperty.call(phoneOrder, inst.id) ? String(phoneOrder[inst.id]) : '';
        if (el.style.order !== ord) el.style.order = ord;
      } else if (el.style.order) {
        el.style.order = '';
      }
      const type = inst.type || '';
      const isLights = type === 'lights' || type === 'plugs';
      const widgetDef = NEXUS_DASHBOARD_WIDGETS.get(type);
      const customDom = !!(widgetDef && typeof widgetDef.updateDom === 'function');
      const cams = type === 'camera' ? this._cameraList(inst) : [];
      const ent = isLights ? '' : (type === 'camera' && cams.length ? cams[0] : this._widgetEntity(inst));
      const s = this._s(ent);
      const a = (s && s.attributes) || {};
      let value = '--', unit = '', sub = 'Non configurato', state = 'off', toggle = false;
      let numeric = null, histVal = null, pctVal = null;
      let lightsInfo = null;
      if (customDom) {
        widgetDef.updateDom(this, inst, { ent: ent, stateObj: s, attrs: a, now: now, node: el });
        state = el.dataset.state || 'off';
      } else if (isLights) {
        lightsInfo = this._lightsInfo(inst);
        const sd = this._summaryLabels(type);
        value = String(lightsInfo.onCount);
        unit = lightsInfo.onCount === 1 ? sd.one : sd.many;
        sub = lightsInfo.onCount ? (lightsInfo.onCount + ' ' + (lightsInfo.onCount === 1 ? sd.one : sd.many)) : sd.noneShort;
        state = lightsInfo.onCount > 0 ? (type === 'plugs' ? 'eco' : 'warm') : 'off';
      } else if (!ent) {
        sub = 'Seleziona entità';
      } else if (!s) {
        sub = 'Entità non trovata';
      } else if (s.state === 'unavailable' || s.state === 'unknown') {
        value = '--';
        unit = '';
        sub = 'Non disponibile';
        state = 'off';
        toggle = false;
      } else if (NEXUS_DASHBOARD_WIDGETS.has(type)) {
        const widgetDef = NEXUS_DASHBOARD_WIDGETS.get(type);
        const out = widgetDef.update(this, inst, { ent: ent, stateObj: s, attrs: a }) || {};
        if (out.value !== undefined) value = out.value;
        if (out.unit !== undefined) unit = out.unit;
        if (out.sub !== undefined) sub = out.sub;
        if (out.state !== undefined) state = out.state;
        toggle = !!out.toggle;
        numeric = out.numeric !== undefined ? out.numeric : null;
        histVal = out.histVal !== undefined ? out.histVal : null;
        pctVal = out.pctVal !== undefined ? out.pctVal : null;
      } else if (type === 'light') {
        const on = s.state === 'on';
        value = on ? 'On' : 'Off';
        toggle = true;
        state = on ? 'warm' : 'off';
        if (a.brightness != null) {
          pctVal = clamp(Math.round(Number(a.brightness) / 255 * 100), 0, 100);
          numeric = pctVal;
          sub = pctVal + '% luminosità';
        } else {
          numeric = on ? 100 : 0;
          sub = this._fname(ent);
        }
      } else if (type === 'climate') {
        const cur = a.current_temperature != null ? Number(a.current_temperature) : NaN;
        const on = s.state && s.state !== 'off';
        toggle = true;
        value = isFinite(cur) ? Math.round(cur) + '°' : s.state;
        sub = (a.temperature != null ? 'Target ' + a.temperature + '°' : this._fname(ent)) + (s.state ? ' · ' + s.state : '');
        state = on ? 'cool' : 'off';
        if (isFinite(cur)) {
          numeric = cur;
          histVal = cur;
        }
      } else if (type === 'media') {
        value = s.state;
        sub = a.media_title || this._fname(ent);
        state = s.state === 'playing' ? 'eco' : 'off';
      } else if (type === 'camera') {
        if (cams.length > 1) {
          value = String(cams.length);
          unit = 'cam';
          sub = cams.length + ' telecamere';
        } else {
          value = s.state;
          sub = this._fname(ent);
        }
        state = 'night';
      } else {
        value = s.state;
        unit = a.unit_of_measurement || '';
        sub = this._fname(ent);
        state = 'cool';
        const n = Number(s.state);
        if (s.state !== '' && s.state !== null && s.state !== undefined && isFinite(n)) {
          numeric = n;
          histVal = n;
        }
      }

      if (histVal !== null && isFinite(histVal)) {
        const h = this._hist[inst.id] || (this._hist[inst.id] = []);
        const last = h[h.length - 1];
        if (!h.length || now - last.t >= 2000) {
          h.push({ t: now, v: histVal });
          if (h.length > 48) h.shift();
        } else {
          last.v = histVal;
        }
      }

      this._setNodeText(c.refs['wv-' + inst.id], value);
      this._setNodeText(c.refs['wu-' + inst.id], unit);
      this._setNodeText(c.refs['ws-' + inst.id], sub);
      if (isLights) {
        const sc = this._summaryCfg(inst);
        const chipsOn = sc.chips;
        const alignVal = sc.align;
        const layoutVal = sc.layout;
        const chipsVal = chipsOn ? '1' : '0';
        if (el.dataset.summaryChips !== chipsVal) el.dataset.summaryChips = chipsVal;
        if (el.dataset.summaryAlign !== alignVal) el.dataset.summaryAlign = alignVal;
        if (el.dataset.summaryLayout !== layoutVal) el.dataset.summaryLayout = layoutVal;
        const popupVal = toBool((inst.config || {}).popupEnabled, true) ? '1' : '0';
        if (el.dataset.popupEnabled !== popupVal) el.dataset.popupEnabled = popupVal;
        if (popupVal === '1') el.setAttribute('data-summary-open', '');
        else el.removeAttribute('data-summary-open');
        const chipsNode = c.refs['wl-' + inst.id];
        if (chipsNode) {
          const chipsDisp = chipsOn ? '' : 'none';
          if (chipsNode.style.display !== chipsDisp) chipsNode.style.display = chipsDisp;
          if (chipsOn) {
            const chipsKey = lightsInfo.groups.map(g => g.title + ':' + g.items.length).join('|');
            if (chipsNode._adKey !== chipsKey) {
              chipsNode._adKey = chipsKey;
              chipsNode.innerHTML = lightsInfo.groups.slice(0, 4).map(g =>
                '<span class="w-lights-chip">' + this._esc(g.title) + ' <b>' + g.items.length + '</b></span>'
              ).join('');
            }
          }
        }
      }

      const tog = c.toggle;
      if (tog) {
        const disp = toggle ? '' : 'none';
        if (tog.style.display !== disp) tog.style.display = disp;
        if (toggle) {
          const on = type === 'climate' ? (s.state && s.state !== 'off') : s.state === 'on';
          const label = on ? 'Spegni' : 'Accendi';
          if (tog.textContent !== label) tog.textContent = label;
        }
      }
      const range = c.range;
      if (range && pctVal !== null && this.shadowRoot.activeElement !== range) {
        const rv = String(pctVal);
        if (range.value !== rv) range.value = rv;
      }
      const playBtn = c.play;
      if (playBtn) {
        const playing = s && s.state === 'playing' ? '1' : '0';
        if (playBtn.getAttribute('data-playing') !== playing) playBtn.setAttribute('data-playing', playing);
      }

      const cfg = inst.config || {};
      const cleanVal = toBool(cfg.clean, false) ? '1' : '0';
      const hideHeadVal = toBool(cfg.hideHeader, false) ? '1' : '0';
      const hideExtraVal = toBool(cfg.hideExtra, false) ? '1' : '0';
      const transparentVal = toBool(cfg.transparent, false) ? '1' : '0';
      const densityVal = DENSITY_VALUES.indexOf(cfg.density) >= 0 ? cfg.density : 'auto';
      const lockedVal = inst.layout && inst.layout.locked ? '1' : '0';
      const popupValGeneral = toBool(cfg.popupEnabled, true) ? '1' : '0';
      if (el.dataset.clean !== cleanVal) el.dataset.clean = cleanVal;
      if (el.dataset.hideHead !== hideHeadVal) el.dataset.hideHead = hideHeadVal;
      if (el.dataset.hideExtra !== hideExtraVal) el.dataset.hideExtra = hideExtraVal;
      if (el.dataset.transparent !== transparentVal) el.dataset.transparent = transparentVal;
      if (el.dataset.density !== densityVal) el.dataset.density = densityVal;
      if (el.dataset.locked !== lockedVal) el.dataset.locked = lockedVal;
      if (el.dataset.popupEnabled !== popupValGeneral) el.dataset.popupEnabled = popupValGeneral;
      if (el.dataset.state !== state) el.dataset.state = state;

      const opRaw = cfg.opacity === undefined || cfg.opacity === null || cfg.opacity === '' ? 100 : Number(cfg.opacity);
      const op = clamp(isFinite(opRaw) ? opRaw : 100, 0, 100) / 100;
      const glassRaw = this._shared && this._shared.theme && this._shared.theme.glass !== undefined ? Number(this._shared.theme.glass) : 100;
      const glass = clamp(isFinite(glassRaw) ? glassRaw : 100, 40, 100) / 100;
      const bgRaw = validBgUrl(cfg.background);
      if (bgRaw.indexOf(BG_IDB_PREFIX) === 0) this._ensureBgResolved(bgRaw);
      const bg = this._bgResolved(bgRaw);
      const bgColVal = isHexColor(cfg.bgColor) ? cfg.bgColor.trim() : '';
      const bgKey = (bg ? '1|' + bgRaw : '0') + '|' + op.toFixed(3) + '|' + glass.toFixed(3) + '|' + bgColVal;
      if (c.bgKey !== bgKey) {
        c.bgKey = bgKey;
        let bgRgb = null;
        if (bgColVal) {
          const bh = bgColVal.replace('#', '');
          const rr = parseInt(bh.slice(0, 2), 16);
          const gg = parseInt(bh.slice(2, 4), 16);
          const bb = parseInt(bh.slice(4, 6), 16);
          if (isFinite(rr) && isFinite(gg) && isFinite(bb)) bgRgb = [rr, gg, bb];
        }
        if (bg) {
          el.classList.add('has-bg');
          el.style.setProperty('--w-bg', this._bgCss(bg));
          const ovTop = bgRgb ? 'rgba(' + bgRgb[0] + ', ' + bgRgb[1] + ', ' + bgRgb[2] + ', ' + (0.55 * op).toFixed(3) + ')' : 'rgba(8, 12, 22, ' + (0.42 * op).toFixed(3) + ')';
          const ovBot = 'rgba(8, 12, 22, ' + ((bgRgb ? 0.82 : 0.80) * op).toFixed(3) + ')';
          el.style.backgroundImage = op <= 0 ? 'none' : 'linear-gradient(160deg, ' + ovTop + ' 0%, ' + ovBot + ' 100%), ' + this._bgCss(bg);
          el.style.backgroundSize = 'cover';
          el.style.backgroundPosition = 'center';
        } else {
          el.classList.remove('has-bg');
          el.style.removeProperty('--w-bg');
          if (op <= 0) {
            el.style.backgroundImage = 'none';
          } else if (bgRgb) {
            const dr = Math.round(bgRgb[0] * 0.55), dg = Math.round(bgRgb[1] * 0.55), db = Math.round(bgRgb[2] * 0.55);
            el.style.backgroundImage = 'linear-gradient(145deg, rgba(' + bgRgb[0] + ', ' + bgRgb[1] + ', ' + bgRgb[2] + ', ' + (0.78 * op * glass).toFixed(3) + ') 0%, rgba(' + dr + ', ' + dg + ', ' + db + ', ' + (0.72 * op * glass).toFixed(3) + ') 100%)';
          } else {
            el.style.backgroundImage = 'linear-gradient(145deg, rgba(255, 255, 255, ' + (0.075 * op * glass).toFixed(3) + ') 0%, rgba(15, 23, 42, ' + (0.62 * op * glass).toFixed(3) + ') 100%)';
          }
        }
      }
      const blurRaw = cfg.blur === undefined || cfg.blur === null || cfg.blur === '' ? 18 : Number(cfg.blur);
      const blur = clamp(isFinite(blurRaw) ? blurRaw : 18, 0, 40);
      const blurKey = String(blur);
      if (c.blurKey !== blurKey) {
        c.blurKey = blurKey;
        const filterVal = blur > 0 ? 'blur(' + blur + 'px) saturate(150%)' : 'none';
        el.style.backdropFilter = filterVal;
        el.style.webkitBackdropFilter = filterVal;
      }
      const radRaw = cfg.radius === undefined || cfg.radius === null || cfg.radius === '' ? NaN : Number(cfg.radius);
      const radVal = isFinite(radRaw) ? clamp(radRaw, 0, 40) + 'px' : '';
      if (c.radKey !== radVal) {
        c.radKey = radVal;
        if (radVal) el.style.setProperty('--ad-radius', radVal);
        else el.style.removeProperty('--ad-radius');
      }
      const textVal = isHexColor(cfg.textColor) ? cfg.textColor.trim() : '';
      if (c.textKey !== textVal) {
        c.textKey = textVal;
        if (textVal) el.style.setProperty('--w-text', textVal);
        else el.style.removeProperty('--w-text');
      }
      const textSecVal = isHexColor(cfg.textSecondary) ? cfg.textSecondary.trim() : '';
      if (c.textSecKey !== textSecVal) {
        c.textSecKey = textSecVal;
        if (textSecVal) el.style.setProperty('--w-text-secondary', textSecVal);
        else el.style.removeProperty('--w-text-secondary');
      }
      const accentVal = isHexColor(cfg.accent) ? cfg.accent.trim() : '';
      if (c.accentKey !== accentVal) {
        c.accentKey = accentVal;
        if (accentVal) el.style.setProperty('--ad-accent', accentVal);
        else el.style.removeProperty('--ad-accent');
      }
      const bwSet = !(cfg.borderWidth === undefined || cfg.borderWidth === null || cfg.borderWidth === '' || !isFinite(Number(cfg.borderWidth)));
      const bwVal = bwSet ? Math.round(clamp(Number(cfg.borderWidth), 0, 8)) : 0;
      const bwKey = bwSet ? String(bwVal) : '';
      if (c.borderWKey !== bwKey) {
        c.borderWKey = bwKey;
        if (bwSet) el.style.borderWidth = bwVal + 'px';
        else el.style.removeProperty('border-width');
      }
      const bcVal = isHexColor(cfg.borderColor) ? cfg.borderColor.trim() : '';
      if (c.borderCKey !== bcVal) {
        c.borderCKey = bcVal;
        if (bcVal) el.style.borderColor = bcVal;
        else el.style.removeProperty('border-color');
      }
      const gsSet = !(cfg.glowStrength === undefined || cfg.glowStrength === null || cfg.glowStrength === '' || !isFinite(Number(cfg.glowStrength)));
      const gsVal = gsSet ? Math.round(clamp(Number(cfg.glowStrength), 0, 100)) : 40;
      const gcVal = isHexColor(cfg.glowColor) ? cfg.glowColor.trim() : '';
      const glowKey = (gsSet ? String(gsVal) : '') + '|' + gcVal;
      if (c.glowKey !== glowKey) {
        c.glowKey = glowKey;
        if (!gsSet && !gcVal) {
          el.style.removeProperty('box-shadow');
        } else {
          const glowBase = '0 12px 30px -12px rgba(0, 0, 0, 0.55), inset 0 1px 0 rgba(255, 255, 255, 0.14)';
          if (gsVal <= 0) {
            el.style.boxShadow = glowBase;
          } else {
            const glowBlur = (10 + gsVal * 0.4).toFixed(1);
            const glowAlpha = (gsVal * 0.45).toFixed(1);
            const glowCol = gcVal || 'var(--ad-accent, #38bdf8)';
            el.style.boxShadow = glowBase + ', 0 0 ' + glowBlur + 'px color-mix(in srgb, ' + glowCol + ' ' + glowAlpha + '%, transparent)';
          }
        }
      }
      const icoRaw = cfg.iconSize === undefined || cfg.iconSize === null || cfg.iconSize === '' ? 0 : Number(cfg.iconSize);
      const icoVal = icoRaw > 0 && isFinite(icoRaw) ? Math.round(clamp(icoRaw, 10, 64)) + 'px' : '';
      if (c.icoKey !== icoVal) {
        c.icoKey = icoVal;
        if (icoVal) el.style.setProperty('--w-ico-size', icoVal);
        else el.style.removeProperty('--w-ico-size');
      }
      if (isLights) {
        const txtSzRaw = this._summaryCfg(inst).textSize;
        const txtSzKey = String(txtSzRaw);
        if (c.txtSzKey !== txtSzKey) {
          c.txtSzKey = txtSzKey;
          if (txtSzRaw !== 100) el.style.setProperty('--summary-text-scale', String(txtSzRaw / 100));
          else el.style.removeProperty('--summary-text-scale');
        }
      } else if (c.txtSzKey) {
        c.txtSzKey = '';
        el.style.removeProperty('--summary-text-scale');
      }

      if (customDom) {
      } else if (type === 'camera') {
        this._updateCameraGrid(el, inst, cams, c);
      } else {
        const gEl = c.graph;
        const hist = this._hist[inst.id] || [];
        const mode = this._widgetGraph(inst, { unit: unit, numeric: numeric, histCount: hist.length });
        if (gEl && c.graphMode !== mode) { gEl.setAttribute('data-mode', mode); c.graphMode = mode; }
        if (mode === 'gauge') {
          const ratio = this._gaugeRatio(inst, numeric, unit, a);
          const offset = String(201.06 * (1 - (ratio === null ? 0 : ratio)));
          if (c.arc && c.arcOffset !== offset) { c.arc.style.strokeDashoffset = offset; c.arcOffset = offset; }
        } else if (mode === 'sparkline') {
          this._renderSpark(el, hist, histVal !== null ? histVal : numeric, c);
        }
      }
      } catch (e) {}
    });
  }

  _bindPhoneScroll() {
    const canvas = this._q('canvas');
    if (!canvas || canvas._adPhoneScroll) return;
    canvas._adPhoneScroll = true;
    let active = false, committed = false, fallback = false;
    let sx = 0, sy = 0, startTop = 0, commitTop = 0, commitY = 0;
    const reset = () => { active = false; committed = false; fallback = false; };
    const onStart = ev => {
      if (!(this._effMode === 'phone' || this._isPhoneFlow())) { reset(); return; }
      if (!ev.touches || ev.touches.length !== 1) { reset(); return; }
      const target = ev.target;
      if (target && target.closest && target.closest('.modal, .mpanel, #mbody')) { reset(); return; }
      if (this._modalKind) { reset(); return; }
      if (target && target.closest && target.closest('input[type="range"], select')) { reset(); return; }
      const p = ev.touches[0];
      active = true; committed = false; fallback = false;
      sx = p.clientX; sy = p.clientY; startTop = canvas.scrollTop;
    };
    const onMove = ev => {
      if (this._modalKind) { reset(); return; }
      if (!active || !ev.touches || ev.touches.length !== 1) return;
      const p = ev.touches[0];
      const dx = p.clientX - sx;
      const dy = p.clientY - sy;
      if (!committed) {
        if (Math.abs(dx) < 6 && Math.abs(dy) < 6) return;
        if (Math.abs(dx) > Math.abs(dy) * 1.15) { reset(); return; }
        committed = true;
        commitTop = canvas.scrollTop;
        commitY = p.clientY;
        return;
      }
      if (!fallback) {
        if (canvas.scrollTop !== commitTop) return;
        if (Math.abs(p.clientY - commitY) < 12) return;
        fallback = true;
        startTop = commitTop;
        sy = commitY;
      }
      if (ev.cancelable) ev.preventDefault();
      const max = Math.max(0, canvas.scrollHeight - canvas.clientHeight);
      canvas.scrollTop = clamp(startTop - (p.clientY - sy), 0, max);
    };
    canvas.addEventListener('touchstart', onStart, { passive: true });
    canvas.addEventListener('touchmove', onMove, { passive: false });
    canvas.addEventListener('touchend', reset, { passive: true });
    canvas.addEventListener('touchcancel', reset, { passive: true });
    this._phoneTouchCleanup = () => {
      try {
        canvas.removeEventListener('touchstart', onStart);
        canvas.removeEventListener('touchmove', onMove);
        canvas.removeEventListener('touchend', reset);
        canvas.removeEventListener('touchcancel', reset);
      } catch (e) {}
      canvas._adPhoneScroll = false;
    };
  }

  _bindCanvasInteractions() {
    this._bindPhoneScroll();
    const list = this._q('instances');
    if (!list || list._adBound) return;
    list._adBound = true;
    list.addEventListener('click', ev => {
      if (this._wireframeEditing) return;
      if (this._clonePick) {
        ev.preventDefault();
        ev.stopPropagation();
        const cw = ev.target.closest('.widget');
        const cid = cw && cw.getAttribute('data-widget');
        if (cid && cid !== this._clonePick.targetId) this._applyCloneStyle(cid);
        return;
      }
      const adwActEl = ev.target.closest('[data-adw-act]');
      if (adwActEl) {
        const w = adwActEl.closest('.widget');
        const inst = w && (this._state.instances || []).find(x => x.id === w.getAttribute('data-widget'));
        const widgetDef = inst && NEXUS_DASHBOARD_WIDGETS.get(inst.type);
        if (widgetDef && typeof widgetDef.action === 'function') {
          ev.preventDefault();
          ev.stopPropagation();
          if (!this._layoutEditing) widgetDef.action(this, inst, adwActEl.getAttribute('data-adw-act'), adwActEl, ev);
        }
        return;
      }
      const cloneBtn = ev.target.closest('[data-widget-clone]');
      if (cloneBtn) {
        const w = cloneBtn.closest('.widget');
        if (w) this._openClonePopover(w.getAttribute('data-widget'), cloneBtn);
        return;
      }
      const gear = ev.target.closest('[data-widget-gear]');
      if (gear) {
        const w = gear.closest('.widget');
        if (w) this._openWidgetSettings(w.getAttribute('data-widget'));
        return;
      }
      const del = ev.target.closest('[data-widget-delete]');
      if (del) {
        const w = del.closest('.widget');
        const id = w && w.getAttribute('data-widget');
        if (!id) return;
        this._openConfirm('Rimuovi widget', 'Rimuovere questo widget dalla scheda?', () => {
          this._commitDoc('page', p => { p.instances = (p.instances || []).filter(x => x.id !== id); });
        });
        return;
      }
      const quick = ev.target.closest('[data-quick-act]');
      if (quick) {
        ev.preventDefault();
        ev.stopPropagation();
        const w = quick.closest('.widget');
        if (!w) return;
        if (this._quickDragEndedAt && Date.now() - this._quickDragEndedAt < 400) {
          this._quickDragEndedAt = 0;
          return;
        }
        if (this._layoutEditing) return;
        this._runQuickButton(w.getAttribute('data-widget'), Number(quick.getAttribute('data-quick-act')) || 0, quick);
        return;
      }
      const summaryOpen = ev.target.closest('[data-summary-open]');
      if (summaryOpen) {
        const w = summaryOpen.closest('.widget');
        if (!w) return;
        if (this._layoutEditing) return;
        const inst = (this._state.instances || []).find(x => x.id === w.getAttribute('data-widget'));
        if (!inst || !toBool((inst.config || {}).popupEnabled, true)) return;
        this._openSummaryModal(inst.id);
        return;
      }
      const tog = ev.target.closest('[data-widget-toggle]');
      if (tog) {
        const w = tog.closest('.widget');
        if (w) this._toggleWidget(w.getAttribute('data-widget'));
        return;
      }
      const step = ev.target.closest('[data-widget-step]');
      if (step) {
        const w = step.closest('.widget');
        if (w) this._stepClimate(w.getAttribute('data-widget'), Number(step.getAttribute('data-widget-step')) || 0);
        return;
      }
      const media = ev.target.closest('[data-media-act]');
      if (media) {
        const w = media.closest('.widget');
        if (w) this._mediaAction(w.getAttribute('data-widget'), media.getAttribute('data-media-act'));
        return;
      }
      const cam = ev.target.closest('.w-cam-wrap');
      if (cam) {
        if (this._layoutEditing) return;
        const w = cam.closest('.widget');
        const inst = w && (this._state.instances || []).find(x => x.id === w.getAttribute('data-widget'));
        if (inst && toBool((inst.config || {}).popupEnabled, true)) {
          const ent = cam.getAttribute('data-camera-entity') || this._widgetEntity(inst);
          if (ent) {
            try { this.dispatchEvent(new CustomEvent('hass-more-info', { detail: { entityId: ent }, bubbles: true, composed: true })); } catch (e) {}
          }
        }
        return;
      }
      const popupCard = ev.target.closest('.widget');
      if (popupCard) {
        if (this._layoutEditing) return;
        if (ev.target.closest('button, input, select, textarea, a, iframe, video, .widget-tools, .w-quick, .w-cam-wrap, [data-widget-resize]')) return;
        const inst = (this._state.instances || []).find(x => x.id === popupCard.getAttribute('data-widget'));
        if (!inst) return;
        const type = inst.type || '';
        if (type === 'lights' || type === 'plugs') return;
        if (!toBool((inst.config || {}).popupEnabled, true)) return;
        this._openWidgetPopup(inst);
      }
    });
    list.addEventListener('change', ev => {
      const range = ev.target.closest('[data-widget-range]');
      if (!range) return;
      const w = range.closest('.widget');
      if (!w || !this._hass) return;
      const inst = (this._state.instances || []).find(x => x.id === w.getAttribute('data-widget'));
      const ent = inst && this._widgetEntity(inst);
      if (!ent || ent.split('.')[0] !== 'light') return;
      const pct = clamp(Math.round(Number(range.value)), 0, 100);
      try {
        if (pct <= 0) this._hass.callService('light', 'turn_off', { entity_id: ent });
        else this._hass.callService('light', 'turn_on', { entity_id: ent, brightness_pct: pct });
      } catch (e) {}
    });
    list.addEventListener('pointerdown', ev => {
      if (!this._layoutEditing || !this._isAdmin() || this._clonePick || this._wireframeEditing) return;
      if (this._isPhoneFlow() || this._effMode === 'phone') return;
      const cell = ev.target && ev.target.closest ? ev.target.closest('.w-cam-wrap') : null;
      if (!cell || !cell.closest('.w-cam-grid')) return;
      if (ev.target.closest('[data-quick-act], .w-quick')) return;
      const camWidget = cell.closest('.widget');
      if (!camWidget || camWidget.getAttribute('data-type') !== 'camera') return;
      this._startCameraTileDrag(ev, cell, camWidget);
    }, true);
    list.addEventListener('pointerdown', ev => {
      if (!this._layoutEditing || this._clonePick || this._wireframeEditing) return;
      if (this._isPhoneFlow() || this._effMode === 'phone') return;
      const w = ev.target.closest('.widget');
      if (!w) return;
      const id = w.getAttribute('data-widget');
      const qbtn = ev.target.closest('[data-quick-act]');
      if (qbtn) {
        this._startQuickDrag(ev, qbtn, w, id);
        return;
      }
      if (ev.target.closest('[data-widget-resize]')) {
        this._startResize(ev, w, id);
        return;
      }
      const headerHidden = w.getAttribute('data-hide-head') === '1' || w.getAttribute('data-clean') === '1';
      if (headerHidden) {
        if (ev.target.closest('button:not(.w-lights-btn), input, select, textarea, a, .w-quick, [data-quick-act]')) return;
        this._startDrag(ev, w, id);
        return;
      }
      if (ev.target.closest('button') || ev.target.closest('input') || ev.target.closest('.w-cam-wrap')) return;
      if (ev.target.closest('.widget-head')) this._startDrag(ev, w, id);
    });
  }

  _cloneOptsLoad() {
    const out = Object.assign({}, CLONE_OPTS_DEFAULT);
    const raw = readLocalJson(CLONE_OPTS_KEY);
    if (raw && typeof raw === 'object') {
      ['size', 'style', 'icon', 'text'].forEach(k => {
        if (Object.prototype.hasOwnProperty.call(raw, k)) out[k] = !!raw[k];
      });
    }
    return out;
  }

  _cloneOptsSave(opts) {
    const clean = {
      size: !!(opts && opts.size),
      style: !!(opts && opts.style),
      icon: !!(opts && opts.icon),
      text: !!(opts && opts.text)
    };
    writeLocalJson(CLONE_OPTS_KEY, clean);
  }

  _openClonePopover(targetId, btn) {
    if (!this._isAdmin() || !this._layoutEditing || !btn || !this.shadowRoot) return;
    this._cancelClonePick();
    this._closeClonePopover();
    const opts = this._cloneOptsLoad();
    const pop = document.createElement('div');
    pop.id = 'clonePopover';
    pop.className = 'clone-pop';
    pop.setAttribute('role', 'dialog');
    pop.setAttribute('aria-label', 'Clona stile card');
    pop.innerHTML =
      '<div class="wcp-title">Clona stile da un\'altra card</div>' +
      '<label class="wcp-opt"><input type="checkbox" data-clone-opt="size"' + (opts.size ? ' checked' : '') + '><span>Dimensione card</span></label>' +
      '<label class="wcp-opt"><input type="checkbox" data-clone-opt="style"' + (opts.style ? ' checked' : '') + '><span>Stile grafico</span></label>' +
      '<label class="wcp-opt"><input type="checkbox" data-clone-opt="icon"' + (opts.icon ? ' checked' : '') + '><span>Icona</span></label>' +
      '<label class="wcp-opt"><input type="checkbox" data-clone-opt="text"' + (opts.text ? ' checked' : '') + '><span>Testo, formato e tipografia</span></label>' +
      '<div class="wcp-note">Copia anche testo, dimensioni, formato e stile; le opzioni specifiche seguono card uguali o compatibili.</div>' +
      '<div class="wcp-actions">' +
        '<button type="button" class="wcp-cancel" data-clone-cancel>Annulla</button>' +
        '<button type="button" class="wcp-start" data-clone-start>Scegli sorgente</button>' +
      '</div>';
    this.shadowRoot.appendChild(pop);
    const rect = btn.getBoundingClientRect();
    const popW = 240;
    const popH = 248;
    let left = rect.left;
    if (left + popW > window.innerWidth - 8) left = Math.max(8, window.innerWidth - popW - 8);
    let top = rect.bottom + 8;
    if (top + popH > window.innerHeight - 8) top = Math.max(8, rect.top - popH - 8);
    pop.style.left = Math.round(left) + 'px';
    pop.style.top = Math.round(top) + 'px';
    const readOpts = () => {
      const o = { size: false, style: false, icon: false, text: false };
      pop.querySelectorAll('input[data-clone-opt]').forEach(cb => {
        o[cb.getAttribute('data-clone-opt')] = !!cb.checked;
      });
      return o;
    };
    const startBtn = pop.querySelector('[data-clone-start]');
    const syncStart = () => {
      const o = readOpts();
      if (startBtn) startBtn.disabled = !(o.size || o.style || o.icon || o.text);
    };
    pop.addEventListener('change', ev => {
      if (!ev.target.closest('[data-clone-opt]')) return;
      this._cloneOptsSave(readOpts());
      syncStart();
    });
    const cancelBtn = pop.querySelector('[data-clone-cancel]');
    if (cancelBtn) cancelBtn.addEventListener('click', () => this._closeClonePopover());
    if (startBtn) startBtn.addEventListener('click', () => {
      const o = readOpts();
      if (!(o.size || o.style || o.icon || o.text)) return;
      this._cloneOptsSave(o);
      this._startClonePick(targetId, o);
    });
    syncStart();
    const onDown = ev => {
      const path = ev.composedPath ? ev.composedPath() : [];
      if (path && path.indexOf(pop) >= 0) return;
      this._closeClonePopover();
    };
    this._clonePopHandler = onDown;
    setTimeout(() => {
      if (this._clonePopHandler !== onDown) return;
      try { document.addEventListener('pointerdown', onDown, true); } catch (e) {}
    }, 0);
  }

  _closeClonePopover() {
    if (this._clonePopHandler) {
      try { document.removeEventListener('pointerdown', this._clonePopHandler, true); } catch (e) {}
      this._clonePopHandler = null;
    }
    const pop = this._q('clonePopover');
    if (pop && pop.parentNode) pop.parentNode.removeChild(pop);
  }

  _syncClonePickUi() {
    if (!this._clonePick) return;
    const page = this._q('page');
    if (page) page.classList.add('clone-picking');
    const list = this._q('instances');
    if (list) {
      list.querySelectorAll('.widget[data-widget]').forEach(el => {
        const id = el.getAttribute('data-widget');
        el.classList.toggle('clone-target', id === this._clonePick.targetId);
        el.classList.toggle('clone-source', id !== this._clonePick.targetId);
      });
    }
    if (!this._q('cloneHint') && this.shadowRoot) {
      const hint = document.createElement('div');
      hint.id = 'cloneHint';
      hint.className = 'clone-hint';
      hint.setAttribute('role', 'status');
      hint.textContent = 'Seleziona la card da cui copiare lo stile · Esc per annullare';
      this.shadowRoot.appendChild(hint);
    }
  }

  _startClonePick(targetId, opts) {
    if (!this._isAdmin() || !this._layoutEditing) return;
    this._closeClonePopover();
    this._cancelClonePick();
    this._clonePick = {
      targetId: targetId,
      opts: Object.assign({}, CLONE_OPTS_DEFAULT, opts || {})
    };
    this._syncClonePickUi();
  }

  _cancelClonePick() {
    if (!this._clonePick) return;
    this._clonePick = null;
    const page = this._q('page');
    if (page) page.classList.remove('clone-picking');
    const list = this._q('instances');
    if (list) list.querySelectorAll('.clone-target, .clone-source').forEach(el => el.classList.remove('clone-target', 'clone-source'));
    const hint = this._q('cloneHint');
    if (hint && hint.parentNode) hint.parentNode.removeChild(hint);
  }

  _applyCloneStyle(sourceId) {
    const pick = this._clonePick;
    if (!pick) return;
    const targetId = pick.targetId;
    const opts = pick.opts || {};
    const instances = (this._state && this._state.instances) || [];
    const target = instances.find(x => x.id === targetId);
    const source = instances.find(x => x.id === sourceId);
    this._cancelClonePick();
    if (!target || !source || source.id === target.id) return;
    const before = clone(target);
    const targetDef = NEXUS_DASHBOARD_WIDGETS.get(target.type);
    const sourceDef = NEXUS_DASHBOARD_WIDGETS.get(source.type);
    const srcCfg = source.config || {};
    const sameType = source.type === target.type;
    const layoutPatch = {};
    if (opts.size) {
      const sl = source.layout || {};
      if (sl.w !== undefined || sl.h !== undefined) {
        layoutPatch.w = sl.w;
        layoutPatch.h = sl.h;
      }
    }
    const cfgPatch = {};
    const readKey = key => {
      if (Object.prototype.hasOwnProperty.call(srcCfg, key)) return srcCfg[key];
      if (sourceDef && sourceDef.defaults && Object.prototype.hasOwnProperty.call(sourceDef.defaults, key)) return sourceDef.defaults[key];
      return undefined;
    };
    const copyKeys = keys => {
      (keys || []).forEach(key => {
        const v = readKey(key);
        if (v !== undefined) cfgPatch[key] = clone(v);
      });
    };
    const typePairs = kindMap => {
      const srcKeys = kindMap[source.type] || [];
      if (!srcKeys.length) return [];
      const targetKeys = kindMap[target.type] || [];
      const alias = (CLONE_TYPE_ALIASES[source.type] && CLONE_TYPE_ALIASES[source.type][target.type]) || {};
      const sameGroup = !!CLONE_TYPE_GROUP_OF[source.type] && CLONE_TYPE_GROUP_OF[source.type] === CLONE_TYPE_GROUP_OF[target.type];
      const pairs = [];
      srcKeys.forEach(key => {
        if (sameType) { pairs.push([key, key]); return; }
        if (alias[key]) { pairs.push([key, alias[key]]); return; }
        if (sameGroup && targetKeys.indexOf(key) >= 0) pairs.push([key, key]);
      });
      return pairs;
    };
    const copyPairs = pairs => {
      (pairs || []).forEach(pair => {
        const v = readKey(pair[0]);
        if (v !== undefined) cfgPatch[pair[1]] = clone(v);
      });
    };
    if (opts.style) {
      copyKeys(CLONE_GENERIC_STYLE_KEYS);
      copyPairs(typePairs(CLONE_TYPE_STYLE_KEYS));
    }
    if (opts.icon) {
      copyKeys(['customIcon', 'iconSize']);
      copyPairs(typePairs(CLONE_TYPE_ICON_KEYS));
    }
    if (opts.text) {
      copyPairs(typePairs(CLONE_TYPE_TEXT_KEYS));
    }
    const titlePatch = opts.text && sameType
      ? (source.title !== undefined && source.title !== null ? String(source.title) : ((sourceDef && sourceDef.label) || ''))
      : null;
    let nextCfg = null;
    if (Object.keys(cfgPatch).length) {
      const merged = Object.assign({}, target.config || {}, cfgPatch);
      nextCfg = targetDef && typeof targetDef.sanitizeConfig === 'function'
        ? (targetDef.sanitizeConfig(merged) || merged)
        : merged;
    }
    this._commitDoc('page', p => {
      const it = (p.instances || []).find(x => x.id === targetId);
      if (!it) return;
      if (Object.keys(layoutPatch).length) it.layout = Object.assign({}, it.layout || {}, layoutPatch);
      if (titlePatch !== null) it.title = titlePatch;
      if (nextCfg) it.config = clone(nextCfg);
    });
    const label = source.title || (sourceDef && sourceDef.label) || 'card';
    this._showCloneToast('Stile clonato da «' + label + '»', () => {
      this._commitDoc('page', p => {
        const it = (p.instances || []).find(x => x.id === targetId);
        if (!it) return;
        const restored = clone(before);
        it.layout = restored.layout;
        it.config = restored.config;
        it.title = restored.title;
      });
    });
  }

  _clearCloneToast() {
    if (this._cloneToastTimer) {
      clearTimeout(this._cloneToastTimer);
      this._cloneToastTimer = null;
    }
    const t = this._q('cloneToast');
    if (t && t.parentNode) t.parentNode.removeChild(t);
  }

  _showCloneToast(msg, undoFn, ms) {
    this._clearCloneToast();
    if (!this.shadowRoot) return;
    const wrap = document.createElement('div');
    wrap.id = 'cloneToast';
    wrap.className = 'clone-toast';
    wrap.setAttribute('role', 'status');
    const txt = document.createElement('span');
    txt.className = 'ct-msg';
    txt.textContent = msg;
    wrap.appendChild(txt);
    if (typeof undoFn === 'function') {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'ct-undo';
      b.textContent = 'Annulla';
      b.addEventListener('click', () => {
        this._clearCloneToast();
        undoFn();
      });
      wrap.appendChild(b);
    }
    this.shadowRoot.appendChild(wrap);
    this._cloneToastTimer = setTimeout(() => { this._clearCloneToast(); }, ms || (undoFn ? 7000 : 2500));
  }

  _cancelActiveDrag() {
    const fn = this._activeDragCleanup;
    this._activeDragCleanup = null;
    if (typeof fn === 'function') {
      try { fn(); } catch (e) {}
    }
  }

  _startQuickDrag(ev, btn, w, id) {
    if (!this._isAdmin() || !this._layoutEditing || this._wireframeEditing || this._isPhoneFlow() || this._effMode === 'phone' || !btn || !w) return;
    if (ev.button !== undefined && ev.button !== 0) return;
    const inst = (this._state.instances || []).find(x => x.id === id);
    if (!inst) return;
    const cfg = inst.config || {};
    if (cfg.quickLayout !== 'free') return;
    if (inst.layout && inst.layout.locked) return;
    const idx = Number(btn.getAttribute('data-quick-act')) || 0;
    const list = sanitizeQuickButtons(cfg.quickButtons);
    if (!list[idx]) return;
    ev.preventDefault();
    ev.stopPropagation();
    const rect = w.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    this._cancelActiveDrag();
    w.classList.add('is-dragging');
    const dx = Number(btn.getAttribute('data-quick-x'));
    const dy = Number(btn.getAttribute('data-quick-y'));
    const startX = isFinite(dx) ? dx : 50;
    const startY = isFinite(dy) ? dy : 87;
    const offX = ev.clientX - (rect.left + startX / 100 * rect.width);
    const offY = ev.clientY - (rect.top + startY / 100 * rect.height);
    let moved = false;
    let last = { x: startX, y: startY };
    const cleanup = () => {
      window.removeEventListener('pointermove', move);
      window.removeEventListener('pointerup', up);
      window.removeEventListener('pointercancel', up);
      w.classList.remove('is-dragging');
      if (this._activeDragCleanup === cleanup) this._activeDragCleanup = null;
    };
    const move = e => {
      if (!moved && Math.abs(e.clientX - ev.clientX) + Math.abs(e.clientY - ev.clientY) <= 3) return;
      moved = true;
      const nx = clamp((e.clientX - offX - rect.left) / rect.width * 100, 0, 100);
      const ny = clamp((e.clientY - offY - rect.top) / rect.height * 100, 0, 100);
      last = { x: Math.round(nx * 10) / 10, y: Math.round(ny * 10) / 10 };
      btn.style.left = last.x + '%';
      btn.style.top = last.y + '%';
      btn.setAttribute('data-quick-x', String(last.x));
      btn.setAttribute('data-quick-y', String(last.y));
    };
    const up = () => {
      cleanup();
      if (!moved) return;
      this._quickDragEndedAt = Date.now();
      this._commitDoc('page', p => {
        const it = (p.instances || []).find(x => x.id === id);
        if (!it) return;
        const arr = sanitizeQuickButtons(it.config && it.config.quickButtons);
        if (!arr[idx]) return;
        arr[idx].x = last.x;
        arr[idx].y = last.y;
        it.config = Object.assign({}, it.config || {}, { quickButtons: arr });
      });
    };
    this._activeDragCleanup = cleanup;
    window.addEventListener('pointermove', move);
    window.addEventListener('pointerup', up);
    window.addEventListener('pointercancel', up);
  }

  _startCameraTileDrag(ev, cell, w) {
    if (!this._isAdmin() || !this._layoutEditing || this._wireframeEditing || this._clonePick) return;
    if (this._isPhoneFlow() || this._effMode === 'phone') return;
    if (ev.button !== undefined && ev.button !== 0) return;
    const grid = cell.closest('.w-cam-grid');
    const id = w.getAttribute('data-widget');
    const inst = this._state && (this._state.instances || []).find(x => x.id === id);
    if (!grid || !inst || inst.type !== 'camera') return;
    const cells = Array.from(grid.children).filter(n => n.classList && n.classList.contains('w-cam-wrap'));
    if (cells.length < 2) return;
    ev.preventDefault();
    ev.stopPropagation();
    this._cancelActiveDrag();
    this._camDrag = { grid: grid, cell: cell };
    let order = cells.slice();
    let moved = false;
    const sx = ev.clientX, sy = ev.clientY;
    const applyOrder = () => {
      order.forEach((c, i) => { c.style.order = String(i); });
    };
    const cleanup = () => {
      window.removeEventListener('pointermove', move);
      window.removeEventListener('pointerup', up);
      window.removeEventListener('pointercancel', up);
      cells.forEach(c => {
        c.style.removeProperty('order');
        c.classList.remove('is-cam-dragging');
      });
      if (this._camDrag && this._camDrag.grid === grid) this._camDrag = null;
      if (this._activeDragCleanup === cleanup) this._activeDragCleanup = null;
    };
    const move = e => {
      if (!moved && Math.abs(e.clientX - sx) + Math.abs(e.clientY - sy) <= 4) return;
      if (!moved) {
        moved = true;
        cell.classList.add('is-cam-dragging');
        applyOrder();
      }
      const others = order.filter(c => c !== cell);
      let target = null;
      others.forEach(c => {
        const r = c.getBoundingClientRect();
        if (e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top && e.clientY <= r.bottom) target = c;
      });
      if (!target) return;
      const ci = order.indexOf(cell);
      const ti = order.indexOf(target);
      if (ci < 0 || ti < 0 || ci === ti) return;
      order[ci] = target;
      order[ti] = cell;
      applyOrder();
    };
    const up = () => {
      cleanup();
      if (!moved) return;
      if (!order.some((c, i) => c !== cells[i])) return;
      order.forEach((c, i) => {
        if (grid.children[i] !== c) grid.insertBefore(c, grid.children[i] || null);
      });
      const entOrder = order.map(c => c.getAttribute('data-camera-entity')).filter(Boolean);
      if (!entOrder.length) return;
      this._commitDoc('page', p => {
        const it = (p.instances || []).find(x => x.id === id);
        if (!it) return;
        const c = Object.assign({}, it.config || {});
        const oldVals = [];
        if (c.entity) oldVals.push(c.entity);
        if (Array.isArray(c.entities)) c.entities.forEach(x => {
          if (typeof x === 'string' && x.trim() && oldVals.indexOf(x) < 0) oldVals.push(x);
        });
        const valFor = ent => {
          const hit = oldVals.find(x => (this._resolve(String(x).trim()) || String(x).trim()) === ent);
          return hit || ent;
        };
        const merged = entOrder.map(valFor);
        oldVals.forEach(x => { if (merged.indexOf(x) < 0) merged.push(x); });
        c.entity = merged[0] || '';
        c.entities = merged.slice(0, 16);
        it.config = c;
      });
      this._updateWidgets();
    };
    this._activeDragCleanup = cleanup;
    window.addEventListener('pointermove', move);
    window.addEventListener('pointerup', up);
    window.addEventListener('pointercancel', up);
  }

  _viewDropEntries() {
    const cur = this._cardKey();
    const items = (this._shared && this._shared.sidebar && Array.isArray(this._shared.sidebar.items))
      ? this._shared.sidebar.items : [];
    const out = [];
    items.forEach(it => {
      if (!it || !it.id || it.enabled === false) return;
      if (it.adminOnly && !this._isAdmin()) return;
      const key = normalizeSnapshotKey(it.id);
      if (!key || key === cur) return;
      if (out.some(x => x.key === key)) return;
      out.push({ key: key, label: String(it.label || it.id), icon: it.icon || it.id, item: it });
    });
    return out;
  }

  _buildViewDropDock(entries) {
    if (!entries || !entries.length) return null;
    const dock = document.createElement('div');
    dock.className = 'widget-view-dock';
    dock.setAttribute('role', 'presentation');
    dock.innerHTML = '<div class="wvd-title">Sposta su una vista</div><div class="wvd-list">' +
      entries.map(e => '<div class="wvd-chip" data-view-key="' + this._esc(e.key) + '">' +
        '<span class="wvd-ico">' + this._renderIcon(e.icon, e.key) + '</span>' +
        '<span class="wvd-label">' + this._esc(e.label) + '</span></div>').join('') +
      '</div>';
    return dock;
  }

  _setViewDropHover(hoverKey, targets, ghostHintEl) {
    let label = '';
    (targets || []).forEach(t => {
      if (!t || !t.el) return;
      const on = !!hoverKey && t.key === hoverKey;
      if (on) label = t.label;
      try { t.el.classList.toggle('view-drop-hover', on); } catch (e) {}
    });
    if (ghostHintEl) {
      const txt = label ? ('Rilascia in «' + label + '»') : 'Sposta su una vista';
      if (ghostHintEl.textContent !== txt) ghostHintEl.textContent = txt;
    }
  }

  _findViewDropTargetAt(x, y, targets) {
    let hit = null;
    (targets || []).forEach(t => {
      if (!t || !t.el) return;
      const r = t.el.getBoundingClientRect();
      if (!r.width || !r.height) return;
      if (x >= r.left - 3 && x <= r.right + 3 && y >= r.top - 3 && y <= r.bottom + 3) hit = t;
    });
    return hit;
  }

  _layoutForMovedWidget(instances, inst) {
    const list = Array.isArray(instances) ? instances : [];
    const L = (inst && inst.layout) || {};
    const w = clamp(Number(L.w) || 26, 10, 100);
    const h = clamp(Number(L.h) || 24, 10, 100);
    const rects = list
      .filter(x => x && x.id !== inst.id)
      .map(x => {
        const l = (x && x.layout) || {};
        return {
          x: Number(l.x) || 0,
          y: Number(l.y) || 0,
          w: clamp(Number(l.w) || 26, 10, 100),
          h: clamp(Number(l.h) || 24, 10, 100)
        };
      });
    const overlaps = (x, y) => rects.some(r =>
      x < r.x + r.w + 1 && x + w + 1 > r.x &&
      y < r.y + r.h + 1 && y + h + 1 > r.y
    );
    const maxX = Math.max(0, 100 - w);
    const maxY = Math.max(0, 500 - h);
    let x = clamp(Number(L.x) || 0, 0, maxX);
    let y = clamp(Number(L.y) || 0, 0, maxY);
    if (overlaps(x, y)) {
      const step = 5;
      let found = null;
      for (let cy = 3; cy <= Math.min(maxY, 260) && !found; cy += step) {
        for (let cx = 3; cx <= Math.min(maxX, 97 - w) && !found; cx += step) {
          if (!overlaps(cx, cy)) found = { x: cx, y: cy };
        }
      }
      if (!found) {
        const bottom = rects.reduce((m, r) => Math.max(m, r.y + r.h), 0);
        found = { x: Math.min(3, maxX), y: clamp(bottom + 3, 0, maxY) };
      }
      x = found.x;
      y = found.y;
    }
    return Object.assign({}, L, {
      x: Math.round(x * 100) / 100,
      y: Math.round(y * 100) / 100,
      w: Math.round(w * 100) / 100,
      h: Math.round(h * 100) / 100,
      z: isFinite(Number(L.z)) ? clamp(Number(L.z), -999, 999) : 0,
      locked: !!L.locked
    });
  }

  _pushPageDocKey(key, env, attempt) {
    if (!this._syncEnabled() || !this._hass || typeof this._hass.callWS !== 'function') return;
    let p;
    try {
      p = this._hass.callWS({ type: 'frontend/set_user_data', key: WS_PREFIX + key, value: env });
    } catch (e) {
      p = Promise.reject(e);
    }
    Promise.resolve(p).catch(() => {
      if ((attempt || 0) >= 2) return;
      setTimeout(() => {
        if (key === this._cardKey()) return;
        const cur = this._readEnvelopeRaw(LOCAL_PREFIX + key);
        if (!cur || Number(cur.revision) !== Number(env.revision)) return;
        this._pushPageDocKey(key, env, (attempt || 0) + 1);
      }, 1600 * ((attempt || 0) + 1));
    });
  }

  _commitForeignPageDoc(key, mutator, baseEnv) {
    if (!this._isAdmin()) return null;
    key = normalizeSnapshotKey(key);
    if (!key || key === this._cardKey()) return null;
    let env = baseEnv || null;
    if (!env) env = this._readPageEnvelopeForKey(key);
    const base = env && env.state && typeof env.state === 'object'
      ? sanitizePage(env.state, key, {})
      : defaultPageState(key, {});
    const next = clone(base);
    try { mutator(next); } catch (e) { return null; }
    const clean = sanitizePage(next, key, {});
    const prevRev = env ? (Number(env.revision) || 0) : 0;
    const prevTs = env ? envelopeTs(env) : 0;
    const ts = Math.max(Date.now(), prevTs + 1);
    const rev = prevRev + 1;
    const outEnv = makeEnvelope(clean, rev, ts);
    writeLocalJson(LOCAL_PREFIX + key, outEnv);
    try { PAGE_DOC_CACHE[key] = outEnv; } catch (e) {}
    this._postBroadcast('page', ts, key);
    this._pushPageDocKey(key, outEnv, 0);
    return clean;
  }

  _commitPageDocForKey(key, mutator, baseEnv) {
    const cleanKey = normalizeSnapshotKey(key);
    if (!cleanKey) return Promise.resolve(null);
    if (cleanKey === this._cardKey()) return Promise.resolve(this._commitDoc('page', mutator));
    if (!this._isAdmin()) return Promise.resolve(null);
    if (baseEnv || this._readPageEnvelopeForKey(cleanKey) || !this._syncEnabled() || !this._hass || typeof this._hass.callWS !== 'function') {
      return Promise.resolve(this._commitForeignPageDoc(cleanKey, mutator, baseEnv || null));
    }
    let p;
    try {
      p = this._hass.callWS({ type: 'frontend/get_user_data', key: WS_PREFIX + cleanKey });
    } catch (e) {
      return Promise.resolve(this._commitForeignPageDoc(cleanKey, mutator, null));
    }
    return Promise.resolve(p).then(res => {
      const raw = res && res.value !== undefined ? res.value : res;
      const env = this._unwrapDocEnv(raw);
      if (env && env.state && typeof env.state === 'object') {
        const local = this._readPageEnvelopeForKey(cleanKey);
        const envRev = Number(env.revision) || 0;
        const locRev = local ? (Number(local.revision) || 0) : 0;
        const envTs = envelopeTs(env);
        const locTs = local ? envelopeTs(local) : 0;
        if (!local || envRev > locRev || (envRev === locRev && envTs > locTs)) {
          writeLocalJson(LOCAL_PREFIX + cleanKey, env);
          try { PAGE_DOC_CACHE[cleanKey] = env; } catch (e) {}
          return this._commitForeignPageDoc(cleanKey, mutator, env);
        }
      }
      return this._commitForeignPageDoc(cleanKey, mutator, null);
    }).catch(() => this._commitForeignPageDoc(cleanKey, mutator, null));
  }

  _moveWidgetToView(targetKey, id) {
    const sourceKey = this._cardKey();
    const cleanTarget = normalizeSnapshotKey(targetKey);
    if (!this._isAdmin() || !cleanTarget || cleanTarget === sourceKey) return Promise.resolve(false);
    const srcList = (this._state && this._state.instances) || [];
    const srcIdx = srcList.findIndex(x => x && x.id === id);
    if (srcIdx < 0) return Promise.resolve(false);
    const srcSnapshot = clone(srcList[srcIdx]);
    const entry = this._viewDropEntries().find(e => e.key === cleanTarget);
    const allItems = (this._shared && this._shared.sidebar && this._shared.sidebar.items) || [];
    const item = allItems.find(it => it && it.id === cleanTarget) || {};
    const label = (entry && entry.label) || item.label || cleanTarget;
    let movedId = '';
    return this._commitPageDocForKey(cleanTarget, p => {
      p.instances = Array.isArray(p.instances) ? p.instances : [];
      const moved = clone(srcSnapshot);
      let nid = normalizeInstanceId(moved.id) || uid('w');
      if (p.instances.some(x => x && x.id === nid)) nid = uid('w');
      moved.id = nid;
      moved.layout = this._layoutForMovedWidget(p.instances, moved);
      movedId = nid;
      p.instances.push(moved);
    }).then(targetClean => {
      if (!targetClean || !movedId) return false;
      const sourceClean = this._commitDoc('page', p => {
        const before = (p.instances || []).length;
        p.instances = (p.instances || []).filter(x => x && x.id !== id);
        if ((p.instances || []).length === before) throw new Error('Widget non trovato');
      });
      if (!sourceClean) {
        this._commitPageDocForKey(cleanTarget, p => {
          p.instances = (p.instances || []).filter(x => x && x.id !== movedId);
        });
        return false;
      }
      this._showCloneToast('Widget spostato in «' + label + '»', () => {
        this._commitPageDocForKey(cleanTarget, p => {
          p.instances = (p.instances || []).filter(x => x && x.id !== movedId);
        }).then(() => {
          this._commitPageDocForKey(sourceKey, p => {
            p.instances = Array.isArray(p.instances) ? p.instances : [];
            if (p.instances.some(x => x && x.id === srcSnapshot.id)) return;
            const idx = Math.max(0, Math.min(p.instances.length, srcIdx));
            p.instances.splice(idx, 0, clone(srcSnapshot));
          });
        });
      }, 6500);
      return true;
    });
  }

  _startDrag(ev, el, id) {
    if (!this._isAdmin() || !this._layoutEditing || this._wireframeEditing || this._isPhoneFlow() || this._effMode === 'phone') return;
    if (ev.button !== undefined && ev.button !== 0) return;
    const canvas = this._q('canvas');
    const inst = (this._state.instances || []).find(x => x.id === id);
    if (!canvas || !inst || (inst.layout && inst.layout.locked)) return;
    ev.preventDefault();
    this._cancelActiveDrag();
    el.classList.add('is-dragging');
    const rect = canvas.getBoundingClientRect();
    const startX = Number(inst.layout.x) || 0;
    const startY = Number(inst.layout.y) || 0;
    const w = Number(inst.layout.w) || 26;
    const h = Number(inst.layout.h) || 24;
    const sx = ev.clientX, sy = ev.clientY;
    const maxY = canvas.scrollHeight > canvas.clientHeight + 2 ? 500 : 100;
    let last = { x: startX, y: startY, w: w, h: h };
    let moved = false;
    let viewDrag = false;
    let hoverKey = '';
    let targets = [];
    let dock = null;
    let ghost = null;
    let ghostHint = null;
    const page = this._q('page');
    const def = WIDGET_CATALOG.find(x => x.id === inst.type) || {};
    const title = inst.title || def.label || inst.type || 'Widget';
    const placeGhost = e => {
      if (!ghost) return;
      const vw = window.innerWidth || 1024;
      const vh = window.innerHeight || 768;
      const gx = Math.max(8, Math.min(e.clientX + 16, vw - 190));
      const gy = Math.max(8, Math.min(e.clientY + 16, vh - 64));
      ghost.style.transform = 'translate3d(' + Math.round(gx) + 'px,' + Math.round(gy) + 'px,0)';
    };
    const ensureViewDragUi = e => {
      if (viewDrag) return;
      viewDrag = true;
      if (page) page.setAttribute('data-view-drag', 'on');
      el.classList.add('view-dragging');
      const entries = this._viewDropEntries();
      this.shadowRoot.querySelectorAll('.sb-item[data-key]').forEach(navEl => {
        const k = navEl.getAttribute('data-key');
        if (!k || k === this._cardKey()) return;
        const r = navEl.getBoundingClientRect();
        if (!r.width || !r.height) return;
        const ent = entries.find(x => x.key === k);
        const lblEl = navEl.querySelector('.sb-label');
        const lbl = (ent && ent.label) || (lblEl && lblEl.textContent) || navEl.getAttribute('title') || k;
        targets.push({ key: k, label: lbl, el: navEl });
      });
      const covered = new Set(targets.map(t => t.key));
      const missing = entries.filter(e => !covered.has(e.key));
      dock = this._buildViewDropDock(missing);
      if (dock) {
        this.shadowRoot.appendChild(dock);
        dock.querySelectorAll('.wvd-chip[data-view-key]').forEach(chip => {
          const k = chip.getAttribute('data-view-key');
          const ent = missing.find(x => x.key === k);
          if (k && ent) targets.push({ key: k, label: ent.label, el: chip });
        });
      }
      ghost = document.createElement('div');
      ghost.className = 'widget-drag-ghost';
      ghost.innerHTML = '<span class="wdg-ico">' + this._renderIcon((inst.config && inst.config.customIcon) || def.icon || 'home', def.icon || 'home') + '</span>' +
        '<span class="wdg-body"><span class="wdg-title">' + this._esc(title) + '</span><span class="wdg-hint" data-ref="viewHint">Sposta su una vista</span></span>';
      this.shadowRoot.appendChild(ghost);
      ghostHint = ghost.querySelector('[data-ref="viewHint"]');
      placeGhost(e);
    };
    const cleanup = () => {
      window.removeEventListener('pointermove', move);
      window.removeEventListener('pointerup', up);
      window.removeEventListener('pointercancel', cancel);
      el.classList.remove('is-dragging', 'view-dragging', 'view-drop-armed');
      if (page) page.removeAttribute('data-view-drag');
      if (dock && dock.parentNode) dock.parentNode.removeChild(dock);
      if (ghost && ghost.parentNode) ghost.parentNode.removeChild(ghost);
      (targets || []).forEach(t => {
        if (t && t.el) { try { t.el.classList.remove('view-drop-hover'); } catch (e) {} }
      });
      dock = null;
      ghost = null;
      ghostHint = null;
      targets = [];
      hoverKey = '';
      if (this._activeDragCleanup === cleanup) this._activeDragCleanup = null;
    };
    const cancel = () => {
      const hadViewDrag = moved;
      cleanup();
      if (hadViewDrag) {
        el.style.left = startX + '%';
        el.style.top = startY + '%';
        this._updateWidgets();
      }
    };
    const move = e => {
      if (!moved && Math.abs(e.clientX - sx) + Math.abs(e.clientY - sy) <= 4) return;
      if (!moved) {
        moved = true;
        ensureViewDragUi(e);
      }
      if (viewDrag) {
        placeGhost(e);
        const hit = this._findViewDropTargetAt(e.clientX, e.clientY, targets);
        const nextKey = hit ? hit.key : '';
        if (nextKey !== hoverKey) {
          hoverKey = nextKey;
          this._setViewDropHover(hoverKey, targets, ghostHint);
          el.classList.toggle('view-drop-armed', !!nextKey);
        }
        if (nextKey) return;
      }
      const nx = clamp(startX + (e.clientX - sx) / rect.width * 100, 0, 100 - w);
      const ny = clamp(startY + (e.clientY - sy) / rect.height * 100, 0, maxY - h);
      el.style.left = nx + '%';
      el.style.top = ny + '%';
      last = { x: nx, y: ny, w: w, h: h };
    };
    const up = e => {
      let targetKey = hoverKey;
      if (e && typeof e.clientX === 'number' && targets.length) {
        const hit = this._findViewDropTargetAt(e.clientX, e.clientY, targets);
        if (hit) targetKey = hit.key;
      }
      const wasDragged = moved;
      cleanup();
      if (targetKey && targetKey !== this._cardKey()) {
        this._swipeSuppressClickUntil = Date.now() + 300;
        this._updateWidgets();
        this._moveWidgetToView(targetKey, id).then(ok => {
          if (!ok && this._isAdmin()) this._showCloneToast('Spostamento non riuscito');
        });
        return;
      }
      if (!wasDragged) return;
      let target = this._snapLayoutToWireframe(last, inst);
      if (target === last) target = this._snapLayoutToGrid(last);
      this._commitDoc('page', p => {
        const it = (p.instances || []).find(x => x.id === id);
        if (it) it.layout = Object.assign({}, it.layout || {}, {
          x: Math.round(target.x * 100) / 100,
          y: Math.round(target.y * 100) / 100,
          w: Math.round(target.w * 100) / 100,
          h: Math.round(target.h * 100) / 100
        });
      });
    };
    this._activeDragCleanup = cleanup;
    window.addEventListener('pointermove', move);
    window.addEventListener('pointerup', up);
    window.addEventListener('pointercancel', cancel);
  }

  _startResize(ev, el, id) {
    if (!this._isAdmin() || !this._layoutEditing || this._wireframeEditing || this._isPhoneFlow() || this._effMode === 'phone') return;
    if (ev.button !== undefined && ev.button !== 0) return;
    const canvas = this._q('canvas');
    const inst = (this._state.instances || []).find(x => x.id === id);
    if (!canvas || !inst || (inst.layout && inst.layout.locked)) return;
    ev.preventDefault();
    ev.stopPropagation();
    this._cancelActiveDrag();
    el.classList.add('is-resizing');
    const rect = canvas.getBoundingClientRect();
    const startW = Number(inst.layout.w) || 26;
    const startH = Number(inst.layout.h) || 24;
    const startX = Number(inst.layout.x) || 0;
    const startY = Number(inst.layout.y) || 0;
    const sx = ev.clientX, sy = ev.clientY;
    const maxBottom = (canvas.scrollHeight > canvas.clientHeight + 2 || startY + startH > 100.5) ? 500 : 100;
    let last = { x: startX, y: startY, w: startW, h: startH };
    const cleanup = () => {
      window.removeEventListener('pointermove', move);
      window.removeEventListener('pointerup', up);
      window.removeEventListener('pointercancel', up);
      el.classList.remove('is-resizing');
      if (this._activeDragCleanup === cleanup) this._activeDragCleanup = null;
    };
    const move = e => {
      const nw = clamp(startW + (e.clientX - sx) / rect.width * 100, 12, 100 - startX);
      const nh = clamp(startH + (e.clientY - sy) / rect.height * 100, 12, Math.max(12, maxBottom - startY));
      el.style.width = nw + '%';
      el.style.height = nh + '%';
      last = { x: startX, y: startY, w: nw, h: nh };
    };
    const up = () => {
      cleanup();
      let target = this._snapLayoutToWireframe(last, inst);
      if (target === last) target = this._snapLayoutToGrid(last);
      this._commitDoc('page', p => {
        const it = (p.instances || []).find(x => x.id === id);
        if (it) it.layout = Object.assign({}, it.layout || {}, {
          x: Math.round(target.x * 100) / 100,
          y: Math.round(target.y * 100) / 100,
          w: Math.round(target.w * 100) / 100,
          h: Math.round(target.h * 100) / 100
        });
      });
    };
    this._activeDragCleanup = cleanup;
    window.addEventListener('pointermove', move);
    window.addEventListener('pointerup', up);
    window.addEventListener('pointercancel', up);
  }

  _toggleWidget(id) {
    const inst = (this._state.instances || []).find(x => x.id === id);
    if (!inst || !this._hass) return;
    const ent = this._widgetEntity(inst);
    if (!ent) return;
    const dom = ent.split('.')[0];
    try {
      if (dom === 'light' || dom === 'switch') {
        this._hass.callService(dom, 'toggle', { entity_id: ent });
      } else if (dom === 'climate') {
        const s = this._s(ent);
        const on = s && s.state && s.state !== 'off';
        this._hass.callService('climate', on ? 'turn_off' : 'turn_on', { entity_id: ent });
      }
    } catch (e) {}
  }

  _mediaAction(id, act) {
    const inst = (this._state.instances || []).find(x => x.id === id);
    if (!inst || !this._hass) return;
    const ent = this._widgetEntity(inst);
    if (!ent || ent.indexOf('media_player.') !== 0) return;
    const svc = act === 'previous' ? 'media_previous_track' : (act === 'next' ? 'media_next_track' : 'media_play_pause');
    try { this._hass.callService('media_player', svc, { entity_id: ent }); } catch (e) {}
  }

  _stepClimate(id, delta) {
    const inst = (this._state.instances || []).find(x => x.id === id);
    if (!inst || !this._hass || !delta) return;
    const ent = this._widgetEntity(inst);
    if (!ent || ent.indexOf('climate.') !== 0) return;
    const s = this._s(ent);
    const a = (s && s.attributes) || {};
    let target = Number(a.temperature);
    if (!isFinite(target)) target = Number(a.current_temperature);
    if (!isFinite(target)) return;
    let step = Number(a.target_temp_step);
    if (!isFinite(step) || step <= 0) step = 0.5;
    let next = target + delta * step;
    const min = Number(a.min_temp);
    const max = Number(a.max_temp);
    if (isFinite(min)) next = Math.max(min, next);
    if (isFinite(max)) next = Math.min(max, next);
    next = Math.round(next * 10) / 10;
    try { this._hass.callService('climate', 'set_temperature', { entity_id: ent, temperature: next }); } catch (e) {}
  }

  _summaryLabels(type) {
    if (type === 'plugs') return {
      domain: 'switch',
      icon: 'prese',
      one: 'attiva',
      many: 'attive',
      noneShort: 'Nessuna attiva',
      none: 'Nessuna presa attiva',
      other: 'Altre prese',
      modalOne: 'presa accesa',
      modalMany: 'prese accese',
      modalTitle: 'Prese accese',
      modalEmpty: 'Nessuna presa accesa al momento.',
      groupSection: 'Gruppi prese',
      groupPlaceholder: 'Seleziona gruppo prese…',
      groupAdd: '+ Aggiungi gruppo prese',
      itemKind: 'Presa'
    };
    return {
      domain: 'light',
      icon: 'luci',
      one: 'accesa',
      many: 'accese',
      noneShort: 'Nessuna accesa',
      none: 'Nessuna luce accesa',
      other: 'Altre luci',
      modalOne: 'luce accesa',
      modalMany: 'luci accese',
      modalTitle: 'Luci accese',
      modalEmpty: 'Nessuna luce accesa al momento.',
      groupSection: 'Gruppi luci',
      groupPlaceholder: 'Seleziona gruppo luci…',
      groupAdd: '+ Aggiungi gruppo luci',
      itemKind: 'Luce'
    };
  }

  _summaryCfg(inst) {
    const isPlugs = !!(inst && inst.type === 'plugs');
    const cfg = (inst && inst.config) || {};
    const keys = isPlugs
      ? { groups: 'plugGroups', chips: 'plugsChips', align: 'plugsAlign', layout: 'plugsLayout', textSize: 'plugsTextSize' }
      : { groups: 'lightGroups', chips: 'lightsChips', align: 'lightsAlign', layout: 'lightsLayout', textSize: 'lightsTextSize' };
    const alignRaw = ['auto', 'left', 'center', 'right'].indexOf(cfg[keys.align]) >= 0 ? cfg[keys.align] : 'auto';
    const chips = toBool(cfg[keys.chips], false);
    const txtRaw = cfg[keys.textSize];
    const textSize = txtRaw === undefined || txtRaw === null || txtRaw === '' || !isFinite(Number(txtRaw))
      ? 100 : Math.round(clamp(Number(txtRaw), 60, 200));
    return {
      keys: keys,
      groups: sanitizeLightGroups(cfg[keys.groups]),
      chips: chips,
      alignRaw: alignRaw,
      align: alignRaw === 'auto' ? (chips ? 'left' : 'center') : alignRaw,
      layout: ['horizontal', 'icon-top', 'icon-bottom'].indexOf(cfg[keys.layout]) >= 0 ? cfg[keys.layout] : 'horizontal',
      textSize: textSize
    };
  }

  _lightsInfo(inst) {
    const L = this._summaryLabels(inst && inst.type);
    const domPrefix = L.domain + '.';
    const st = (this._hass && this._hass.states) || {};
    const cfgGroups = this._summaryCfg(inst).groups;
    const all = Object.keys(st).filter(e => e.indexOf(domPrefix) === 0).sort();
    const isAvail = e => {
      const s = st[e];
      return !!(s && s.state !== 'unavailable' && s.state !== 'unknown');
    };
    const isGroupEnt = e => {
      const s = st[e];
      const a = (s && s.attributes) || {};
      return Array.isArray(a.entity_id) && a.entity_id.length > 0;
    };
    const resolvedAll = all
      .map(e => this._resolve(e) || e)
      .filter((e, i, arr) => e && arr.indexOf(e) === i)
      .filter(isAvail);
    const directMembers = e => {
      const r = this._resolve(e) || e;
      const s = st[r];
      const a = (s && s.attributes) || {};
      const raw = Array.isArray(a.entity_id) ? a.entity_id : [];
      const members = raw
        .map(x => this._resolve(String(x)) || String(x))
        .filter(x => String(x).indexOf(domPrefix) === 0 && st[x])
        .filter((x, i, arr) => arr.indexOf(x) === i);
      if (members.length) return members;
      return (String(r).indexOf(domPrefix) === 0 && st[r] && !isGroupEnt(r)) ? [r] : [];
    };
    const membersOf = e => {
      const seen = new Set();
      const out = [];
      const walk = x0 => {
        const r = this._resolve(String(x0)) || String(x0);
        if (!r || seen.has(r)) return;
        seen.add(r);
        if (String(r).indexOf(domPrefix) !== 0 || !st[r]) return;
        if (isGroupEnt(r)) {
          const a = (st[r] && st[r].attributes) || {};
          const raw = Array.isArray(a.entity_id) ? a.entity_id : [];
          raw.forEach(walk);
          return;
        }
        if (out.indexOf(r) < 0) out.push(r);
      };
      walk(e);
      return out;
    };
    const leaf = resolvedAll.filter(e => !isGroupEnt(e));
    const leafPool = leaf.length ? leaf : resolvedAll;
    const isOn = e => {
      const s = st[e];
      return !!(s && s.state === 'on' && String(e).indexOf(domPrefix) === 0);
    };
    const clampK = v => Math.round(clamp(v, 1000, 9000));
    const hex2 = n => {
      const s = clamp(Math.round(Number(n) || 0), 0, 255).toString(16);
      return s.length < 2 ? '0' + s : s;
    };
    const hsToHex = hs => {
      const h = (((Number(hs[0]) || 0) % 360) + 360) % 360;
      const sat = clamp((Number(hs[1]) || 0) / 100, 0, 1);
      const v = 1;
      const c = v * sat;
      const x = c * (1 - Math.abs(((h / 60) % 2) - 1));
      const m = v - c;
      let r = 0, g = 0, b = 0;
      if (h < 60) { r = c; g = x; }
      else if (h < 120) { r = x; g = c; }
      else if (h < 180) { g = c; b = x; }
      else if (h < 240) { g = x; b = c; }
      else if (h < 300) { r = x; b = c; }
      else { r = c; b = x; }
      return '#' + hex2((r + m) * 255) + hex2((g + m) * 255) + hex2((b + m) * 255);
    };
    const lightItem = e => {
      const s = st[e] || {};
      const a = s.attributes || {};
      if (L.domain !== 'light') {
        return { entity: e, name: this._fname(e), brightness: null, hasBrightness: false, hasColorTemp: false, hasColor: false, kelvin: null, minK: 2000, maxK: 6500, colorHex: '#ffffff' };
      }
      const modes = Array.isArray(a.supported_color_modes) ? a.supported_color_modes.map(String) : [];
      const features = isFinite(Number(a.supported_features)) ? Number(a.supported_features) : 0;
      const hasBrightness = modes.some(m => m && m !== 'onoff') || (features & 1) === 1 ||
        (modes.length === 0 && a.supported_features == null && a.brightness != null);
      let brightness = null;
      if (hasBrightness && a.brightness !== undefined && a.brightness !== null && isFinite(Number(a.brightness))) {
        brightness = clamp(Math.round(Number(a.brightness) / 255 * 100), 0, 100);
      }
      const hasColorTemp = modes.indexOf('color_temp') >= 0 || (features & 2) === 2;
      const hasColor = modes.some(m => ['hs', 'rgb', 'rgbw', 'rgbww', 'xy'].indexOf(m) >= 0) || (features & 16) === 16;
      let kelvin = null, minK = 2000, maxK = 6500;
      if (hasColorTemp) {
        if (a.color_temp_kelvin !== undefined && a.color_temp_kelvin !== null && isFinite(Number(a.color_temp_kelvin))) {
          kelvin = clampK(Number(a.color_temp_kelvin));
        } else if (a.color_temp !== undefined && a.color_temp !== null && Number(a.color_temp) > 0) {
          kelvin = clampK(1000000 / Number(a.color_temp));
        }
        if (a.min_color_temp_kelvin !== undefined && a.min_color_temp_kelvin !== null && isFinite(Number(a.min_color_temp_kelvin))) {
          minK = clampK(Number(a.min_color_temp_kelvin));
        } else if (a.max_mireds !== undefined && a.max_mireds !== null && Number(a.max_mireds) > 0) {
          minK = clampK(1000000 / Number(a.max_mireds));
        }
        if (a.max_color_temp_kelvin !== undefined && a.max_color_temp_kelvin !== null && isFinite(Number(a.max_color_temp_kelvin))) {
          maxK = clampK(Number(a.max_color_temp_kelvin));
        } else if (a.min_mireds !== undefined && a.min_mireds !== null && Number(a.min_mireds) > 0) {
          maxK = clampK(1000000 / Number(a.min_mireds));
        }
        if (maxK < minK) { const tmp = minK; minK = maxK; maxK = tmp; }
        if (kelvin === null) kelvin = Math.round((minK + maxK) / 2);
        kelvin = clamp(kelvin, minK, maxK);
      }
      let colorHex = '#ffffff';
      if (hasColor) {
        if (Array.isArray(a.rgb_color) && a.rgb_color.length >= 3) {
          colorHex = '#' + hex2(a.rgb_color[0]) + hex2(a.rgb_color[1]) + hex2(a.rgb_color[2]);
        } else if (Array.isArray(a.hs_color) && a.hs_color.length >= 2) {
          colorHex = hsToHex(a.hs_color);
        }
      }
      return {
        entity: e, name: this._fname(e), brightness: brightness,
        hasBrightness: hasBrightness, hasColorTemp: hasColorTemp, hasColor: hasColor,
        kelvin: kelvin, minK: minK, maxK: maxK, colorHex: colorHex
      };
    };
    const groups = [];
    let onCount = 0;
    if (cfgGroups.length) {
      const used = new Set();
      cfgGroups.forEach(g => {
        const ge = g.entity ? (this._resolve(g.entity) || g.entity) : '';
        if (!ge) return;
        const members = directMembers(ge);
        const onMembers = members.filter(e => isOn(e) && !used.has(e));
        if (!onMembers.length) return;
        onMembers.forEach(e => used.add(e));
        onCount += onMembers.length;
        groups.push({ title: g.title || this._fname(ge), items: onMembers.map(lightItem) });
      });
    } else {
      const onList = leafPool.filter(isOn);
      const onSet = new Set(onList);
      const used = new Set();
      resolvedAll.filter(isGroupEnt).forEach(ge => {
        const members = membersOf(ge).filter(e => onSet.has(e) && !used.has(e));
        if (!members.length) return;
        members.forEach(e => used.add(e));
        groups.push({ title: this._fname(ge), items: members.map(lightItem) });
      });
      const rest = onList.filter(e => !used.has(e));
      if (rest.length) groups.push({ title: L.other, items: rest.map(lightItem) });
      onCount = onList.length;
    }
    const sub = onCount
      ? (groups.length + (groups.length === 1 ? ' gruppo' : ' gruppi'))
      : L.none;
    return { onCount: onCount, groups: groups, sub: sub };
  }

  _lightsModalInnerHtml(inst) {
    const L = this._summaryLabels(inst && inst.type);
    const info = this._lightsInfo(inst);
    const head = '<div class="lm-top">' +
      '<div class="lm-total"><b>' + info.onCount + '</b> ' + (info.onCount === 1 ? L.modalOne : L.modalMany) + '</div>' +
      '<div class="lm-actions">' +
        (info.onCount ? '<button type="button" class="mini danger" data-lights-all-off>Spegni tutte</button>' : '') +
        '<button type="button" class="mini" data-close>Chiudi</button>' +
      '</div>' +
    '</div>';
    if (!info.onCount) return head + '<div class="lm-empty">' + L.modalEmpty + '</div>';
    const groups = info.groups.map(g =>
      '<section class="lm-group">' +
        '<div class="lm-group-head">' +
          '<span class="lm-group-title">' + this._esc(g.title) + '</span>' +
          '<span class="lm-count">' + g.items.length + '</span>' +
        '</div>' +
        '<div class="lm-list">' + g.items.map(it => {
          const ent = this._esc(it.entity);
          const name = this._esc(it.name);
          const pct = it.brightness === null ? 100 : it.brightness;
          let meta = L.itemKind;
          if (it.hasBrightness) meta = (it.brightness === null ? 'Dimmer' : (it.brightness + '% luminosità'));
          else if (it.hasColorTemp && it.kelvin !== null) meta = it.kelvin + 'K';
          else if (it.hasColor) meta = 'Colore';
          let ctrls = '';
          if (it.hasBrightness) {
            ctrls += '<label class="lm-ctl"><span>Luminosità <b data-bright-val="' + ent + '">' + pct + '%</b></span>' +
              '<input type="range" class="lm-range" data-light-brightness="' + ent + '" min="1" max="100" step="1" value="' + pct + '" aria-label="Luminosità ' + name + '"></label>';
          }
          if (it.hasColorTemp && it.kelvin !== null) {
            ctrls += '<label class="lm-ctl"><span>Temperatura <b data-temp-val="' + ent + '">' + it.kelvin + 'K</b></span>' +
              '<input type="range" class="lm-range" data-light-temp="' + ent + '" min="' + it.minK + '" max="' + it.maxK + '" step="50" value="' + it.kelvin + '" aria-label="Temperatura colore ' + name + '"></label>';
          }
          if (it.hasColor) {
            ctrls += '<label class="lm-ctl lm-ctl-color"><span>Colore</span>' +
              '<input type="color" class="lm-color" data-light-color="' + ent + '" value="' + it.colorHex + '" aria-label="Colore ' + name + '"></label>';
          }
          return '<div class="lm-row">' +
            '<span class="lm-ico">' + this._renderIcon(L.icon, L.icon) + '</span>' +
            '<div class="lm-info"><div class="lm-name">' + name + '</div>' +
            '<div class="lm-meta">' + this._esc(meta) + '</div></div>' +
            '<button type="button" class="lm-btn" data-light-toggle="' + ent + '">Spegni</button>' +
            (ctrls ? '<div class="lm-ctrls">' + ctrls + '</div>' : '') +
          '</div>';
        }).join('') + '</div>' +
      '</section>'
    ).join('');
    return head + groups;
  }

  _openLightsModal(id) {
    this._openSummaryModal(id);
  }

  _openPlugsModal(id) {
    this._openSummaryModal(id);
  }

  _openWidgetPopup(inst) {
    if (!inst) return;
    const cfg = inst.config || {};
    if (!toBool(cfg.popupEnabled, true)) return;
    const type = inst.type || '';
    if (type === 'lights') {
      this._openLightsModal(inst.id);
      return;
    }
    if (type === 'plugs') {
      this._openPlugsModal(inst.id);
      return;
    }
    if (type === 'ov-weather' || type === 'lgt-weather') {
      this._openWeather(inst);
      return;
    }
    if (type === 'ov-sun') {
      this._openSun(inst);
      return;
    }
    if (type === 'ov-security') {
      this._openSecurityModal(inst);
      return;
    }
    let ent = '';
    if (type === 'camera') {
      const cams = this._cameraList(inst);
      ent = cams[0] || this._widgetEntity(inst);
    } else {
      ent = this._widgetEntity(inst);
    }
    if (ent) {
      try { this.dispatchEvent(new CustomEvent('hass-more-info', { detail: { entityId: ent }, bubbles: true, composed: true })); } catch (e) {}
      return;
    }
    this._openModal(inst.title || 'Widget',
      '<div class="empty-note">Nessuna entità configurata per questo widget. Apri le impostazioni del widget per selezionarne una.</div>',
      { kind: 'widget-popup' });
  }

  _securityIds(raw) {
    const arr = Array.isArray(raw) ? raw : String(raw == null ? '' : raw).split(/[\n,]+/);
    const out = [], seen = {};
    arr.map(x => String(x || '').trim()).filter(Boolean).forEach(x => {
      const rid = this._resolve(x) || x;
      const s = this._s(rid);
      const a = (s && s.attributes) || {};
      const members = Array.isArray(a.entity_id) && a.entity_id.length ? a.entity_id : [rid];
      members.forEach(m => {
        const mid = this._resolve(String(m || '').trim()) || String(m || '').trim();
        if (!mid || seen[mid]) return;
        if (adwIsFrigateEntity(this, mid, this._s(mid))) return;
        seen[mid] = 1;
        out.push(mid);
      });
    });
    return out;
  }

  _securityGroups(inst) {
    const cfg = (inst && inst.config) || {};
    const out = {};
    ['doors', 'windows', 'sensors'].forEach(k => {
      out[k] = this._securityIds(cfg[k]);
    });
    return out;
  }

  _securityCall(inst, svc, codeOverride) {
    if (!this._hass || !inst || !svc) return { ok: false, reason: 'service' };
    const cfg = inst.config || {};
    const id = this._resolve(cfg.entity) || (cfg.entity ? '' : this._pickDomain('alarm_control_panel'));
    if (!id) return { ok: false, reason: 'entity' };
    const s = this._s(id);
    const a = (s && s.attributes) || {};
    const pinRequired = !!cfg.pin_enabled;
    const data = { entity_id: id };
    const typed = codeOverride !== undefined && codeOverride !== null ? String(codeOverride).trim() : '';
    if (pinRequired) {
      const isDisarm = svc === 'alarm_disarm' || /disarm/i.test(svc);
      if (isDisarm && !typed) return { ok: false, reason: 'pin' };
      const code = typed || String(cfg.pin_code || '').trim();
      if (code) data.code = code;
    }
    try {
      this._hass.callService('alarm_control_panel', svc, data);
      return { ok: true };
    } catch (e) {
      return { ok: false, reason: 'call' };
    }
  }

  _securityModalHtml(inst) {
    const cfg = inst.config || {};
    const groups = this._securityGroups(inst);
    const alarmId = this._resolve(cfg.entity) || (cfg.entity ? '' : this._pickDomain('alarm_control_panel'));
    const alarm = this._s(alarmId);
    const ast = String(alarm ? alarm.state : '').trim().toLowerCase();
    let stateLbl = 'Disattivo', stateTone = 'eco', stateIcon = 'shield';
    if (ast === 'triggered') { stateLbl = 'ALLARME'; stateTone = 'alert'; stateIcon = 'shield-lock'; }
    else if (ast === 'pending') { stateLbl = 'In attesa'; stateTone = 'warm'; stateIcon = 'shield-home'; }
    else if (ast === 'arming') { stateLbl = 'Inserimento…'; stateTone = 'warm'; stateIcon = 'shield-home'; }
    else if (ast === 'armed_home' || ast === 'armed_night') { stateLbl = 'Parziale'; stateTone = 'warm'; stateIcon = 'shield-home'; }
    else if (ast.indexOf('armed') === 0) { stateLbl = 'Attivo'; stateTone = 'alert'; stateIcon = 'shield-lock'; }
    else if (ast === 'disarmed') { stateLbl = 'Disattivo'; stateTone = 'eco'; stateIcon = 'shield'; }
    else if (!alarm || ast === 'unavailable' || ast === 'unknown' || !ast) { stateLbl = alarm ? 'Non disponibile' : 'Non configurato'; stateTone = 'off'; stateIcon = 'shield'; }
    else { stateLbl = ast.charAt(0).toUpperCase() + ast.slice(1); stateTone = 'cool'; stateIcon = 'shield'; }
    const defs = [
      { key: 'doors', title: 'Porte', iconOpen: 'mdi:door-open', onText: 'Aperta' },
      { key: 'windows', title: 'Finestre', iconOpen: 'mdi:window-open-variant', onText: 'Aperta' },
      { key: 'sensors', title: 'Sensori', iconOpen: 'mdi:motion-sensor', onText: 'Attivo' }
    ];
    const openCats = [];
    const openNames = [];
    defs.forEach(def => {
      const list = groups[def.key] || [];
      const rows = [];
      list.forEach(id => {
        const s = this._s(id);
        if (!s) return;
        const a = s.attributes || {};
        const ss = String(s.state || '').trim().toLowerCase();
        const on = def.key === 'sensors'
          ? (ss === 'on' || ss === 'detected' || ss === 'open')
          : (ss === 'on' || ss === 'open' || ss === 'opening' || ss === 'closing');
        if (!on) return;
        const name = this._fname(id);
        openNames.push(name);
        let ico = def.iconOpen;
        if (def.key === 'sensors') {
          const ai = a.icon ? String(a.icon) : '';
          ico = /^mdi:/.test(ai) ? ai : 'mdi:motion-sensor';
        }
        rows.push('<div class="sec-row on">' +
          '<span class="sec-row-ico">' + this._renderIcon(ico, 'finestre') + '</span>' +
          '<span class="sec-row-name">' + this._esc(name) + '</span>' +
          '<span class="sec-row-state">' + def.onText + '</span></div>');
      });
      if (rows.length) openCats.push({ title: def.title, count: rows.length, rows: rows.join('') });
    });
    const openSummary = openNames.length
      ? '<div class="sec-open-list"><b>' + openNames.length + (openNames.length === 1 ? ' apertura' : ' aperture') + ':</b> ' + this._esc(openNames.join(' · ')) + '</div>'
      : '<div class="sec-open-list sec-open-none">Nessuna apertura: porte, finestre e sensori chiusi o inattivi</div>';
    let html = '<div class="sec-status">' +
      '<span class="sec-status-ico sec-tone-' + stateTone + '">' + this._renderIcon(stateIcon, 'shield') + '</span>' +
      '<div class="sec-status-text"><div class="sec-status-title">' + this._esc(inst.title || 'Sicurezza') + '</div>' +
      '<div class="sec-status-state sec-tone-' + stateTone + '">' + this._esc(stateLbl) + '</div>' + openSummary + '</div></div>';
    const acts = [
      ['alarm_disarm', 'Disinserisci', 'shield-off', '#27ae60'],
      ['alarm_arm_home', 'Parziale', 'shield-home', '#f39c12'],
      ['alarm_arm_away', 'Inserisci', 'shield-lock', '#e74c3c']
    ];
    html += '<div class="sec-actions">' + acts.map(a =>
      '<button type="button" class="sec-act" data-sec-svc="' + a[0] + '" style="background:' + a[3] + '22;border-color:' + a[3] + '88;color:' + a[3] + '">' +
        this._renderIcon(a[2], 'shield') + '<span>' + a[1] + '</span></button>'
    ).join('') + '</div>';
    html += '<div class="sec-msg" data-sec-msg></div>';
    const pinRequired = !!cfg.pin_enabled;
    if (pinRequired) {
      html += '<div class="sec-pin-row"><input type="password" class="set-input sec-pin" data-sec-pin inputmode="numeric" autocomplete="off" placeholder="Inserisci codice PIN"></div>';
    }
    if (openCats.length) {
      html += '<div class="sec-cats">' + openCats.map(cat =>
        '<section class="sec-cat"><div class="sec-cat-head"><span class="sec-cat-title">' + cat.title + '</span><span class="sec-cat-count active">' + cat.count + '</span></div>' +
        '<div class="sec-cat-list">' + cat.rows + '</div></section>'
      ).join('') + '</div>';
    }
    return html;
  }

  _openSecurityModal(inst) {
    if (!inst) return;
    this._securityInstId = inst.id;
    const html = this._securityModalHtml(inst);
    this._openModal(inst.title || 'Sicurezza', '<div class="sec-wrap" data-security-modal>' + html + '</div>', { kind: 'security', panelClass: 'security-panel' });
    const body = this._q('mbody');
    const wrap = body && body.querySelector('[data-security-modal]');
    if (!wrap) return;
    wrap._adSecHtml = html;
    wrap.addEventListener('click', ev => {
      const btn = ev.target && ev.target.closest ? ev.target.closest('[data-sec-svc]') : null;
      if (!btn) return;
      const svc = btn.getAttribute('data-sec-svc');
      const current = (this._state.instances || []).find(x => x.id === this._securityInstId) || inst;
      const inp = wrap.querySelector('[data-sec-pin]');
      const res = this._securityCall(current, svc, inp ? inp.value : '');
      const msg = wrap.querySelector('[data-sec-msg]');
      if (res && !res.ok) {
        if (msg) msg.textContent = res.reason === 'pin' ? 'Inserisci il codice PIN per disinserire.' : (res.reason === 'entity' ? 'Allarme non configurato.' : 'Comando non inviato.');
        if (res.reason === 'pin' && inp) { try { inp.focus(); } catch (e) {} }
      } else {
        if (msg) msg.textContent = '';
        if (inp) inp.value = '';
      }
    });
  }

  _syncSecurityModal() {
    if (this._modalKind !== 'security' || !this._securityInstId) return;
    const body = this._q('mbody');
    const wrap = body && body.querySelector('[data-security-modal]');
    if (!wrap) return;
    const ae = this.shadowRoot && this.shadowRoot.activeElement;
    if (ae && ae.closest && ae.closest('[data-security-modal]') && (ae.tagName === 'INPUT' || ae.tagName === 'SELECT' || ae.tagName === 'TEXTAREA')) return;
    const inst = (this._state.instances || []).find(x => x.id === this._securityInstId);
    if (!inst) return;
    const html = this._securityModalHtml(inst);
    if (wrap._adSecHtml === html) return;
    const oldInp = wrap.querySelector('[data-sec-pin]');
    const pinVal = oldInp ? oldInp.value : '';
    wrap._adSecHtml = html;
    wrap.innerHTML = html;
    if (pinVal) { const ninp = wrap.querySelector('[data-sec-pin]'); if (ninp) ninp.value = pinVal; }
  }

  _openSummaryModal(id) {
    const inst = (this._state.instances || []).find(x => x.id === id);
    if (!inst) return;
    const L = this._summaryLabels(inst.type);
    this._lightsModalId = id;
    const html = this._lightsModalInnerHtml(inst);
    this._openModal(inst.title || L.modalTitle,
      '<div class="lm-wrap" data-lights-modal>' + html + '</div>',
      { kind: 'lights', panelClass: 'lights-panel' });
    const body = this._q('mbody');
    const wrap = body && body.querySelector('[data-lights-modal]');
    if (!wrap) return;
    wrap._adLightsHtml = html;
    wrap.addEventListener('click', ev => {
      const allOff = ev.target.closest('[data-lights-all-off]');
      if (allOff && this._hass) {
        const info = this._lightsInfo(inst);
        const ents = [];
        info.groups.forEach(g => g.items.forEach(it => {
          if (it && it.entity && ents.indexOf(it.entity) < 0) ents.push(it.entity);
        }));
        if (ents.length) {
          try { this._hass.callService(L.domain, 'turn_off', { entity_id: ents }); } catch (e) {}
        }
        return;
      }
      const tg = ev.target.closest('[data-light-toggle]');
      if (!tg || !this._hass) return;
      const ent = tg.getAttribute('data-light-toggle');
      if (!ent) return;
      try { this._hass.callService(L.domain, 'turn_off', { entity_id: ent }); } catch (e) {}
    });
    wrap.addEventListener('input', ev => {
      const rngB = ev.target.closest('[data-light-brightness]');
      if (rngB) {
        const lbl = rngB.closest('.lm-ctl') && rngB.closest('.lm-ctl').querySelector('b');
        if (lbl) lbl.textContent = rngB.value + '%';
        return;
      }
      const rngT = ev.target.closest('[data-light-temp]');
      if (rngT) {
        const lbl = rngT.closest('.lm-ctl') && rngT.closest('.lm-ctl').querySelector('b');
        if (lbl) lbl.textContent = rngT.value + 'K';
      }
    });
    wrap.addEventListener('change', ev => {
      if (!this._hass) return;
      const rng = ev.target.closest('[data-light-brightness]');
      if (rng) {
        const ent = rng.getAttribute('data-light-brightness');
        if (!ent) return;
        const pct = clamp(Math.round(Number(rng.value)), 0, 100);
        try {
          if (pct <= 0) this._hass.callService('light', 'turn_off', { entity_id: ent });
          else this._hass.callService('light', 'turn_on', { entity_id: ent, brightness_pct: pct });
        } catch (e) {}
        try { rng.blur(); } catch (e) {}
        return;
      }
      const tmp = ev.target.closest('[data-light-temp]');
      if (tmp) {
        const ent = tmp.getAttribute('data-light-temp');
        if (!ent) return;
        const k = Math.round(clamp(Number(tmp.value), 1000, 9000));
        try { this._hass.callService('light', 'turn_on', { entity_id: ent, color_temp_kelvin: k }); } catch (e) {}
        try { tmp.blur(); } catch (e) {}
        return;
      }
      const col = ev.target.closest('[data-light-color]');
      if (col) {
        const ent = col.getAttribute('data-light-color');
        if (!ent) return;
        const hex = String(col.value || '#ffffff').replace('#', '');
        const r = parseInt(hex.slice(0, 2), 16) || 0;
        const g = parseInt(hex.slice(2, 4), 16) || 0;
        const b = parseInt(hex.slice(4, 6), 16) || 0;
        try { this._hass.callService('light', 'turn_on', { entity_id: ent, rgb_color: [r, g, b] }); } catch (e) {}
        try { col.blur(); } catch (e) {}
      }
    });
  }

  _syncLightsModal() {
    if (this._modalKind !== 'lights' || !this._lightsModalId) return;
    const inst = (this._state.instances || []).find(x => x.id === this._lightsModalId);
    const body = this._q('mbody');
    if (!inst || !body) return;
    const wrap = body.querySelector('[data-lights-modal]');
    if (!wrap) return;
    const ae = this.shadowRoot && this.shadowRoot.activeElement;
    if (ae && (ae.tagName === 'INPUT' || ae.tagName === 'SELECT')) return;
    const html = this._lightsModalInnerHtml(inst);
    if (wrap._adLightsHtml === html) return;
    wrap._adLightsHtml = html;
    wrap.innerHTML = html;
  }

  _openWidgetSettings(id) {
    if (!this._isAdmin()) return;
    const inst = (this._state.instances || []).find(x => x.id === id);
    if (!inst) return;
    const def = WIDGET_CATALOG.find(w => w.id === inst.type) || {};
    const type = inst.type || '';
    const isSummary = type === 'lights' || type === 'plugs';
    const sd = this._summaryLabels(type);
    const dom = this._widgetDomain(type);
    const st = (this._hass && this._hass.states) || {};
    const allIds = Object.keys(st).sort();
    const ents = allIds.filter(x => x.indexOf(dom + '.') === 0);
    const cfg = inst.config || {};
    const isPlugs = type === 'plugs';
    const sc = isSummary ? this._summaryCfg(inst) : null;
    const popupEnabledVal = toBool(cfg.popupEnabled, true);
    const summaryUi = isPlugs
      ? { chipsId: 'wgPlugsChips', alignId: 'wgPlugsAlign', layoutId: 'wgPlugsLayout', textId: 'wgPlugsTextSize', textLblId: 'wgPlugsTextSizeVal', listId: 'wgPlugGroups', addId: 'wgPlugGroupAdd' }
      : { chipsId: 'wgLightsChips', alignId: 'wgLightsAlign', layoutId: 'wgLightsLayout', textId: 'wgLightsTextSize', textLblId: 'wgLightsTextSizeVal', listId: 'wgLightGroups', addId: 'wgLightGroupAdd' };
    const cur = cfg.entity || '';
    const L = inst.layout || { x: 4, y: 4, w: 26, h: 24, z: 0, locked: false };
    const entLabel = e => this._esc(this._fname(e)) + ' (' + this._esc(e) + ')';
    const entOpts = q => {
      const s = String(q || '').toLowerCase();
      const list = ents.filter(e => !s || (e + ' ' + this._fname(e)).toLowerCase().indexOf(s) >= 0);
      if (cur && ents.indexOf(cur) < 0 && (!s || cur.toLowerCase().indexOf(s) >= 0)) list.unshift(cur);
      return '<option value="">Automatico</option>' + list.map(e =>
        '<option value="' + this._esc(e) + '"' + (cur === e ? ' selected' : '') + '>' + entLabel(e) + '</option>'
      ).join('');
    };
    const bgList = (this._shared && this._shared.backgrounds && this._shared.backgrounds.card) || [];
    const bgOpts = '<option value="">Nessuno</option>' + bgList.map(p =>
      '<option value="' + this._esc(p.id) + '"' + (cfg.backgroundPreset === p.id ? ' selected' : '') + '>' + this._esc(p.label || p.url) + '</option>'
    ).join('');
    const minVal = cfg.min === '' || cfg.min === null || cfg.min === undefined ? '' : cfg.min;
    const maxVal = cfg.max === '' || cfg.max === null || cfg.max === undefined ? '' : cfg.max;
    const opacityVal = cfg.opacity === undefined || cfg.opacity === null || cfg.opacity === '' ? 100 : cfg.opacity;
    const blurVal = cfg.blur === undefined || cfg.blur === null || cfg.blur === '' ? 18 : cfg.blur;
    const radiusVal = cfg.radius === undefined || cfg.radius === null || cfg.radius === '' ? ((this._shared && this._shared.theme && this._shared.theme.radius) || 22) : cfg.radius;
    const textVal = isHexColor(cfg.textColor) ? cfg.textColor : '#f8fafc';
    const textSecondaryVal = isHexColor(cfg.textSecondary) ? cfg.textSecondary : '#94a3b8';
    const accVal = isHexColor(cfg.accent) ? cfg.accent : (((this._shared && this._shared.theme && this._shared.theme.accent) || '#38bdf8'));
    const canvas = this._q('canvas');
    const cr = canvas ? canvas.getBoundingClientRect() : { width: 0, height: 0 };
    const cw = cr && cr.width > 0 ? cr.width : 1000;
    const ch = cr && cr.height > 0 ? cr.height : 600;
    const pxX = Math.round((Number(L.x) || 0) / 100 * cw);
    const pxY = Math.round((Number(L.y) || 0) / 100 * ch);
    const pxW = Math.round((Number(L.w) || 26) / 100 * cw);
    const pxH = Math.round((Number(L.h) || 24) / 100 * ch);

    const cameraEnts = allIds.filter(x => x.indexOf('camera.') === 0);
    const selectedCams = Array.isArray(cfg.entities) && cfg.entities.length
      ? cfg.entities.slice()
      : (cur && cur.indexOf('camera.') === 0 ? [cur] : []);
    const camCountVal = Math.round(clamp(Number(cfg.cameraCount) || selectedCams.length || 1, 1, 16));
    const camRows = cameraEnts.map(e =>
      '<label class="ent-item" data-cam-row><input type="checkbox" data-cam-check value="' + this._esc(e) + '"' +
        (selectedCams.indexOf(e) >= 0 ? ' checked' : '') + '><span>' + entLabel(e) + '</span></label>'
    ).join('') || '<div class="muted">Nessuna entità camera.* trovata in Home Assistant.</div>';
    const camSec = type === 'camera'
      ? '<section class="set-sec wide"><h4>Telecamere e griglia (1–16)</h4>' +
          '<div class="set-row"><span class="lbl">Cerca telecamera</span><input type="text" class="set-input" id="wgCamSearch" placeholder="Filtra per nome o entity_id…" autocomplete="off"></div>' +
          '<div class="set-row col"><span class="lbl">Telecamere attive</span><div class="ent-list" id="wgCamList">' + camRows + '</div></div>' +
          '<div class="set-row"><span class="lbl">Numero massimo (1–16)</span><input type="number" class="set-input" id="wgCamCount" min="1" max="16" step="1" value="' + camCountVal + '"></div>' +
          '<div class="set-row"><span class="lbl">Disposizione</span><select class="set-input" id="wgCamGrid">' +
            this._options([
              ['auto', 'Griglia automatica'],
              ['horizontal', 'Orizzontale (affiancate)'],
              ['vertical', 'Verticale (impilate)'],
              ['1x1', 'Griglia 1×1'],
              ['2x2', 'Griglia 2×2'],
              ['3x3', 'Griglia 3×3'],
              ['4x4', 'Griglia 4×4']
            ], cfg.cameraGrid || 'auto') +
          '</select></div>' +
          '<div class="set-row"><span class="lbl">Modalità video</span><select class="set-input" id="wgCamView">' +
            this._options([['live', 'Live WebRTC / HLS (fluido)'], ['mjpeg', 'Stream MJPEG continuo'], ['snapshot', 'Istantanea (risparmio banda)']], cfg.cameraView || 'live') +
          '</select></div>' +
          '<label class="set-check"><input type="checkbox" id="wgClean"' + (toBool(cfg.clean, false) ? ' checked' : '') + '><span>Modalità pulita / Solo video (nasconde intestazione, stato e nome)</span></label>' +
          '<div class="set-row"><span class="lbl">Separazione telecamere in modalità pulita <b id="wgCamGapVal">' + Math.round(clamp(Number(cfg.cameraGap) || 0, 0, 32)) + ' px</b></span>' +
            '<input type="range" class="set-range" id="wgCamGap" min="0" max="32" step="1" value="' + Math.round(clamp(Number(cfg.cameraGap) || 0, 0, 32)) + '">' +
          '</div>' +
          '<div class="muted">Seleziona fino a 16 telecamere reali. Senza selezioni e con risolutore automatico attivo vengono usate le prime telecamere disponibili. La separazione si applica alle viste orizzontale, verticale e a griglia in modalità pulita.</div>' +
        '</section>'
      : '';
    const lightGroupList = sc ? sc.groups : [];
    const lightDomainIds = allIds.filter(x => x.indexOf(sd.domain + '.') === 0);
    const lightGroupOf = e => {
      const s0 = st[e];
      const a0 = (s0 && s0.attributes) || {};
      return Array.isArray(a0.entity_id) && a0.entity_id.length > 0;
    };
    const lightSort = lightDomainIds.slice().sort((a, b) => {
      const ga = lightGroupOf(a) ? 0 : 1;
      const gb = lightGroupOf(b) ? 0 : 1;
      if (ga !== gb) return ga - gb;
      return this._fname(a).localeCompare(this._fname(b));
    });
    const lightItemKind = type === 'plugs' ? 'Presa' : 'Luce';
    const lightEntityWord = type === 'plugs' ? 'prese' : 'luci';
    const lightGroupOptions = (curLg, query) => {
      const q = String(query || '').toLowerCase();
      const opts = ['<option value="">' + this._esc(sd.groupPlaceholder) + '</option>'];
      lightSort.forEach(e => {
        const s0 = st[e];
        const a0 = (s0 && s0.attributes) || {};
        const grp = lightGroupOf(e);
        const label = (grp ? 'Gruppo · ' : (lightItemKind + ' · ')) + this._fname(e) + ' (' + e + ')' + (grp ? ' — ' + a0.entity_id.length + ' ' + lightEntityWord : '');
        if (q && curLg !== e && (label + ' ' + e).toLowerCase().indexOf(q) < 0) return;
        opts.push('<option value="' + this._esc(e) + '"' + (curLg === e ? ' selected' : '') + '>' + this._esc(label) + '</option>');
      });
      if (curLg && lightDomainIds.indexOf(curLg) < 0) {
        opts.push('<option value="' + this._esc(curLg) + '" selected>' + this._esc(curLg) + '</option>');
      }
      return opts.join('');
    };
    const lightRowHtml = g => {
      const title = (g && g.title) || '';
      const entity = (g && g.entity) || '';
      return '<div class="lg-row" data-lg-row>' +
        '<input type="text" class="set-input lg-title" placeholder="Titolo gruppo (es. Soggiorno)" value="' + this._esc(title) + '" maxlength="60" autocomplete="off">' +
        '<input type="text" class="set-input lg-search" placeholder="Cerca nell’elenco…" autocomplete="off">' +
        '<select class="set-input lg-entity" title="' + this._esc(sd.groupSection) + ' di Home Assistant">' + lightGroupOptions(entity, '') + '</select>' +
        '<button type="button" class="mini danger lg-del" title="Rimuovi ' + this._esc(sd.groupSection.toLowerCase()) + '">×</button>' +
      '</div>';
    };
    const lightSec = isSummary
      ? '<section class="set-sec wide"><h4>' + this._esc(sd.groupSection) + '</h4>' +
          '<label class="set-check"><input type="checkbox" id="' + summaryUi.chipsId + '"' + (sc.chips ? ' checked' : '') + '><span>Mostra gruppi (es. Piano inferiore / Piano superiore) sotto il titolo</span></label>' +
          '<div class="lg-list" id="' + summaryUi.listId + '">' + lightGroupList.map(lightRowHtml).join('') + '</div>' +
          '<div class="set-actions"><button type="button" class="mini" id="' + summaryUi.addId + '">' + this._esc(sd.groupAdd) + '</button></div>' +
          '<div class="muted">Scegli un titolo e il gruppo ' + lightEntityWord + ' già presente in Home Assistant. Senza gruppi la card raggruppa automaticamente le ' + lightEntityWord + ' tramite i gruppi di Home Assistant. Le ' + lightEntityWord + ' accese non assegnate finiscono in “' + this._esc(sd.other) + '”.</div>' +
        '</section>'
      : '';
    const graphSec = type === 'camera' || isSummary ? '' :
      '<section class="set-sec"><h4>Grafica</h4>' +
        '<div class="set-row"><span class="lbl">Tipo grafico</span><select class="set-input" id="wgGraph">' +
          this._options([['auto', 'Automatica'], ['gauge', 'Gauge 240°'], ['sparkline', 'Sparkline'], ['value', 'Solo valore']], cfg.graph || 'auto') +
        '</select></div>' +
        '<div class="set-row"><span class="lbl">Min gauge</span><input type="number" class="set-input" id="wgMin" placeholder="auto" value="' + this._esc(minVal) + '"></div>' +
        '<div class="set-row"><span class="lbl">Max gauge</span><input type="number" class="set-input" id="wgMax" placeholder="auto" value="' + this._esc(maxVal) + '"></div>' +
        '<div class="muted">In automatico: % su gauge 0–100, clima sull’intervallo min/max, sensori numerici con sparkline dopo 2 campioni.</div>' +
      '</section>';

    const iconOpts = [['bolt', 'Fulmine'], ['luci', 'Luce'], ['prese', 'Presa'], ['gate', 'Cancello'], ['lock', 'Serratura'], ['power', 'Alimentazione'], ['cctv', 'Telecamera'], ['media', 'Media'], ['clima', 'Clima'], ['finestre', 'Finestra'], ['ev', 'Auto'], ['home', 'Home'], ['play', 'Riproduci'], ['refresh', 'Aggiorna'], ['volume', 'Audio']];
    let qbSeq = 0;
    let quickModeFree = cfg.quickLayout === 'free';
    const qbEntHtml = ids => ids.map(e => '<option value="' + this._esc(e) + '">' + this._esc(this._fname(e)) + '</option>').join('');
    const qbActionOptions = [['', 'Automatico (in base all’entità)']].concat(QUICK_ACTION_PRESETS).concat([['__custom__', 'Personalizzato (dominio.servizio)']]);
    const qbActionValue = q => {
      const svc = String((q && q.service) || '').trim();
      if (!svc) return '';
      return QUICK_ACTION_PRESETS.some(p => p[0] === svc) ? svc : '__custom__';
    };
    const activeCams = type === 'camera' ? this._cameraList(inst) : [];
    const camSlotCount = type === 'camera' ? Math.max(1, activeCams.length, camCountVal) : 0;
    const camSlotLabel = i => 'Cam ' + (i + 1) + (activeCams[i] ? ' · ' + this._fname(activeCams[i]) : '');
    const qbCamOptions = () => {
      const opts = [];
      for (let i = 0; i < camSlotCount; i++) opts.push([String(i), camSlotLabel(i)]);
      opts.push(['', 'Tutto il widget (intero)']);
      return opts;
    };
    const qbBtnDispOptions = [
      ['', 'Stile widget'],
      ['both', 'Icona + Nome'],
      ['icon', 'Solo icona'],
      ['text', 'Solo nome'],
      ['icon-transparent', 'Solo icona trasparente']
    ];
    const qbRow = q => {
      const svcVal = String((q && q.service) || '');
      const actionVal = qbActionValue(q);
      const customShow = actionVal === '__custom__' ? '' : ' style="display:none"';
      const domain = actionVal === '__custom__' ? (svcVal.split('.')[0] || '') : (actionVal.split('.')[0] || '');
      const entIds = domain ? allIds.filter(e => e.indexOf(domain + '.') === 0) : allIds;
      const listId = 'qbEnt' + (++qbSeq);
      const sizeVal = q && ['sm', 'md', 'lg', 'xl'].indexOf(q.size) >= 0 ? q.size : 'sm';
      const dispVal = q && ['both', 'icon', 'text', 'icon-transparent'].indexOf(q.display) >= 0 ? q.display : '';
      const camVal = q && q.cam !== undefined && q.cam !== null && q.cam !== '' ? String(q.cam) : '';
      const qx = q && q.x !== null && q.x !== undefined && q.x !== '' ? q.x : '';
      const qy = q && q.y !== null && q.y !== undefined && q.y !== '' ? q.y : '';
      const qIconVal = validIconVal(q && q.icon) || 'bolt';
      const qIconIsPreset = iconOpts.some(o => o[0] === qIconVal);
      const qIconOpts = iconOpts.concat([['__custom__', 'Personalizzata (mdi / file)']]);
      const qIconFileId = 'qbIcoFile' + qbSeq;
      const camBarHtml = type === 'camera'
        ? '<div class="qb-cam-bar"' + (quickModeFree ? ' style="display:none"' : '') + '>' +
            '<span class="qb-cam-lbl">Telecamera del pulsante</span>' +
            '<select class="set-input qb-cam" title="Telecamera su cui posizionare il pulsante">' +
              this._options(qbCamOptions(), camVal) +
            '</select>' +
          '</div>'
        : '';
      return '<div class="qb-row" data-qb-row data-qb-data="' + this._esc(JSON.stringify((q && q.data) || {})) + '" data-qb-x="' + this._esc(qx) + '" data-qb-y="' + this._esc(qy) + '">' +
        '<div class="qb-top">' +
          '<span class="ic-preview qb-ico-prev" title="Anteprima icona">' + this._renderIcon(qIconVal, 'bolt') + '</span>' +
          '<input type="text" class="set-input qb-label" placeholder="Etichetta (es. Apri cancello)" value="' + this._esc((q && q.label) || '') + '">' +
          '<select class="set-input qb-icon" title="Icona pulsante" aria-label="Icona pulsante">' + this._options(qIconOpts, qIconIsPreset ? qIconVal : '__custom__') + '</select>' +
          '<select class="set-input qb-display" title="Stile singolo pulsante">' + this._options(qbBtnDispOptions, dispVal) + '</select>' +
          '<select class="set-input qb-size" title="Scala base pulsante">' + this._options(QUICK_SIZE_OPTIONS, sizeVal) + '</select>' +
          '<button type="button" class="mini danger qb-del" title="Rimuovi pulsante">×</button>' +
        '</div>' +
        camBarHtml +
        '<div class="qb-icon-bar">' +
          '<input type="text" class="set-input qb-icon-custom" placeholder="Icona personalizzata: mdi:gate-open o URL/file" value="' + this._esc(qIconIsPreset ? '' : qIconVal) + '" autocomplete="off">' +
          '<input type="file" class="bg-file-input qb-icon-file" id="' + qIconFileId + '" accept="image/svg+xml,image/png,image/jpeg,image/webp,image/gif">' +
          '<label class="mini bg-file-btn" for="' + qIconFileId + '" title="Carica icona SVG o immagine">File</label>' +
          '<button type="button" class="mini qb-icon-reset" title="Ripristina icona preset">↺</button>' +
        '</div>' +
        '<div class="qb-bottom">' +
          '<select class="set-input qb-action" title="Azione / Servizio HA">' + this._options(qbActionOptions, actionVal) + '</select>' +
          '<input type="text" class="set-input qb-service" placeholder="dominio.servizio" value="' + this._esc(svcVal) + '" autocomplete="off"' + customShow + '>' +
          '<input type="text" class="set-input qb-entity" list="' + listId + '" placeholder="' + (domain ? 'Cerca o seleziona ' + this._esc(domain) + '.*' : 'Cerca o seleziona entità') + '" value="' + this._esc((q && q.entity) || '') + '" autocomplete="off">' +
          '<datalist id="' + listId + '" class="qb-ent-list">' + qbEntHtml(entIds) + '</datalist>' +
          '<div class="qb-xy"' + (quickModeFree ? '' : ' style="display:none"') + '>' +
            '<label title="Posizione X % sul widget"><span>X%</span><input type="number" class="set-input qb-x" min="0" max="100" step="0.1" placeholder="auto" value="' + this._esc(qx) + '"></label>' +
            '<label title="Posizione Y % sul widget"><span>Y%</span><input type="number" class="set-input qb-y" min="0" max="100" step="0.1" placeholder="auto" value="' + this._esc(qy) + '"></label>' +
          '</div>' +
        '</div>' +
      '</div>';
    };
    const quickInit = (Array.isArray(cfg.quickButtons) ? cfg.quickButtons : []).map(q => qbRow(q)).join('');
    const quickLayoutVal = quickModeFree ? 'free' : 'group';
    const quickCornerVal = QUICK_CORNERS.indexOf(cfg.quickCorner) >= 0 ? cfg.quickCorner : 'bottom-center';
    const quickGapVal = cfg.quickGap === undefined || cfg.quickGap === null || cfg.quickGap === '' || !isFinite(Number(cfg.quickGap))
      ? 5 : Math.round(clamp(Number(cfg.quickGap), 0, 24));
    const quickDispVal = ['both', 'icon', 'text'].indexOf(cfg.quickDisplay) >= 0 ? cfg.quickDisplay : 'both';
    const quickTranspVal = toBool(cfg.quickTransparent, false);
    const quickBwVal = cfg.quickBorderWidth === undefined || cfg.quickBorderWidth === null || cfg.quickBorderWidth === '' || !isFinite(Number(cfg.quickBorderWidth))
      ? 1 : Math.round(clamp(Number(cfg.quickBorderWidth), 0, 6));
    const quickBrVal = cfg.quickBorderRadius === undefined || cfg.quickBorderRadius === null || cfg.quickBorderRadius === '' || !isFinite(Number(cfg.quickBorderRadius))
      ? 32 : Math.round(clamp(Number(cfg.quickBorderRadius), 0, 32));
    const quickBcVal = isHexColor(cfg.quickBorderColor) ? cfg.quickBorderColor.trim() : '#94a3b8';
    const quickScaleVal = cfg.quickBtnScale === undefined || cfg.quickBtnScale === null || cfg.quickBtnScale === '' || !isFinite(Number(cfg.quickBtnScale))
      ? 100 : Math.round(clamp(Number(cfg.quickBtnScale), 60, 220));
    const quickIcoVal = cfg.quickIconSize && isFinite(Number(cfg.quickIconSize)) && Number(cfg.quickIconSize) >= 12
      ? Math.round(clamp(Number(cfg.quickIconSize), 12, 64)) : 0;

    const camCorners = cfg.quickCamCorners || {};
    const camCornersHtml = type === 'camera'
      ? '<div class="qb-cam-corners" id="wgQuickCamCorners"' + (quickLayoutVal === 'free' ? ' style="display:none"' : '') + '>' +
          Array.from({ length: camSlotCount }, (_, i) => {
            const curC = QUICK_CORNERS.indexOf(camCorners[String(i)]) >= 0 ? camCorners[String(i)] : quickCornerVal;
            return '<div class="set-row"><span class="lbl">Posizione ' + this._esc(camSlotLabel(i)) + '</span>' +
              '<select class="set-input" data-cam-corner="' + i + '">' + this._options(QUICK_CORNER_OPTIONS, curC) + '</select></div>';
          }).join('') +
        '</div>'
      : '';

    const qbStyleBox = '<div class="qb-style-box">' +
      '<div class="set-row"><span class="lbl">Stile pulsante</span><select class="set-input" id="wgQuickDisplay">' +
        this._options([['both', 'Icona + Nome'], ['icon', 'Solo icona'], ['text', 'Solo nome']], quickDispVal) +
      '</select></div>' +
      '<div class="set-row"><span class="lbl">Totale trasparenza (senza sfondo)</span><label class="switch"><input type="checkbox" id="wgQuickTransparent"' + (quickTranspVal ? ' checked' : '') + '><span class="switch-ui"></span></label></div>' +
      '<div class="set-row"><span class="lbl">Dimensione pulsante <b id="wgQuickScaleVal">' + quickScaleVal + '%</b></span>' +
        '<input type="range" class="set-range" id="wgQuickBtnScale" min="60" max="220" step="5" value="' + quickScaleVal + '">' +
      '</div>' +
      '<div class="set-row"><span class="lbl">Dimensione icona <b id="wgQuickIcoVal">' + (quickIcoVal ? (quickIcoVal + ' px') : 'Auto') + '</b></span>' +
        '<div class="qb-inline"><input type="range" class="set-range" id="wgQuickIconSize" min="12" max="64" step="1" value="' + (quickIcoVal || 16) + '"><button type="button" class="mini" id="wgQuickIcoAuto" title="Ripristina dimensione icona automatica">↺</button></div>' +
      '</div>' +
      '<div class="set-row"><span class="lbl">Spessore bordo <b id="wgQuickBwVal">' + quickBwVal + ' px</b></span>' +
        '<input type="range" class="set-range" id="wgQuickBw" min="0" max="6" step="1" value="' + quickBwVal + '">' +
      '</div>' +
      '<div class="set-row"><span class="lbl">Raggio bordi <b id="wgQuickBrVal">' + (quickBrVal >= 32 ? 'Pillola' : (quickBrVal + ' px')) + '</b></span>' +
        '<input type="range" class="set-range" id="wgQuickBr" min="0" max="32" step="1" value="' + quickBrVal + '">' +
      '</div>' +
      '<div class="set-row"><span class="lbl">Colore bordo</span>' +
        '<div class="qb-inline"><input type="color" class="set-color" id="wgQuickBc" value="' + this._esc(quickBcVal) + '"><button type="button" class="mini" id="wgQuickBcReset" title="Ripristina colore bordo predefinito">↺</button></div>' +
      '</div>' +
    '</div>';

    const qbSec = '<section class="set-sec wide"><h4>Pulsanti rapidi (opzionale)</h4>' +
      '<div class="qb-layout-box">' +
        '<div class="set-row"><span class="lbl">Disposizione</span><select class="set-input" id="wgQuickLayout">' +
          this._options([['group', 'Raggruppati (angolo/lato)'], ['free', 'Indipendenti (X/Y% trascinabili)']], quickLayoutVal) +
        '</select></div>' +
        '<div class="set-row" id="wgQuickCornerRow"' + (quickLayoutVal === 'free' ? ' style="display:none"' : '') + '><span class="lbl">' + (type === 'camera' ? 'Posizione widget intero' : 'Angolo / lato') + '</span><select class="set-input" id="wgQuickCorner">' +
          this._options(QUICK_CORNER_OPTIONS, quickCornerVal) +
        '</select></div>' +
        '<div class="set-row" id="wgQuickGapRow"' + (quickLayoutVal === 'free' ? ' style="display:none"' : '') + '><span class="lbl">Spaziatura <b id="wgQuickGapVal">' + quickGapVal + ' px</b></span>' +
          '<input type="range" class="set-range" id="wgQuickGap" min="0" max="24" step="1" value="' + quickGapVal + '">' +
        '</div>' +
        camCornersHtml +
      '</div>' +
      qbStyleBox +
      '<div class="qb-list" id="wgQuickList">' + quickInit + '</div>' +
      '<div class="set-actions"><button type="button" class="mini" id="wgQuickAdd">+ Aggiungi pulsante</button><button type="button" class="mini primary" id="wgQuickSave">Salva pulsanti</button></div>' +
      '<div class="muted">In disposizione <b>Raggruppati</b> su widget Telecamera puoi assegnare ogni pulsante a una singola telecamera e regolarne la posizione indipendentemente. Per una singola icona completamente trasparente imposta <b>Solo icona</b> e attiva <b>Totale trasparenza</b>.</div>' +
    '</section>';

    const hideActionsTab = isSummary || type === 'ov-weather' || type === 'lgt-weather' || type === 'ov-sun' || type === 'ov-greeting-status' || type === 'ov-security';
    const availableTabs = hideActionsTab ? WIDGET_TABS.filter(t => t[0] !== 'actions') : WIDGET_TABS;
    const activeWTab = availableTabs.some(tab => tab[0] === this._widgetTab) ? this._widgetTab : 'data';
    const wTabsHtml = availableTabs.map(tab => {
      const active = tab[0] === activeWTab;
      const tabLabel = tab[1];
      return '<button type="button" class="set-tab' + (active ? ' active' : '') + '" id="wgTab-' + tab[0] + '" role="tab" aria-selected="' + (active ? 'true' : 'false') + '" aria-controls="wgPanel-' + tab[0] + '" data-widget-tab="' + tab[0] + '" tabindex="' + (active ? '0' : '-1') + '">' + this._esc(tabLabel) + '</button>';
    }).join('');
    const wPanel = (tab, inner) =>
      '<div class="set-tab-panel" id="wgPanel-' + tab + '" data-widget-panel="' + tab + '" role="tabpanel" aria-labelledby="wgTab-' + tab + '"' + (activeWTab === tab ? '' : ' hidden') + '>' +
        '<div class="set-grid">' + inner + '</div>' +
      '</div>';
    const densityVal = DENSITY_VALUES.indexOf(cfg.density) >= 0 ? cfg.density : 'auto';
    const defaultIconSize = isSummary ? 26 : 18;
    const iconSizeVal = cfg.iconSize === undefined || cfg.iconSize === null || cfg.iconSize === '' || !isFinite(Number(cfg.iconSize)) || Number(cfg.iconSize) <= 0
      ? 0 : Math.round(clamp(Number(cfg.iconSize), 10, 64));
    const summaryAlignVal = sc ? sc.alignRaw : 'auto';
    const summaryLayoutVal = sc ? sc.layout : 'horizontal';
    const summaryTextSizeVal = sc ? sc.textSize : 100;
    const weatherAlignVal = ['left', 'center', 'right'].indexOf(cfg.weatherAlign) >= 0 ? cfg.weatherAlign : 'left';
    const weatherLayoutVal = ['icon-left', 'icon-right', 'icon-top', 'icon-bottom'].indexOf(cfg.weatherLayout) >= 0 ? cfg.weatherLayout : 'icon-left';
    const weatherTextModeVal = cfg.weatherTextMode === 'extended' ? 'extended' : 'minimal';
    const weatherTextSizeRaw = cfg.weatherTextSize === undefined || cfg.weatherTextSize === null || cfg.weatherTextSize === '' || !isFinite(Number(cfg.weatherTextSize))
      ? 100 : Math.round(clamp(Number(cfg.weatherTextSize), 60, 200));
    const weatherTextSizeVal = weatherTextSizeRaw;
    const weatherIconSizeRaw = cfg.weatherIconSize === undefined || cfg.weatherIconSize === null || cfg.weatherIconSize === '' || !isFinite(Number(cfg.weatherIconSize))
      ? 40 : Math.round(clamp(Number(cfg.weatherIconSize), 14, 64));
    const weatherIconSizeVal = weatherIconSizeRaw;
    const sunAlignVal = ['left', 'center', 'right'].indexOf(cfg.sunAlign) >= 0 ? cfg.sunAlign : 'left';
    const sunLayoutVal = ['icon-left', 'icon-right', 'icon-top', 'icon-bottom'].indexOf(cfg.sunLayout) >= 0 ? cfg.sunLayout : 'icon-left';
    const sunTextModeVal = cfg.sunTextMode === 'extended' ? 'extended' : 'minimal';
    const sunTextSizeRaw = cfg.sunTextSize === undefined || cfg.sunTextSize === null || cfg.sunTextSize === '' || !isFinite(Number(cfg.sunTextSize))
      ? 100 : Math.round(clamp(Number(cfg.sunTextSize), 60, 200));
    const sunTextSizeVal = sunTextSizeRaw;
    const sunIconSizeRaw = cfg.sunIconSize === undefined || cfg.sunIconSize === null || cfg.sunIconSize === '' || !isFinite(Number(cfg.sunIconSize))
      ? 34 : Math.round(clamp(Number(cfg.sunIconSize), 14, 64));
    const sunIconSizeVal = sunIconSizeRaw;
    const modernAlignVal = v => ['left', 'center', 'right'].indexOf(v) >= 0 ? v : 'left';
    const modernWeightVal = (v, d) => { const w = Math.round(Number(v)); return [300, 400, 500, 600, 700, 800, 900].indexOf(w) >= 0 ? w : d; };
    const modernIntVal = (v, d, min, max) => {
      if (v === undefined || v === null || v === '' || !isFinite(Number(v))) return d;
      return Math.round(clamp(Number(v), min, max));
    };
    const heroAlignVal = modernAlignVal(cfg.heroAlign);
    const heroSizeVal = modernIntVal(cfg.heroSize, 100, 60, 200);
    const heroWeightVal = modernWeightVal(cfg.heroWeight, 700);
    const heroCaseVal = cfg.heroCase === 'upper' ? 'upper' : 'none';
    const heroTrackingVal = modernIntVal(cfg.heroTracking, -2, -10, 20);
    const subAlignVal = modernAlignVal(cfg.subAlign);
    const subSizeVal = modernIntVal(cfg.subSize, 100, 60, 200);
    const subWeightVal = modernWeightVal(cfg.subWeight, 600);
    const subCaseVal = cfg.subCase === 'upper' ? 'upper' : 'none';
    const subTrackingVal = modernIntVal(cfg.subTracking, 6, -10, 20);
    const chipLayoutVal = ['icon-left', 'icon-right', 'icon-top', 'icon-bottom'].indexOf(cfg.chipLayout) >= 0 ? cfg.chipLayout : 'icon-left';
    const chipAlignVal = modernAlignVal(cfg.chipAlign);
    const chipTextSizeVal = modernIntVal(cfg.chipTextSize, 100, 60, 200);
    const chipIconSizeVal = modernIntVal(cfg.chipIconSize, 20, 14, 64);
    const themeBordersOn = !this._shared || !this._shared.theme || this._shared.theme.borderEnabled !== false;
    const borderWidthSet = !(cfg.borderWidth === undefined || cfg.borderWidth === null || cfg.borderWidth === '' || !isFinite(Number(cfg.borderWidth)));
    const borderWidthVal = borderWidthSet ? Math.round(clamp(Number(cfg.borderWidth), 0, 8)) : (themeBordersOn ? 1 : 0);
    const borderColorVal = isHexColor(cfg.borderColor) ? cfg.borderColor.trim() : '#94a3b8';
    const glowStrengthSet = !(cfg.glowStrength === undefined || cfg.glowStrength === null || cfg.glowStrength === '' || !isFinite(Number(cfg.glowStrength)));
    const glowStrengthVal = glowStrengthSet ? Math.round(clamp(Number(cfg.glowStrength), 0, 100)) : 40;
    const glowColorVal = isHexColor(cfg.glowColor) ? cfg.glowColor.trim() : (isHexColor(cfg.accent) ? cfg.accent.trim() : ((this._shared && this._shared.theme && isHexColor(this._shared.theme.accent)) ? this._shared.theme.accent : '#38bdf8'));
    const bgColorVal = isHexColor(cfg.bgColor) ? cfg.bgColor.trim() : '#0f172a';

    let dataSec = isSummary
      ? '<section class="set-sec wide"><h4>Widget ' + this._esc(def.label || inst.type) + '</h4>' +
          '<div class="set-row"><span class="lbl">Titolo</span><input type="text" class="set-input" id="wgTitle" value="' + this._esc(inst.title || '') + '"></div>' +
          '<label class="set-check"><input type="checkbox" id="wgPopupEnabled"' + (popupEnabledVal ? ' checked' : '') + '><span>Abilita apertura menu popup al clic sulla card</span></label>' +
          '<div class="muted">La card mostra il numero di ' + lightEntityWord + ' ' + sd.many + ' sotto il titolo. Puoi attivare o disattivare le etichette dei gruppi (es. Piano inferiore / Piano superiore). Al clic si apre il popup con le ' + lightEntityWord + ' ' + sd.many + ' suddivise per gruppo.</div>' +
        '</section>' + lightSec
      : '<section class="set-sec' + (type === 'camera' ? ' wide' : '') + '"><h4>Widget ' + this._esc(def.label || inst.type) + '</h4>' +
        '<div class="set-row"><span class="lbl">Titolo</span><input type="text" class="set-input" id="wgTitle" value="' + this._esc(inst.title || '') + '"></div>' +
        '<label class="set-check"><input type="checkbox" id="wgPopupEnabled"' + (popupEnabledVal ? ' checked' : '') + '><span>Abilita apertura menu popup al clic sulla card</span></label>' +
        '<div class="set-row"><span class="lbl">Cerca entità</span><input type="text" class="set-input" id="wgEntitySearch" placeholder="Filtra entità ' + this._esc(dom || '') + '.*…" autocomplete="off"></div>' +
        '<div class="set-row"><span class="lbl">' + (type === 'camera' ? 'Telecamera principale' : 'Entità') + '</span><select class="set-input" id="wgEntity">' + entOpts('') + '</select></div>' +
        '<div class="muted">Entità reali filtrate per dominio <b>' + this._esc(dom || '—') + '</b>. Lascia “Automatico” per usare il risolutore entità.</div>' +
      '</section>' + camSec + graphSec;
    const wDefCfg = NEXUS_DASHBOARD_WIDGETS.get(type);
    if (wDefCfg && wDefCfg.settingsSchema && Array.isArray(wDefCfg.settingsSchema.tabs)) {
      const fieldHtml = f => {
        if (!f || !f.key) return '';
        const key = f.key;
        const lbl = this._esc(f.label || key);
        const curVal = cfg[key] !== undefined ? cfg[key] : (wDefCfg.defaults && wDefCfg.defaults[key]);
        const doms = Array.isArray(f.domain) ? f.domain : String(f.domain || '').split(/[\s,]+/).filter(Boolean);
        const baseIds = doms.length ? allIds.filter(e => doms.indexOf(e.split('.')[0]) >= 0) : allIds;
        const domIds = (typeof f.filter === 'function')
          ? baseIds.filter(e => { try { return !!f.filter(e, this._s(e), this); } catch (err) { return false; } })
          : baseIds;
        const ftype = f.type || 'text';
        if (ftype === 'entity' || ftype === 'entities') {
          const multi = ftype === 'entities' || f.multiple;
          const selected = multi ? (Array.isArray(curVal) ? curVal : (curVal ? [curVal] : [])) : [String(curVal || '')];
          if (multi) {
            return '<div class="set-row col" data-wg-schema-wrap="' + this._esc(key) + '"><span class="lbl">' + lbl + '</span>' +
              '<input type="text" class="set-input" data-wg-ent-search="' + this._esc(key) + '" placeholder="Cerca nell’elenco…" autocomplete="off">' +
              '<div class="ent-list adw-wg-entlist">' + (domIds.length ? domIds.map(e =>
                '<label class="ent-item"><input type="checkbox" data-wg-field="' + this._esc(key) + '" data-wg-multi="1" value="' + this._esc(e) + '"' + (selected.indexOf(e) >= 0 ? ' checked' : '') + '><span>' + this._esc(this._fname(e)) + ' (' + this._esc(e) + ')</span></label>'
              ).join('') : '<div class="muted">Nessuna entità disponibile.</div>') + '</div></div>';
          }
          return '<div class="set-row col" data-wg-schema-wrap="' + this._esc(key) + '"><span class="lbl">' + lbl + '</span>' +
            '<input type="text" class="set-input" data-wg-ent-search="' + this._esc(key) + '" placeholder="Cerca nell’elenco…" autocomplete="off">' +
            '<select class="set-input" data-wg-field="' + this._esc(key) + '" data-wg-dom="' + this._esc(doms.join(',')) + '">' +
              '<option value="">Nessuna / automatico</option>' + domIds.map(e => '<option value="' + this._esc(e) + '"' + (selected[0] === e ? ' selected' : '') + '>' + this._esc(this._fname(e)) + ' (' + this._esc(e) + ')</option>').join('') +
            '</select></div>';
        }
        if (ftype === 'select') {
          return '<div class="set-row"><span class="lbl">' + lbl + '</span><select class="set-input" data-wg-field="' + this._esc(key) + '">' +
            (f.options || []).map(o => { const val = Array.isArray(o) ? o[0] : o.value; const txt = Array.isArray(o) ? o[1] : (o.label || o.value); return '<option value="' + this._esc(val) + '"' + (String(curVal) === String(val) ? ' selected' : '') + '>' + this._esc(txt) + '</option>'; }).join('') +
          '</select></div>';
        }
        if (ftype === 'checkbox') {
          return '<label class="set-check"><input type="checkbox" data-wg-field="' + this._esc(key) + '"' + (toBool(curVal, false) ? ' checked' : '') + '><span>' + lbl + '</span></label>';
        }
        if (ftype === 'number') {
          return '<div class="set-row"><span class="lbl">' + lbl + '</span><input type="number" class="set-input" data-wg-field="' + this._esc(key) + '" value="' + this._esc(curVal === null || curVal === undefined ? '' : curVal) + '"' + (f.min !== undefined ? ' min="' + this._esc(f.min) + '"' : '') + (f.max !== undefined ? ' max="' + this._esc(f.max) + '"' : '') + ' placeholder="' + this._esc(f.placeholder || '') + '"></div>';
        }
        if (ftype === 'password') {
          return '<div class="set-row"><span class="lbl">' + lbl + '</span><input type="password" class="set-input" data-wg-field="' + this._esc(key) + '" value="' + this._esc(curVal === null || curVal === undefined ? '' : curVal) + '" placeholder="' + this._esc(f.placeholder || '') + '" autocomplete="off"></div>';
        }
        if (ftype === 'color') {
          return '<div class="set-row"><span class="lbl">' + lbl + '</span><input type="color" class="set-color" data-wg-field="' + this._esc(key) + '" value="' + this._esc(isHexColor(curVal) ? curVal : '#38bdf8') + '"></div>';
        }
        if (ftype === 'textarea') {
          const txt = Array.isArray(curVal) ? curVal.join('\n') : String(curVal === null || curVal === undefined ? '' : curVal);
          return '<div class="set-row col"><span class="lbl">' + lbl + '</span><textarea class="set-input" rows="3" data-wg-field="' + this._esc(key) + '" data-wg-lines="1" placeholder="' + this._esc(f.placeholder || '') + '">' + this._esc(txt) + '</textarea></div>';
        }
        return '<div class="set-row"><span class="lbl">' + lbl + '</span><input type="text" class="set-input" data-wg-field="' + this._esc(key) + '" value="' + this._esc(curVal === null || curVal === undefined ? '' : curVal) + '" placeholder="' + this._esc(f.placeholder || '') + '"></div>';
      };
      let schemaHtml = '<section class="set-sec wide"><h4>Configurazione ' + this._esc(def.label || inst.type) + '</h4>';
      wDefCfg.settingsSchema.tabs.forEach(tab => {
        const fields = Array.isArray(tab.fields) ? tab.fields : [];
        if (!fields.length) return;
        schemaHtml += '<div class="adw-wg-schema-tab"><div class="adw-wg-schema-title">' + this._esc(tab.label || tab.id || '') + '</div>' + fields.map(fieldHtml).join('') + '</div>';
      });
      schemaHtml += '</section>';
      dataSec += schemaHtml;
    }
    const lookSec = '<section class="set-sec"><h4>Aspetto e stile</h4>' +
        '<div class="set-row"><span class="lbl">Opacità sfondo <b id="wgOpacityVal">' + this._esc(opacityVal) + '%</b></span><input type="range" class="set-range" id="wgOpacity" min="0" max="100" step="5" value="' + this._esc(opacityVal) + '"></div>' +
        '<div class="set-row"><span class="lbl">Sfocatura <b id="wgBlurVal">' + this._esc(blurVal) + ' px</b></span><input type="range" class="set-range" id="wgBlur" min="0" max="40" step="1" value="' + this._esc(blurVal) + '"></div>' +
        '<div class="set-row"><span class="lbl">Raggio bordi <b id="wgRadiusVal">' + this._esc(radiusVal) + ' px</b></span><input type="range" class="set-range" id="wgRadius" min="0" max="40" step="1" value="' + this._esc(radiusVal) + '"></div>' +
        '<div class="set-row"><span class="lbl">Spessore bordo <b id="wgBorderWidthVal">' + this._esc(borderWidthVal) + ' px</b></span><input type="range" class="set-range" id="wgBorderWidth" min="0" max="8" step="1" value="' + this._esc(borderWidthVal) + '"></div>' +
        '<div class="set-row"><span class="lbl">Colore bordo</span><div class="qb-inline"><input type="color" class="set-color" id="wgBorderColor" value="' + this._esc(borderColorVal) + '"><button type="button" class="mini" id="wgBorderColorReset" title="Ripristina colore bordo predefinito">↺</button></div></div>' +
        '<div class="set-row"><span class="lbl">Bagliore bordo <b id="wgGlowStrengthVal">' + this._esc(glowStrengthVal) + '%</b></span><input type="range" class="set-range" id="wgGlowStrength" min="0" max="100" step="1" value="' + this._esc(glowStrengthVal) + '"></div>' +
        '<div class="set-row"><span class="lbl">Colore bagliore</span><div class="qb-inline"><input type="color" class="set-color" id="wgGlowColor" value="' + this._esc(glowColorVal) + '"><button type="button" class="mini" id="wgGlowColorReset" title="Usa il colore icona">↺</button></div></div>' +
        '<div class="set-row"><span class="lbl">Colore testo</span><input type="color" class="set-color" id="wgTextColor" value="' + this._esc(textVal) + '"></div>' +
        '<div class="set-row"><span class="lbl">Colore testo secondario</span><div class="qb-inline"><input type="color" class="set-color" id="wgTextSecondary" value="' + this._esc(textSecondaryVal) + '"><button type="button" class="mini" id="wgTextSecondaryReset" title="Ripristina colore secondario predefinito">↺</button></div></div>' +
        '<div class="set-row"><span class="lbl">Colore icona</span><input type="color" class="set-color" id="wgAccent" value="' + this._esc(accVal) + '"></div>' +
        '<div class="muted">Spessore <b>0 px</b> disattiva il contorno. Bagliore <b>0%</b> lo disattiva; altrimenti usa il colore icona.</div>' +
        '<label class="set-check"><input type="checkbox" id="wgTransparent"' + (toBool(cfg.transparent, false) ? ' checked' : '') + '><span>Totalmente trasparente (senza sfondo, bordo e bagliore)</span></label>' +
        '<label class="set-check"><input type="checkbox" id="wgHideHead"' + (toBool(cfg.hideHeader, false) ? ' checked' : '') + '><span>Nascondi intestazione</span></label>' +
        '<label class="set-check"><input type="checkbox" id="wgHideExtra"' + (toBool(cfg.hideExtra, false) ? ' checked' : '') + '><span>Nascondi info extra (unità e sottotitolo)</span></label>' +
      '</section>' +
      '<section class="set-sec"><h4>Icona widget</h4>' +
        this._iconPickerHtml('wgIconPicker', cfg.customIcon || '', def.icon || 'home') +
        '<div class="set-row"><span class="lbl">Dimensione icona <b id="wgIconSizeVal">' + (iconSizeVal ? (iconSizeVal + ' px') : 'Auto') + '</b></span>' +
          '<div class="qb-inline"><input type="range" class="set-range" id="wgIconSize" min="10" max="64" step="1" value="' + (iconSizeVal || defaultIconSize) + '"><button type="button" class="mini" id="wgIconSizeAuto" title="Ripristina dimensione automatica">↺</button></div>' +
        '</div>' +
        '<div class="muted">Scegli un preset, digita un’icona <code>mdi:...</code> (anteprima live) oppure carica un file SVG/PNG/JPG.</div>' +
      '</section>' +
      '<section class="set-sec wide"><h4>Sfondo card</h4>' +
        '<div class="set-row"><span class="lbl">Colore sfondo card</span><div class="qb-inline"><input type="color" class="set-color" id="wgBgColor" value="' + this._esc(bgColorVal) + '"><button type="button" class="mini" id="wgBgColorReset" title="Ripristina sfondo vetro predefinito">↺</button></div></div>' +
        '<div class="set-row"><span class="lbl">Preset condiviso</span><select class="set-input" id="wgBg">' + bgOpts + '</select></div>' +
        '<div class="bg-add">' +
          '<input type="text" class="set-input" id="wgBgUrl" placeholder="/local/sfondo.jpg oppure https://…" autocomplete="off">' +
          '<input type="file" class="bg-file-input" id="wgBgFile" accept="image/*">' +
          '<label class="mini bg-file-btn" for="wgBgFile" title="Seleziona un’immagine dal dispositivo">File</label>' +
          '<button type="button" class="mini primary" id="wgBgAdd" title="Aggiungi sfondo card">+</button>' +
        '</div>' +
        '<div class="err" id="wgBgErr"></div>' +
        '<div class="muted">Il colore sostituisce lo sfondo vetro predefinito (o tinge l’immagine). Il “+” aggiunge il percorso ai preset condivisi di tutte le schede; con il campo vuoto apre la scelta di un file immagine.</div>' +
      '</section>';
    const sizeSec = '<section class="set-sec wide"><h4>Dimensioni e posizione (px sul canvas)</h4>' +
        '<div class="wg-dims">' +
          '<div class="set-row"><span class="lbl">X</span><input type="number" class="set-input" id="wgPxX" min="0" step="1" value="' + pxX + '"></div>' +
          '<div class="set-row"><span class="lbl">Y</span><input type="number" class="set-input" id="wgPxY" min="0" step="1" value="' + pxY + '"></div>' +
          '<div class="set-row"><span class="lbl">Larghezza</span><input type="number" class="set-input" id="wgPxW" min="20" step="1" value="' + pxW + '"></div>' +
          '<div class="set-row"><span class="lbl">Altezza</span><input type="number" class="set-input" id="wgPxH" min="20" step="1" value="' + pxH + '"></div>' +
        '</div>' +
        '<div class="set-row"><span class="lbl">Livello (z-index) <b id="wgZVal">' + this._esc(Number(L.z) || 0) + '</b></span>' +
          '<div class="set-actions" style="margin:0;"><button type="button" class="mini" id="wgBackward">Porta indietro</button><button type="button" class="mini" id="wgForward">Porta avanti</button></div>' +
        '</div>' +
        '<div class="set-row"><span class="lbl">Densità widget</span><select class="set-input" id="wgDensity">' +
          this._options(DENSITY_OPTIONS, densityVal) +
        '</select></div>' +
        '<label class="set-check"><input type="checkbox" id="wgLock"' + (L.locked ? ' checked' : '') + '><span>Blocca posizione (e ridimensionamento)</span></label>' +
        '<label class="set-check"><input type="checkbox" id="wgFreeSchema"' + (L.freeFromSchema ? ' checked' : '') + '><span>Consenti fuori schema (ignora i vincoli degli slot)</span></label>' +
        '<div class="muted">Canvas corrente: ' + Math.round(cw) + '×' + Math.round(ch) + ' px. I valori vengono sincronizzati in percentuale sul canvas.</div>' +
      '</section>';
    const lightsLayoutSec = isSummary
      ? '<section class="set-sec"><h4>Layout card ' + (type === 'plugs' ? 'Prese' : 'Luci') + '</h4>' +
          '<div class="set-row"><span class="lbl">Posizione icona e testo</span><select class="set-input" id="' + summaryUi.alignId + '">' +
            this._options([['auto', 'Automatico'], ['left', 'Sinistra'], ['center', 'Centro'], ['right', 'Destra']], summaryAlignVal) +
          '</select></div>' +
          '<div class="set-row"><span class="lbl">Disposizione</span><select class="set-input" id="' + summaryUi.layoutId + '">' +
            this._options([['horizontal', 'Orizzontale'], ['icon-top', 'Icona al centro, testo sotto'], ['icon-bottom', 'Icona al centro, testo sopra']], summaryLayoutVal) +
          '</select></div>' +
          '<div class="set-row"><span class="lbl">Dimensione testo <b id="' + summaryUi.textLblId + '">' + summaryTextSizeVal + '%</b></span>' +
            '<input type="range" class="set-range" id="' + summaryUi.textId + '" min="60" max="200" step="5" value="' + summaryTextSizeVal + '">' +
          '</div>' +
          '<div class="muted">Scegli dove posizionare icona con titolo e stato, oppure disponili in verticale con icona centrata e testo sopra/sotto.</div>' +
        '</section>'
      : '';
    const weatherLayoutSec = (type === 'ov-weather' || type === 'lgt-weather')
      ? '<section class="set-sec"><h4>Layout card Meteo</h4>' +
          '<div class="set-row"><span class="lbl">Allineamento</span><select class="set-input" id="wgWeatherAlign">' +
            this._options([['left', 'Sinistra'], ['center', 'Centro'], ['right', 'Destra']], weatherAlignVal) +
          '</select></div>' +
          '<div class="set-row"><span class="lbl">Disposizione</span><select class="set-input" id="wgWeatherLayout">' +
            this._options([['icon-left', 'Icona a sinistra'], ['icon-right', 'Icona a destra'], ['icon-top', 'Icona sopra'], ['icon-bottom', 'Icona sotto']], weatherLayoutVal) +
          '</select></div>' +
          '<div class="set-row"><span class="lbl">Testo</span><select class="set-input" id="wgWeatherTextMode">' +
            this._options([['minimal', 'Minimo (solo condizione, es. Piovoso)'], ['extended', 'Esteso (condizione, umidità, entità)']], weatherTextModeVal) +
          '</select></div>' +
          '<div class="set-row"><span class="lbl">Dimensione testo <b id="wgWeatherTextSizeVal">' + weatherTextSizeVal + '%</b></span>' +
            '<input type="range" class="set-range" id="wgWeatherTextSize" min="60" max="200" step="5" value="' + weatherTextSizeVal + '">' +
          '</div>' +
          '<div class="set-row"><span class="lbl">Dimensione icona meteo <b id="wgWeatherIconSizeVal">' + weatherIconSizeVal + ' px</b></span>' +
            '<input type="range" class="set-range" id="wgWeatherIconSize" min="14" max="64" step="1" value="' + weatherIconSizeVal + '">' +
          '</div>' +
          '<div class="muted">Scegli allineamento e disposizione di icona e testo nella card meteo. Cliccando la card si aprono le previsioni.</div>' +
        '</section>'
      : '';
    const sunLayoutSec = type === 'ov-sun'
      ? '<section class="set-sec"><h4>Layout card Alba e tramonto</h4>' +
          '<div class="set-row"><span class="lbl">Allineamento</span><select class="set-input" id="wgSunAlign">' +
            this._options([['left', 'Sinistra'], ['center', 'Centro'], ['right', 'Destra']], sunAlignVal) +
          '</select></div>' +
          '<div class="set-row"><span class="lbl">Disposizione</span><select class="set-input" id="wgSunLayout">' +
            this._options([['icon-left', 'Icona a sinistra'], ['icon-right', 'Icona a destra'], ['icon-top', 'Icona sopra'], ['icon-bottom', 'Icona sotto']], sunLayoutVal) +
          '</select></div>' +
          '<div class="set-row"><span class="lbl">Testo</span><select class="set-input" id="wgSunTextMode">' +
            this._options([['minimal', 'Minimo (solo frecce e orari)'], ['extended', 'Esteso (con etichette Alba/Tramonto)']], sunTextModeVal) +
          '</select></div>' +
          '<div class="set-row"><span class="lbl">Dimensione testo <b id="wgSunTextSizeVal">' + sunTextSizeVal + '%</b></span>' +
            '<input type="range" class="set-range" id="wgSunTextSize" min="60" max="200" step="5" value="' + sunTextSizeVal + '">' +
          '</div>' +
          '<div class="set-row"><span class="lbl">Dimensione icona sole <b id="wgSunIconSizeVal">' + sunIconSizeVal + ' px</b></span>' +
            '<input type="range" class="set-range" id="wgSunIconSize" min="14" max="64" step="1" value="' + sunIconSizeVal + '">' +
          '</div>' +
          '<div class="muted">Scegli allineamento, disposizione e testo della card alba/tramonto.</div>' +
        '</section>'
      : '';
    const modernLookSec = type === 'ov-hero-text'
      ? '<section class="set-sec"><h4>Layout testo grande</h4>' +
          '<div class="set-row"><span class="lbl">Allineamento</span><select class="set-input" id="wgHeroAlign">' +
            this._options([['left', 'Sinistra'], ['center', 'Centro'], ['right', 'Destra']], heroAlignVal) +
          '</select></div>' +
          '<div class="set-row"><span class="lbl">Dimensione testo <b id="wgHeroSizeVal">' + heroSizeVal + '%</b></span>' +
            '<input type="range" class="set-range" id="wgHeroSize" min="60" max="200" step="5" value="' + heroSizeVal + '">' +
          '</div>' +
          '<div class="set-row"><span class="lbl">Peso carattere</span><select class="set-input" id="wgHeroWeight">' +
            this._options([[300, 'Light'], [400, 'Regular'], [500, 'Medium'], [600, 'Semibold'], [700, 'Bold'], [800, 'ExtraBold'], [900, 'Black']], heroWeightVal) +
          '</select></div>' +
          '<div class="set-row"><span class="lbl">Maiuscole</span><select class="set-input" id="wgHeroCase">' +
            this._options([['none', 'Normale'], ['upper', 'MAIUSCOLO']], heroCaseVal) +
          '</select></div>' +
          '<div class="set-row"><span class="lbl">Spaziatura lettere <b id="wgHeroTrackingVal">' + (heroTrackingVal / 100).toFixed(2) + ' em</b></span>' +
            '<input type="range" class="set-range" id="wgHeroTracking" min="-10" max="20" step="1" value="' + heroTrackingVal + '">' +
          '</div>' +
          '<div class="muted">Il testo visualizzato è il campo Titolo del widget (sezione Entità &amp; Dati).</div>' +
        '</section>'
      : (type === 'ov-comfort-text'
      ? '<section class="set-sec"><h4>Layout testo piccolo</h4>' +
          '<div class="set-row"><span class="lbl">Allineamento</span><select class="set-input" id="wgSubAlign">' +
            this._options([['left', 'Sinistra'], ['center', 'Centro'], ['right', 'Destra']], subAlignVal) +
          '</select></div>' +
          '<div class="set-row"><span class="lbl">Dimensione testo <b id="wgSubSizeVal">' + subSizeVal + '%</b></span>' +
            '<input type="range" class="set-range" id="wgSubSize" min="60" max="200" step="5" value="' + subSizeVal + '">' +
          '</div>' +
          '<div class="set-row"><span class="lbl">Peso carattere</span><select class="set-input" id="wgSubWeight">' +
            this._options([[300, 'Light'], [400, 'Regular'], [500, 'Medium'], [600, 'Semibold'], [700, 'Bold'], [800, 'ExtraBold'], [900, 'Black']], subWeightVal) +
          '</select></div>' +
          '<div class="set-row"><span class="lbl">Maiuscole</span><select class="set-input" id="wgSubCase">' +
            this._options([['none', 'Normale'], ['upper', 'MAIUSCOLO']], subCaseVal) +
          '</select></div>' +
          '<div class="set-row"><span class="lbl">Spaziatura lettere <b id="wgSubTrackingVal">' + (subTrackingVal / 100).toFixed(2) + ' em</b></span>' +
            '<input type="range" class="set-range" id="wgSubTracking" min="-10" max="20" step="1" value="' + subTrackingVal + '">' +
          '</div>' +
          '<div class="muted">Soglie ed etichette sono configurabili in Entità &amp; Dati.</div>' +
        '</section>'
      : ((type === 'ov-chip-humidity' || type === 'ov-chip-air')
      ? '<section class="set-sec"><h4>Layout chip</h4>' +
          '<div class="set-row"><span class="lbl">Disposizione</span><select class="set-input" id="wgChipLayout">' +
            this._options([['icon-left', 'Icona a sinistra'], ['icon-right', 'Icona a destra'], ['icon-top', 'Icona sopra'], ['icon-bottom', 'Icona sotto']], chipLayoutVal) +
          '</select></div>' +
          '<div class="set-row"><span class="lbl">Allineamento</span><select class="set-input" id="wgChipAlign">' +
            this._options([['left', 'Sinistra'], ['center', 'Centro'], ['right', 'Destra']], chipAlignVal) +
          '</select></div>' +
          '<div class="set-row"><span class="lbl">Dimensione testo <b id="wgChipTextSizeVal">' + chipTextSizeVal + '%</b></span>' +
            '<input type="range" class="set-range" id="wgChipTextSize" min="60" max="200" step="5" value="' + chipTextSizeVal + '">' +
          '</div>' +
          '<div class="set-row"><span class="lbl">Dimensione icona <b id="wgChipIconSizeVal">' + chipIconSizeVal + ' px</b></span>' +
            '<input type="range" class="set-range" id="wgChipIconSize" min="14" max="64" step="1" value="' + chipIconSizeVal + '">' +
          '</div>' +
          '<div class="muted">L’icona del chip usa l’icona widget scelta nella sezione Icona widget. Per l’aspetto a pillola imposta raggio bordi alto e sfocatura.</div>' +
        '</section>'
      : ''));
    const actionsSec = (isSummary ? '' : qbSec) +
      '<section class="set-sec"><h4>Azioni</h4>' +
        '<div class="set-actions"><button type="button" class="mini danger" id="wgRemove">Elimina questo widget dalla scheda</button></div>' +
      '</section>';

    const html = '<div class="wg-top">' +
        '<div class="wg-preview" id="wgPreview"><span class="wg-preview-lbl">Anteprima</span><div class="wg-preview-stage" id="wgPreviewStage"></div></div>' +
        '<div class="set-tabs" role="tablist" aria-label="Sezioni widget">' + wTabsHtml + '</div>' +
      '</div>' +
      wPanel('data', dataSec) +
      wPanel('look', lookSec + weatherLayoutSec + sunLayoutSec + lightsLayoutSec + modernLookSec) +
      wPanel('size', sizeSec) +
      (hideActionsTab ? '' : wPanel('actions', actionsSec));
    this._openModal('Impostazioni widget', html, { kind: 'widget', panelClass: 'settings-panel' });
    const body = this._q('mbody');
    if (!body) return;
    const escIdSel = (typeof CSS !== 'undefined' && typeof CSS.escape === 'function')
      ? CSS.escape(String(id))
      : String(id).replace(/["\\]/g, '\\$&');
    const previewStage = body.querySelector('#wgPreviewStage');
    const buildPreview = () => {
      if (!previewStage) return;
      const listEl = this._q('instances');
      const src = listEl ? listEl.querySelector('.widget[data-widget="' + escIdSel + '"]') : null;
      let node = null;
      if (src) {
        node = src.cloneNode(true);
      } else {
        const live = (this._state.instances || []).find(x => x.id === id) || inst;
        const tmp = document.createElement('div');
        tmp.innerHTML = this._widgetHtml(live);
        node = tmp.firstElementChild;
      }
      if (!node) {
        previewStage.innerHTML = '<span class="wg-preview-empty">Anteprima non disponibile</span>';
        return;
      }
      node.removeAttribute('data-widget');
      node.classList.add('wg-preview-card');
      node.querySelectorAll('.widget-tools, .widget-resize').forEach(n => n.remove());
      if (type === 'camera') node.querySelectorAll('iframe, video, .w-cam-stream').forEach(n => n.remove());
      previewStage.innerHTML = '';
      previewStage.appendChild(node);
    };
    const pvNode = () => (previewStage ? previewStage.querySelector('.wg-preview-card') : null);
    const liveGlowNode = n => {
      if (!n) return;
      const sEl = body.querySelector('#wgGlowStrength');
      const cEl = body.querySelector('#wgGlowColor');
      const gs = sEl ? clamp(Number(sEl.value) || 0, 0, 100) : 40;
      const gc = (cEl && isHexColor(cEl.value)) ? cEl.value.trim() : 'var(--ad-accent, #38bdf8)';
      const glowBase = '0 12px 30px -12px rgba(0, 0, 0, 0.55), inset 0 1px 0 rgba(255, 255, 255, 0.14)';
      if (gs <= 0) {
        n.style.boxShadow = glowBase;
      } else {
        n.style.boxShadow = glowBase + ', 0 0 ' + (10 + gs * 0.4).toFixed(1) + 'px color-mix(in srgb, ' + gc + ' ' + (gs * 0.45).toFixed(1) + '%, transparent)';
      }
    };
    const applyPreviewLive = (key, raw) => {
      const n = pvNode();
      if (!n) return;
      if (key === 'blur') {
        const b = clamp(Number(raw) || 0, 0, 40);
        const f = b > 0 ? 'blur(' + b + 'px) saturate(150%)' : 'none';
        n.style.backdropFilter = f;
        n.style.webkitBackdropFilter = f;
      } else if (key === 'radius') {
        n.style.setProperty('--ad-radius', clamp(Number(raw) || 0, 0, 40) + 'px');
      } else if (key === 'iconSize') {
        n.style.setProperty('--w-ico-size', clamp(Number(raw) || 18, 10, 64) + 'px');
      } else if (key === 'summaryTextSize') {
        const v = Math.round(clamp(Number(raw) || 100, 60, 200));
        if (v !== 100) n.style.setProperty('--summary-text-scale', String(v / 100));
        else n.style.removeProperty('--summary-text-scale');
      } else if (key === 'borderWidth') {
        n.style.borderWidth = Math.round(clamp(Number(raw) || 0, 0, 8)) + 'px';
      } else if (key === 'borderColor') {
        if (isHexColor(raw)) n.style.borderColor = raw;
        else n.style.removeProperty('border-color');
      } else if (key === 'glowStrength' || key === 'glowColor') {
        liveGlowNode(n);
      } else if (key === 'textSecondary') {
        if (isHexColor(raw)) n.style.setProperty('--w-text-secondary', raw);
        else n.style.removeProperty('--w-text-secondary');
      } else if (key === 'cameraGap') {
        const g = n.querySelector ? n.querySelector('[data-cam-grid]') : null;
        if (g) g.style.setProperty('--cam-clean-gap', Math.round(clamp(Number(raw) || 0, 0, 32)) + 'px');
      } else if (key === 'bgColor') {
        if (!isHexColor(raw)) return;
        const bh = raw.replace('#', '');
        const rr = parseInt(bh.slice(0, 2), 16), gg = parseInt(bh.slice(2, 4), 16), bb = parseInt(bh.slice(4, 6), 16);
        if (!isFinite(rr) || !isFinite(gg) || !isFinite(bb)) return;
        const opEl = body.querySelector('#wgOpacity');
        const op = opEl ? clamp(Number(opEl.value) || 0, 0, 100) / 100 : 1;
        const glassRaw = this._shared && this._shared.theme && this._shared.theme.glass !== undefined ? Number(this._shared.theme.glass) : 100;
        const glass = clamp(isFinite(glassRaw) ? glassRaw : 100, 40, 100) / 100;
        if (n.classList.contains('has-bg')) {
          const bgu = n.style.getPropertyValue('--w-bg');
          n.style.backgroundImage = 'linear-gradient(160deg, rgba(' + rr + ',' + gg + ',' + bb + ',' + (0.55 * op).toFixed(3) + ') 0%, rgba(8, 12, 22, ' + (0.82 * op).toFixed(3) + ') 100%)' + (bgu ? ', ' + bgu : '');
        } else {
          const dr = Math.round(rr * 0.55), dg = Math.round(gg * 0.55), db = Math.round(bb * 0.55);
          n.style.backgroundImage = 'linear-gradient(145deg, rgba(' + rr + ',' + gg + ',' + bb + ',' + (0.78 * op * glass).toFixed(3) + ') 0%, rgba(' + dr + ',' + dg + ',' + db + ',' + (0.72 * op * glass).toFixed(3) + ') 100%)';
        }
      }
    };
    let refreshPreview = () => {};
    buildPreview();
    const commit = fn => {
      const res = this._commitDoc('page', p => {
        const it = (p.instances || []).find(x => x.id === id);
        if (it) fn(it);
      });
      refreshPreview();
      return res;
    };
    const commitCfg = patch => commit(it => { it.config = Object.assign({}, it.config || {}, patch); });
    refreshPreview = () => { buildPreview(); };
    this._previewSync = refreshPreview;
    const on = (sel, ev, fn) => {
      const el = body.querySelector(sel);
      if (el) el.addEventListener(ev, fn);
      return el;
    };

    body.querySelectorAll('[data-widget-tab]').forEach(btn => btn.addEventListener('click', () => {
      const tab = btn.getAttribute('data-widget-tab');
      if (!WIDGET_TABS.some(t => t[0] === tab)) return;
      this._widgetTab = tab;
      body.querySelectorAll('[data-widget-tab]').forEach(other => {
        const active = other === btn;
        other.classList.toggle('active', active);
        other.setAttribute('aria-selected', active ? 'true' : 'false');
        other.tabIndex = active ? 0 : -1;
      });
      body.querySelectorAll('[data-widget-panel]').forEach(panel => {
        if (panel.getAttribute('data-widget-panel') === tab) panel.removeAttribute('hidden');
        else panel.setAttribute('hidden', '');
      });
      if (this._q('mbody')) this._q('mbody').scrollTop = 0;
    }));

    const schemaBind = (wDefCfg && wDefCfg.settingsSchema && Array.isArray(wDefCfg.settingsSchema.tabs)) ? wDefCfg.settingsSchema.tabs.reduce((acc, t) => acc.concat(Array.isArray(t.fields) ? t.fields : []), []) : [];
    const schemaDefs = {};
    schemaBind.forEach(f => { if (f && f.key) schemaDefs[f.key] = f; });
    body.querySelectorAll('[data-wg-field]').forEach(el => {
      const handler = () => {
        const key = el.getAttribute('data-wg-field');
        const f = schemaDefs[key] || {};
        const ftype = f.type || 'text';
        let val;
        if (ftype === 'entities' || f.multiple) {
          val = Array.from(body.querySelectorAll('[data-wg-field="' + key + '"]:checked')).map(x => x.value);
        } else if (ftype === 'checkbox') {
          val = !!el.checked;
        } else if (ftype === 'number') {
          if (el.value === '') val = '';
          else { const n = Number(el.value); val = isFinite(n) ? n : ''; }
        } else if (ftype === 'textarea' && el.getAttribute('data-wg-lines') === '1') {
          val = String(el.value || '').split(/\n/).map(x => x.trim()).filter(Boolean);
        } else {
          val = el.value;
        }
        commit(it => {
          const next = Object.assign({}, it.config || {}, { [key]: val });
          const wd = NEXUS_DASHBOARD_WIDGETS.get(it.type);
          it.config = (wd && typeof wd.sanitizeConfig === 'function') ? (wd.sanitizeConfig(next) || next) : next;
        });
      };
      el.addEventListener('change', handler);
      if (el.tagName === 'TEXTAREA') el.addEventListener('blur', handler);
      if (el.tagName === 'INPUT' && (el.type === 'text' || el.type === 'number')) el.addEventListener('change', handler);
    });
    body.querySelectorAll('[data-wg-ent-search]').forEach(inp => {
      const key = inp.getAttribute('data-wg-ent-search');
      const wrap = inp.closest('[data-wg-schema-wrap]');
      if (!wrap) return;
      const sel = wrap.querySelector('select[data-wg-field]');
      if (sel) {
        const allOpts = Array.from(sel.options).map(o => ({ v: o.value, t: o.textContent }));
        inp.addEventListener('input', () => {
          const q = String(inp.value || '').toLowerCase();
          const keep = sel.value;
          sel.innerHTML = allOpts.filter(o => !o.v || !q || (o.v + ' ' + o.t).toLowerCase().indexOf(q) >= 0 || o.v === keep)
            .map(o => '<option value="' + this._esc(o.v) + '"' + (o.v === keep ? ' selected' : '') + '>' + this._esc(o.t) + '</option>').join('');
          if (Array.from(sel.options).some(o => o.value === keep)) sel.value = keep;
        });
      } else {
        inp.addEventListener('input', () => {
          const q = String(inp.value || '').toLowerCase();
          wrap.querySelectorAll('.ent-item').forEach(item => {
            item.style.display = (!q || item.textContent.toLowerCase().indexOf(q) >= 0) ? '' : 'none';
          });
        });
      }
    });
    on('#wgTitle', 'change', e => commit(it => { it.title = (e.target.value || '').trim().slice(0, 60); }));
    on('#wgPopupEnabled', 'change', e => commitCfg({ popupEnabled: !!e.target.checked }));
    const summaryKeys = sc ? sc.keys : null;
    on('#' + summaryUi.chipsId, 'change', e => { if (summaryKeys) commitCfg({ [summaryKeys.chips]: !!e.target.checked }); });
    on('#' + summaryUi.alignId, 'change', e => { if (summaryKeys) commitCfg({ [summaryKeys.align]: e.target.value }); });
    on('#' + summaryUi.layoutId, 'change', e => { if (summaryKeys) commitCfg({ [summaryKeys.layout]: e.target.value }); });
    const summaryTxt = body.querySelector('#' + summaryUi.textId);
    const summaryTxtLbl = body.querySelector('#' + summaryUi.textLblId);
    const applySummaryTextScale = val => {
      const v = Math.round(clamp(Number(val) || 100, 60, 200));
      const listEl = this._q('instances');
      const liveEl = listEl ? listEl.querySelector('.widget[data-widget="' + escIdSel + '"]') : null;
      const prevEl = pvNode();
      [liveEl, prevEl].forEach(el => {
        if (!el) return;
        if (v !== 100) el.style.setProperty('--summary-text-scale', String(v / 100));
        else el.style.removeProperty('--summary-text-scale');
      });
    };
    if (summaryTxt) {
      if (summaryTxtLbl) summaryTxt.addEventListener('input', () => {
        const v = Math.round(clamp(Number(summaryTxt.value) || 100, 60, 200));
        summaryTxtLbl.textContent = v + '%';
        applySummaryTextScale(v);
      });
      summaryTxt.addEventListener('change', () => {
        const v = Math.round(clamp(Number(summaryTxt.value) || 100, 60, 200));
        applySummaryTextScale(v);
        if (summaryKeys) commitCfg({ [summaryKeys.textSize]: v });
      });
    }

    const lgList = body.querySelector('#' + summaryUi.listId);
    const saveLightGroups = () => {
      if (!lgList || !summaryKeys) return;
      const arr = Array.from(lgList.querySelectorAll('[data-lg-row]')).map(row => {
        const tEl = row.querySelector('.lg-title');
        const eEl = row.querySelector('.lg-entity');
        return { title: tEl ? tEl.value : '', entity: eEl ? eEl.value : '' };
      }).filter(g => String(g.title || '').trim() || String(g.entity || '').trim());
      commitCfg({ [summaryKeys.groups]: sanitizeLightGroups(arr) });
    };
    if (lgList) {
      lgList.addEventListener('input', ev => {
        const search = ev.target.closest('.lg-search');
        if (!search) return;
        const row = search.closest('[data-lg-row]');
        const sel = row && row.querySelector('.lg-entity');
        if (!sel) return;
        const keep = sel.value;
        sel.innerHTML = lightGroupOptions(keep, search.value);
        if (Array.from(sel.options).some(o => o.value === keep)) sel.value = keep;
      });
      lgList.addEventListener('change', ev => {
        if (ev.target.closest('.lg-title, .lg-entity')) saveLightGroups();
      });
      lgList.addEventListener('click', ev => {
        const delBtn = ev.target.closest('.lg-del');
        if (!delBtn) return;
        const row = delBtn.closest('[data-lg-row]');
        if (row) row.remove();
        saveLightGroups();
      });
    }
    on('#' + summaryUi.addId, 'click', () => {
      if (!lgList) return;
      lgList.insertAdjacentHTML('beforeend', lightRowHtml({ title: '', entity: '' }));
      saveLightGroups();
    });

    const weatherAlignEl = body.querySelector('#wgWeatherAlign');
    const weatherLayoutEl = body.querySelector('#wgWeatherLayout');
    const weatherTextModeEl = body.querySelector('#wgWeatherTextMode');
    const weatherTxt = body.querySelector('#wgWeatherTextSize');
    const weatherTxtLbl = body.querySelector('#wgWeatherTextSizeVal');
    const weatherIco = body.querySelector('#wgWeatherIconSize');
    const weatherIcoLbl = body.querySelector('#wgWeatherIconSizeVal');
    const applyWeatherStyleNode = (n, vals) => {
      if (!n) return;
      const al = ['left', 'center', 'right'].indexOf(vals.weatherAlign) >= 0 ? vals.weatherAlign : 'left';
      const lo = ['icon-left', 'icon-right', 'icon-top', 'icon-bottom'].indexOf(vals.weatherLayout) >= 0 ? vals.weatherLayout : 'icon-left';
      const tm = vals.weatherTextMode === 'extended' ? 'extended' : 'minimal';
      const tsN = Math.round(clamp(Number(vals.weatherTextSize) || 100, 60, 200));
      const icoN = Math.round(clamp(Number(vals.weatherIconSize) || 40, 14, 64));
      n.dataset.weatherAlign = al;
      n.dataset.weatherLayout = lo;
      n.dataset.weatherTextMode = tm;
      if (tsN !== 100) n.style.setProperty('--wx-text-scale', String(tsN / 100));
      else n.style.removeProperty('--wx-text-scale');
      n.style.setProperty('--wx-ico-size', icoN + 'px');
    };
    const applyWeatherLive = patch => {
      const vals = Object.assign({
        weatherAlign: weatherAlignEl ? weatherAlignEl.value : weatherAlignVal,
        weatherLayout: weatherLayoutEl ? weatherLayoutEl.value : weatherLayoutVal,
        weatherTextMode: weatherTextModeEl ? weatherTextModeEl.value : weatherTextModeVal,
        weatherTextSize: weatherTxt ? weatherTxt.value : weatherTextSizeVal,
        weatherIconSize: weatherIco ? weatherIco.value : weatherIconSizeVal
      }, patch || {});
      const listEl = this._q('instances');
      const liveEl = listEl ? listEl.querySelector('.widget[data-widget="' + escIdSel + '"]') : null;
      [liveEl, pvNode()].forEach(n => applyWeatherStyleNode(n, vals));
    };
    on('#wgWeatherAlign', 'change', e => {
      applyWeatherLive({ weatherAlign: e.target.value });
      commitCfg({ weatherAlign: ['left', 'center', 'right'].indexOf(e.target.value) >= 0 ? e.target.value : 'left' });
    });
    on('#wgWeatherLayout', 'change', e => {
      applyWeatherLive({ weatherLayout: e.target.value });
      commitCfg({ weatherLayout: ['icon-left', 'icon-right', 'icon-top', 'icon-bottom'].indexOf(e.target.value) >= 0 ? e.target.value : 'icon-left' });
    });
    on('#wgWeatherTextMode', 'change', e => {
      applyWeatherLive({ weatherTextMode: e.target.value });
      commitCfg({ weatherTextMode: e.target.value === 'extended' ? 'extended' : 'minimal' });
    });
    if (weatherTxt) {
      if (weatherTxtLbl) weatherTxt.addEventListener('input', () => {
        const v = Math.round(clamp(Number(weatherTxt.value) || 100, 60, 200));
        weatherTxtLbl.textContent = v + '%';
        applyWeatherLive({ weatherTextSize: v });
      });
      weatherTxt.addEventListener('change', () => {
        const v = Math.round(clamp(Number(weatherTxt.value) || 100, 60, 200));
        applyWeatherLive({ weatherTextSize: v });
        commitCfg({ weatherTextSize: v });
      });
    }
    if (weatherIco) {
      if (weatherIcoLbl) weatherIco.addEventListener('input', () => {
        const v = Math.round(clamp(Number(weatherIco.value) || 40, 14, 64));
        weatherIcoLbl.textContent = v + ' px';
        applyWeatherLive({ weatherIconSize: v });
      });
      weatherIco.addEventListener('change', () => {
        const v = Math.round(clamp(Number(weatherIco.value) || 40, 14, 64));
        applyWeatherLive({ weatherIconSize: v });
        commitCfg({ weatherIconSize: v });
      });
    }

    const sunAlignEl = body.querySelector('#wgSunAlign');
    const sunLayoutEl = body.querySelector('#wgSunLayout');
    const sunTextModeEl = body.querySelector('#wgSunTextMode');
    const sunTxt = body.querySelector('#wgSunTextSize');
    const sunTxtLbl = body.querySelector('#wgSunTextSizeVal');
    const sunIco = body.querySelector('#wgSunIconSize');
    const sunIcoLbl = body.querySelector('#wgSunIconSizeVal');
    const applySunStyleNode = (n, vals) => {
      if (!n) return;
      const al = ['left', 'center', 'right'].indexOf(vals.sunAlign) >= 0 ? vals.sunAlign : 'left';
      const lo = ['icon-left', 'icon-right', 'icon-top', 'icon-bottom'].indexOf(vals.sunLayout) >= 0 ? vals.sunLayout : 'icon-left';
      const tm = vals.sunTextMode === 'extended' ? 'extended' : 'minimal';
      const tsN = Math.round(clamp(Number(vals.sunTextSize) || 100, 60, 200));
      const icoN = Math.round(clamp(Number(vals.sunIconSize) || 34, 14, 64));
      n.dataset.sunAlign = al;
      n.dataset.sunLayout = lo;
      n.dataset.sunTextMode = tm;
      if (tsN !== 100) n.style.setProperty('--sun-text-scale', String(tsN / 100));
      else n.style.removeProperty('--sun-text-scale');
      n.style.setProperty('--sun-ico-size', icoN + 'px');
    };
    const applySunLive = patch => {
      const vals = Object.assign({
        sunAlign: sunAlignEl ? sunAlignEl.value : sunAlignVal,
        sunLayout: sunLayoutEl ? sunLayoutEl.value : sunLayoutVal,
        sunTextMode: sunTextModeEl ? sunTextModeEl.value : sunTextModeVal,
        sunTextSize: sunTxt ? sunTxt.value : sunTextSizeVal,
        sunIconSize: sunIco ? sunIco.value : sunIconSizeVal
      }, patch || {});
      const listEl = this._q('instances');
      const liveEl = listEl ? listEl.querySelector('.widget[data-widget="' + escIdSel + '"]') : null;
      [liveEl, pvNode()].forEach(n => applySunStyleNode(n, vals));
    };
    on('#wgSunAlign', 'change', e => {
      applySunLive({ sunAlign: e.target.value });
      commitCfg({ sunAlign: ['left', 'center', 'right'].indexOf(e.target.value) >= 0 ? e.target.value : 'left' });
    });
    on('#wgSunLayout', 'change', e => {
      applySunLive({ sunLayout: e.target.value });
      commitCfg({ sunLayout: ['icon-left', 'icon-right', 'icon-top', 'icon-bottom'].indexOf(e.target.value) >= 0 ? e.target.value : 'icon-left' });
    });
    on('#wgSunTextMode', 'change', e => {
      applySunLive({ sunTextMode: e.target.value });
      commitCfg({ sunTextMode: e.target.value === 'extended' ? 'extended' : 'minimal' });
    });
    if (sunTxt) {
      if (sunTxtLbl) sunTxt.addEventListener('input', () => {
        const v = Math.round(clamp(Number(sunTxt.value) || 100, 60, 200));
        sunTxtLbl.textContent = v + '%';
        applySunLive({ sunTextSize: v });
      });
      sunTxt.addEventListener('change', () => {
        const v = Math.round(clamp(Number(sunTxt.value) || 100, 60, 200));
        applySunLive({ sunTextSize: v });
        commitCfg({ sunTextSize: v });
      });
    }
    if (sunIco) {
      if (sunIcoLbl) sunIco.addEventListener('input', () => {
        const v = Math.round(clamp(Number(sunIco.value) || 34, 14, 64));
        sunIcoLbl.textContent = v + ' px';
        applySunLive({ sunIconSize: v });
      });
      sunIco.addEventListener('change', () => {
        const v = Math.round(clamp(Number(sunIco.value) || 34, 14, 64));
        applySunLive({ sunIconSize: v });
        commitCfg({ sunIconSize: v });
      });
    }

    const curModernSel = (sel, valid, def, numeric) => {
      const el = body.querySelector(sel);
      let v = el ? el.value : def;
      if (numeric) v = Number(v);
      return valid.indexOf(v) >= 0 ? v : def;
    };
    const curModernRange = (sel, def, min, max) => {
      const el = body.querySelector(sel);
      return el ? Math.round(clamp(Number(el.value), min, max)) : def;
    };
    const readModernVals = patch => Object.assign({
      heroAlign: curModernSel('#wgHeroAlign', ['left', 'center', 'right'], 'left'),
      heroSize: curModernRange('#wgHeroSize', 100, 60, 200),
      heroWeight: curModernSel('#wgHeroWeight', [300, 400, 500, 600, 700, 800, 900], 700, true),
      heroCase: curModernSel('#wgHeroCase', ['none', 'upper'], 'none'),
      heroTracking: curModernRange('#wgHeroTracking', -2, -10, 20),
      subAlign: curModernSel('#wgSubAlign', ['left', 'center', 'right'], 'left'),
      subSize: curModernRange('#wgSubSize', 100, 60, 200),
      subWeight: curModernSel('#wgSubWeight', [300, 400, 500, 600, 700, 800, 900], 600, true),
      subCase: curModernSel('#wgSubCase', ['none', 'upper'], 'none'),
      subTracking: curModernRange('#wgSubTracking', 6, -10, 20),
      chipLayout: curModernSel('#wgChipLayout', ['icon-left', 'icon-right', 'icon-top', 'icon-bottom'], 'icon-left'),
      chipAlign: curModernSel('#wgChipAlign', ['left', 'center', 'right'], 'left'),
      chipTextSize: curModernRange('#wgChipTextSize', 100, 60, 200),
      chipIconSize: curModernRange('#wgChipIconSize', 20, 14, 64)
    }, patch || {});
    const applyModernNode = (n, vals) => {
      if (!n) return;
      if (n.dataset.type === 'ov-hero-text') {
        n.dataset.heroAlign = vals.heroAlign;
        n.dataset.heroCase = vals.heroCase;
        n.style.setProperty('--hero-scale', String(vals.heroSize / 100));
        n.style.setProperty('--hero-weight', String(vals.heroWeight));
        n.style.setProperty('--hero-tracking', String(vals.heroTracking));
      } else if (n.dataset.type === 'ov-comfort-text') {
        n.dataset.subAlign = vals.subAlign;
        n.dataset.subCase = vals.subCase;
        n.style.setProperty('--sub-scale', String(vals.subSize / 100));
        n.style.setProperty('--sub-weight', String(vals.subWeight));
        n.style.setProperty('--sub-tracking', String(vals.subTracking));
      } else if (n.dataset.type === 'ov-chip-humidity' || n.dataset.type === 'ov-chip-air') {
        n.dataset.chipLayout = vals.chipLayout;
        n.dataset.chipAlign = vals.chipAlign;
        n.style.setProperty('--chip-scale', String(vals.chipTextSize / 100));
        n.style.setProperty('--chip-ico-size', vals.chipIconSize + 'px');
      }
    };
    const applyModernLive = patch => {
      const vals = readModernVals(patch);
      const listEl = this._q('instances');
      const liveEl = listEl ? listEl.querySelector('.widget[data-widget="' + escIdSel + '"]') : null;
      [liveEl, pvNode()].forEach(n => applyModernNode(n, vals));
    };
    [
      ['#wgHeroAlign', 'heroAlign'], ['#wgHeroWeight', 'heroWeight'], ['#wgHeroCase', 'heroCase'],
      ['#wgSubAlign', 'subAlign'], ['#wgSubWeight', 'subWeight'], ['#wgSubCase', 'subCase'],
      ['#wgChipLayout', 'chipLayout'], ['#wgChipAlign', 'chipAlign']
    ].forEach(pair => {
      const el = body.querySelector(pair[0]);
      if (!el) return;
      el.addEventListener('change', () => {
        const vals = readModernVals();
        applyModernLive({ [pair[1]]: vals[pair[1]] });
        commitCfg({ [pair[1]]: vals[pair[1]] });
      });
    });
    [
      { sel: '#wgHeroSize', lbl: '#wgHeroSizeVal', key: 'heroSize', min: 60, max: 200, fmt: v => v + '%' },
      { sel: '#wgHeroTracking', lbl: '#wgHeroTrackingVal', key: 'heroTracking', min: -10, max: 20, fmt: v => (v / 100).toFixed(2) + ' em' },
      { sel: '#wgSubSize', lbl: '#wgSubSizeVal', key: 'subSize', min: 60, max: 200, fmt: v => v + '%' },
      { sel: '#wgSubTracking', lbl: '#wgSubTrackingVal', key: 'subTracking', min: -10, max: 20, fmt: v => (v / 100).toFixed(2) + ' em' },
      { sel: '#wgChipTextSize', lbl: '#wgChipTextSizeVal', key: 'chipTextSize', min: 60, max: 200, fmt: v => v + '%' },
      { sel: '#wgChipIconSize', lbl: '#wgChipIconSizeVal', key: 'chipIconSize', min: 14, max: 64, fmt: v => v + ' px' }
    ].forEach(spec => {
      const el = body.querySelector(spec.sel);
      const lbl = body.querySelector(spec.lbl);
      if (!el) return;
      const read = () => Math.round(clamp(Number(el.value), spec.min, spec.max));
      el.addEventListener('input', () => {
        const v = read();
        if (lbl) lbl.textContent = spec.fmt(v);
        applyModernLive({ [spec.key]: v });
      });
      el.addEventListener('change', () => {
        const v = read();
        el.value = String(v);
        if (lbl) lbl.textContent = spec.fmt(v);
        applyModernLive({ [spec.key]: v });
        commitCfg({ [spec.key]: v });
      });
    });

    const entSel = body.querySelector('#wgEntity');
    on('#wgEntitySearch', 'input', e => {
      if (!entSel) return;
      const keep = entSel.value;
      entSel.innerHTML = entOpts(e.target.value);
      if (Array.from(entSel.options).some(o => o.value === keep)) entSel.value = keep;
    });
    if (entSel) entSel.addEventListener('change', () => {
      const v = entSel.value;
      commit(it => {
        const c = Object.assign({}, it.config || {}, { entity: v });
        if (type === 'camera' && v) {
          const list = Array.isArray(c.entities) ? c.entities.slice() : [];
          if (list.indexOf(v) < 0) list.unshift(v);
          c.entities = list.slice(0, 16);
          if (!c.cameraCount || c.cameraCount === 1) c.cameraCount = Math.max(1, c.entities.length);
        }
        it.config = c;
      });
    });

    const camList = body.querySelector('#wgCamList');
    const camCount = body.querySelector('#wgCamCount');
    on('#wgCamSearch', 'input', e => {
      if (!camList) return;
      const q = String(e.target.value || '').toLowerCase();
      camList.querySelectorAll('[data-cam-row]').forEach(row => {
        row.style.display = (!q || row.textContent.toLowerCase().indexOf(q) >= 0) ? '' : 'none';
      });
    });
    if (camList) camList.addEventListener('change', ev => {
      const cb = ev.target.closest('[data-cam-check]');
      if (!cb) return;
      const vals = Array.from(camList.querySelectorAll('[data-cam-check]:checked')).map(x => x.value);
      const cnt = clamp(Math.max(vals.length, Number(camCount && camCount.value) || 1, 1), 1, 16);
      if (camCount) camCount.value = String(cnt);
      commit(it => {
        it.config = Object.assign({}, it.config || {}, {
          entities: vals.slice(0, 16),
          entity: vals[0] || '',
          cameraCount: cnt
        });
      });
      if (entSel) entSel.value = vals[0] || '';
    });
    on('#wgCamCount', 'change', e => commitCfg({ cameraCount: Math.round(clamp(Number(e.target.value) || 1, 1, 16)) }));
    on('#wgCamGrid', 'change', e => commitCfg({ cameraGrid: ['auto', 'horizontal', 'vertical', '1x1', '2x2', '3x3', '4x4'].indexOf(e.target.value) >= 0 ? e.target.value : 'auto' }));
    on('#wgCamView', 'change', e => commitCfg({ cameraView: ['live', 'mjpeg', 'snapshot'].indexOf(e.target.value) >= 0 ? e.target.value : 'live' }));
    on('#wgClean', 'change', e => commitCfg({ clean: !!e.target.checked }));

    const graph = body.querySelector('#wgGraph');
    if (graph) graph.addEventListener('change', () => commitCfg({ graph: graph.value }));
    ['wgMin', 'wgMax'].forEach(fid => {
      const input = body.querySelector('#' + fid);
      if (!input) return;
      input.addEventListener('change', () => {
        const raw = input.value === '' ? '' : Number(input.value);
        const val = raw === '' || !isFinite(raw) ? '' : raw;
        commitCfg(fid === 'wgMin' ? { min: val } : { max: val });
      });
    });

    const bindRange = (sel, labSel, key, min, max, suffix) => {
      const el = body.querySelector(sel);
      const lab = body.querySelector(labSel);
      if (!el) return;
      if (lab) el.addEventListener('input', () => { lab.textContent = el.value + suffix; applyPreviewLive(key, el.value); });
      el.addEventListener('change', () => {
        const v = Math.round(clamp(Number(el.value), min, max));
        applyPreviewLive(key, v);
        commitCfg({ [key]: v });
      });
    };
    bindRange('#wgOpacity', '#wgOpacityVal', 'opacity', 0, 100, '%');
    bindRange('#wgBlur', '#wgBlurVal', 'blur', 0, 40, ' px');
    bindRange('#wgRadius', '#wgRadiusVal', 'radius', 0, 40, ' px');
    bindRange('#wgBorderWidth', '#wgBorderWidthVal', 'borderWidth', 0, 8, ' px');
    bindRange('#wgGlowStrength', '#wgGlowStrengthVal', 'glowStrength', 0, 100, '%');
    bindRange('#wgCamGap', '#wgCamGapVal', 'cameraGap', 0, 32, ' px');
    const borderColorInput = body.querySelector('#wgBorderColor');
    on('#wgBorderColor', 'input', e => applyPreviewLive('borderColor', e.target.value));
    on('#wgBorderColor', 'change', e => commitCfg({ borderColor: isHexColor(e.target.value) ? e.target.value : '' }));
    on('#wgBorderColorReset', 'click', () => {
      if (borderColorInput) borderColorInput.value = '#94a3b8';
      applyPreviewLive('borderColor', '');
      commitCfg({ borderColor: '' });
    });
    const glowColorInput = body.querySelector('#wgGlowColor');
    on('#wgGlowColor', 'input', e => applyPreviewLive('glowColor', e.target.value));
    on('#wgGlowColor', 'change', e => commitCfg({ glowColor: isHexColor(e.target.value) ? e.target.value : '' }));
    on('#wgGlowColorReset', 'click', () => {
      if (glowColorInput) glowColorInput.value = glowColorVal;
      applyPreviewLive('glowColor', glowColorVal);
      commitCfg({ glowColor: '' });
    });
    on('#wgTextColor', 'change', e => commitCfg({ textColor: isHexColor(e.target.value) ? e.target.value : '' }));
    on('#wgTextColor', 'input', e => {
      if (!isHexColor(e.target.value)) return;
      const n = pvNode();
      if (n) n.style.setProperty('--w-text', e.target.value);
    });
    const textSecInput = body.querySelector('#wgTextSecondary');
    on('#wgTextSecondary', 'input', e => applyPreviewLive('textSecondary', e.target.value));
    on('#wgTextSecondary', 'change', e => commitCfg({ textSecondary: isHexColor(e.target.value) ? e.target.value : '' }));
    on('#wgTextSecondaryReset', 'click', () => {
      if (textSecInput) textSecInput.value = '#94a3b8';
      applyPreviewLive('textSecondary', '');
      commitCfg({ textSecondary: '' });
    });
    on('#wgAccent', 'change', e => commitCfg({ accent: isHexColor(e.target.value) ? e.target.value : '' }));
    on('#wgAccent', 'input', e => {
      if (!isHexColor(e.target.value)) return;
      const n = pvNode();
      if (n) n.style.setProperty('--ad-accent', e.target.value);
    });
    on('#wgTransparent', 'change', e => {
      const n = pvNode();
      if (n) n.dataset.transparent = e.target.checked ? '1' : '0';
      commitCfg({ transparent: !!e.target.checked });
    });
    on('#wgHideHead', 'change', e => commitCfg({ hideHeader: !!e.target.checked }));
    on('#wgHideExtra', 'change', e => commitCfg({ hideExtra: !!e.target.checked }));
    const icoSz = body.querySelector('#wgIconSize');
    const icoSzLbl = body.querySelector('#wgIconSizeVal');
    if (icoSz) {
      if (icoSzLbl) icoSz.addEventListener('input', () => { icoSzLbl.textContent = icoSz.value + ' px'; applyPreviewLive('iconSize', icoSz.value); });
      icoSz.addEventListener('change', () => {
        const v = Math.round(clamp(Number(icoSz.value), 10, 64));
        applyPreviewLive('iconSize', v);
        commitCfg({ iconSize: v });
      });
    }
    on('#wgIconSizeAuto', 'click', () => {
      if (icoSz) icoSz.value = String(defaultIconSize);
      if (icoSzLbl) icoSzLbl.textContent = 'Auto';
      commitCfg({ iconSize: 0 });
    });
    this._bindIconPicker(body.querySelector('#wgIconPicker'), def.icon || 'home', val => commitCfg({ customIcon: val }));

    const pxXEl = body.querySelector('#wgPxX');
    const pxYEl = body.querySelector('#wgPxY');
    const pxWEl = body.querySelector('#wgPxW');
    const pxHEl = body.querySelector('#wgPxH');
    const applyPx = () => {
      const c = this._q('canvas');
      const r = c ? c.getBoundingClientRect() : { width: 0, height: 0 };
      const w = r && r.width > 0 ? r.width : cw;
      const h = r && r.height > 0 ? r.height : ch;
      let x = clamp((Number(pxXEl && pxXEl.value) || 0) / w * 100, 0, 100);
      let y = clamp((Number(pxYEl && pxYEl.value) || 0) / h * 100, 0, 100);
      let ww = clamp((Number(pxWEl && pxWEl.value) || 0) / w * 100, 4, 100);
      let hh = clamp((Number(pxHEl && pxHEl.value) || 0) / h * 100, 4, 100);
      if (x + ww > 100) ww = Math.max(4, 100 - x);
      if (y + hh > 100) hh = Math.max(4, 100 - y);
      commit(it => {
        it.layout = Object.assign({}, it.layout || {}, {
          x: Math.round(x * 10) / 10,
          y: Math.round(y * 10) / 10,
          w: Math.round(ww * 10) / 10,
          h: Math.round(hh * 10) / 10
        });
      });
    };
    [pxXEl, pxYEl, pxWEl, pxHEl].forEach(el => { if (el) el.addEventListener('change', applyPx); });
    const zVal = body.querySelector('#wgZVal');
    on('#wgForward', 'click', () => {
      this._moveWidgetZ(id, 1);
      const it = (this._state.instances || []).find(x => x.id === id);
      if (zVal && it) zVal.textContent = String(Number(it.layout && it.layout.z) || 0);
    });
    on('#wgBackward', 'click', () => {
      this._moveWidgetZ(id, -1);
      const it = (this._state.instances || []).find(x => x.id === id);
      if (zVal && it) zVal.textContent = String(Number(it.layout && it.layout.z) || 0);
    });
    on('#wgLock', 'change', e => commit(it => { it.layout = Object.assign({}, it.layout || {}, { locked: !!e.target.checked }); }));
    on('#wgFreeSchema', 'change', e => commit(it => { it.layout = Object.assign({}, it.layout || {}, { freeFromSchema: !!e.target.checked }); }));
    on('#wgDensity', 'change', e => commitCfg({ density: DENSITY_VALUES.indexOf(e.target.value) >= 0 ? e.target.value : 'auto' }));

    const bgColorInput = body.querySelector('#wgBgColor');
    on('#wgBgColor', 'input', e => applyPreviewLive('bgColor', e.target.value));
    on('#wgBgColor', 'change', e => commitCfg({ bgColor: isHexColor(e.target.value) ? e.target.value : '' }));
    on('#wgBgColorReset', 'click', () => {
      if (bgColorInput) bgColorInput.value = '#0f172a';
      commitCfg({ bgColor: '' });
    });
    const bgSel = body.querySelector('#wgBg');
    if (bgSel) bgSel.addEventListener('change', () => {
      const list = (this._shared && this._shared.backgrounds && this._shared.backgrounds.card) || [];
      const preset = list.find(p => p.id === bgSel.value);
      commitCfg({
        background: preset ? preset.url : '',
        backgroundPreset: preset ? preset.id : ''
      });
    });
    const wgBgFile = body.querySelector('#wgBgFile');
    on('#wgBgAdd', 'click', () => {
      const urlEl = body.querySelector('#wgBgUrl');
      const errEl = body.querySelector('#wgBgErr');
      const rawUrl = String(urlEl ? urlEl.value : '').trim();
      if (!rawUrl) {
        if (wgBgFile) wgBgFile.click();
        return;
      }
      const url = validBgUrl(rawUrl);
      if (!url) {
        if (errEl) errEl.textContent = 'Percorso non valido: usa /local/... oppure http(s)://...';
        return;
      }
      const list = (this._shared && this._shared.backgrounds && this._shared.backgrounds.card) || [];
      if (list.length >= 50) {
        if (errEl) errEl.textContent = 'Limite di 50 sfondi card raggiunto.';
        return;
      }
      let label = url.split('?')[0].split('/').filter(Boolean).pop() || 'Sfondo';
      try { label = decodeURIComponent(label); } catch (e) {}
      label = label.slice(0, 40);
      let newId = '';
      this._commitDoc('shared', s => {
        newId = uid('bg');
        s.backgrounds.card.push({ id: newId, label: label, url: url });
      });
      commitCfg({ background: url, backgroundPreset: newId });
      this._openWidgetSettings(id);
    });
    if (wgBgFile) wgBgFile.addEventListener('change', e => {
      const file = e.target.files && e.target.files[0];
      e.target.value = '';
      if (file) this._addBgFile('card', file, { widgetId: id });
    });

    const qList = body.querySelector('#wgQuickList');
    const refreshRowEntities = row => {
      if (!row) return;
      const actionSel = row.querySelector('.qb-action');
      const serviceInput = row.querySelector('.qb-service');
      const entInput = row.querySelector('.qb-entity');
      const dl = row.querySelector('.qb-ent-list');
      if (!actionSel || !dl) return;
      const custom = actionSel.value === '__custom__';
      if (serviceInput) serviceInput.style.display = custom ? '' : 'none';
      const svc = custom ? String((serviceInput && serviceInput.value) || '').trim() : actionSel.value;
      const m = /^([a-z0-9_]+)\./i.exec(svc);
      const domain = m ? m[1].toLowerCase() : '';
      const ids = domain ? allIds.filter(e => e.indexOf(domain + '.') === 0) : allIds;
      dl.innerHTML = qbEntHtml(ids);
      if (entInput) {
        entInput.placeholder = domain ? 'Cerca o seleziona ' + domain + '.*' : 'Cerca o seleziona entità';
        if (domain && entInput.value && entInput.value.indexOf(domain + '.') !== 0) entInput.value = '';
      }
    };
    const qSave = () => {
      if (!qList) return;
      const arr = Array.from(qList.querySelectorAll('[data-qb-row]')).map(row => {
        let data = {};
        try { data = JSON.parse(row.getAttribute('data-qb-data') || '{}') || {}; } catch (e) { data = {}; }
        const val = sel => { const el = row.querySelector(sel); return el ? el.value : ''; };
        const action = val('.qb-action');
        const service = action === '__custom__' ? val('.qb-service').trim() : action;
        const xEl = row.querySelector('.qb-x');
        const yEl = row.querySelector('.qb-y');
        const qx = xEl ? xEl.value.trim() : (row.getAttribute('data-qb-x') || '');
        const qy = yEl ? yEl.value.trim() : (row.getAttribute('data-qb-y') || '');
        const customIco = validIconVal(val('.qb-icon-custom'));
        const presetIco = val('.qb-icon');
        const resolvedIco = customIco || (presetIco && presetIco !== '__custom__' ? presetIco : 'bolt');
        return {
          label: val('.qb-label'), icon: resolvedIco, entity: val('.qb-entity'), service: service, data: data,
          size: val('.qb-size') || 'sm',
          cam: val('.qb-cam'),
          display: val('.qb-display'),
          x: qx === '' || !isFinite(Number(qx)) ? null : Number(qx),
          y: qy === '' || !isFinite(Number(qy)) ? null : Number(qy)
        };
      }).filter(q => q.label || q.entity || q.service);
      commitCfg({ quickButtons: sanitizeQuickButtons(arr) });
    };
    if (qList) {
      const updateRowIconPreview = row => {
        if (!row) return;
        const prev = row.querySelector('.qb-ico-prev');
        const sel = row.querySelector('.qb-icon');
        const custom = row.querySelector('.qb-icon-custom');
        const cv = validIconVal(custom ? custom.value : '');
        const pv = sel && sel.value !== '__custom__' ? sel.value : 'bolt';
        if (prev) prev.innerHTML = this._renderIcon(cv || pv || 'bolt', 'bolt');
      };
      qList.addEventListener('click', ev => {
        const reset = ev.target.closest('.qb-icon-reset');
        if (reset) {
          const row = reset.closest('[data-qb-row]');
          if (!row) return;
          const sel = row.querySelector('.qb-icon');
          const custom = row.querySelector('.qb-icon-custom');
          if (custom) custom.value = '';
          if (sel) sel.value = 'bolt';
          updateRowIconPreview(row);
          qSave();
          return;
        }
        const del = ev.target.closest('.qb-del');
        if (!del) return;
        const row = del.closest('[data-qb-row]');
        if (row) row.remove();
        qSave();
      });
      qList.addEventListener('change', ev => {
        const row = ev.target.closest('[data-qb-row]');
        if (!row) return;
        if (ev.target.classList.contains('qb-icon-file')) {
          const file = ev.target.files && ev.target.files[0];
          ev.target.value = '';
          if (!file) return;
          this._uploadIconFile(file).then(url => {
            const sel = row.querySelector('.qb-icon');
            const custom = row.querySelector('.qb-icon-custom');
            if (custom) custom.value = url;
            if (sel) sel.value = '__custom__';
            updateRowIconPreview(row);
            qSave();
          }).catch(() => {});
          return;
        }
        if (ev.target.classList.contains('qb-icon')) {
          const custom = row.querySelector('.qb-icon-custom');
          if (ev.target.value !== '__custom__' && custom) custom.value = '';
          updateRowIconPreview(row);
        }
        if (ev.target.classList.contains('qb-icon-custom')) {
          const sel = row.querySelector('.qb-icon');
          const cv = validIconVal(ev.target.value);
          if (cv && sel) sel.value = iconOpts.some(o => o[0] === cv) ? cv : '__custom__';
          else if (!ev.target.value.trim() && sel && sel.value === '__custom__') sel.value = 'bolt';
          updateRowIconPreview(row);
        }
        if (ev.target.classList.contains('qb-action')) refreshRowEntities(row);
        qSave();
      });
      qList.addEventListener('input', ev => {
        const row = ev.target.closest('[data-qb-row]');
        if (!row) return;
        if (ev.target.classList.contains('qb-service')) refreshRowEntities(row);
        if (ev.target.classList.contains('qb-icon-custom')) {
          const cv = validIconVal(ev.target.value);
          const sel = row.querySelector('.qb-icon');
          if (cv && sel) sel.value = iconOpts.some(o => o[0] === cv) ? cv : '__custom__';
          updateRowIconPreview(row);
        }
      });
    }
    on('#wgQuickAdd', 'click', () => {
      const defCam = type === 'camera' && camSlotCount > 0 ? '0' : '';
      if (qList) qList.insertAdjacentHTML('beforeend', qbRow({ label: '', icon: 'bolt', entity: '', service: '', data: {}, size: 'sm', cam: defCam, display: '', x: null, y: null }));
    });
    on('#wgQuickSave', 'click', qSave);
    const qCornerRow = body.querySelector('#wgQuickCornerRow');
    const qGapRow = body.querySelector('#wgQuickGapRow');
    const qCamCornersBox = body.querySelector('#wgQuickCamCorners');
    const syncQuickModeUI = free => {
      quickModeFree = !!free;
      if (qCornerRow) qCornerRow.style.display = free ? 'none' : '';
      if (qGapRow) qGapRow.style.display = free ? 'none' : '';
      if (qCamCornersBox) qCamCornersBox.style.display = free ? 'none' : '';
      body.querySelectorAll('.qb-xy').forEach(el => { el.style.display = free ? '' : 'none'; });
      body.querySelectorAll('.qb-cam-bar').forEach(el => { el.style.display = free ? 'none' : ''; });
    };
    on('#wgQuickLayout', 'change', e => {
      const free = e.target.value === 'free';
      syncQuickModeUI(free);
      commitCfg({ quickLayout: free ? 'free' : 'group' });
    });
    on('#wgQuickCorner', 'change', e => commitCfg({ quickCorner: QUICK_CORNERS.indexOf(e.target.value) >= 0 ? e.target.value : 'bottom-center' }));
    if (qCamCornersBox) {
      qCamCornersBox.addEventListener('change', ev => {
        const sel = ev.target.closest('[data-cam-corner]');
        if (!sel) return;
        const camKey = sel.getAttribute('data-cam-corner');
        const val = QUICK_CORNERS.indexOf(sel.value) >= 0 ? sel.value : 'bottom-center';
        commit(it => {
          const prev = (it.config && it.config.quickCamCorners) || {};
          const next = Object.assign({}, prev, { [camKey]: val });
          it.config = Object.assign({}, it.config || {}, { quickCamCorners: next });
        });
      });
    }
    const qGap = body.querySelector('#wgQuickGap');
    const qGapLbl = body.querySelector('#wgQuickGapVal');
    if (qGap) {
      if (qGapLbl) qGap.addEventListener('input', () => { qGapLbl.textContent = qGap.value + ' px'; });
      qGap.addEventListener('change', () => commitCfg({ quickGap: Math.round(clamp(Number(qGap.value), 0, 24)) }));
    }

    on('#wgQuickDisplay', 'change', e => {
      const v = ['both', 'icon', 'text'].indexOf(e.target.value) >= 0 ? e.target.value : 'both';
      commitCfg({ quickDisplay: v });
    });
    const qBw = body.querySelector('#wgQuickBw');
    const qBwLbl = body.querySelector('#wgQuickBwVal');
    on('#wgQuickTransparent', 'change', e => {
      const onNow = !!e.target.checked;
      const patch = { quickTransparent: onNow };
      if (onNow) {
        patch.quickBorderWidth = 0;
        if (qBw) qBw.value = '0';
        if (qBwLbl) qBwLbl.textContent = '0 px';
      } else if (qBw && Number(qBw.value) === 0) {
        patch.quickBorderWidth = 1;
        qBw.value = '1';
        if (qBwLbl) qBwLbl.textContent = '1 px';
      }
      commitCfg(patch);
    });
    const qScale = body.querySelector('#wgQuickBtnScale');
    const qScaleLbl = body.querySelector('#wgQuickScaleVal');
    if (qScale) {
      if (qScaleLbl) qScale.addEventListener('input', () => { qScaleLbl.textContent = qScale.value + '%'; });
      qScale.addEventListener('change', () => commitCfg({ quickBtnScale: Math.round(clamp(Number(qScale.value), 60, 220)) }));
    }
    const qIco = body.querySelector('#wgQuickIconSize');
    const qIcoLbl = body.querySelector('#wgQuickIcoVal');
    if (qIco) {
      if (qIcoLbl) qIco.addEventListener('input', () => { qIcoLbl.textContent = qIco.value + ' px'; });
      qIco.addEventListener('change', () => commitCfg({ quickIconSize: Math.round(clamp(Number(qIco.value), 12, 64)) }));
    }
    on('#wgQuickIcoAuto', 'click', () => {
      if (qIco) qIco.value = '16';
      if (qIcoLbl) qIcoLbl.textContent = 'Auto';
      commitCfg({ quickIconSize: 0 });
    });
    if (qBw) {
      if (qBwLbl) qBw.addEventListener('input', () => { qBwLbl.textContent = qBw.value + ' px'; });
      qBw.addEventListener('change', () => commitCfg({ quickBorderWidth: Math.round(clamp(Number(qBw.value), 0, 6)) }));
    }
    const qBr = body.querySelector('#wgQuickBr');
    const qBrLbl = body.querySelector('#wgQuickBrVal');
    if (qBr) {
      if (qBrLbl) qBr.addEventListener('input', () => { qBrLbl.textContent = Number(qBr.value) >= 32 ? 'Pillola' : (qBr.value + ' px'); });
      qBr.addEventListener('change', () => commitCfg({ quickBorderRadius: Math.round(clamp(Number(qBr.value), 0, 32)) }));
    }
    const qBc = body.querySelector('#wgQuickBc');
    if (qBc) qBc.addEventListener('change', () => commitCfg({ quickBorderColor: isHexColor(qBc.value) ? qBc.value : '' }));
    on('#wgQuickBcReset', 'click', () => {
      if (qBc) qBc.value = '#94a3b8';
      commitCfg({ quickBorderColor: '' });
    });

    const rm = body.querySelector('#wgRemove');
    if (rm) rm.addEventListener('click', () => this._openConfirm('Rimuovi widget', 'Rimuovere questo widget dalla scheda?', () => {
      this._commitDoc('page', p => { p.instances = (p.instances || []).filter(x => x.id !== id); });
    }));
  }

  _autoOn() {
    try { return localStorage.getItem(this._docLocalKey('page') + ':auto_entities') !== '0'; }
    catch (e) { return true; }
  }

  _setAuto(on) {
    try {
      const k = this._docLocalKey('page') + ':auto_entities';
      if (on) localStorage.removeItem(k);
      else localStorage.setItem(k, '0');
    } catch (e) {}
    this._ar = null;
    this._updateSidebarLive();
  }

  _autoNorm(s) {
    let x = String(s == null ? '' : s).toLowerCase();
    try { x = x.normalize('NFD').replace(/[\u0300-\u036f]/g, ''); } catch (e) {}
    return x.split(/[^a-z0-9]+/).filter(Boolean);
  }

  _autoCanon(t) {
    const G = {
      carico: 'load', carichi: 'load', consumo: 'load', consumi: 'load', load: 'load', assorbimento: 'load',
      solare: 'solar', pannelli: 'solar', fotovoltaico: 'solar', solar: 'solar', pv: 'solar',
      rete: 'grid', grid: 'grid', contatore: 'grid',
      batteria: 'battery', batterie: 'battery', battery: 'battery', accumulo: 'battery', storage: 'battery',
      potenza: 'power', power: 'power', watt: 'power',
      energia: 'energy', energy: 'energy',
      acqua: 'water', water: 'water',
      temperatura: 'temp', temperature: 'temp', temp: 'temp',
      umidita: 'humidity', humidity: 'humidity',
      presenza: 'presence', presence: 'presence', occupazione: 'presence', occupancy: 'presence', movimento: 'presence', motion: 'presence', pir: 'presence',
      porta: 'door', porte: 'door', door: 'door',
      finestra: 'window', finestre: 'window', window: 'window',
      luce: 'light', luci: 'light', light: 'light',
      presa: 'plug', prese: 'plug', plug: 'plug', plugs: 'plug',
      clima: 'climate', climate: 'climate', condizionatore: 'climate', termostato: 'climate',
      auto: 'ev', veicolo: 'ev', vehicle: 'ev',
      media: 'media', multimedia: 'media', tv: 'media', speaker: 'media'
    };
    return G[t] || t;
  }

  _autoToks(s) {
    const S = {
      light: 1, luci: 1, luce: 1, lamp: 1, lampada: 1, switch: 1, sensor: 1, binary: 1, state: 1, entity: 1,
      presa: 1, prese: 1, plug: 1, plugs: 1, smart: 1, istantanea: 1, istantaneo: 1, instant: 1,
      total: 1, totale: 1, giornaliero: 1, daily: 1, remaining: 1, charge: 1, carica: 1, scarica: 1,
      livello: 1, level: 1, valore: 1, value: 1, my: 1, the: 1, di: 1, del: 1, della: 1, dello: 1,
      da: 1, a: 1, e: 1, in: 1, per: 1, con: 1, home: 1, casa: 1
    };
    const out = {};
    this._autoNorm(s).forEach(t => {
      if (t.length < 2 || S[t]) return;
      out[this._autoCanon(t)] = 1;
    });
    return out;
  }

  _autoBuild() {
    const st = this._hass && this._hass.states;
    if (!st) return null;
    const ids = Object.keys(st);
    if (!this._ar || this._ar.n !== ids.length) {
      const by = {};
      ids.forEach(id => {
        const i = id.indexOf('.');
        if (i < 1) return;
        const d = id.slice(0, i);
        (by[d] = by[d] || []).push(id);
      });
      this._ar = { n: ids.length, by: by, map: {}, miss: {} };
    }
    return this._ar;
  }

  _resolve(id) {
    if (!id || typeof id !== 'string') return '';
    id = id.trim();
    if (!id) return '';
    const st = this._hass && this._hass.states;
    if (!st) return id;
    if (st[id]) return id;
    if (!this._autoOn()) return id;
    const ar = this._autoBuild();
    if (!ar) return id;
    if (Object.prototype.hasOwnProperty.call(ar.map, id)) return ar.map[id];
    if (ar.miss[id]) return id;
    const dot = id.indexOf('.');
    if (dot < 1) { ar.miss[id] = 1; return id; }
    const dom = id.slice(0, dot);
    const cands = ar.by[dom] || [];
    if (!cands.length) { ar.miss[id] = 1; return id; }
    if (cands.length === 1 && (dom === 'weather' || dom === 'alarm_control_panel' || dom === 'calendar' || dom === 'water_heater' || dom === 'humidifier')) {
      ar.map[id] = cands[0];
      return cands[0];
    }
    const t = this._autoToks(id);
    const tk = Object.keys(t);
    if (!tk.length) { ar.miss[id] = 1; return id; }
    let best = '', bs = 0, tie = false;
    for (const cid of cands) {
      if (cid === id) continue;
      const s = st[cid];
      const ct = this._autoToks(cid);
      const fn = this._autoToks(s && s.attributes ? s.attributes.friendly_name : '');
      let sc = 0;
      tk.forEach(k => { if (ct[k] || fn[k]) sc += (k.length >= 5 ? 4 : 3); });
      if (sc <= 0) continue;
      const ck = Object.keys(ct);
      if (ck.length) {
        let hit = 0;
        ck.forEach(k => { if (t[k]) hit++; });
        sc += (hit / ck.length) * 2;
        sc -= Math.abs(ck.length - tk.length) * 1.5;
      }
      const a = (s && s.attributes) || {};
      const u = String(a.unit_of_measurement || '');
      const dc = String(a.device_class || '');
      if (t.power && (u === 'W' || u === 'kW' || dc === 'power')) sc += 1.5;
      if (t.temp && (u === '°C' || dc === 'temperature')) sc += 1.5;
      if (t.humidity && (u === '%' || dc === 'humidity')) sc += 1.5;
      if (t.energy && (u === 'kWh' || dc === 'energy')) sc += 1.5;
      if (sc > bs) { bs = sc; best = cid; tie = false; }
      else if (sc === bs && sc > 0) { tie = true; }
    }
    if (best && !tie && bs >= 3) { ar.map[id] = best; return best; }
    ar.miss[id] = 1;
    return id;
  }

  _s(id) {
    return (this._hass && this._hass.states && id) ? this._hass.states[this._resolve(id)] : undefined;
  }

  _pickDomain(domain) {
    const st = this._hass && this._hass.states;
    if (!st) return '';
    const cands = Object.keys(st).filter(id => id.indexOf(domain + '.') === 0).sort();
    if (!cands.length) return '';
    if (cands.length === 1) return cands[0];
    const pref = cands.find(id => new RegExp('(^|[._])(home|casa|main|primary|meteo|weather)($|[._])', 'i').test(id));
    if (pref) return pref;
    const byName = cands.find(id => /home|casa|meteo|weather/i.test(String((st[id].attributes || {}).friendly_name || '')));
    return byName || cands[0];
  }

  _weatherEntity() {
    const explicit = this._shared && this._shared.sidebar.weatherEntity;
    if (explicit) {
      const r = this._resolve(explicit);
      if (this._s(r)) return r;
    }
    if (!this._autoOn()) return '';
    return this._pickDomain('weather');
  }

  _sunEntity() {
    const explicit = this._shared && this._shared.sidebar.sunEntity;
    if (explicit) {
      const r = this._resolve(explicit);
      if (this._s(r)) return r;
    }
    if (!this._autoOn()) return '';
    return this._pickDomain('sun');
  }

  _fname(id) {
    if (!id) return 'Non configurato';
    const s = this._s(id);
    if (s && s.attributes && s.attributes.friendly_name) return s.attributes.friendly_name;
    return String(id).split('.').pop().replace(/_/g, ' ');
  }

  _navSvg(k) {
    return "<svg viewBox='0 0 24 24' fill='none' stroke='currentColor' stroke-width='1.8' stroke-linecap='round' stroke-linejoin='round' aria-hidden='true'>" + (NAV_PATHS[k] || NAV_PATHS.home) + '</svg>';
  }

  _renderIcon(iconVal, fallbackKey) {
    const v = validIconVal(iconVal) || fallbackKey || 'home';
    if (Object.prototype.hasOwnProperty.call(NAV_PATHS, v)) return this._navSvg(v);
    if (/^mdi:/i.test(v)) return '<ha-icon class="ad-ha-icon" icon="' + this._esc(v) + '"></ha-icon>';
    if (v.indexOf(BG_IDB_PREFIX) === 0) this._ensureBgResolved(v);
    const src = this._bgResolved(v);
    return '<img class="ad-icon-img" data-icon-url="' + this._esc(v) + '"' + (src ? ' src="' + this._esc(src) + '"' : '') + ' alt="">';
  }

  _uploadIconFile(file) {
    if (!file) return Promise.reject(new Error('Nessun file'));
    const isSvg = file.type === 'image/svg+xml' || /\.svg$/i.test(file.name || '');
    if (isSvg) {
      if (file.size > 350000) return Promise.reject(new Error('SVG troppo grande (max 350 KB)'));
      const id = uid('ico');
      return bgDbSet(id, file).then(() => BG_IDB_PREFIX + id);
    }
    const upload = () => {
      if (typeof fetch !== 'function' || typeof FormData === 'undefined') {
        return Promise.reject(new Error('Upload non disponibile'));
      }
      const auth = this._hass && this._hass.auth && this._hass.auth.data;
      const token = auth && auth.access_token;
      const fd = new FormData();
      fd.append('file', file);
      const headers = token ? { Authorization: 'Bearer ' + token } : {};
      return fetch(this._haUrl('/api/image/upload'), { method: 'POST', headers: headers, body: fd })
        .then(res => {
          if (!res || !res.ok) throw new Error('HTTP ' + (res ? res.status : ''));
          return res.json();
        })
        .then(data => {
          const root = data && data.data ? data.data : data;
          const id = root && (root.id || root.image_id);
          if (!id) throw new Error('Risposta upload non valida');
          return '/api/image/serve/' + encodeURIComponent(String(id)) + '/original';
        });
    };
    return upload().catch(() => compressIconImage(file, 256, 0.88).then(blob => {
      const id = uid('ico');
      return bgDbSet(id, blob).then(() => BG_IDB_PREFIX + id);
    }));
  }

  _iconPickerHtml(idPrefix, currentVal, fallbackKey) {
    const val = validIconVal(currentVal);
    const isPreset = val && Object.prototype.hasOwnProperty.call(NAV_PATHS, val);
    const presetSel = isPreset ? val : (val ? '__custom__' : '');
    const customTxt = isPreset ? '' : val;
    const opts = [['', 'Predefinita']].concat(ICON_PRESET_OPTIONS).concat([['__custom__', 'Personalizzata (mdi / file)']]);
    const fileId = this._esc(idPrefix) + 'File';
    return '<div class="ic-picker" id="' + this._esc(idPrefix) + '">' +
      '<div class="ic-top">' +
        '<span class="ic-preview" data-ic-preview>' + this._renderIcon(val || fallbackKey, fallbackKey) + '</span>' +
        '<select class="set-input ic-preset" data-ic-preset title="Icona predefinita">' + this._options(opts, presetSel) + '</select>' +
        '<button type="button" class="mini ic-reset" data-ic-reset title="Ripristina icona predefinita">↺</button>' +
      '</div>' +
      '<div class="ic-bottom">' +
        '<input type="text" class="set-input ic-custom" data-ic-custom placeholder="mdi:gate-open oppure /local/icona.svg" value="' + this._esc(customTxt) + '" autocomplete="off">' +
        '<input type="file" class="bg-file-input" id="' + fileId + '" data-ic-file accept="image/svg+xml,image/png,image/jpeg,image/webp,image/gif">' +
        '<label class="mini bg-file-btn" for="' + fileId + '" title="Carica SVG o immagine">File</label>' +
      '</div>' +
      '<div class="err ic-err" data-ic-err></div>' +
    '</div>';
  }

  _bindIconPicker(box, fallbackKey, onChange) {
    if (!box) return;
    const prev = box.querySelector('[data-ic-preview]');
    const sel = box.querySelector('[data-ic-preset]');
    const txt = box.querySelector('[data-ic-custom]');
    const fileIn = box.querySelector('[data-ic-file]');
    const resetBtn = box.querySelector('[data-ic-reset]');
    const errEl = box.querySelector('[data-ic-err]');
    const updatePreview = v => {
      if (prev) prev.innerHTML = this._renderIcon(v || fallbackKey, fallbackKey);
    };
    if (sel) sel.addEventListener('change', () => {
      if (errEl) errEl.textContent = '';
      if (sel.value === '__custom__') {
        if (txt) txt.focus();
        return;
      }
      if (txt) txt.value = '';
      const v = sel.value || '';
      updatePreview(v);
      onChange(v);
    });
    if (txt) {
      txt.addEventListener('input', () => {
        if (errEl) errEl.textContent = '';
        const raw = txt.value.trim();
        if (!raw) {
          if (sel) sel.value = '';
          updatePreview('');
          return;
        }
        const v = validIconVal(raw);
        if (v) {
          if (sel) sel.value = Object.prototype.hasOwnProperty.call(NAV_PATHS, v) ? v : '__custom__';
          updatePreview(v);
        }
      });
      txt.addEventListener('change', () => {
        const raw = txt.value.trim();
        if (!raw) {
          if (sel) sel.value = '';
          updatePreview('');
          onChange('');
          return;
        }
        const v = validIconVal(raw);
        if (!v) {
          if (errEl) errEl.textContent = 'Formato non valido: usa mdi:nome-icona oppure un percorso /local/...';
          return;
        }
        if (sel) sel.value = Object.prototype.hasOwnProperty.call(NAV_PATHS, v) ? v : '__custom__';
        updatePreview(v);
        onChange(v);
      });
    }
    if (fileIn) fileIn.addEventListener('change', e => {
      const file = e.target.files && e.target.files[0];
      e.target.value = '';
      if (!file) return;
      if (errEl) errEl.textContent = 'Caricamento icona…';
      this._uploadIconFile(file).then(url => {
        if (errEl) errEl.textContent = '';
        if (txt) txt.value = url;
        if (sel) sel.value = '__custom__';
        updatePreview(url);
        onChange(url);
      }).catch(err => {
        if (errEl) errEl.textContent = 'Errore icona: ' + (err && err.message ? err.message : 'file non valido');
      });
    });
    if (resetBtn) resetBtn.addEventListener('click', () => {
      if (errEl) errEl.textContent = '';
      if (sel) sel.value = '';
      if (txt) txt.value = '';
      updatePreview('');
      onChange('');
    });
  }

  _currentDashPrefix() {
    try {
      const seg = (window.location && window.location.pathname || '').split('/').filter(Boolean)[0];
      if (seg && /^[a-z0-9][a-z0-9_-]*$/i.test(seg)) return '/' + seg;
    } catch (e) {}
    return '/nexus-dashboard';
  }

  _badgeDomainCls(dom) {
    return {
      light: 'is-amber',
      switch: 'is-cyan',
      openings: 'is-red',
      motion: 'is-amber',
      climate: 'is-cyan',
      media_player: 'is-violet',
      person: 'is-green',
      update: 'is-red',
      problem: 'is-red'
    }[dom] || 'is-cyan';
  }

  _computeBadgeCounts(items) {
    const wanted = {};
    (items || []).forEach(it => {
      if (it && it.badgeMode === 'domain' && it.badgeDomain) wanted[it.badgeDomain] = 1;
    });
    const counts = {};
    const doms = Object.keys(wanted);
    if (!doms.length) return counts;
    doms.forEach(dom => { counts[dom] = { count: 0, cls: this._badgeDomainCls(dom) }; });
    const states = (this._hass && this._hass.states) || {};
    const keys = Object.keys(states);
    for (let i = 0; i < keys.length; i++) {
      const id = keys[i];
      const st = states[id];
      if (!st) continue;
      const val = String(st.state || '').toLowerCase();
      const dc = String((st.attributes && st.attributes.device_class) || '').toLowerCase();
      if (counts.light && id.indexOf('light.') === 0 && val === 'on') counts.light.count++;
      else if (counts.switch && id.indexOf('switch.') === 0 && val === 'on') counts.switch.count++;
      else if (counts.openings && id.indexOf('binary_sensor.') === 0 && val === 'on' && ['door', 'window', 'garage_door', 'opening'].indexOf(dc) >= 0) counts.openings.count++;
      else if (counts.motion && id.indexOf('binary_sensor.') === 0 && val === 'on' && ['motion', 'occupancy', 'presence'].indexOf(dc) >= 0) counts.motion.count++;
      else if (counts.climate && id.indexOf('climate.') === 0 && val !== 'off' && val !== 'unavailable' && val !== 'unknown') counts.climate.count++;
      else if (counts.media_player && id.indexOf('media_player.') === 0 && val === 'playing') counts.media_player.count++;
      else if (counts.person && id.indexOf('person.') === 0 && val === 'home') counts.person.count++;
      else if (counts.update && id.indexOf('update.') === 0 && val === 'on') counts.update.count++;
      else if (counts.problem && id.indexOf('binary_sensor.') === 0 && val === 'on' && ['problem', 'smoke', 'gas', 'moisture', 'battery', 'tamper', 'safety'].indexOf(dc) >= 0) counts.problem.count++;
    }
    return counts;
  }

  _computeSidebarBadge(it, counts) {
    const empty = { show: false, text: '', cls: '' };
    if (!it || !this._hass || !this._hass.states) return empty;
    const mode = it.badgeMode || 'none';
    if (mode === 'none') return empty;
    const states = this._hass.states;

    if (mode === 'domain') {
      const dom = it.badgeDomain || '';
      if (!dom) return empty;
      const c = counts ? counts[dom] : this._computeBadgeCounts([it])[dom];
      if (!c || c.count <= 0) return empty;
      return { show: true, text: c.count > 99 ? '99+' : String(c.count), cls: c.cls };
    }

    if (mode === 'entity') {
      const entId = it.badgeEntity || '';
      const st = entId ? states[entId] : null;
      if (!st) return empty;
      const raw = String(st.state || '').trim();
      const low = raw.toLowerCase();
      if (!raw || low === 'unavailable' || low === 'unknown') return empty;
      const dom = entId.split('.')[0];
      if (['binary_sensor', 'light', 'switch', 'input_boolean', 'fan', 'lock'].indexOf(dom) >= 0) {
        if (['on', 'open', 'unlocked', 'triggered', 'detected', 'home'].indexOf(low) >= 0) {
          const isAlert = dom === 'binary_sensor' || low === 'triggered';
          return { show: true, text: '', cls: 'is-dot ' + (isAlert ? 'is-alert' : 'is-on') };
        }
        return empty;
      }
      if (dom === 'alarm_control_panel') {
        if (low === 'disarmed') return empty;
        if (low === 'triggered') return { show: true, text: '!', cls: 'is-red' };
        return { show: true, text: '', cls: 'is-dot is-amber' };
      }
      const num = Number(raw);
      if (isFinite(num)) {
        const unitRaw = String((st.attributes && st.attributes.unit_of_measurement) || '').trim();
        const unit = unitRaw === '°C' || unitRaw === '°F' ? '°' : (unitRaw.length <= 2 ? unitRaw : '');
        const txt = (Math.abs(num) < 10 && Math.round(num) !== num ? num.toFixed(1) : String(Math.round(num))) + unit;
        return { show: true, text: txt.slice(0, 6), cls: 'is-cyan' };
      }
      return { show: true, text: raw.slice(0, 5), cls: 'is-cyan' };
    }
    return empty;
  }

  _refreshSidebarBadges(force) {
    if (!this.shadowRoot || !this._hass) return;
    const list = this._sidebarDraft || (this._shared && this._shared.sidebar && this._shared.sidebar.items) || [];
    if (!list.length) return;
    const now = Date.now();
    const wait = 400 - (now - (this._lastSbBadgeTs || 0));
    if (!force && this._lastSbBadgeTs && wait > 0) {
      if (!this._sbBadgeTimer) {
        this._sbBadgeTimer = setTimeout(() => {
          this._sbBadgeTimer = null;
          this._refreshSidebarBadges(true);
        }, wait);
      }
      return;
    }
    if (this._sbBadgeTimer) { clearTimeout(this._sbBadgeTimer); this._sbBadgeTimer = null; }
    const counts = this._computeBadgeCounts(list);
    for (let i = 0; i < list.length; i++) {
      const it = list[i];
      if (!it || !it.id) continue;
      let el = this._sbBadgeNodes.get(it.id);
      if (!el || !el.isConnected) {
        el = this.shadowRoot.querySelector('[data-sb-badge="' + String(it.id).replace(/"/g, '') + '"]');
        if (el) this._sbBadgeNodes.set(it.id, el);
      }
      if (!el) continue;
      const b = this._computeSidebarBadge(it, counts);
      const nextCls = 'sb-badge' + (b.cls ? ' ' + b.cls : '');
      if (el.hidden !== !b.show) el.hidden = !b.show;
      if (el.textContent !== b.text) el.textContent = b.text;
      if (el.className !== nextCls) el.className = nextCls;
    }
    this._lastSbBadgeTs = Date.now();
  }

  _openSidebarItemModal(key) {
    if (!this._isAdmin() || !key) return;
    const list = this._sidebarDraft || (this._shared && this._shared.sidebar && this._shared.sidebar.items) || [];
    const item = list.find(x => x.id === key);
    if (!item) return;

    const curPrefix = this._currentDashPrefix();
    const autoUrl = curPrefix + '/' + item.id;
    const customPath = typeof item.customPath === 'string' ? item.customPath.trim() : '';
    const destPresets = [
      ['__auto__', 'Vista interna automatica (' + autoUrl + ')'],
      ['/energy', 'Energia HA (/energy)'],
      ['/media-browser', 'Media HA (/media-browser)'],
      ['/logbook', 'Registro HA (/logbook)'],
      ['/history', 'Cronologia HA (/history)'],
      ['/config/dashboard', 'Impostazioni HA (/config/dashboard)'],
      ['__custom__', 'Percorso personalizzato…']
    ];
    const destSel = !customPath
      ? '__auto__'
      : (destPresets.some(p => p[0] === customPath) ? customPath : '__custom__');

    const badgeMode = ['none', 'domain', 'entity'].indexOf(item.badgeMode) >= 0 ? item.badgeMode : 'none';
    const badgeDomainOpts = [
      ['light', 'Luci accese (light.*)'],
      ['switch', 'Prese / Interruttori accesi (switch.*)'],
      ['openings', 'Porte e finestre aperte'],
      ['motion', 'Movimento / Presenza rilevata'],
      ['climate', 'Clima attivi (climate.*)'],
      ['media_player', 'Media in riproduzione'],
      ['person', 'Persone in casa (person.*)'],
      ['update', 'Aggiornamenti disponibili'],
      ['problem', 'Problemi / Allarmi sensori']
    ];
    const allEntIds = Object.keys((this._hass && this._hass.states) || {}).sort();
    const entOptsHtml = allEntIds.map(id => {
      const st = this._hass.states[id];
      const fn = st && st.attributes && st.attributes.friendly_name ? (' · ' + st.attributes.friendly_name) : '';
      return '<option value="' + this._esc(id) + '">' + this._esc(id + fn) + '</option>';
    }).join('');
    const colorVal = isHexColor(item.color) ? item.color.trim() : '#38bdf8';

    const html = '<div class="set-grid">' +
      '<section class="set-sec wide">' +
        '<h4>Identità e aspetto</h4>' +
        '<div class="set-row"><span class="lbl">Titolo voce</span><input type="text" class="set-input" id="sbItemTitle" maxlength="50" value="' + this._esc(item.label || '') + '"></div>' +
        '<div class="set-row"><span class="lbl">Colore personalizzato</span>' +
          '<div class="qb-inline"><input type="color" class="set-color" id="sbItemColor" value="' + this._esc(colorVal) + '"><button type="button" class="mini" id="sbItemColorReset" title="Ripristina colore tema">↺</button></div>' +
        '</div>' +
        '<div class="set-row col"><span class="lbl">Icona (preset, <code>mdi:...</code> o file immagine/SVG)</span>' +
          this._iconPickerHtml('sbItemIconPicker', item.icon && item.icon !== item.id ? item.icon : item.id, item.id) +
        '</div>' +
      '</section>' +
      '<section class="set-sec wide">' +
        '<h4>Destinazione pagina</h4>' +
        '<div class="set-row"><span class="lbl">Destinazione</span><select class="set-input" id="sbItemDestMode">' +
          this._options(destPresets, destSel) +
        '</select></div>' +
        '<div class="set-row" id="sbItemCustomPathRow"' + (destSel === '__auto__' ? ' style="display:none"' : '') + '>' +
          '<span class="lbl">Percorso URL</span>' +
          '<input type="text" class="set-input" id="sbItemCustomPath" placeholder="/nexus-dashboard/luci oppure /energy" value="' + this._esc(customPath) + '" autocomplete="off">' +
        '</div>' +
        '<div class="muted" id="sbItemDestHint">Link attivo: <b>' + this._esc(customPath || autoUrl) + '</b></div>' +
      '</section>' +
      '<section class="set-sec wide">' +
        '<h4>Badge live e visibilità</h4>' +
        '<div class="set-row"><span class="lbl">Badge sull’icona</span><select class="set-input" id="sbItemBadgeMode">' +
          this._options([['none', 'Nessuno'], ['domain', 'Conteggio automatico (dominio)'], ['entity', 'Entità specifica']], badgeMode) +
        '</select></div>' +
        '<div class="set-row" id="sbItemBadgeDomRow"' + (badgeMode === 'domain' ? '' : ' style="display:none"') + '>' +
          '<span class="lbl">Cosa contare</span><select class="set-input" id="sbItemBadgeDomain">' +
            this._options(badgeDomainOpts, item.badgeDomain || 'light') +
          '</select>' +
        '</div>' +
        '<div class="set-row" id="sbItemBadgeEntRow"' + (badgeMode === 'entity' ? '' : ' style="display:none"') + '>' +
          '<span class="lbl">Entità badge</span>' +
          '<input type="text" class="set-input" id="sbItemBadgeEntity" list="sbBadgeEntList" placeholder="Cerca entità (es. sensor.temperatura...)" value="' + this._esc(item.badgeEntity || '') + '" autocomplete="off">' +
          '<datalist id="sbBadgeEntList">' + entOptsHtml + '</datalist>' +
        '</div>' +
        '<div class="set-row"><span class="lbl">Visibile solo agli amministratori</span><label class="switch"><input type="checkbox" id="sbItemAdminOnly"' + (item.adminOnly ? ' checked' : '') + '><span class="switch-ui"></span></label></div>' +
        '<div class="set-row"><span class="lbl">Linea separatrice sopra la voce</span><label class="switch"><input type="checkbox" id="sbItemDivider"' + (item.divider ? ' checked' : '') + '><span class="switch-ui"></span></label></div>' +
        '<div class="set-actions"><button type="button" class="mini primary" data-close>Fatto</button></div>' +
      '</section>' +
    '</div>';

    this._openModal('Voce sidebar: ' + (item.label || item.id), html, { kind: 'sidebar-item' });
    const body = this._q('mbody');
    if (!body) return;
    const saveItem = patch => {
      if (this._sidebarDraft) {
        const it = this._sidebarDraft.find(x => x.id === key);
        if (it) Object.assign(it, patch);
        this._commitSidebarDraft();
      } else {
        this._commitDoc('shared', s => {
          const it = (s.sidebar.items || []).find(x => x.id === key);
          if (it) Object.assign(it, patch);
        });
      }
      this._lastSbBadgeTs = 0;
      this._refreshSidebarBadges();
    };

    const titleEl = body.querySelector('#sbItemTitle');
    if (titleEl) titleEl.addEventListener('change', () => {
      const def = SIDEBAR_DEFS.find(d => d.id === key);
      const val = (titleEl.value || '').trim().slice(0, 50) || (def ? def.label : key);
      saveItem({ label: val });
    });

    this._bindIconPicker(body.querySelector('#sbItemIconPicker'), item.id, val => {
      saveItem({ icon: val || item.id });
    });

    const colorEl = body.querySelector('#sbItemColor');
    if (colorEl) colorEl.addEventListener('change', () => {
      saveItem({ color: isHexColor(colorEl.value) ? colorEl.value : '' });
    });
    const colorReset = body.querySelector('#sbItemColorReset');
    if (colorReset) colorReset.addEventListener('click', () => {
      if (colorEl) colorEl.value = '#38bdf8';
      saveItem({ color: '' });
    });

    const destModeEl = body.querySelector('#sbItemDestMode');
    const customRow = body.querySelector('#sbItemCustomPathRow');
    const customPathEl = body.querySelector('#sbItemCustomPath');
    const destHint = body.querySelector('#sbItemDestHint');
    const applyDest = nextCustom => {
      const clean = /^\/[^\s"'<>]*$/.test(nextCustom) ? nextCustom : '';
      if (destHint) destHint.innerHTML = 'Link attivo: <b>' + this._esc(clean || autoUrl) + '</b>';
      saveItem({ customPath: clean, path: clean || autoUrl });
    };
    if (destModeEl) destModeEl.addEventListener('change', () => {
      const v = destModeEl.value;
      if (v === '__auto__') {
        if (customRow) customRow.style.display = 'none';
        if (customPathEl) customPathEl.value = '';
        applyDest('');
      } else if (v === '__custom__') {
        if (customRow) customRow.style.display = '';
        if (customPathEl) customPathEl.focus();
      } else {
        if (customRow) customRow.style.display = '';
        if (customPathEl) customPathEl.value = v;
        applyDest(v);
      }
    });
    if (customPathEl) customPathEl.addEventListener('change', () => {
      let v = (customPathEl.value || '').trim();
      if (v && v[0] !== '/') v = '/' + v;
      customPathEl.value = v;
      if (!v) {
        if (destModeEl) destModeEl.value = '__auto__';
        if (customRow) customRow.style.display = 'none';
        applyDest('');
        return;
      }
      if (destModeEl) destModeEl.value = destPresets.some(p => p[0] === v) ? v : '__custom__';
      applyDest(v);
    });

    const bModeEl = body.querySelector('#sbItemBadgeMode');
    const bDomRow = body.querySelector('#sbItemBadgeDomRow');
    const bDomEl = body.querySelector('#sbItemBadgeDomain');
    const bEntRow = body.querySelector('#sbItemBadgeEntRow');
    const bEntEl = body.querySelector('#sbItemBadgeEntity');
    if (bModeEl) bModeEl.addEventListener('change', () => {
      const m = ['none', 'domain', 'entity'].indexOf(bModeEl.value) >= 0 ? bModeEl.value : 'none';
      if (bDomRow) bDomRow.style.display = m === 'domain' ? '' : 'none';
      if (bEntRow) bEntRow.style.display = m === 'entity' ? '' : 'none';
      saveItem({ badgeMode: m, badgeDomain: m === 'domain' ? (bDomEl ? bDomEl.value : 'light') : (item.badgeDomain || '') });
    });
    if (bDomEl) bDomEl.addEventListener('change', () => {
      saveItem({ badgeMode: 'domain', badgeDomain: bDomEl.value });
    });
    if (bEntEl) bEntEl.addEventListener('change', () => {
      saveItem({ badgeMode: 'entity', badgeEntity: (bEntEl.value || '').trim().slice(0, 120) });
    });

    const adminEl = body.querySelector('#sbItemAdminOnly');
    if (adminEl) adminEl.addEventListener('change', () => saveItem({ adminOnly: !!adminEl.checked }));

    const divEl = body.querySelector('#sbItemDivider');
    if (divEl) divEl.addEventListener('change', () => saveItem({ divider: !!divEl.checked }));
  }

  _sbEyeSvg(on) {
    const onPath = "<path d='M12 7a5 5 0 0 1 5 5 5 5 0 0 1-5 5 5 5 0 0 1-5-5 5 5 0 0 1 5-5m0 2a3 3 0 0 0-3 3 3 3 0 0 0 3 3 3 3 0 0 0 3-3 3 3 0 0 0-3-3Z'/>";
    const offPath = "<path d='M2 2l20 20M12 7a5 5 0 0 1 5 5 5 5 0 0 1-5 5 5 5 0 0 1-5-5 5 5 0 0 1 5-5M7.69 5.06A9.5 9.5 0 0 1 12 2c4.26 0 7.77 2.83 9.12 6.54M4.93 4.93l1.41 1.41M17.5 17.5l1.41 1.41M9.54 9.54a9.5 9.5 0 0 1-4.48-4.48M14.93 14.93l1.41 1.41M5.05 14.93l1.41-1.41M17.5 6.5a9.5 9.5 0 0 0-2.11-4.44'/>";
    return "<svg viewBox='0 0 24 24' fill='none' stroke='currentColor' stroke-width='1.8' stroke-linecap='round' stroke-linejoin='round' aria-hidden='true'>" + (on ? onPath : offPath) + '</svg>';
  }

  _ctrlSvg(k) {
    const paths = {
      minus: "<path d='M5 12h14'/>",
      plus: "<path d='M12 5v14M5 12h14'/>",
      prev: "<path d='M6 5v14'/><path d='M18 6l-8 6 8 6z'/>",
      next: "<path d='M18 5v14'/><path d='M6 6l8 6-8 6z'/>",
      play: "<path d='M8 5v14l11-7z'/>",
      pause: "<path d='M8 5v14M16 5v14'/>"
    };
    return "<svg viewBox='0 0 24 24' fill='none' stroke='currentColor' stroke-width='1.8' stroke-linecap='round' stroke-linejoin='round' aria-hidden='true'>" + (paths[k] || '') + '</svg>';
  }

  _weatherSvg(state) {
    const p = (d, c) => '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"' + (c ? ' style="color:' + c + '"' : '') + '>' + d + '</svg>';
    if (state === 'sunny') return p("<circle cx='12' cy='12' r='4'/><path d='M12 2v2M12 20v2M2 12h2M20 12h2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M19.1 4.9l-1.4 1.4M6.3 17.7l-1.4 1.4'/>", '#fbbf24');
    if (state === 'partlycloudy') return p("<path d='M8 18h8a4 4 0 0 0 .7-7.9A5 5 0 0 0 7 10.5 3.5 3.5 0 0 0 8 18z'/><path d='M16 5.5a3 3 0 0 1 3 3'/>", '#fbbf24');
    if (state === 'cloudy') return p("<path d='M7 18h10a4 4 0 0 0 .7-7.9A5 5 0 0 0 8 10.5 3.5 3.5 0 0 0 7 18z'/>", '#cbd5e1');
    if (state === 'rainy' || state === 'pouring' || state === 'snowy-rainy') return p("<path d='M7 15h10a4 4 0 0 0 .7-7.9A5 5 0 0 0 8 7.5 3.5 3.5 0 0 0 7 15z'/><path d='M8 18l-1 2M12 18l-1 2M16 18l-1 2'/>", '#7dd3fc');
    if (state === 'lightning' || state === 'lightning-rainy') return p("<path d='M7 15h10a4 4 0 0 0 .7-7.9A5 5 0 0 0 8 7.5 3.5 3.5 0 0 0 7 15z'/><path d='M13 16l-2 4h3l-2 4'/>", '#fbbf24');
    if (state === 'fog') return p("<path d='M5 9h14M4 13h16M6 17h12'/>", '#94a3b8');
    if (state === 'windy' || state === 'windy-variant') return p("<path d='M4 9h10a2 2 0 1 0-2-2M3 14h13a2 2 0 1 1-2 2M6 19h9'/>", '#a5b4fc');
    if (state === 'snowy' || state === 'hail') return p("<path d='M12 3v18M5 7l14 10M19 7 5 17M9 4l3 2 3-2M9 20l3-2 3 2'/>", '#bae6fd');
    if (state === 'clear-night') return p("<path d='M20 14.5A8 8 0 0 1 9.5 4 7 7 0 1 0 20 14.5z'/>", '#a5b4fc');
    return p("<path d='M20 14.5A8 8 0 0 1 9.5 4 7 7 0 1 0 20 14.5z'/>", '#94a3b8');
  }

  _renderSidebar() {
    if (!this._built || !this._shared) return;
    const rail = this._q('sidebar');
    const page = this._q('page');
    if (!rail || !page) return;
    const s = this._shared.sidebar;
    let prefix = s.navPrefix || '/dashboard-agent';
    if (this._config && typeof this._config.nav_prefix === 'string' && /^\/[A-Za-z0-9_\-/]*$/.test(this._config.nav_prefix.trim())) {
      prefix = this._config.nav_prefix.trim().replace(/\/+$/, '') || '/dashboard-agent';
    }
    const resp = this._getResponsive();
    const position = resp.position;
    const align = ['top', 'center', 'bottom'].indexOf(s.align) >= 0 ? s.align : 'center';
    const format = resp.format;
    const navView = ['both', 'icons', 'text'].indexOf(s.navView) >= 0 ? s.navView : 'both';
    const navWeightRaw = Math.round(Number(s.navTextWeight));
    const navWeight = [300, 400, 500, 600, 700, 800, 900].indexOf(navWeightRaw) >= 0 ? navWeightRaw : 500;
    const navUpper = s.navTextUpper === true;
    const navFont = typeof s.navTextFont === 'string' && s.navTextFont ? s.navTextFont : 'inherit';
    const navPx = Number(s.navTextSize) > 0 ? Math.round(clamp(Number(s.navTextSize), 9, 28)) : 0;
    const navGap = (s.navTextGap === undefined || s.navTextGap === null || s.navTextGap === '') ? 6 : Math.round(clamp(Number(s.navTextGap), 0, 32));
    const infoPos = s.infoPosition === 'bottom' ? 'bottom' : 'top';
    const agendaPos = s.agendaPosition === 'top' ? 'top' : 'bottom';
    this._effFormat = format;
    this._effPos = position;

    rail.setAttribute('data-sb-theme', s.theme || 'glass');
    rail.setAttribute('data-sb-format', format);
    rail.setAttribute('data-sb-position', position);
    rail.setAttribute('data-sb-align', align);
    const pageHidden = !!(this._state && this._state.sidebarHidden);
    const sbVisible = s.enabled !== false && !pageHidden;
    rail.setAttribute('data-sb-edit', this._sidebarEditing ? 'on' : 'off');
    rail.setAttribute('data-sb-enabled', sbVisible ? '1' : '0');
    rail.setAttribute('data-sb-emboss', s.emboss === false ? 'off' : 'on');
    rail.setAttribute('data-sb-nav-view', navView);
    rail.setAttribute('data-sb-nav-upper', navUpper ? 'on' : 'off');
    rail.setAttribute('data-sb-info-pos', infoPos);
    rail.setAttribute('data-sb-agenda-pos', agendaPos);
    rail.style.setProperty('--sb-nav-weight', String(navWeight));
    const SB_FONT_STACKS = {
      Inter: "'Inter', 'Roboto', sans-serif",
      Roboto: "'Roboto', 'Inter', sans-serif",
      Montserrat: "'Montserrat', 'Roboto', sans-serif",
      Poppins: "'Poppins', 'Montserrat', sans-serif",
      'Open Sans': "'Open Sans', 'Roboto', sans-serif",
      Lato: "'Lato', 'Open Sans', sans-serif",
      Oswald: "'Oswald', 'Rajdhani', sans-serif",
      'Playfair Display': "'Playfair Display', Georgia, serif",
      Georgia: "Georgia, 'Times New Roman', serif",
      'Courier New': "'Courier New', Courier, monospace",
      techmono: "'Share Tech Mono', 'Digital 7', 'Courier New', ui-monospace, monospace",
      digital7: "'Digital 7', 'Orbitron', 'Audiowide', 'Rajdhani', 'Roboto', sans-serif",
      orbitron: "'Orbitron', 'Exo 2', sans-serif",
      rajdhani: "'Rajdhani', 'Roboto', sans-serif",
      audiowide: "'Audiowide', 'Orbitron', sans-serif",
      exo2: "'Exo 2', 'Roboto', sans-serif",
      sharetechmono: "'Share Tech Mono', 'Courier New', ui-monospace, monospace",
      oxanium: "'Oxanium', 'Rajdhani', sans-serif",
      michroma: "'Michroma', 'Orbitron', sans-serif"
    };
    const navFontStack = navFont === 'inherit' ? 'inherit' : (SB_FONT_STACKS[navFont] || ("'" + navFont + "', sans-serif"));
    rail.style.setProperty('--sb-nav-font', navFontStack);
    rail.style.setProperty('--sb-nav-size', navPx > 0 ? (navPx + 'px') : 'clamp(12px, calc(var(--ic, 64px) * 0.20), 15px)');
    rail.style.setProperty('--sb-nav-textgap', navGap + 'px');
    rail.style.setProperty('--ic', (s.size || 64) + 'px');
    rail.style.setProperty('--icgap', (s.gap == null ? 12 : s.gap) + 'px');
    const sbOpacity = isFinite(Number(s.opacity)) ? clamp(Number(s.opacity), 0, 100) / 100 : 1;
    rail.style.setProperty('--rail-opacity', String(sbOpacity));
    rail.style.setProperty('--rail-blur', (22 * sbOpacity).toFixed(2) + 'px');
    rail.style.setProperty('--rail-sat', (1 + 0.65 * sbOpacity).toFixed(3));
    const sbBorderWidth = s.borderWidth === undefined || s.borderWidth === null || s.borderWidth === '' || !isFinite(Number(s.borderWidth))
      ? 1 : Math.round(clamp(Number(s.borderWidth), 0, 8));
    rail.style.setProperty('--sb-border-width', sbBorderWidth + 'px');
    const sbBorderColor = isHexColor(s.borderColor) ? s.borderColor.trim() : '';
    rail.style.setProperty('--sb-border-color', sbBorderColor || '#94a3b8');
    rail.style.setProperty('--sb-border-strength', sbBorderColor ? '100%' : '16%');
    let sbBorderRgb = null;
    if (sbBorderColor) {
      let hx = sbBorderColor.slice(1);
      if (hx.length === 3 || hx.length === 4) hx = hx.slice(0, 3).split('').map(ch => ch + ch).join('');
      if (hx.length >= 6) sbBorderRgb = [parseInt(hx.slice(0, 2), 16), parseInt(hx.slice(2, 4), 16), parseInt(hx.slice(4, 6), 16)];
    }
    const sbBorderAlpha = ((sbBorderRgb ? 1 : 0.16) * sbOpacity).toFixed(4);
    rail.style.setProperty('--sb-border', sbBorderRgb
      ? 'rgba(' + sbBorderRgb[0] + ', ' + sbBorderRgb[1] + ', ' + sbBorderRgb[2] + ', ' + sbBorderAlpha + ')'
      : 'rgba(148, 163, 184, ' + sbBorderAlpha + ')');
    rail.style.setProperty('--sb-shadow',
      '0 18px 40px -12px rgba(0, 0, 0, ' + (0.72 * sbOpacity).toFixed(3) + '), ' +
      '0 3px 10px rgba(0, 0, 0, ' + (0.42 * sbOpacity).toFixed(3) + '), ' +
      'inset 0 1px 0 rgba(255, 255, 255, ' + (0.26 * sbOpacity).toFixed(3) + '), ' +
      'inset 0 -2px 3px rgba(0, 0, 0, ' + (0.42 * sbOpacity).toFixed(3) + '), ' +
      'inset 2px 0 3px rgba(255, 255, 255, ' + (0.10 * sbOpacity).toFixed(3) + '), ' +
      'inset -2px 0 3px rgba(0, 0, 0, ' + (0.28 * sbOpacity).toFixed(3) + ')');
    const sbRadius = s.radius === undefined || s.radius === null || s.radius === '' || !isFinite(Number(s.radius))
      ? 0 : Math.round(clamp(Number(s.radius), 0, 40));
    rail.style.setProperty('--sb-radius', sbRadius + 'px');
    rail.style.setProperty('--sb-accent', this._shared.theme.accent || '#38bdf8');
    const sbActiveShape = ['rounded', 'circle', 'square'].indexOf(s.activeShape) >= 0 ? s.activeShape : 'rounded';
    const sbActiveRadius = s.activeRadius === undefined || s.activeRadius === null || s.activeRadius === '' || !isFinite(Number(s.activeRadius))
      ? 20 : Math.round(clamp(Number(s.activeRadius), 0, 40));
    const sbActiveBorderWidth = s.activeBorderWidth === undefined || s.activeBorderWidth === null || s.activeBorderWidth === '' || !isFinite(Number(s.activeBorderWidth))
      ? 1 : Math.round(clamp(Number(s.activeBorderWidth), 0, 6));
    const sbClockScale = s.clockScale === undefined || s.clockScale === null || s.clockScale === '' || !isFinite(Number(s.clockScale))
      ? 100 : Math.round(clamp(Number(s.clockScale), 60, 150));
    const sbWeatherScale = s.weatherScale === undefined || s.weatherScale === null || s.weatherScale === '' || !isFinite(Number(s.weatherScale))
      ? 100 : Math.round(clamp(Number(s.weatherScale), 60, 150));
    const sbAgendaScale = s.agendaScale === undefined || s.agendaScale === null || s.agendaScale === '' || !isFinite(Number(s.agendaScale))
      ? 100 : Math.round(clamp(Number(s.agendaScale), 60, 150));
    rail.setAttribute('data-sb-active-shape', sbActiveShape);
    rail.style.setProperty('--sb-active-radius', sbActiveRadius + 'px');
    rail.style.setProperty('--sb-active-border-width', sbActiveBorderWidth + 'px');
    rail.style.setProperty('--sb-clock-scale', String(Math.round(sbClockScale) / 100));
    rail.style.setProperty('--sb-weather-scale', String(Math.round(sbWeatherScale) / 100));
    rail.style.setProperty('--sb-agenda-scale', String(Math.round(sbAgendaScale) / 100));

    let railWidth = (s.size || 64) + 18;
    if (navView === 'text' && (position === 'left' || position === 'right')) railWidth = Math.max(railWidth, 180);
    if (this._sidebarEditing && (position === 'left' || position === 'right') && format !== 'large') railWidth = Math.max(railWidth, (s.size || 64) + 116);
    if (format === 'large') page.style.removeProperty('--rail-width');
    else page.style.setProperty('--rail-width', railWidth + 'px');

    page.setAttribute('data-sb-position', position);
    page.setAttribute('data-sb-enabled', sbVisible ? '1' : '0');
    page.setAttribute('data-sidebar-hidden', pageHidden ? 'on' : 'off');
    const restoreBtn = this._q('sidebarRestore');
    if (restoreBtn) restoreBtn.hidden = !pageHidden || !sbVisible || !!((this._layoutEditing || this._sidebarEditing) && this._isAdmin());
    page.setAttribute('data-sb-format', format);
    page.setAttribute('data-sb-align', align);
    page.setAttribute('data-sb-nav-view', navView);
    page.setAttribute('data-sb-layout', (format === 'large' && navView === 'both') ? 'stacked' : 'inline');

    const phoneOnlyIcons = !!resp.phone;
    const head = !phoneOnlyIcons && s.showClock
      ? '<div class="rh-clock" data-ref="sbClock">--:--</div>' +
        '<div class="rh-date" data-ref="sbDate"></div>' +
        '<div class="rh-greet" data-ref="sbGreet"></div>'
      : '';
    const weatherHead = !phoneOnlyIcons && s.showWeather
      ? '<div class="rh-weather" data-action="weather" title="Meteo">' +
          '<span class="rh-wicon" data-ref="sbWicon"></span>' +
          '<span class="rh-wtemp" data-ref="sbWtemp">--°</span>' +
          '<span class="rh-wdesc" data-ref="sbWdesc">Meteo non configurato</span>' +
        '</div>'
      : '';
    const sunHead = !phoneOnlyIcons && s.showSun
      ? '<div class="rh-sun" data-action="weather" title="Alba e tramonto">' +
          '<span class="rh-sunrow"><span class="rh-sunarrow">↑</span><b data-ref="sbSunrise">--:--</b></span>' +
          '<span class="rh-sunrow"><span class="rh-sunarrow">↓</span><b data-ref="sbSunset">--:--</b></span>' +
        '</div>'
      : '';
    const railHead = (head || weatherHead || sunHead)
      ? '<div class="rail-head">' +
          ((head || weatherHead) ? '<div class="rh-top">' + (head ? '<div class="rh-left">' + head + '</div>' : '') + weatherHead + '</div>' : '') +
          (sunHead ? '<div class="rh-sunrow-wrap">' + sunHead + '</div>' : '') +
        '</div>'
      : '';
    const miniClock = !phoneOnlyIcons && s.showMiniClock
      ? '<div class="rail-mini-clock" title="Ora e data">' +
          '<b data-ref="sbMiniClock">--:--</b>' +
          '<span data-ref="sbMiniDate"></span>' +
        '</div>'
      : '';
    const miniWeather = !phoneOnlyIcons && s.showWeather
      ? '<button type="button" class="rail-mini-weather" data-action="weather" title="Meteo">' +
          '<span class="rh-wicon" data-ref="sbWiconMini"></span>' +
          '<span class="rh-wtemp" data-ref="sbWtempMini">--°</span>' +
        '</button>'
      : '';
    const miniItems = s.miniClockPosition === 'below' ? miniWeather + miniClock : miniClock + miniWeather;
    const miniBar = miniItems ? '<div class="rail-mini-bar">' + miniItems + '</div>' : '';

    const editMode = !!this._sidebarEditing;
    const items = editMode ? (this._sidebarDraft || s.items || []).slice() : (s.items || []).filter(it => it && it.enabled);
    const badgeCounts = this._computeBadgeCounts(items);
    const curPrefix = this._currentDashPrefix();
    const snapUpdate = this._snapshotUpdateInfo();
    const themesLabel = snapUpdate ? 'Temi / Plance salvate — aggiornamento disponibile' : 'Temi / Plance salvate';
    const themesBtn = !this._isAdmin()
      ? '<button type="button" class="sb-item sb-user-themes' + (snapUpdate ? ' has-update' : '') + '" data-sb-user-themes="1"' +
          (snapUpdate ? ' data-snap-update-available="1"' : '') +
          ' title="' + themesLabel + '" aria-label="' + themesLabel + '">' +
          this._navSvg('themes') +
          '<span class="sb-label">Temi</span>' +
          (snapUpdate ? '<span class="sb-theme-dot" aria-hidden="true"></span>' : '') +
        '</button>'
      : '';
    const sig = JSON.stringify([
      prefix, position, format, align, editMode, this._isAdmin(), curPrefix, !!resp.phone,
      !!s.showClock, !!s.showMiniClock, s.miniClockPosition === 'below' ? 'below' : 'above',
      !!s.showWeather, !!s.showSun, !!s.showAgenda, !!themesBtn,
      infoPos, agendaPos, navView, navWeight, navUpper, navFont, navPx, navGap,
      snapUpdate ? snapUpdate.key : '', items
    ]);
    const nav = items.map(it => {
      const path = prefix + '/' + it.id;
      const alt = it.id === 'home' ? prefix : '';
      const isAdminOnly = !!it.adminOnly;
      if (isAdminOnly && !editMode && !this._isAdmin()) return '';
      const customPath = typeof it.customPath === 'string' && /^\/[^\s"'<>]*$/.test(it.customPath.trim()) ? it.customPath.trim() : '';
      const navPath = customPath || (curPrefix + '/' + it.id);
      const navAlt = customPath ? '' : (it.id === 'home' ? curPrefix : '');
      const itemColor = isHexColor(it.color) ? it.color.trim() : '';
      const itemStyle = itemColor ? ' style="--sb-ic-color:' + this._esc(itemColor) + '"' : '';
      const itemCls = 'sb-item' + (itemColor ? ' has-color' : '') + (isAdminOnly ? ' is-admin-only' : '');
      const badge = this._computeSidebarBadge(it, badgeCounts);
      const badgeHtml = '<span class="sb-badge' + (badge.cls ? ' ' + badge.cls : '') + '" data-sb-badge="' + this._esc(it.id) + '"' + (badge.show ? '' : ' hidden') + '>' + this._esc(badge.text) + '</span>';
      const adminPill = (editMode && isAdminOnly) ? '<span class="sb-admin-pill" title="Visibile solo agli amministratori">ADMIN</span>' : '';
      const _sbPos = (this._shared && this._shared.sidebar && this._shared.sidebar.position) || 'left';
      const divCls = 'sb-divider' + (_sbPos === 'top' || _sbPos === 'bottom' ? ' is-vert' : '');
      const divHtml = it.divider ? '<span class="' + divCls + '" aria-hidden="true"></span>' : '';
      const itemBtn = '<button type="button" class="' + itemCls + '"' + itemStyle + ' data-nav="' + this._esc(navPath) + '"' +
        (navAlt ? ' data-alt="' + this._esc(navAlt) + '"' : '') +
        ' data-key="' + this._esc(it.id) + '" title="' + this._esc(it.label) + '">' +
        this._renderIcon(it.icon || it.id, it.id) +
        '<span class="sb-label">' + this._esc(it.label) + '</span>' +
        badgeHtml + adminPill +
        '</button>';
      if (!editMode) return divHtml + itemBtn;
      const enabled = !!it.enabled;
      const rowClass = 'sb-edit-row' + (!enabled ? ' is-hidden' : '');
      return divHtml + '<div class="' + this._esc(rowClass) + '" data-key="' + this._esc(it.id) + '">' +
        '<span class="sb-drag-handle" role="button" aria-label="Trascina ' + this._esc(it.label) + '" tabindex="-1">⋮⋮</span>' +
        itemBtn +
        '<button type="button" class="sb-item-cfg" data-sb-item-cfg="' + this._esc(it.id) + '" title="Impostazioni voce sidebar">' +
        this._navSvg('settings') +
        '</button>' +
        '<button type="button" class="sb-vis-toggle" data-sb-vis-toggle="' + this._esc(it.id) + '" aria-pressed="' + enabled + '" title="' + (enabled ? 'Nascondi' : 'Mostra') + ' ' + this._esc(it.label) + '">' +
        this._sbEyeSvg(enabled) +
        '</button>' +
        '</div>';
    }).join('');

    const agendaFull = !phoneOnlyIcons && s.showAgenda
      ? '<div class="rail-agenda-full" data-action="agenda" title="Agenda di oggi">' +
          '<div class="ra-head"><span>Oggi</span><b data-ref="sbAgendaCount"></b></div>' +
          '<div class="ra-list" data-ref="sbAgendaList"><div class="ra-empty">Nessun appuntamento oggi</div></div>' +
        '</div>'
      : '';
    const agendaMini = !phoneOnlyIcons && s.showAgenda
      ? '<button type="button" class="rail-agenda-mini" data-action="agenda" title="Agenda di oggi">' +
          this._navSvg('calendar') +
          '<span class="ra-mini-count" data-ref="sbAgendaCount"></span>' +
        '</button>'
      : '';
    const adminEditBtn = this._isAdmin() && resp.phone
      ? '<button type="button" class="sb-item sb-admin-edit" data-sb-admin-menu="1" title="Personalizza dashboard" aria-label="Personalizza dashboard">' +
          this._navSvg('edit') +
        '</button>'
      : '';
    const infoBlock = railHead + miniBar;
    const agendaBlock = (agendaFull || agendaMini)
      ? '<div class="rail-agenda-block">' + agendaFull + agendaMini + '</div>'
      : '';
    const footActions = (themesBtn || adminEditBtn)
      ? '<div class="rail-foot-actions">' + themesBtn + adminEditBtn + '</div>'
      : '';
    const topParts = (infoPos === 'top' ? infoBlock : '') + (agendaPos === 'top' ? agendaBlock : '');
    const bottomParts = (agendaPos === 'bottom' ? agendaBlock : '') + (infoPos === 'bottom' ? infoBlock : '');
    const railFoot = (bottomParts || footActions)
      ? '<div class="rail-foot">' + bottomParts + footActions + '</div>'
      : '';

    if (this._sidebarSig !== sig) {
      this._sidebarSig = sig;
      rail.innerHTML =
        topParts +
        '<div class="rail-nav">' + nav + '</div>' +
        railFoot;

      this._sbBadgeNodes = new Map();
      rail.querySelectorAll('[data-sb-badge]').forEach(n => {
        const k = n.getAttribute('data-sb-badge');
        if (k) this._sbBadgeNodes.set(k, n);
      });
    }
    this._syncSidebarBadges(items, badgeCounts);
    this._renderAgenda();
    this._syncSidebarActive();
  }

  _syncSidebarBadges(items, counts) {
    if (!this._sbBadgeNodes) this._sbBadgeNodes = new Map();
    (items || []).forEach(it => {
      if (!it || !it.id) return;
      const el = this._sbBadgeNodes.get(it.id);
      if (!el) return;
      const b = this._computeSidebarBadge(it, counts || {});
      const cls = 'sb-badge' + (b.cls ? ' ' + b.cls : '');
      if (el.hidden !== !b.show) el.hidden = !b.show;
      if (el.textContent !== b.text) el.textContent = b.text;
      if (el.className !== cls) el.className = cls;
    });
  }

  _normPath(p) {
    return String(p || '').replace(/[?#].*$/, '').replace(/\/+$/, '') || '/';
  }

  _sidebarNavEntries() {
    const items = (this._shared && this._shared.sidebar && Array.isArray(this._shared.sidebar.items))
      ? this._shared.sidebar.items : [];
    const curPrefix = this._currentDashPrefix();
    return items
      .filter(it => it && it.enabled !== false && (!it.adminOnly || this._isAdmin()))
      .map(it => ({ id: it.id, path: it.customPath || (curPrefix + '/' + it.id) }));
  }

  _navDirectionFor(path) {
    const entries = this._sidebarNavEntries();
    const paths = entries.map(e => this._normPath(e.path));
    const cur = this._normPath(window.location.pathname || '');
    const nxt = this._normPath(path || '');
    const ci = paths.indexOf(cur);
    const ni = paths.indexOf(nxt);
    if (ci >= 0 && ni >= 0 && ci !== ni) return ni > ci ? 1 : -1;
    return 1;
  }

  _siblingNavPath(step) {
    const entries = this._sidebarNavEntries();
    const paths = entries.map(e => this._normPath(e.path));
    const cur = this._normPath(window.location.pathname || '');
    const ci = paths.indexOf(cur);
    if (ci < 0) return '';
    const ni = ci + step;
    if (ni < 0 || ni >= entries.length) return '';
    return entries[ni].path;
  }

  _savePendingNavTransition(effect, dir, opts) {
    const ts = (opts && typeof opts.ts === 'number' && isFinite(opts.ts)) ? opts.ts : Date.now();
    try {
      sessionStorage.setItem(NAV_TRANSITION_KEY, JSON.stringify({
        effect: effect,
        dir: dir === -1 ? -1 : 1,
        ts: ts,
        path: opts && opts.path ? this._normPath(opts.path) : '',
        key: opts && opts.key ? String(opts.key) : '',
        full: !!(opts && opts.full),
        shift: (opts && typeof opts.shift === 'number' && isFinite(opts.shift)) ? opts.shift : 0,
        duration: (opts && typeof opts.duration === 'number' && isFinite(opts.duration)) ? Math.round(opts.duration) : 0,
        force: !!(opts && opts.force)
      }));
    } catch (e) {}
    return ts;
  }

  _consumeNavTransition(expectedKey, expectedPath) {
    try {
      const raw = sessionStorage.getItem(NAV_TRANSITION_KEY);
      if (!raw) return null;
      const o = JSON.parse(raw);
      if (!o || typeof o !== 'object') { sessionStorage.removeItem(NAV_TRANSITION_KEY); return null; }
      const storedPath = o.path ? this._normPath(o.path) : '';
      const expPath = expectedPath ? this._normPath(expectedPath) : '';
      if (storedPath && expPath && storedPath !== expPath) return null;
      const storedKey = o.key ? String(o.key) : '';
      const expKey = expectedKey ? String(expectedKey) : '';
      if (!storedPath && storedKey && expKey && storedKey !== expKey) return null;
      sessionStorage.removeItem(NAV_TRANSITION_KEY);
      const ts = Number(o.ts);
      const age = Date.now() - ts;
      if (!isFinite(age) || age > NAV_TRANSITION_MAX_AGE || age < -500) return null;
      if (NAV_EFFECTS.indexOf(o.effect) < 0 || o.effect === 'none') return null;
      return {
        effect: o.effect,
        dir: o.dir === -1 ? -1 : 1,
        ts: ts,
        full: o.full === true,
        shift: (typeof o.shift === 'number' && isFinite(o.shift)) ? o.shift : 0,
        duration: (typeof o.duration === 'number' && isFinite(o.duration)) ? Math.round(o.duration) : 0,
        force: o.force === true
      };
    } catch (e) { return null; }
  }

  _clearNavAnim(page) {
    if (!page) return;
    try {
      page.classList.remove('ad-nav-exit', 'ad-nav-enter', 'ad-nav-anim', 'ad-nav-fwd', 'ad-nav-back', 'ad-nav-force', 'ad-nav-fade-delay', 'ad-nav-keepblur', 'ad-fx-fade', 'ad-fx-slide', 'ad-fx-slide-fade', 'ad-fx-zoom', 'ad-fx-fade-zoom', 'ad-fx-slide-zoom', 'ad-fx-rotate-fade', 'ad-fx-push-back');
      page.style.removeProperty('--ad-nav-exit-x');
      page.style.removeProperty('--ad-nav-enter-x');
      page.style.removeProperty('--ad-nav-exit-shift');
      page.style.removeProperty('--ad-nav-enter-shift');
      page.style.removeProperty('--ad-nav-exit-dur');
      page.style.removeProperty('--ad-nav-enter-dur');
      page.style.removeProperty('animation-duration');
      page.style.removeProperty('animation-delay');
    } catch (e) {}
  }

  _applyNavAnim(page, phase, effect, dir, ms, delayMs, shiftX, forceOverride) {
    if (!page) return;
    const d = dir === -1 ? -1 : 1;
    this._clearNavAnim(page);
    void page.offsetWidth;
    page.style.animationDuration = Math.max(1, Math.round(ms)) + 'ms';
    if (delayMs) page.style.animationDelay = Math.round(delayMs) + 'ms';
    const shift = Math.round(Number(shiftX) || 0);
    if (shift) page.style.setProperty(phase === 'exit' ? '--ad-nav-exit-shift' : '--ad-nav-enter-shift', shift + 'px');
    const force = forceOverride !== undefined ? !!forceOverride : !!(this._getEffectsCfg().overrideReducedMotion);
    page.classList.add('ad-nav-anim', 'ad-fx-' + effect, d === -1 ? 'ad-nav-back' : 'ad-nav-fwd', phase === 'exit' ? 'ad-nav-exit' : 'ad-nav-enter');
    if (effect !== 'slide') page.classList.add('ad-nav-keepblur');
    if (phase === 'enter' && effect === 'fade' && Number(delayMs) > 0) page.classList.add('ad-nav-fade-delay');
    if (force) page.classList.add('ad-nav-force');
    if (phase === 'enter') {
      if (this._navAnimTimer) { clearTimeout(this._navAnimTimer); this._navAnimTimer = null; }
      const waitMs = Math.max(1, Math.round(ms)) + Math.max(0, Math.round(Number(delayMs) || 0)) + 80;
      this._navAnimTimer = setTimeout(() => {
        this._navAnimTimer = null;
        this._clearNavAnim(page);
        this._scheduleLiveUpdate();
      }, waitMs);
    }
  }

  _findVisibleNavInstance(targetKey) {
    try {
      for (const inst of AD_INSTANCES) {
        if (!inst || inst === this || !inst._built || inst._isNavPreview || inst._navReadyWait) continue;
        if (targetKey && inst._cardKey() !== targetKey) continue;
        if (!inst.isConnected) continue;
        const st = inst._state;
        const hasContent = !!(st && Array.isArray(st.instances) && st.instances.length);
        if (!hasContent && inst._syncEnabled() && !inst._docHydrated.page) continue;
        const r = inst.getBoundingClientRect();
        if (r.width > 0 && r.height > 0) return inst;
      }
    } catch (e) {}
    return null;
  }

  _startSequencePreviewTransition(previewEl, path, effect, dir, total, dragX, progress) {
    if (!previewEl) {
      this._clearSwipeDrag();
      this._navigate(path, { dir: dir, dragX: dragX });
      return;
    }
    try {
      const page = this._q('page');
      const pvPage = previewEl._q('page');
      if (!page || !pvPage) {
        this._clearSwipeDrag();
        this._navigate(path, { dir: dir, dragX: dragX });
        return;
      }
      try { this.style.removeProperty('background'); } catch (e) {}
      this._swipePreviewEl = null;
      this._swipePreviewPath = '';
      this._swipePreviewDir = 1;
      this._swipePreviewW = 0;
      this._swipePreviewInTransition = true;
      if (typeof adNavOverlayCleanup === 'function') { try { adNavOverlayCleanup(); } catch (e) {} adNavOverlayCleanup = null; }
      if (adNavOverlay && adNavOverlay.parentNode) adNavOverlay.parentNode.removeChild(adNavOverlay);
      if (adNavOverlayTimer) { clearTimeout(adNavOverlayTimer); adNavOverlayTimer = null; }
      const targetKey = this._navTargetKeyForPath(path);
      const rawP = Math.max(0, Math.min(1, Number(progress) || 0));
      const ease = 'cubic-bezier(0.22, 1, 0.36, 1)';
      const half = Math.max(1, Math.round(total * 0.5));
      const oldPhase = rawP < 0.5;
      const tOld = oldPhase ? Math.max(1, Math.round((0.5 - rawP) * 2 * half)) : 0;
      const tNew = oldPhase ? half : Math.max(1, Math.round((1 - rawP) * 2 * half));
      const finOld = this._swipeEffectFinal(effect, dir);
      const startNew = this._swipeEffectBasePose(effect, 0, dir);
      const curOld = oldPhase ? this._swipeEffectBasePose(effect, rawP * 2, dir) : { oldTf: finOld.tf, oldOp: 0 };
      const curNew = rawP > 0.5 ? this._swipeEffectBasePose(effect, (rawP - 0.5) * 2, dir) : startNew;
      try {
        page.style.transition = 'none';
        page.style.transform = curOld.oldTf;
        page.style.opacity = String(curOld.oldOp);
      } catch (e) {}
      try {
        previewEl.style.transition = 'none';
        previewEl.style.transform = 'translateX(0px)';
        previewEl.style.willChange = '';
        pvPage.style.transition = 'none';
        pvPage.style.transform = curNew.newTf;
        pvPage.style.opacity = String(rawP > 0.5 ? curNew.newOp : 0);
        pvPage.classList.remove('ad-swipe-drag');
        if (!oldPhase) page.classList.add('ad-nav-noblur');
      } catch (e) {}
      void page.offsetWidth;
      void pvPage.offsetWidth;
      try { sessionStorage.removeItem(NAV_TRANSITION_KEY); } catch (e) {}
      this._transitionBusy = true;
      const finish = () => {
        if (adNavOverlayTimer) { clearTimeout(adNavOverlayTimer); adNavOverlayTimer = null; }
        if (adNavOverlayCleanup === finish) adNavOverlayCleanup = null;
        try { if (previewEl.parentNode) previewEl.parentNode.removeChild(previewEl); } catch (e) {}
        try {
          page.style.transition = '';
          page.style.transform = '';
          page.style.removeProperty('opacity');
          page.classList.remove('ad-swipe-drag', 'ad-nav-noblur');
        } catch (e) {}
        this._swipePreviewInTransition = false;
        this._transitionBusy = false;
      };
      adNavOverlayCleanup = finish;
      const startEnter = () => {
        if (adNavOverlayCleanup !== finish) return;
        try {
          page.classList.add('ad-nav-noblur');
          pvPage.style.transition = 'transform ' + tNew + 'ms ' + ease + ', opacity ' + tNew + 'ms ' + ease;
          pvPage.style.transform = 'none';
          pvPage.style.opacity = '1';
        } catch (e) {}
        adNavOverlayTimer = setTimeout(() => {
          if (adNavOverlayCleanup !== finish) return;
          try { this._performNavigate(path); } catch (e) {}
          const doneAt = Date.now() + 2000;
          const waitTarget = () => {
            if (adNavOverlayCleanup !== finish) return;
            const inst = this._findVisibleNavInstance(targetKey);
            const sameKey = !!(targetKey && this.isConnected && this._cardKey() === targetKey);
            if (inst || sameKey || Date.now() > doneAt) { finish(); return; }
            setTimeout(waitTarget, 50);
          };
          waitTarget();
        }, tNew + 20);
      };
      if (tOld > 0) {
        try {
          page.style.transition = 'transform ' + tOld + 'ms ' + ease + ', opacity ' + tOld + 'ms ' + ease;
          page.style.transform = finOld.tf;
          page.style.opacity = String(finOld.op);
        } catch (e) {}
        setTimeout(startEnter, tOld + 10);
      } else {
        startEnter();
      }
    } catch (e) {
      this._swipePreviewInTransition = false;
      this._transitionBusy = false;
      this._clearSwipeDrag();
      try { if (previewEl && previewEl.parentNode) previewEl.parentNode.removeChild(previewEl); } catch (err) {}
      this._navigate(path, { dir: dir, dragX: dragX });
    }
  }

  _startEffectPreviewTransition(previewEl, path, effect, dir, total, dragX, progress) {
    if (!previewEl) {
      this._clearSwipeDrag();
      this._navigate(path, { dir: dir, dragX: dragX });
      return;
    }
    try {
      const page = this._q('page');
      const targetKey = this._navTargetKeyForPath(path);
      const pvPage = previewEl._q('page');
      if (!page || !pvPage) {
        this._clearSwipeDrag();
        this._navigate(path, { dir: dir, dragX: dragX });
        return;
      }
      try { this.style.removeProperty('background'); } catch (e) {}
      this._swipePreviewEl = null;
      this._swipePreviewPath = '';
      this._swipePreviewDir = 1;
      this._swipePreviewW = 0;
      this._swipePreviewInTransition = true;
      if (typeof adNavOverlayCleanup === 'function') { try { adNavOverlayCleanup(); } catch (e) {} adNavOverlayCleanup = null; }
      if (adNavOverlay && adNavOverlay.parentNode) adNavOverlay.parentNode.removeChild(adNavOverlay);
      if (adNavOverlayTimer) { clearTimeout(adNavOverlayTimer); adNavOverlayTimer = null; }
      const host = document.createElement('div');
      host.setAttribute('aria-hidden', 'true');
      host.style.cssText = this.style.cssText || '';
      host.style.position = 'fixed';
      host.style.inset = '0';
      host.style.width = '100vw';
      host.style.height = '100vh';
      host.style.zIndex = '2147483647';
      host.style.pointerEvents = 'none';
      host.style.overflow = 'hidden';
      host.style.display = 'block';
      host.style.visibility = 'visible';
      host.style.opacity = '1';
      host.style.background = 'transparent';
      const sh = host.attachShadow({ mode: 'open' });
      const styles = this.shadowRoot ? this.shadowRoot.querySelectorAll('style') : [];
      styles.forEach(st => { try { sh.appendChild(st.cloneNode(true)); } catch (e) {} });
      const clonePage = page.cloneNode(true);
      try {
        clonePage.querySelectorAll('ha-camera-stream, video, iframe, .w-cam-stream').forEach(n => { try { n.remove(); } catch (e) {} });
        clonePage.querySelectorAll('.w-cam-wrap.is-live').forEach(n => { try { n.classList.remove('is-live'); } catch (e) {} });
        clonePage.classList.add('ad-nav-noblur');
      } catch (e) {}
      try {
        page.style.transition = '';
        page.style.transform = '';
        page.style.removeProperty('opacity');
        page.classList.remove('ad-swipe-drag');
      } catch (e) {}
      sh.appendChild(clonePage);
      try { (document.documentElement || document.body).appendChild(host); } catch (e) { document.body.appendChild(host); }
      adNavOverlay = host;
      const rawP = Math.max(0, Math.min(1, Number(progress) || 0));
      const dragP = Math.min(0.92, rawP);
      const rem = Math.max(110, Math.round(total * (1 - dragP)));
      const ease = 'cubic-bezier(0.22, 1, 0.36, 1)';
      const finalOld = this._swipeEffectFinal(effect, dir);
      const oldPose = this._swipeEffectPose(effect, rawP, dir);
      try {
        clonePage.style.transition = 'none';
        clonePage.style.transform = oldPose.oldTf;
        clonePage.style.opacity = String(oldPose.oldOp);
      } catch (e) {}
      try { previewEl.style.transition = 'none'; previewEl.style.transform = 'translateX(0px)'; } catch (e) {}
      void clonePage.offsetWidth;
      void pvPage.offsetWidth;
      try {
        clonePage.style.transition = 'transform ' + rem + 'ms ' + ease + ', opacity ' + rem + 'ms ' + ease;
        clonePage.style.transform = finalOld.tf;
        clonePage.style.opacity = String(finalOld.op);
      } catch (e) {}
      try {
        pvPage.style.transition = 'transform ' + rem + 'ms ' + ease + ', opacity ' + rem + 'ms ' + ease;
        pvPage.style.transform = 'none';
        pvPage.style.opacity = '1';
      } catch (e) {}
      try { sessionStorage.removeItem(NAV_TRANSITION_KEY); } catch (e) {}
      this._transitionBusy = true;
      const finish = () => {
        if (adNavOverlayTimer) { clearTimeout(adNavOverlayTimer); adNavOverlayTimer = null; }
        if (adNavOverlayCleanup === finish) adNavOverlayCleanup = null;
        if (host && host.parentNode) host.parentNode.removeChild(host);
        if (adNavOverlay === host) adNavOverlay = null;
        try { if (previewEl.parentNode) previewEl.parentNode.removeChild(previewEl); } catch (e) {}
        this._swipePreviewInTransition = false;
        this._transitionBusy = false;
      };
      adNavOverlayCleanup = finish;
      adNavOverlayTimer = setTimeout(finish, rem + 1400);
      this._performNavigate(path);
      const doneAt = Date.now() + rem;
      const checkDone = () => {
        if (adNavOverlayCleanup !== finish) return;
        const now = Date.now();
        if (now < doneAt) { setTimeout(checkDone, Math.max(10, doneAt - now)); return; }
        const inst = this._findVisibleNavInstance(targetKey);
        const sameKey = !!(targetKey && this.isConnected && this._cardKey() === targetKey);
        if (inst || sameKey) { finish(); return; }
        setTimeout(checkDone, 50);
      };
      setTimeout(checkDone, rem);
    } catch (e) {
      this._swipePreviewInTransition = false;
      this._transitionBusy = false;
      this._clearSwipeDrag();
      try { if (previewEl && previewEl.parentNode) previewEl.parentNode.removeChild(previewEl); } catch (err) {}
      this._performNavigate(path);
    }
  }

  _startPreviewTransition(previewEl, path, effect, dir, total, dragX) {
    if (!previewEl) {
      this._clearSwipeDrag();
      this._navigate(path, { dir: dir, dragX: dragX });
      return;
    }
    try {
      this._clearSwipeDrag();
      const page = this._q('page');
      const targetKey = this._navTargetKeyForPath(path);
      this._swipePreviewEl = null;
      this._swipePreviewPath = '';
      this._swipePreviewDir = 1;
      this._swipePreviewW = 0;
      this._swipePreviewInTransition = true;
      if (typeof adNavOverlayCleanup === 'function') { try { adNavOverlayCleanup(); } catch (e) {} adNavOverlayCleanup = null; }
      if (adNavOverlay && adNavOverlay.parentNode) adNavOverlay.parentNode.removeChild(adNavOverlay);
      if (adNavOverlayTimer) { clearTimeout(adNavOverlayTimer); adNavOverlayTimer = null; }
      let host = null;
      let clonePage = null;
      if (page) {
        host = document.createElement('div');
        host.setAttribute('aria-hidden', 'true');
        host.style.cssText = this.style.cssText || '';
        host.style.position = 'fixed';
        host.style.inset = '0';
        host.style.width = '100vw';
        host.style.height = '100vh';
        host.style.zIndex = '2147483647';
        host.style.pointerEvents = 'none';
        host.style.overflow = 'hidden';
        host.style.display = 'block';
        host.style.visibility = 'visible';
        host.style.opacity = '1';
        host.style.background = 'transparent';
        const sh = host.attachShadow({ mode: 'open' });
        const styles = this.shadowRoot ? this.shadowRoot.querySelectorAll('style') : [];
        styles.forEach(st => { try { sh.appendChild(st.cloneNode(true)); } catch (e) {} });
        clonePage = page.cloneNode(true);
        try {
          clonePage.querySelectorAll('ha-camera-stream, video, iframe, .w-cam-stream').forEach(n => { try { n.remove(); } catch (e) {} });
          clonePage.querySelectorAll('.w-cam-wrap.is-live').forEach(n => { try { n.classList.remove('is-live'); } catch (e) {} });
          clonePage.style.removeProperty('transform');
          clonePage.style.removeProperty('transition');
          clonePage.style.removeProperty('animation-duration');
          clonePage.style.removeProperty('animation-delay');
          clonePage.classList.add('ad-nav-noblur');
        } catch (e) {}
        sh.appendChild(clonePage);
        try { (document.documentElement || document.body).appendChild(host); } catch (e) { document.body.appendChild(host); }
        adNavOverlay = host;
      }
      const force = !!(this._getEffectsCfg().overrideReducedMotion);
      if (clonePage) this._applyNavAnim(clonePage, 'exit', effect, dir, total, 0, dragX, force);
      try {
        previewEl.style.transition = 'none';
        previewEl.style.transform = 'translateX(0px)';
        const pvPage = previewEl._q('page');
        if (pvPage) previewEl._applyNavAnim(pvPage, 'enter', effect, dir, total, 0, dragX, force);
      } catch (e) {}
      try { sessionStorage.removeItem(NAV_TRANSITION_KEY); } catch (e) {}
      this._transitionBusy = true;
      const finish = () => {
        if (adNavOverlayTimer) { clearTimeout(adNavOverlayTimer); adNavOverlayTimer = null; }
        if (adNavOverlayCleanup === finish) adNavOverlayCleanup = null;
        if (host && host.parentNode) host.parentNode.removeChild(host);
        if (adNavOverlay === host) adNavOverlay = null;
        try { if (previewEl.parentNode) previewEl.parentNode.removeChild(previewEl); } catch (e) {}
        this._swipePreviewInTransition = false;
        this._transitionBusy = false;
      };
      adNavOverlayCleanup = finish;
      const totalMs = Math.max(1, Math.round(total));
      adNavOverlayTimer = setTimeout(finish, totalMs + 1400);
      this._performNavigate(path);
      const doneAt = Date.now() + totalMs;
      const checkDone = () => {
        if (adNavOverlayCleanup !== finish) return;
        const now = Date.now();
        if (now < doneAt) { setTimeout(checkDone, Math.max(10, doneAt - now)); return; }
        const inst = this._findVisibleNavInstance(targetKey);
        const sameKey = !!(targetKey && this.isConnected && this._cardKey() === targetKey);
        if (inst || sameKey) { finish(); return; }
        setTimeout(checkDone, 50);
      };
      setTimeout(checkDone, totalMs);
    } catch (e) {
      this._swipePreviewInTransition = false;
      this._transitionBusy = false;
      this._clearSwipeDrag();
      try { if (previewEl && previewEl.parentNode) previewEl.parentNode.removeChild(previewEl); } catch (err) {}
      this._performNavigate(path);
    }
  }

  _startCloneTransition(page, effect, dir, total, dragX, path) {
    if (!page) { this._performNavigate(path); return; }
    try {
      this._clearSwipeDrag();
      this._destroySwipePreview();
      if (typeof adNavOverlayCleanup === 'function') {
        try { adNavOverlayCleanup(); } catch (e) {}
        adNavOverlayCleanup = null;
      }
      if (adNavOverlay && adNavOverlay.parentNode) adNavOverlay.parentNode.removeChild(adNavOverlay);
      if (adNavOverlayTimer) { clearTimeout(adNavOverlayTimer); adNavOverlayTimer = null; }
      const oldKey = this._cardKey();
      let targetKey = '';
      try {
        const np = this._normPath(path);
        const found = this._sidebarNavEntries().find(e => this._normPath(e.path) === np);
        if (found && found.id) targetKey = String(found.id);
        if (!targetKey) {
          const segs = String(path || '').split(/[?#]/)[0].split('/').filter(Boolean);
          targetKey = segs.length ? segs[segs.length - 1] : '';
        }
      } catch (e) {}
      const forceReduced = !!(this._getEffectsCfg().overrideReducedMotion);
      const navTs = Date.now();
      const pendingData = { effect: effect, dir: dir === -1 ? -1 : 1, ts: navTs, full: true, shift: dragX, duration: total, force: forceReduced };
      const findTargetInstance = () => {
        try {
          for (const inst of AD_INSTANCES) {
            if (!inst || inst === this || !inst._built || inst._isNavPreview || inst._navReadyWait) continue;
            if (targetKey && inst._cardKey() !== targetKey) continue;
            if (!inst.isConnected) continue;
            const st = inst._state;
            const hasContent = !!(st && Array.isArray(st.instances) && st.instances.length);
            if (!hasContent && inst._syncEnabled() && !inst._docHydrated.page) continue;
            const r = inst.getBoundingClientRect();
            if (r.width > 0 && r.height > 0) return inst;
          }
          if (!targetKey) {
            for (const inst of AD_INSTANCES) {
              if (!inst || inst === this || !inst._built || inst._isNavPreview || inst._navReadyWait) continue;
              if (inst._cardKey() === oldKey) continue;
              if (!inst.isConnected) continue;
              const r = inst.getBoundingClientRect();
              if (r.width > 0 && r.height > 0) return inst;
            }
          }
        } catch (e) {}
        return null;
      };
      const host = document.createElement('div');
      host.setAttribute('aria-hidden', 'true');
      host.style.cssText = this.style.cssText || '';
      host.style.position = 'fixed';
      host.style.inset = '0';
      host.style.width = '100vw';
      host.style.height = '100vh';
      host.style.zIndex = '2147483647';
      host.style.pointerEvents = 'none';
      host.style.overflow = 'hidden';
      host.style.display = 'block';
      host.style.visibility = 'visible';
      host.style.opacity = '1';
      host.style.background = 'transparent';
      const sh = host.attachShadow({ mode: 'open' });
      const styles = this.shadowRoot ? this.shadowRoot.querySelectorAll('style') : [];
      styles.forEach(st => { try { sh.appendChild(st.cloneNode(true)); } catch (e) {} });
      const clonePage = page.cloneNode(true);
      try {
        clonePage.querySelectorAll('ha-camera-stream, video, iframe, .w-cam-stream').forEach(n => { try { n.remove(); } catch (e) {} });
        clonePage.querySelectorAll('.w-cam-wrap.is-live').forEach(n => { try { n.classList.remove('is-live'); } catch (e) {} });
        clonePage.style.removeProperty('transform');
        clonePage.style.removeProperty('transition');
        clonePage.style.removeProperty('animation-duration');
        clonePage.style.removeProperty('animation-delay');
        if (effect === 'slide') clonePage.classList.add('ad-nav-noblur');
        if (dragX) clonePage.style.transform = 'translate(' + Math.round(dragX) + 'px, 0px)';
      } catch (e) {}
      sh.appendChild(clonePage);
      try { (document.documentElement || document.body).appendChild(host); } catch (e) { document.body.appendChild(host); }
      adNavOverlay = host;
      let started = false;
      let waitTimer = null;
      let pollTimer = null;
      const cleanup = () => {
        try { window.removeEventListener('nexus-dashboard-ready', onReady); } catch (e) {}
        if (waitTimer) { clearTimeout(waitTimer); waitTimer = null; }
        if (pollTimer) { clearInterval(pollTimer); pollTimer = null; }
        if (adNavOverlayTimer) { clearTimeout(adNavOverlayTimer); adNavOverlayTimer = null; }
        try { if (host.parentNode) host.parentNode.removeChild(host); } catch (e) {}
        if (adNavOverlay === host) adNavOverlay = null;
        if (adNavOverlayCleanup === cleanup) adNavOverlayCleanup = null;
        this._transitionBusy = false;
      };
      const startOverlay = (manualInst) => {
        if (started) return;
        started = true;
        try { window.removeEventListener('nexus-dashboard-ready', onReady); } catch (e) {}
        if (waitTimer) { clearTimeout(waitTimer); waitTimer = null; }
        if (pollTimer) { clearInterval(pollTimer); pollTimer = null; }
        try {
          clonePage.style.removeProperty('transform');
          clonePage.style.removeProperty('transition');
        } catch (e) {}
        const sequential = effect !== 'slide';
        const exitMs = sequential ? Math.max(1, Math.round(total * 0.4)) : total;
        this._applyNavAnim(clonePage, 'exit', effect, dir, exitMs, 0, dragX, forceReduced);
        if (manualInst) {
          try { sessionStorage.removeItem(NAV_TRANSITION_KEY); } catch (e) {}
          try { manualInst._pendingNav = null; } catch (e) {}
          try { manualInst._playEnterTransition(pendingData); } catch (e) {}
        }
        adNavOverlayTimer = setTimeout(cleanup, sequential ? (exitMs + 30) : (Math.max(1, Math.round(total)) + 80));
      };
      const onReady = ev => {
        const d = ev && ev.detail ? ev.detail : {};
        if (d.id === this._id) return;
        if (targetKey) { if (d.key !== targetKey) return; }
        else if (d.key && d.key === oldKey) return;
        startOverlay();
      };
      adNavOverlayCleanup = cleanup;
      window.addEventListener('nexus-dashboard-ready', onReady);
      const hardDeadline = Date.now() + 4200;
      const waitCheck = () => {
        if (started) return;
        try {
          for (const inst of AD_INSTANCES) {
            if (!inst || inst === this || !inst._built || inst._isNavPreview) continue;
            if (targetKey && inst._cardKey() !== targetKey) continue;
            if (!inst.isConnected) continue;
            const st = inst._state;
            const hasContent = !!(st && Array.isArray(st.instances) && st.instances.length);
            const hydrating = !hasContent && inst._syncEnabled() && !inst._docHydrated.page;
            if (Date.now() < hardDeadline && (inst._navReadyWait || hydrating)) {
              waitTimer = setTimeout(waitCheck, 180);
              return;
            }
          }
        } catch (e) {}
        startOverlay();
      };
      waitTimer = setTimeout(waitCheck, 2600);
      this._savePendingNavTransition(effect, dir, { full: true, shift: dragX, duration: total, force: forceReduced, path: path, key: targetKey, ts: navTs });
      this._transitionBusy = true;
      this._performNavigate(path);
      pollTimer = setInterval(() => {
        if (started) { clearInterval(pollTimer); pollTimer = null; return; }
        const inst = findTargetInstance();
        if (inst) startOverlay(inst);
      }, 16);
    } catch (e) {
      this._transitionBusy = false;
      this._performNavigate(path);
    }
  }

  _bindScrollPerf() {
    if (this._scrollPerfBound || !this.shadowRoot) return;
    this._scrollPerfBound = true;
    this.shadowRoot.addEventListener('scroll', () => {
      const pg = this._q('page');
      if (!pg) return;
      pg.classList.add('ad-scrolling');
      if (this._scrollPerfT) clearTimeout(this._scrollPerfT);
      this._scrollPerfT = setTimeout(() => {
        this._scrollPerfT = null;
        const p = this._q('page');
        if (p) p.classList.remove('ad-scrolling');
      }, 180);
    }, { capture: true, passive: true });
  }

  _playEnterTransition(pending) {
    if (!pending) return;
    const token = Number(pending.ts) || 0;
    if (token && this._lastEnterToken === token) return;
    const page = this._q('page');
    if (!page) return;
    const fxNow = this._getEffectsCfg();
    if (!fxNow.transitionEnabled || !this._motionAllowsTransitions(fxNow)) return;
    const pendingEffect = (NAV_EFFECTS.indexOf(pending.effect) >= 0 && pending.effect !== 'none') ? pending.effect : '';
    if (pending.full) {
      if (!pendingEffect) return;
      if (token) this._lastEnterToken = token;
      const total = Math.round(clamp(Number(pending.duration) || 300, 150, 3000));
      if (pendingEffect === 'slide') {
        this._applyNavAnim(page, 'enter', pendingEffect, pending.dir, total, 0, pending.shift || 0, pending.force === true);
        return;
      }
      const exitMs = Math.max(1, Math.round(total * 0.4));
      const enterMs = Math.max(1, total - exitMs);
      this._navSoftUntil = Date.now() + total + 120;
      this._applyNavAnim(page, 'enter', pendingEffect, pending.dir, enterMs, exitMs, pending.shift || 0, pending.force === true);
      return;
    }
    const fx = this._getEffectsCfg();
    if (!fx.transitionEnabled || fx.effectIn === 'none' || !this._motionAllowsTransitions(fx)) return;
    const effect = pendingEffect || fx.effectIn;
    if (!effect || effect === 'none') return;
    if (token) this._lastEnterToken = token;
    const total = Math.round(clamp(Number(fx.duration) || 300, 150, 3000));
    const exitMs = Math.max(1, Math.round(total * 0.4));
    const enterMs = Math.max(1, total - exitMs);
    this._applyNavAnim(page, 'enter', effect, pending.dir, enterMs);
  }

  _scheduleReadyNotify() {
    if (this._isNavPreview) return;
    if (!this.isConnected) { this._readyPending = true; return; }
    this._readyPending = false;
    const st = this._state;
    const emptyState = !(st && Array.isArray(st.instances) && st.instances.length);
    const needHydrate = !!(this._pendingNav && this._syncEnabled() && this._hass && typeof this._hass.callWS === 'function' && (!this._pageHadLocal || (emptyState && !this._docHydrated.page)));
    if (!needHydrate) {
      this._notifyReady();
      return;
    }
    if (this._navReadyWait) return;
    this._navReadyWait = true;
    let done = false;
    const finish = () => {
      if (done) return;
      done = true;
      if (this._navReadyTimer) { clearTimeout(this._navReadyTimer); this._navReadyTimer = null; }
      this._navReadyWait = false;
      this._notifyReady();
    };
    this._navReadyTimer = setTimeout(finish, 1500);
    try { Promise.resolve(this._pullDoc('page')).then(finish, finish); } catch (e) { finish(); }
  }

  _preloadNextNavPreview() {
    if (this._isNavPreview) return;
    if (!this._shared || !this._hass) return;
    if (this._layoutEditing || this._sidebarEditing || this._wireframeEditing || this._modalKind) return;
    const nextPath = this._siblingNavPath(1);
    if (!nextPath) return;
    if (this._swipePreviewEl && this._swipePreviewEl.isConnected && this._swipePreviewPath === nextPath && this._swipePreviewEl._built) return;
    const key = this._navTargetKeyForPath(nextPath);
    if (key && !this._readPageEnvelopeForKey(key) && this._prefetchPagesPromise) {
      this._prefetchPagesPromise.then(() => {
        setTimeout(() => {
          if (this._isNavPreview || !this.isConnected) return;
          try { this._ensureSwipePreview(nextPath, 1); } catch (e) {}
        }, 10);
      });
      return;
    }
    try { this._ensureSwipePreview(nextPath, 1); } catch (e) {}
  }

  _notifyReady() {
    if (this._isNavPreview) return;
    const pending = this._pendingNav || null;
    this._pendingNav = null;
    try {
      if (typeof window !== 'undefined') {
        window.dispatchEvent(new CustomEvent('nexus-dashboard-ready', {
          detail: { id: this._id, key: this._cardKey() }
        }));
      }
    } catch (e) {}
    if (pending) this._playEnterTransition(pending);
    this._scheduleLiveUpdate();
    if (this._swipePreloadTimer) { clearTimeout(this._swipePreloadTimer); this._swipePreloadTimer = null; }
    this._swipePreloadTimer = setTimeout(() => {
      this._swipePreloadTimer = null;
      try { this._preloadNextNavPreview(); } catch (e) {}
    }, 40);
  }

  _viewTransitionNavigate(path, effect, dir, total, dragX) {
    if (typeof document === 'undefined' || typeof document.startViewTransition !== 'function') return false;
    try {
      const root = document.documentElement;
      const oldKey = this._cardKey();
      const fxClasses = ['ad-vt', 'ad-vt-fwd', 'ad-vt-back', 'ad-vt-fx-fade', 'ad-vt-fx-slide', 'ad-vt-fx-slide-fade', 'ad-vt-fx-zoom', 'ad-vt-fx-fade-zoom', 'ad-vt-fx-slide-zoom', 'ad-vt-fx-rotate-fade', 'ad-vt-fx-push-back'];
      root.classList.remove.apply(root.classList, fxClasses);
      root.classList.add('ad-vt', 'ad-vt-fx-' + effect, dir === -1 ? 'ad-vt-back' : 'ad-vt-fwd');
      root.style.setProperty('--ad-vt-dur', Math.max(1, Math.round(total)) + 'ms');
      root.style.setProperty('--ad-vt-shift', Math.round(Number(dragX) || 0) + 'px');
      this._transitionBusy = true;
      let resolveDone = null;
      let readyResolved = false;
      let readyTimer = null;
      const cleanup = () => {
        this._transitionBusy = false;
        try {
          root.classList.remove.apply(root.classList, fxClasses);
          root.style.removeProperty('--ad-vt-dur');
          root.style.removeProperty('--ad-vt-shift');
        } catch (e) {}
        try { if (readyTimer) clearTimeout(readyTimer); } catch (e) {}
        readyTimer = null;
      };
      const onReady = ev => {
        const d = ev && ev.detail ? ev.detail : {};
        if (d.id === this._id && d.key === oldKey) return;
        if (readyResolved) return;
        readyResolved = true;
        if (readyTimer) { clearTimeout(readyTimer); readyTimer = null; }
        if (typeof resolveDone === 'function') resolveDone();
      };
      const transition = document.startViewTransition(() => new Promise(resolve => {
        resolveDone = resolve;
        this._clearSwipeDrag();
        window.addEventListener('nexus-dashboard-ready', onReady);
        readyTimer = setTimeout(() => {
          readyTimer = null;
          if (!readyResolved) { readyResolved = true; resolve(); }
        }, 450);
        this._performNavigate(path);
      }));
      if (transition && transition.finished && typeof transition.finished.then === 'function') {
        transition.finished.catch(() => {}).then(cleanup);
      } else {
        setTimeout(cleanup, total + 1400);
      }
      return true;
    } catch (e) {
      this._transitionBusy = false;
      return false;
    }
  }

  _performNavigate(path) {
    try {
      window.history.pushState(null, '', path);
      window.dispatchEvent(new CustomEvent('location-changed', { bubbles: true, composed: true, detail: { replace: false } }));
      this._camAt = 0;
      this._syncSidebarActive();
      [80, 400].forEach(delay => {
        const t = setTimeout(() => {
          this._navTimers.delete(t);
          this._syncSidebarActive();
        }, delay);
        this._navTimers.add(t);
      });
    } catch (e) {
      window.location.href = path;
    }
  }

  _navigate(path, opts) {
    if (!path) return;
    const cur = this._normPath(window.location.pathname);
    const nxt = this._normPath(path);
    if (nxt === cur) {
      this._syncSidebarActive();
      return;
    }
    if (this._transitionBusy) return;
    this._destroySwipePreview();
    const dir = (opts && (opts.dir === 1 || opts.dir === -1)) ? opts.dir : this._navDirectionFor(path);
    const fx = this._getEffectsCfg();
    const page = this._q('page');
    const enabled = fx.transitionEnabled && this._motionAllowsTransitions(fx);
    const outEffect = fx.effectOut;
    const inEffect = fx.effectIn;
    const hasOut = enabled && outEffect !== 'none';
    const hasIn = enabled && inEffect !== 'none';
    if (!hasOut && !hasIn) {
      this._clearSwipeDrag();
      try { sessionStorage.removeItem(NAV_TRANSITION_KEY); } catch (e) {}
      this._performNavigate(path);
      return;
    }
    const total = Math.round(clamp(Number(fx.duration) || 300, 150, 3000));
    const cloneEffect = inEffect !== 'none' ? inEffect : outEffect;
    const dragX = (opts && typeof opts.dragX === 'number' && isFinite(opts.dragX)) ? opts.dragX : 0;
    if (page && cloneEffect && cloneEffect !== 'none') {
      this._startCloneTransition(page, cloneEffect, dir, total, dragX, path);
      return;
    }
    const exitMs = Math.max(1, Math.round(total * 0.4));
    if (!hasOut || !page) {
      this._clearSwipeDrag();
      if (hasIn) this._savePendingNavTransition(inEffect, dir, { path: path, key: this._navTargetKeyForPath(path) });
      this._performNavigate(path);
      return;
    }
    this._clearSwipeDrag();
    this._transitionBusy = true;
    this._applyNavAnim(page, 'exit', outEffect, dir, exitMs);
    if (this._navExitTimer) { clearTimeout(this._navExitTimer); this._navExitTimer = null; }
    this._navExitTimer = setTimeout(() => {
      this._navExitTimer = null;
      this._transitionBusy = false;
      if (hasIn) this._savePendingNavTransition(inEffect, dir, { path: path, key: this._navTargetKeyForPath(path) });
      this._performNavigate(path);
    }, exitMs);
  }

  _nowMs() {
    try {
      return (typeof performance !== 'undefined' && performance.now) ? performance.now() : Date.now();
    } catch (e) { return Date.now(); }
  }

  _detachSwipe() {
    const cur = this._swipe;
    if (cur && cur.dragRaf && typeof cancelAnimationFrame === 'function') {
      try { cancelAnimationFrame(cur.dragRaf); } catch (e) {}
      cur.dragRaf = 0;
    }
    if (typeof window !== 'undefined') {
      try { window.removeEventListener('pointermove', this._swipeMove); } catch (e) {}
      try { window.removeEventListener('pointerup', this._swipeUp); } catch (e) {}
      try { window.removeEventListener('pointercancel', this._swipeCancel); } catch (e) {}
      try { window.removeEventListener('touchend', this._swipeTouchEnd); } catch (e) {}
      try { window.removeEventListener('touchcancel', this._swipeTouchCancel); } catch (e) {}
    }
    this._swipe = null;
  }

  _setSwipeBackground() {
    try {
      if (!this.style.background) {
        this.style.background = 'linear-gradient(145deg, #070b14 0%, #0b1220 48%, #0d1728 100%)';
      }
    } catch (e) {}
  }

  _setSwipeDragPerf(on) {
    const page = this._q('page');
    if (page) {
      try { page.classList.toggle('ad-swipe-drag', !!on); } catch (e) {}
    }
    const pv = this._swipePreviewEl;
    if (pv) {
      try {
        pv.style.willChange = on ? 'transform' : '';
        if (pv._q('page')) pv._q('page').classList.toggle('ad-swipe-drag', !!on);
      } catch (e) {}
    }
  }

  _applySwipeDrag(dx, dy) {
    const page = this._q('page');
    if (!page) return { x: 0, y: 0 };
    const rect = page.getBoundingClientRect();
    const pageW = rect && rect.width > 0 ? rect.width : (window.innerWidth || 900);
    const maxX = Math.max(160, pageW);
    const maxY = Math.max(100, (window.innerHeight || 700) * 0.28);
    const x = clamp(dx, -maxX, maxX);
    const y = clamp(dy, -maxY, maxY);
    if (this._swipe) {
      this._swipe.appliedX = x;
      this._swipe.appliedY = y;
    }
    this._setSwipeBackground();
    page.style.transition = 'none';
    page.style.transform = 'translate(' + Math.round(x) + 'px, ' + Math.round(y) + 'px)';
    return { x: x, y: y };
  }

  _clearSwipeDrag() {
    if (this._swipeDragTimer) { clearTimeout(this._swipeDragTimer); this._swipeDragTimer = null; }
    this._setSwipeDragPerf(false);
    try { this.style.removeProperty('background'); } catch (e) {}
    const page = this._q('page');
    if (page) {
      try {
        page.style.transition = '';
        page.style.transform = '';
        page.style.removeProperty('opacity');
      } catch (e) {}
    }
    const pv = this._swipePreviewEl;
    if (pv) {
      try {
        pv.style.transition = '';
        const pvPage = pv._q('page');
        if (pvPage) {
          pvPage.style.transition = '';
          pvPage.style.transform = '';
          pvPage.style.removeProperty('opacity');
        }
      } catch (e) {}
    }
  }

  _destroySwipePreview() {
    const el = this._swipePreviewEl;
    this._swipePreviewEl = null;
    this._swipePreviewPath = '';
    this._swipePreviewDir = 1;
    this._swipePreviewW = 0;
    if (!el) return;
    try { if (el.parentNode) el.parentNode.removeChild(el); } catch (e) {}
  }

  _navTargetKeyForPath(path) {
    let targetKey = '';
    try {
      const np = this._normPath(path);
      const found = this._sidebarNavEntries().find(e => this._normPath(e.path) === np);
      if (found && found.id) targetKey = String(found.id);
      if (!targetKey) {
        const segs = String(path || '').split(/[?#]/)[0].split('/').filter(Boolean);
        targetKey = segs.length ? segs[segs.length - 1] : '';
      }
    } catch (e) {}
    return targetKey;
  }

  _readPageEnvelopeForKey(key) {
    if (!key) return null;
    let env = null;
    try { env = this._readEnvelopeRaw(LOCAL_PREFIX + key); } catch (e) { env = null; }
    if (!env || !env.state || typeof env.state !== 'object') {
      const cached = PAGE_DOC_CACHE[key];
      if (cached && cached.state && typeof cached.state === 'object') {
        env = cached;
        try { writeLocalJson(LOCAL_PREFIX + key, env); } catch (e) {}
      }
    }
    return env && env.state && typeof env.state === 'object' ? env : null;
  }

  _ensureSwipePreview(path, dir) {
    const key = this._navTargetKeyForPath(path);
    if (!key) return null;
    const env = this._readPageEnvelopeForKey(key);
    if (!env) {
      try { this._prefetchAllPageDocs(true); } catch (e) {}
    }
    if (this._swipePreviewEl && this._swipePreviewPath === path && this._swipePreviewEl.isConnected && this._swipePreviewEl._built) {
      this._swipePreviewDir = dir;
      return this._swipePreviewEl;
    }
    this._destroySwipePreview();
    try {
      const el = document.createElement('nexus-dashboard');
      el._isNavPreview = true;
      el.setAttribute('aria-hidden', 'true');
      el.style.cssText = 'position:fixed;left:0;top:0;width:100vw;height:100vh;pointer-events:none;z-index:2147483646;opacity:1;visibility:visible;display:block;transform:translateX(' + ((window.innerWidth || 900) * dir) + 'px);';
      el.setConfig({ storage_key: key, sync_server: !env });
      (document.documentElement || document.body).appendChild(el);
      if (this._hass) el.hass = this._hass;
      if (!env && this._hass && typeof this._hass.callWS === 'function') {
        try { el._pullDoc('page'); } catch (e) {}
      }
      try {
        const sr = el.shadowRoot;
        if (sr) {
          sr.querySelectorAll('ha-camera-stream, video, iframe, .w-cam-stream').forEach(n => { try { n.remove(); } catch (e) {} });
          sr.querySelectorAll('.w-cam-wrap.is-live').forEach(n => { try { n.classList.remove('is-live'); } catch (e) {} });
          sr.querySelectorAll('.sb-item[data-key]').forEach(n => {
            try { n.classList.toggle('active', n.getAttribute('data-key') === key); } catch (e) {}
          });
        }
      } catch (e) {}
      this._swipePreviewEl = el;
      this._swipePreviewPath = path;
      this._swipePreviewDir = dir;
      const curPage = this._q('page');
      const curRect = curPage ? curPage.getBoundingClientRect() : null;
      this._swipePreviewW = curRect && curRect.width > 0 ? curRect.width : (window.innerWidth || 900);
      return el;
    } catch (e) {
      this._destroySwipePreview();
      return null;
    }
  }

  _positionSwipePreview(x) {
    const el = this._swipePreviewEl;
    if (!el) return;
    const W = this._swipePreviewW || window.innerWidth || 900;
    const dir = this._swipePreviewDir === -1 ? -1 : 1;
    const px = dir === 1 ? (W + x) : (x - W);
    try {
      el.style.transition = 'none';
      el.style.transform = 'translateX(' + Math.round(px) + 'px)';
    } catch (e) {}
  }

  _swipeEffectBasePose(effect, p, dir) {
    const oldSign = dir === 1 ? -1 : 1;
    const f = n => Number(n).toFixed(4);
    if (effect === 'fade') {
      return { oldTf: 'none', oldOp: 1 - p, newTf: 'none', newOp: p };
    }
    if (effect === 'zoom') {
      return { oldTf: 'scale(' + f(1 - 0.08 * p) + ')', oldOp: 1 - p, newTf: 'scale(' + f(1.06 - 0.06 * p) + ')', newOp: p };
    }
    if (effect === 'fade-zoom') {
      return { oldTf: 'scale(' + f(1 - 0.04 * p) + ')', oldOp: 1 - p, newTf: 'scale(' + f(1.04 - 0.04 * p) + ')', newOp: p };
    }
    if (effect === 'slide-fade') {
      return { oldTf: 'translateX(' + f(oldSign * 60 * p) + '%)', oldOp: 1 - p, newTf: 'translateX(' + f(-oldSign * 60 * (1 - p)) + '%)', newOp: p };
    }
    if (effect === 'slide-zoom') {
      return { oldTf: 'translateX(' + f(oldSign * 38 * p) + '%) scale(' + f(1 - 0.1 * p) + ')', oldOp: 1 - p, newTf: 'translateX(' + f(-oldSign * 38 * (1 - p)) + '%) scale(' + f(1.08 - 0.08 * p) + ')', newOp: p };
    }
    if (effect === 'rotate-fade') {
      return { oldTf: 'rotate(' + f(oldSign * 3 * p) + 'deg) scale(' + f(1 - 0.05 * p) + ')', oldOp: 1 - p, newTf: 'rotate(' + f(-oldSign * 3 * (1 - p)) + 'deg) scale(' + f(1.05 - 0.05 * p) + ')', newOp: p };
    }
    return { oldTf: 'translateX(' + f(oldSign * 16 * p) + '%) scale(' + f(1 - 0.1 * p) + ')', oldOp: 1 - p, newTf: 'translateX(' + f(-oldSign * 16 * (1 - p)) + '%) scale(' + f(1.04 - 0.04 * p) + ')', newOp: p };
  }

  _swipeEffectPose(effect, p, dir) {
    const q = clamp(Number(p) || 0, 0, 1);
    if (q <= 0.5) {
      const old = this._swipeEffectBasePose(effect, q * 2, dir);
      const startNew = this._swipeEffectBasePose(effect, 0, dir);
      return { oldTf: old.oldTf, oldOp: old.oldOp, newTf: startNew.newTf, newOp: 0 };
    }
    const nw = this._swipeEffectBasePose(effect, (q - 0.5) * 2, dir);
    const finOld = this._swipeEffectFinal(effect, dir);
    return { oldTf: finOld.tf, oldOp: 0, newTf: nw.newTf, newOp: nw.newOp };
  }

  _swipeEffectFinal(effect, dir) {
    const oldSign = dir === 1 ? -1 : 1;
    if (effect === 'fade') return { tf: 'none', op: 0 };
    if (effect === 'zoom') return { tf: 'scale(0.92)', op: 0 };
    if (effect === 'fade-zoom') return { tf: 'scale(0.96)', op: 0 };
    if (effect === 'slide-fade') return { tf: 'translateX(' + (oldSign * 60) + '%)', op: 0 };
    if (effect === 'slide-zoom') return { tf: 'translateX(' + (oldSign * 38) + '%) scale(0.9)', op: 0 };
    if (effect === 'rotate-fade') return { tf: 'rotate(' + (oldSign * 3) + 'deg) scale(0.95)', op: 0 };
    return { tf: 'translateX(' + (oldSign * 16) + '%) scale(0.9)', op: 0 };
  }

  _applySwipeEffectPose(dx, sw) {
    const page = this._q('page');
    const pv = this._swipePreviewEl;
    if (!page || !pv) return;
    const effect = sw && sw.effect ? sw.effect : 'slide';
    const dir = (sw && sw.previewDir === -1) ? -1 : 1;
    const W = this._swipePreviewW || window.innerWidth || 900;
    const p = clamp(Math.abs(dx) / Math.max(1, W), 0, 1);
    if (sw) sw.effectProgress = p;
    try { this.style.removeProperty('background'); } catch (e) {}
    const pose = this._swipeEffectPose(effect, p, dir);
    const pvPage = pv._q('page');
    try {
      pv.style.transition = 'none';
      pv.style.transform = 'translateX(0px)';
      pv.style.willChange = 'transform, opacity';
    } catch (e) {}
    try {
      page.style.transition = 'none';
      page.style.transform = pose.oldTf;
      page.style.opacity = String(pose.oldOp);
    } catch (e) {}
    if (pvPage) {
      try {
        pvPage.style.transition = 'none';
        pvPage.style.transform = pose.newTf;
        pvPage.style.opacity = String(pose.newOp);
      } catch (e) {}
    }
    if (effect !== 'slide') {
      try {
        page.classList.remove('ad-swipe-drag');
        if (pvPage) pvPage.classList.remove('ad-swipe-drag');
      } catch (e) {}
    }
  }

  _resetSwipeDrag(animate) {
    if (this._swipeDragTimer) { clearTimeout(this._swipeDragTimer); this._swipeDragTimer = null; }
    const page = this._q('page');
    const pv = this._swipePreviewEl;
    if (!page) { this._clearSwipeDrag(); return; }
    if (!animate) { this._clearSwipeDrag(); return; }
    const ease = '180ms cubic-bezier(0.22, 1, 0.36, 1)';
    page.style.transition = 'transform ' + ease + ', opacity ' + ease;
    page.style.transform = 'translate(0px, 0px)';
    page.style.opacity = '1';
    let pvPage = null;
    if (pv) {
      const W = this._swipePreviewW || window.innerWidth || 900;
      const dir = this._swipePreviewDir === -1 ? -1 : 1;
      try {
        pvPage = pv._q('page');
        pv.style.transition = 'transform ' + ease;
        pv.style.transform = 'translateX(' + Math.round(W * dir) + 'px)';
        if (pvPage) {
          pvPage.style.transition = 'transform ' + ease + ', opacity ' + ease;
          pvPage.style.transform = 'none';
          pvPage.style.opacity = '0';
        }
      } catch (e) {}
    }
    this._swipeDragTimer = setTimeout(() => {
      this._swipeDragTimer = null;
      try { this.style.removeProperty('background'); } catch (e) {}
      try {
        page.style.transition = '';
        page.style.transform = '';
        page.style.removeProperty('opacity');
      } catch (e) {}
      if (pv) {
        try { pv.style.transition = ''; } catch (e) {}
      }
      if (pvPage) {
        try {
          pvPage.style.transition = '';
          pvPage.style.transform = '';
          pvPage.style.removeProperty('opacity');
        } catch (e) {}
      }
      this._setSwipeDragPerf(false);
    }, 200);
  }

  _swipeScrollable(target, canvas) {
    let sx = false, sy = false;
    let el = target;
    while (el && el !== canvas) {
      if (el.nodeType === 1) {
        try {
          const cs = window.getComputedStyle(el);
          const oy = cs.overflowY || cs.overflow || '';
          const ox = cs.overflowX || cs.overflow || '';
          if (el.scrollHeight > el.clientHeight + 2 && /(auto|scroll)/.test(oy)) sy = true;
          if (el.scrollWidth > el.clientWidth + 2 && /(auto|scroll)/.test(ox)) sx = true;
        } catch (e) {}
      }
      el = el.parentElement;
    }
    return { x: sx, y: sy };
  }

  _onCanvasPointerDown(ev) {
    if (!ev || this._swipe || this._transitionBusy) return;
    this._clearSwipeDrag();
    const fx = this._getEffectsCfg();
    if (!fx.gestureEnabled) return;
    const pt = String(ev.pointerType || '');
    if (pt !== 'touch' && !(pt === 'mouse' && fx.gestureMouse)) return;
    if (pt === 'mouse' && ev.button !== 0) return;
    if (this._layoutEditing || this._sidebarEditing || this._wireframeEditing || this._modalKind || this._clonePick) return;
    const modal = this._q('modal');
    if (modal && modal.classList.contains('open')) return;
    const menu = this._q('canvasMenu');
    if (menu && !menu.hidden) return;
    const sop = this._q('sidebarOptsPopup');
    if (sop && !sop.hidden) return;
    const canvas = this._q('canvas');
    const target = ev.target && ev.target.nodeType === 1 ? ev.target : (ev.target && ev.target.parentElement) || null;
    if (!canvas || !target) return;
    if (target.closest('input, textarea, select, button, a, [contenteditable], iframe, video, ha-camera-stream, .w-cam-wrap, .w-quick, [data-quick-act], [data-widget-toggle], [data-widget-step], [data-widget-range], [data-light-brightness], [data-light-temp], .w-range, .lm-range, .lm-wrap, .widget-tools, [data-widget-resize], [data-widget-gear], [data-widget-clone], [data-widget-delete], [data-swipe-ignore]')) return;
    const scroll = this._swipeScrollable(target, canvas);
    const t0 = this._nowMs();
    this._swipe = {
      id: ev.pointerId,
      pointerType: pt,
      startX: ev.clientX,
      startY: ev.clientY,
      lastX: ev.clientX,
      lastY: ev.clientY,
      startT: t0,
      axis: '',
      scrollX: scroll.x,
      scrollY: scroll.y,
      samples: []
    };
    try { window.addEventListener('pointermove', this._swipeMove, { passive: false }); } catch (e) { window.addEventListener('pointermove', this._swipeMove); }
    window.addEventListener('pointerup', this._swipeUp);
    window.addEventListener('pointercancel', this._swipeCancel);
    if (pt === 'touch') {
      window.addEventListener('touchend', this._swipeTouchEnd, { passive: true });
      window.addEventListener('touchcancel', this._swipeTouchCancel, { passive: true });
    }
  }

  _onSwipeMove(ev) {
    const sw = this._swipe;
    if (!sw || !ev) return;
    if (sw.id !== undefined && ev.pointerId !== undefined && ev.pointerId !== sw.id) return;
    const dx = ev.clientX - sw.startX;
    const dy = ev.clientY - sw.startY;
    const adx = Math.abs(dx);
    const ady = Math.abs(dy);
    if (!sw.axis) {
      if (Math.max(adx, ady) < 8) return;
      const fx = this._getEffectsCfg();
      const horiz = adx >= ady;
      if (horiz) {
        if (!fx.gestureHorizontal || sw.scrollX) { this._detachSwipe(); return; }
        sw.axis = 'x';
      } else {
        if (!fx.gestureVertical || sw.scrollY) { this._detachSwipe(); return; }
        sw.axis = 'y';
      }
    }
    const fxNow = this._getEffectsCfg();
    if (sw.axis === 'x' && !fxNow.gestureHorizontal) { this._detachSwipe(); return; }
    if (sw.axis === 'y' && !fxNow.gestureVertical) { this._detachSwipe(); return; }
    sw.lastX = ev.clientX;
    sw.lastY = ev.clientY;
    sw.samples.push({ x: ev.clientX, y: ev.clientY, t: this._nowMs() });
    if (sw.samples.length > 8) sw.samples.shift();
    const fxMove = this._getEffectsCfg();
    const moveEffect = fxMove.effectIn !== 'none' ? fxMove.effectIn : fxMove.effectOut;
    const visualMove = !!(fxMove.transitionEnabled && this._motionAllowsTransitions(fxMove) && moveEffect && moveEffect !== 'none' && NAV_EFFECTS.indexOf(moveEffect) >= 0);
    if (!visualMove && sw.visual) {
      this._destroySwipePreview();
      this._clearSwipeDrag();
      sw.preview = null;
    }
    sw.visual = visualMove;
    if (sw.axis === 'x') {
      const step = dx < 0 ? 1 : -1;
      const targetPath = this._siblingNavPath(step);
      if (!targetPath) {
        this._detachSwipe();
        this._resetSwipeDrag(!!sw.visual);
        return;
      }
      if (!visualMove) {
        sw.preview = null;
        sw.previewDir = step;
        sw.previewPath = targetPath;
        sw.effect = '';
        sw.dragDx = dx;
        sw.dragDy = 0;
      } else {
        if (!sw.preview || sw.previewDir !== step || sw.previewPath !== targetPath) {
          const pv = this._ensureSwipePreview(targetPath, step);
          sw.preview = pv || null;
          sw.previewDir = step;
          sw.previewPath = targetPath;
        }
        sw.effect = moveEffect;
        sw.dragDx = dx;
        sw.dragDy = 0;
      }
    } else {
      sw.dragDx = 0;
      sw.dragDy = dy;
    }
    if (sw.visual && !sw.dragRaf && typeof requestAnimationFrame === 'function') {
      sw.dragRaf = requestAnimationFrame(() => {
        sw.dragRaf = 0;
        if (this._swipe !== sw) return;
        if (sw.axis === 'x') {
          if (!sw.visual || !sw.preview) return;
          this._setSwipeDragPerf(true);
          if (!sw.effect || sw.effect === 'slide') {
            const pos = this._applySwipeDrag(sw.dragDx || 0, 0);
            this._positionSwipePreview(pos.x);
          } else {
            this._applySwipeEffectPose(sw.dragDx || 0, sw);
          }
        } else {
          if (!sw.visual) return;
          this._applySwipeDrag(0, sw.dragDy || 0);
        }
      });
    }
    if (ev.cancelable) {
      try { ev.preventDefault(); } catch (e) {}
    }
  }

  _onSwipeUp(ev) {
    const sw = this._swipe;
    if (!sw) return;
    if (ev && sw.id !== undefined && ev.pointerId !== undefined && ev.pointerId !== sw.id) return;
    const endX = typeof sw.lastX === 'number' && isFinite(sw.lastX) ? sw.lastX : sw.startX;
    const endY = typeof sw.lastY === 'number' && isFinite(sw.lastY) ? sw.lastY : sw.startY;
    const axis = sw.axis;
    const startX = sw.startX, startY = sw.startY, startT = sw.startT;
    const samples = sw.samples || [];
    const now = this._nowMs();
    const swipePreview = sw.preview || null;
    const swipePreviewPath = sw.previewPath || '';
    const swipeEffect = sw.effect || '';
    const swipeEffectProgress = typeof sw.effectProgress === 'number' ? sw.effectProgress : 0;
    const appliedX = typeof sw.appliedX === 'number' && isFinite(sw.appliedX) ? sw.appliedX : null;
    const swipeVisual = !!sw.visual;
    this._detachSwipe();
    if (!axis) return;
    const dx = endX - startX;
    const dy = endY - startY;
    const delta = axis === 'x' ? dx : dy;
    const dist = Math.abs(delta);
    let refX = startX, refY = startY, refT = startT;
    for (let i = 0; i < samples.length; i++) {
      if (now - samples[i].t <= 150) {
        refX = samples[i].x;
        refY = samples[i].y;
        refT = samples[i].t;
        break;
      }
    }
    const vDelta = Math.abs(axis === 'x' ? endX - refX : endY - refY);
    const vDt = Math.max(1, now - refT);
    const velocity = vDelta / vDt;
    const fx = this._getEffectsCfg();
    const threshold = clamp(Number(fx.gestureThreshold) || 80, 70, 500);
    const flickMin = Math.max(28, Math.round(threshold * 0.65));
    const flick = velocity >= 0.55 && dist >= flickMin;
    if (dist > 16) this._swipeSuppressClickUntil = Date.now() + 350;
    if (dist < threshold && !flick) {
      this._resetSwipeDrag(swipeVisual);
      return;
    }
    const step = delta < 0 ? 1 : -1;
    const targetPath = this._siblingNavPath(step);
    if (!targetPath) {
      this._resetSwipeDrag(swipeVisual);
      return;
    }
    let dragX = 0;
    if (axis === 'x') {
      const pageEl = this._q('page');
      const pr = pageEl ? pageEl.getBoundingClientRect() : null;
      const W = pr && pr.width > 0 ? pr.width : (window.innerWidth || 900);
      dragX = clamp(appliedX !== null ? appliedX : dx, -W, W);
    }
    if (axis === 'x' && swipePreview && swipePreviewPath === targetPath && swipePreview.isConnected) {
      const enabled = fx.transitionEnabled && this._motionAllowsTransitions(fx);
      const effect = fx.effectIn !== 'none' ? fx.effectIn : fx.effectOut;
      const total = Math.round(clamp(Number(fx.duration) || 300, 150, 3000));
      if (enabled && effect && effect !== 'none') {
        if (effect === 'slide' || !swipeEffect || swipeEffect === 'slide') {
          this._startPreviewTransition(swipePreview, targetPath, effect, step, total, dragX);
        } else {
          this._startSequencePreviewTransition(swipePreview, targetPath, effect, step, total, dragX, swipeEffectProgress);
        }
        return;
      }
    }
    this._clearSwipeDrag();
    this._navigate(targetPath, { dir: step, dragX: dragX });
  }

  _onSwipeCancel() {
    this._detachSwipe();
    this._resetSwipeDrag(true);
  }

  _syncSidebarActive() {
    if (!this._built) return;
    const items = Array.from(this.shadowRoot.querySelectorAll('.sb-item[data-nav]'));
    if (!items.length) return;
    const cur = this._normPath(window.location.pathname);
    let best = null, bl = -1;
    items.forEach(el => {
      const cand = [el.getAttribute('data-nav')].concat((el.getAttribute('data-alt') || '').split(' ').filter(Boolean));
      cand.forEach(raw => {
        const n = this._normPath(raw);
        if (!n) return;
        if ((cur === n || cur.indexOf(n + '/') === 0) && n.length > bl) {
          best = el;
          bl = n.length;
        }
      });
    });
    items.forEach(el => el.classList.toggle('active', el === best));
  }

  _updateSidebarLive() {
    if (!this._built || !this._shared) return;
    const now = new Date();
    const giorni = ['Domenica', 'Lunedì', 'Martedì', 'Mercoledì', 'Giovedì', 'Venerdì', 'Sabato'];
    const mesi = ['Gennaio', 'Febbraio', 'Marzo', 'Aprile', 'Maggio', 'Giugno', 'Luglio', 'Agosto', 'Settembre', 'Ottobre', 'Novembre', 'Dicembre'];
    const hhmm = ('0' + now.getHours()).slice(-2) + ':' + ('0' + now.getMinutes()).slice(-2);
    this._setRefs('sbClock', hhmm);
    this._setRefs('sbMiniClock', hhmm);
    this._setRefs('sbDate', giorni[now.getDay()] + ' ' + now.getDate() + ' ' + mesi[now.getMonth()]);
    this._setRefs('sbMiniDate', giorni[now.getDay()].slice(0, 3) + ' ' + now.getDate());
    const hr = now.getHours();
    this._setRefs('sbGreet', hr < 6 ? 'Buonasera' : hr < 12 ? 'Buongiorno' : hr < 18 ? 'Buon pomeriggio' : 'Buonasera');

    const wId = this._weatherEntity();
    const w = this._s(wId);
    const wa = (w && w.attributes) || {};
    const tempNum = wa.temperature !== undefined && wa.temperature !== null && isFinite(Number(wa.temperature)) ? Math.round(Number(wa.temperature)) : null;
    const temp = tempNum === null ? '--°' : tempNum + '°';
    const wstate = w && w.state ? w.state : 'unknown';
    const wmap = {
      'clear-night': 'Sereno', sunny: 'Soleggiato', partlycloudy: 'Parz. nuvoloso', cloudy: 'Nuvoloso',
      rainy: 'Piovoso', pouring: 'Pioggia forte', lightning: 'Temporale', fog: 'Nebbia', windy: 'Ventoso', snowy: 'Neve'
    };
    this._setRefs('sbWtemp', temp);
    this._setRefs('sbWtempMini', temp);
    this._setRefs('sbWdesc', w ? (wmap[wstate] || wstate) : 'Meteo non configurato');
    const icon = this._weatherSvg(w ? wstate : '');
    this._setHtml('sbWicon', icon);
    this._setHtml('sbWiconMini', icon);

    const sun = this._s(this._sunEntity());
    const sa = (sun && sun.attributes) || {};
    const sfmt = v => v ? new Date(v).toLocaleTimeString('it-IT', { hour: '2-digit', minute: '2-digit' }) : '--:--';
    this._setRefs('sbSunrise', sfmt(sa.next_rising));
    this._setRefs('sbSunset', sfmt(sa.next_setting));

    this._syncSidebarActive();
    if (this._shared.sidebar.showAgenda) this._loadAgenda(false);
    this._refreshCameras();
  }

  _calendars() {
    const st = this._hass && this._hass.states;
    if (!st) return [];
    const out = [];
    const cfg = (this._shared && this._shared.agenda.calendars) || [];
    cfg.forEach(id => {
      const r = this._resolve(id);
      if (r && st[r] && out.indexOf(r) < 0) out.push(r);
    });
    if (out.length) return out;
    if (!this._autoOn()) return [];
    const all = Object.keys(st).filter(id => id.indexOf('calendar.') === 0).sort();
    if (!all.length) return [];
    if (all.length === 1) return all;
    const pref = all.find(id => /(^|[._])(home|casa|main|primary|agenda)($|[._])/i.test(id)) ||
      all.find(id => /home|casa|agenda/i.test(String((st[id].attributes || {}).friendly_name || ''))) || all[0];
    return pref ? [pref] : [];
  }

  _loadAgenda(force) {
    if (this._agendaLoading) return;
    if (!force && this._agendaAt && Date.now() - this._agendaAt < 300000) return;
    const cals = this._calendars();
    if (!cals.length) {
      this._agendaEvents = [];
      this._agendaAt = Date.now();
      this._renderAgenda();
      return;
    }
    if (!this._hass || !this._hass.callWS) return;
    const start = new Date();
    start.setHours(0, 0, 0, 0);
    const end = new Date(start);
    end.setDate(end.getDate() + 1);
    this._agendaLoading = true;
    Promise.all(cals.map(c => {
      try {
        return this._hass.callWS({
          type: 'call_service',
          domain: 'calendar',
          service: 'get_events',
          service_data: { entity_id: c, start_date_time: start.toISOString(), end_date_time: end.toISOString() },
          return_response: true
        }).then(r => {
          const resp = (r && r.response) || r || {};
          const o = resp[c] || resp;
          return (o && Array.isArray(o.events)) ? o.events : [];
        }).catch(() => []);
      } catch (e) { return Promise.resolve([]); }
    })).then(lists => {
      const seen = {};
      const evs = [];
      [].concat.apply([], lists).forEach(e => {
        if (!e) return;
        const st = e.start || {};
        const key = (e.summary || '') + '|' + (st.dateTime || st.date || '');
        if (seen[key]) return;
        seen[key] = 1;
        evs.push(e);
      });
      evs.sort((a, b) => new Date((a.start && (a.start.dateTime || a.start.date)) || 0) - new Date((b.start && (b.start.dateTime || b.start.date)) || 0));
      this._agendaEvents = evs;
      this._agendaAt = Date.now();
      this._agendaLoading = false;
      this._renderAgenda();
    }).catch(() => {
      this._agendaLoading = false;
      this._agendaAt = Date.now();
      this._renderAgenda();
    });
  }

  _agendaTime(e) {
    const s = (e && e.start) || {};
    return s.dateTime ? new Date(s.dateTime).toLocaleTimeString('it-IT', { hour: '2-digit', minute: '2-digit' }) : 'Tutto il giorno';
  }

  _renderAgenda() {
    if (!this._built) return;
    const evs = this._agendaEvents || [];
    const count = evs.length ? String(evs.length) : '';
    this.shadowRoot.querySelectorAll('[data-ref="sbAgendaCount"]').forEach(n => {
      if (n.textContent !== count) n.textContent = count;
    });
    const html = evs.length
      ? evs.slice(0, 4).map(e =>
          '<div class="ra-ev"><span class="ra-time">' + this._esc(this._agendaTime(e)) + '</span>' +
          '<span class="ra-title">' + this._esc(e.summary || 'Evento') + '</span></div>'
        ).join('') + (evs.length > 4 ? '<div class="ra-more">+' + (evs.length - 4) + ' altri</div>' : '')
      : '<div class="ra-empty">Nessun appuntamento oggi</div>';
    this.shadowRoot.querySelectorAll('[data-ref="sbAgendaList"]').forEach(n => {
      if (n._adHtml !== html) { n._adHtml = html; n.innerHTML = html; }
    });
    if (this._modalKind === 'agenda') {
      const body = this._q('mbody');
      if (body) {
        const html = this._agendaModalHtml();
        if (body._adHtml !== html) {
          body._adHtml = html;
          body.innerHTML = html;
        }
      }
    }
  }

  _agendaModalHtml() {
    const evs = this._agendaEvents || [];
    if (!evs.length) return '<div class="empty-note">Nessun appuntamento oggi.</div>';
    return '<div class="agenda-list">' + evs.map(e =>
      '<div class="agenda-row"><span class="ra-time">' + this._esc(this._agendaTime(e)) + '</span>' +
      '<span class="agenda-title">' + this._esc(e.summary || 'Evento') + '</span>' +
      (e.location ? '<span class="agenda-loc">' + this._esc(e.location) + '</span>' : '') +
      '</div>'
    ).join('') + '</div>';
  }

  _openAgenda() {
    this._openModal('Agenda di oggi', this._agendaModalHtml(), { kind: 'agenda' });
    this._loadAgenda(true);
  }

  _sunEntityFor(inst) {
    const cfg = (inst && inst.config) || {};
    const raw = typeof cfg.sun_entity === 'string' ? cfg.sun_entity.trim() : '';
    return this._resolve(raw) || (raw ? '' : this._pickDomain('sun'));
  }

  _solarElevation(date, lat, lon) {
    const rad = Math.PI / 180;
    const start = Date.UTC(date.getUTCFullYear(), 0, 0);
    const doy = Math.floor((date.getTime() - start) / 86400000);
    const hours = date.getUTCHours() + date.getUTCMinutes() / 60 + date.getUTCSeconds() / 3600;
    const decl = 23.44 * Math.sin(rad * (360 / 365) * (doy - 81));
    const ha = (hours - 12) * 15 + lon;
    const sinEl = Math.sin(rad * lat) * Math.sin(rad * decl) + Math.cos(rad * lat) * Math.cos(rad * decl) * Math.cos(rad * ha);
    return Math.asin(Math.max(-1, Math.min(1, sinEl))) / rad;
  }

  _sunDayData(now) {
    const cfg = (this._hass && this._hass.config) || {};
    const lat = Number(cfg.latitude), lon = Number(cfg.longitude);
    if (!isFinite(lat) || !isFinite(lon)) return null;
    const y = now.getFullYear(), m = now.getMonth(), d = now.getDate();
    const start = new Date(y, m, d, 0, 0, 0, 0).getTime();
    const end = new Date(y, m, d + 1, 0, 0, 0, 0).getTime();
    const step = Math.max(60000, Math.round((end - start) / 288));
    const points = [];
    for (let t = start; t <= end; t += step) points.push({ t, elev: this._solarElevation(new Date(t), lat, lon) });
    if (!points.length || points[points.length - 1].t < end) points.push({ t: end, elev: this._solarElevation(new Date(end), lat, lon) });
    let rise = null, set = null, max = -Infinity, min = Infinity;
    points.forEach(p => {
      if (p.elev > max) max = p.elev;
      if (p.elev < min) min = p.elev;
    });
    for (let i = 1; i < points.length; i++) {
      const a = points[i - 1], b = points[i];
      if (a.elev < 0 && b.elev >= 0 && rise === null) {
        rise = a.t + ((0 - a.elev) / (b.elev - a.elev)) * (b.t - a.t);
      } else if (a.elev > 0 && b.elev <= 0 && set === null) {
        set = a.t + ((0 - a.elev) / (b.elev - a.elev)) * (b.t - a.t);
      }
    }
    return { start, end, points, rise, set, max, min, nowEl: this._solarElevation(now, lat, lon), lat, lon };
  }

  _sunTimeTxt(ts) {
    if (!ts || !isFinite(ts)) return '--:--';
    return new Date(ts).toLocaleTimeString('it-IT', { hour: '2-digit', minute: '2-digit' });
  }

  _sunDurTxt(ms) {
    if (!isFinite(ms) || ms <= 0) return '--';
    const mins = Math.round(ms / 60000);
    return Math.floor(mins / 60) + 'h ' + String(mins % 60).padStart(2, '0') + 'm';
  }

  _sunStats(data, id, now) {
    const s = this._s(id);
    const a = (s && s.attributes) || {};
    const elRaw = Number(a.elevation);
    const el = isFinite(elRaw) ? elRaw : data.nowEl;
    const azRaw = Number(a.azimuth);
    const az = isFinite(azRaw) ? ((azRaw % 360) + 360) % 360 : null;
    const above = s && s.state ? s.state === 'above_horizon' : el >= 0;
    const cands = [];
    const addCand = (lbl, v) => {
      if (!v) return;
      const t = new Date(v).getTime();
      if (isFinite(t) && t > now.getTime()) cands.push({ lbl, t });
    };
    addCand('Alba', a.next_rising);
    addCand('Tramonto', a.next_setting);
    let next = '--';
    if (cands.length) {
      cands.sort((x, y) => x.t - y.t);
      next = cands[0].lbl + ' tra ' + this._sunDurTxt(cands[0].t - now.getTime());
    } else if (data.rise && data.rise > now.getTime()) {
      next = 'Alba tra ' + this._sunDurTxt(data.rise - now.getTime());
    } else if (data.set && data.set > now.getTime()) {
      next = 'Tramonto tra ' + this._sunDurTxt(data.set - now.getTime());
    }
    return {
      sub: (above ? 'Sopra l\u2019orizzonte' : 'Sotto l\u2019orizzonte') + ' · elevazione ' + Math.round(el) + '°' + (az !== null ? ' · azimut ' + Math.round(az) + '°' : ''),
      rise: this._sunTimeTxt(data.rise),
      set: this._sunTimeTxt(data.set),
      day: (data.rise && data.set && data.set > data.rise) ? this._sunDurTxt(data.set - data.rise) : '--',
      now: Math.round(el) + '°',
      next
    };
  }

  _sunChartHtml(data, now, opts) {
    opts = opts || {};
    const theme = opts.theme === 'moon' ? 'moon' : 'sun';
    const labelRise = opts.labelRise || 'Alba';
    const labelSet = opts.labelSet || 'Tramonto';
    const aria = opts.aria || 'Andamento del sole durante la giornata';
    const color = theme === 'moon' ? '#a5b4fc' : '#fbbf24';
    const W = 620, H = 240, L = 46, R = 16, T = 26, B = 32;
    const plotW = W - L - R, plotH = H - T - B;
    const yMin = Math.min(-30, Math.floor(data.min / 10) * 10);
    const yMax = Math.max(30, Math.ceil(data.max / 10) * 10);
    const span = Math.max(1, yMax - yMin);
    const xOf = t => L + ((t - data.start) / Math.max(1, data.end - data.start)) * plotW;
    const yOf = e => T + ((yMax - e) / span) * plotH;
    const y0 = yOf(0);
    const pts = data.points.map(p => ({ x: xOf(p.t), y: yOf(p.elev), t: p.t, elev: p.elev }));
    this._sunPlot = { W, H, L, R, T, B, plotW, plotH, yMin, yMax, y0, start: data.start, end: data.end, points: pts };
    const curve = pts.map((p, i) => (i ? 'L' : 'M') + p.x.toFixed(1) + ' ' + p.y.toFixed(1)).join(' ');
    const first = pts[0], last = pts[pts.length - 1];
    const area = curve + ' L' + last.x.toFixed(1) + ' ' + y0.toFixed(1) + ' L' + first.x.toFixed(1) + ' ' + y0.toFixed(1) + ' Z';
    const gid = 'sky-grad-' + theme + '-' + this._uid, cid = 'sky-clip-' + theme + '-' + this._uid;
    let grid = '';
    for (let h = 0; h <= 24; h += 3) {
      const x = L + (h / 24) * plotW;
      grid += '<line x1="' + x.toFixed(1) + '" y1="' + T + '" x2="' + x.toFixed(1) + '" y2="' + (H - B) + '" class="sun-grid"/>';
      if (h % 6 === 0) grid += '<text x="' + x.toFixed(1) + '" y="' + (H - 10) + '" class="sun-axis" text-anchor="middle">' + String(h).padStart(2, '0') + '</text>';
    }
    [yMax, 0, yMin].forEach(v => {
      const y = yOf(v);
      grid += '<line x1="' + L + '" y1="' + y.toFixed(1) + '" x2="' + (W - R) + '" y2="' + y.toFixed(1) + '" class="' + (v === 0 ? 'sun-horizon' : 'sun-grid sun-grid-h') + '"/>';
      grid += '<text x="' + (L - 8) + '" y="' + (y + 3.5).toFixed(1) + '" class="sun-axis" text-anchor="end">' + v + '°</text>';
    });
    const mark = (ts, cls, label) => {
      if (!ts || !isFinite(ts)) return '';
      const x = xOf(ts);
      const anchor = x < L + 58 ? 'start' : (x > W - R - 58 ? 'end' : 'middle');
      return '<g class="sun-mark ' + cls + '">' +
        '<line x1="' + x.toFixed(1) + '" y1="' + T + '" x2="' + x.toFixed(1) + '" y2="' + (H - B) + '" class="sun-mark-line"/>' +
        '<circle cx="' + x.toFixed(1) + '" cy="' + y0.toFixed(1) + '" r="4" class="sun-mark-dot"/>' +
        '<text x="' + x.toFixed(1) + '" y="14" class="sun-mark-lbl" text-anchor="' + anchor + '">' + label + ' ' + this._sunTimeTxt(ts) + '</text>' +
      '</g>';
    };
    const nowX = xOf(now.getTime());
    const nowY = yOf(data.nowEl);
    return '<div class="sun-chart-wrap' + (theme === 'moon' ? ' moon' : '') + '" data-sun-chart>' +
      '<svg class="sun-svg" viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="' + this._esc(aria) + '">' +
        '<defs>' +
          '<linearGradient id="' + gid + '" x1="0" y1="0" x2="0" y2="1">' +
            '<stop offset="0%" stop-color="' + color + '" stop-opacity="0.42"/>' +
            '<stop offset="100%" stop-color="' + color + '" stop-opacity="0.02"/>' +
          '</linearGradient>' +
          '<clipPath id="' + cid + '"><rect x="' + L + '" y="' + T + '" width="' + plotW + '" height="' + Math.max(0, y0 - T).toFixed(1) + '"/></clipPath>' +
        '</defs>' +
        grid +
        '<path d="' + area + '" fill="url(#' + gid + ')" clip-path="url(#' + cid + ')"/>' +
        '<path d="' + curve + '" class="sun-curve" pathLength="1"/>' +
        mark(data.rise, 'rise', labelRise) +
        mark(data.set, 'set', labelSet) +
        '<line data-sun-now-line x1="' + nowX.toFixed(1) + '" y1="' + T + '" x2="' + nowX.toFixed(1) + '" y2="' + (H - B) + '" class="sun-now-line"/>' +
        '<circle data-sun-now-halo cx="' + nowX.toFixed(1) + '" cy="' + nowY.toFixed(1) + '" r="10" class="sun-now-halo"/>' +
        '<circle data-sun-now-dot cx="' + nowX.toFixed(1) + '" cy="' + nowY.toFixed(1) + '" r="4.5" class="sun-now-dot"/>' +
        '<line data-sun-hline x1="0" y1="0" x2="0" y2="0" class="sun-hline"/>' +
        '<circle data-sun-hdot cx="0" cy="0" r="3.5" class="sun-hdot"/>' +
        '<rect x="0" y="0" width="' + W + '" height="' + H + '" fill="transparent" data-sun-hit/>' +
      '</svg>' +
      '<div class="sun-tip" data-sun-tip></div>' +
    '</div>';
  }

  _bindSunChart(wrap) {
    const chart = wrap && wrap.querySelector('[data-sun-chart]');
    if (!chart || chart._adSunBound) return;
    chart._adSunBound = true;
    const svg = chart.querySelector('svg');
    const tip = chart.querySelector('[data-sun-tip]');
    const hline = chart.querySelector('[data-sun-hline]');
    const hdot = chart.querySelector('[data-sun-hdot]');
    const hide = () => {
      if (hline) hline.style.opacity = '0';
      if (hdot) hdot.style.opacity = '0';
      if (tip) tip.classList.remove('show');
    };
    chart.addEventListener('pointermove', ev => {
      const p = this._sunPlot;
      if (!p || !svg) return;
      const r = svg.getBoundingClientRect();
      if (!r.width || !r.height) return;
      const xv = ((ev.clientX - r.left) / r.width) * p.W;
      if (xv < p.L || xv > p.L + p.plotW) { hide(); return; }
      const t = p.start + ((xv - p.L) / p.plotW) * (p.end - p.start);
      const list = p.points;
      let lo = 0, hi = list.length - 1;
      while (hi - lo > 1) {
        const mid = (lo + hi) >> 1;
        if (list[mid].t <= t) lo = mid;
        else hi = mid;
      }
      const a = list[lo], b = list[hi];
      const f = b.t > a.t ? Math.max(0, Math.min(1, (t - a.t) / (b.t - a.t))) : 0;
      const elev = a.elev + (b.elev - a.elev) * f;
      const x = p.L + ((t - p.start) / Math.max(1, p.end - p.start)) * p.plotW;
      const y = p.T + ((p.yMax - elev) / Math.max(1, p.yMax - p.yMin)) * p.plotH;
      if (hline) {
        hline.setAttribute('x1', x.toFixed(1));
        hline.setAttribute('x2', x.toFixed(1));
        hline.setAttribute('y1', p.T);
        hline.setAttribute('y2', p.H - p.B);
        hline.style.opacity = '1';
      }
      if (hdot) {
        hdot.setAttribute('cx', x.toFixed(1));
        hdot.setAttribute('cy', y.toFixed(1));
        hdot.style.opacity = '1';
      }
      if (tip) {
        tip.textContent = this._sunTimeTxt(t) + ' · ' + (elev >= 0 ? '+' : '') + Math.round(elev) + '°';
        tip.style.left = ((x / p.W) * 100).toFixed(2) + '%';
        tip.style.top = ((y / p.H) * 100).toFixed(2) + '%';
        tip.classList.add('show');
      }
    });
    chart.addEventListener('pointerleave', hide);
    chart.addEventListener('pointercancel', hide);
  }

  _normDeg(x) {
    x = x % 360;
    return x < 0 ? x + 360 : x;
  }

  _moonPosition(date, lat, lon) {
    const rad = Math.PI / 180;
    const jd = date.getTime() / 86400000 + 2440587.5;
    const d = jd - 2451543.5;
    const ws = 282.9404 + 4.70935e-5 * d;
    const Ms = this._normDeg(356.0470 + 0.9856002585 * d);
    const es = 0.016709 - 1.151e-9 * d;
    const Msr = Ms * rad;
    const Es = Msr + es * Math.sin(Msr) * (1 + es * Math.cos(Msr));
    const xs = Math.cos(Es) - es;
    const ys = Math.sqrt(1 - es * es) * Math.sin(Es);
    const vs = Math.atan2(ys, xs) / rad;
    const lonSun = this._normDeg(vs + ws);

    const N = this._normDeg(125.1228 - 0.0529538083 * d);
    const inc = 5.1454;
    const wm = 318.0634 + 0.1643573223 * d;
    const am = 60.2666;
    const em = 0.054900;
    const Mm = this._normDeg(115.3654 + 13.0649929509 * d);
    const Mmr = Mm * rad;
    let Em = Mmr + em * Math.sin(Mmr) * (1 + em * Math.cos(Mmr));
    for (let k = 0; k < 2; k++) Em = Em - (Em - em * Math.sin(Em) - Mmr) / (1 - em * Math.cos(Em));
    const xv = am * (Math.cos(Em) - em);
    const yv = am * Math.sqrt(1 - em * em) * Math.sin(Em);
    const rm = Math.sqrt(xv * xv + yv * yv);
    const vm = Math.atan2(yv, xv) / rad;
    const lonOm = (vm + wm) * rad;
    const Nr = N * rad, incr = inc * rad;
    const xh = rm * (Math.cos(Nr) * Math.cos(lonOm) - Math.sin(Nr) * Math.sin(lonOm) * Math.cos(incr));
    const yh = rm * (Math.sin(Nr) * Math.cos(lonOm) + Math.cos(Nr) * Math.sin(lonOm) * Math.cos(incr));
    const zh = rm * (Math.sin(lonOm) * Math.sin(incr));

    const Ls = this._normDeg(Ms + ws);
    const Lm = this._normDeg(N + wm + Mm);
    const D = this._normDeg(Lm - Ls) * rad;
    const F = this._normDeg(Lm - N) * rad;
    const lonPert = -1.274 * Math.sin(Mmr - 2 * D) + 0.658 * Math.sin(2 * D) - 0.186 * Math.sin(Msr) -
      0.059 * Math.sin(2 * Mmr - 2 * D) - 0.057 * Math.sin(Mmr - 2 * D + Msr) + 0.053 * Math.sin(Mmr + 2 * D) +
      0.046 * Math.sin(2 * D - Msr) + 0.041 * Math.sin(Mmr - Msr) - 0.035 * Math.sin(D) -
      0.031 * Math.sin(Mmr + Msr) - 0.015 * Math.sin(2 * F - 2 * D) + 0.011 * Math.sin(Mmr - 4 * D);
    const latPert = -0.173 * Math.sin(F - 2 * D) - 0.055 * Math.sin(Mmr - F - 2 * D) -
      0.046 * Math.sin(Mmr + F - 2 * D) + 0.033 * Math.sin(F + 2 * D) + 0.017 * Math.sin(2 * Mmr + F);
    const eclLon = this._normDeg(Math.atan2(yh, xh) / rad + lonPert);
    const eclLat = Math.atan2(zh, Math.sqrt(xh * xh + yh * yh)) / rad + latPert;
    const obl = (23.4393 - 3.563e-7 * d) * rad;
    const eclLonR = eclLon * rad, eclLatR = eclLat * rad;
    const rcosLat = rm * Math.cos(eclLatR);
    const xe = rcosLat * Math.cos(eclLonR), ye = rcosLat * Math.sin(eclLonR), ze = rm * Math.sin(eclLatR);
    const xeq = xe;
    const yeq = ye * Math.cos(obl) - ze * Math.sin(obl);
    const zeq = ye * Math.sin(obl) + ze * Math.cos(obl);
    const ra = this._normDeg(Math.atan2(yeq, xeq) / rad);
    const dec = Math.atan2(zeq, Math.sqrt(xeq * xeq + yeq * yeq)) / rad;
    const gmst = this._normDeg(280.46061837 + 360.98564736629 * (jd - 2451545.0));
    const lst = this._normDeg(gmst + lon);
    let ha = lst - ra;
    ha = ((ha + 540) % 360) - 180;
    const sinAlt = Math.sin(lat * rad) * Math.sin(dec * rad) + Math.cos(lat * rad) * Math.cos(dec * rad) * Math.cos(ha * rad);
    const alt = Math.asin(Math.max(-1, Math.min(1, sinAlt))) / rad;
    const elong = this._normDeg(eclLon - lonSun);
    const illum = (1 - Math.cos(elong * rad)) / 2;
    return { alt, eclLon, eclLat, ra, dec, elong, illum, waxing: elong < 180, distKm: rm * 6378.14 };
  }

  _moonDayData(now) {
    const cfg = (this._hass && this._hass.config) || {};
    const lat = Number(cfg.latitude), lon = Number(cfg.longitude);
    if (!isFinite(lat) || !isFinite(lon)) return null;
    const y = now.getFullYear(), m = now.getMonth(), d = now.getDate();
    const start = new Date(y, m, d, 0, 0, 0, 0).getTime();
    const end = new Date(y, m, d + 1, 0, 0, 0, 0).getTime();
    const step = Math.max(60000, Math.round((end - start) / 288));
    const points = [];
    let max = -Infinity, min = Infinity;
    for (let t = start; t <= end; t += step) {
      const elev = this._moonPosition(new Date(t), lat, lon).alt;
      points.push({ t, elev });
      if (elev > max) max = elev;
      if (elev < min) min = elev;
    }
    if (!points.length || points[points.length - 1].t < end) {
      const elev = this._moonPosition(new Date(end), lat, lon).alt;
      points.push({ t: end, elev });
      if (elev > max) max = elev;
      if (elev < min) min = elev;
    }
    let rise = null, set = null;
    for (let i = 1; i < points.length; i++) {
      const a = points[i - 1], b = points[i];
      if (a.elev < 0 && b.elev >= 0 && rise === null) {
        rise = a.t + ((0 - a.elev) / (b.elev - a.elev)) * (b.t - a.t);
      } else if (a.elev > 0 && b.elev <= 0 && set === null) {
        set = a.t + ((0 - a.elev) / (b.elev - a.elev)) * (b.t - a.t);
      }
    }
    const cur = this._moonPosition(now, lat, lon);
    let nextRise = null, nextSet = null;
    const nStep = 10 * 60000;
    let pT = now.getTime(), pA = cur.alt;
    for (let t = pT + nStep; t <= pT + 26 * 3600000; t += nStep) {
      const a = this._moonPosition(new Date(t), lat, lon).alt;
      if (pA < 0 && a >= 0 && nextRise === null) nextRise = pT + ((0 - pA) / (a - pA)) * (t - pT);
      else if (pA >= 0 && a < 0 && nextSet === null) nextSet = pT + ((0 - pA) / (a - pA)) * (t - pT);
      if (nextRise !== null && nextSet !== null) break;
      pT = t;
      pA = a;
    }
    return {
      start, end, points, rise, set, nextRise, nextSet, min, max,
      nowEl: cur.alt, elong: cur.elong, illum: cur.illum, waxing: cur.waxing
    };
  }

  _moonPhaseName(elong) {
    const e = this._normDeg(elong);
    if (e < 11.25 || e >= 348.75) return 'Luna nuova';
    if (e < 78.75) return 'Luna crescente';
    if (e < 101.25) return 'Primo quarto';
    if (e < 168.75) return 'Gibbosa crescente';
    if (e < 191.25) return 'Luna piena';
    if (e < 258.75) return 'Gibbosa calante';
    if (e < 281.25) return 'Ultimo quarto';
    return 'Luna calante';
  }

  _moonPhaseSvg(elong) {
    const rad = Math.PI / 180;
    const wp = this._normDeg(elong) * rad;
    const illum = (1 - Math.cos(wp)) / 2;
    const waxing = this._normDeg(elong) < 180;
    const rx = 10 * Math.abs(Math.cos(wp));
    const gid = 'moon-mask-' + this._uid;
    const ellipse = '<ellipse cx="12" cy="12" rx="' + rx.toFixed(2) + '" ry="10" fill="' + (illum < 0.5 ? 'black' : 'white') + '"/>';
    return '<svg viewBox="0 0 24 24" aria-hidden="true">' +
      '<defs><mask id="' + gid + '">' +
        '<rect x="0" y="0" width="24" height="24" fill="black"/>' +
        '<rect x="' + (waxing ? 12 : 0) + '" y="0" width="12" height="24" fill="white"/>' +
        ellipse +
      '</mask></defs>' +
      '<circle cx="12" cy="12" r="10" fill="#334155"/>' +
      '<circle cx="12" cy="12" r="10" fill="#dbe4ff" mask="url(#' + gid + ')"/>' +
    '</svg>';
  }

  _moonStats(data, now) {
    const phase = this._moonPhaseName(data.elong);
    const illum = Math.round(data.illum * 100) + '%';
    const cands = [];
    if (data.nextRise) cands.push({ lbl: 'Sorge', t: data.nextRise });
    if (data.nextSet) cands.push({ lbl: 'Tramonta', t: data.nextSet });
    const future = cands.filter(x => x.t > now.getTime()).sort((a, b) => a.t - b.t);
    const next = future.length ? future[0].lbl + ' tra ' + this._sunDurTxt(future[0].t - now.getTime()) : '--';
    return {
      sub: phase + ' · ' + illum + ' illuminata · elevazione ' + Math.round(data.nowEl) + '°',
      rise: this._sunTimeTxt(data.rise),
      set: this._sunTimeTxt(data.set),
      phase,
      illum,
      next
    };
  }

  _sunPanelHtml(inst, now) {
    const id = this._sunEntityId || this._sunEntityFor(inst);
    const data = this._sunDayData(now);
    if (!data) {
      return '<div class="empty-note">Coordinate geografiche non disponibili: configura la posizione di Home Assistant per vedere il grafico solare.</div>';
    }
    const stats = this._sunStats(data, id, now);
    const title = id ? this._fname(id) : 'Sole';
    const card = (k, label, val) => '<div class="sun-stat"><span class="sun-stat-lbl">' + label + '</span><b class="sun-stat-val" data-sky-stat="' + k + '">' + this._esc(val) + '</b></div>';
    const ico = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="3.8"/><path d="M12 2.5v2.2M12 19.3v2.2M2.5 12h2.2M19.3 12h2.2M5.3 5.3l1.6 1.6M17.1 17.1l1.6 1.6M18.7 5.3l-1.6 1.6M6.9 17.1l-1.6 1.6"/></svg>';
    return '<div class="sun-head">' +
        '<span class="sun-head-ico">' + ico + '</span>' +
        '<div class="sun-head-info">' +
          '<div class="sun-head-title">' + this._esc(title) + '</div>' +
          '<div class="sun-head-sub" data-sky-sub>' + this._esc(stats.sub) + '</div>' +
        '</div>' +
      '</div>' +
      this._sunChartHtml(data, now, { theme: 'sun', labelRise: 'Alba', labelSet: 'Tramonto', aria: 'Andamento del sole durante la giornata' }) +
      '<div class="sun-stats">' +
        card('rise', 'Alba', stats.rise) +
        card('set', 'Tramonto', stats.set) +
        card('day', 'Durata del giorno', stats.day) +
        card('now', 'Sole ora', stats.now) +
        card('next', 'Prossimo evento', stats.next) +
      '</div>';
  }

  _moonPanelHtml(inst, now) {
    const data = this._moonDayData(now);
    if (!data) {
      return '<div class="empty-note">Coordinate geografiche non disponibili: configura la posizione di Home Assistant per vedere il grafico lunare.</div>';
    }
    const stats = this._moonStats(data, now);
    const card = (k, label, val) => '<div class="sun-stat"><span class="sun-stat-lbl">' + label + '</span><b class="sun-stat-val" data-sky-stat="' + k + '">' + this._esc(val) + '</b></div>';
    return '<div class="sun-head">' +
        '<span class="sun-head-ico moon">' + this._moonPhaseSvg(data.elong) + '</span>' +
        '<div class="sun-head-info">' +
          '<div class="sun-head-title">Luna</div>' +
          '<div class="sun-head-sub" data-sky-sub>' + this._esc(stats.sub) + '</div>' +
        '</div>' +
      '</div>' +
      this._sunChartHtml(data, now, { theme: 'moon', labelRise: 'Sorge', labelSet: 'Tramonta', aria: 'Andamento della luna durante la giornata' }) +
      '<div class="sun-stats">' +
        card('phase', 'Fase', stats.phase) +
        card('illum', 'Illuminazione', stats.illum) +
        card('rise', 'Sorge', stats.rise) +
        card('set', 'Tramonta', stats.set) +
        card('next', 'Prossimo evento', stats.next) +
      '</div>';
  }

  _skyPanelHtml(inst, now) {
    return this._sunTab === 'moon' ? this._moonPanelHtml(inst, now) : this._sunPanelHtml(inst, now);
  }

  _sunModalHtml(inst, now) {
    const active = this._sunTab === 'moon' ? 'moon' : 'sun';
    const sunIco = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="3.8"/><path d="M12 2.5v2.2M12 19.3v2.2M2.5 12h2.2M19.3 12h2.2M5.3 5.3l1.6 1.6M17.1 17.1l1.6 1.6M18.7 5.3l-1.6 1.6M6.9 17.1l-1.6 1.6"/></svg>';
    const moonIco = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 14.5A8 8 0 0 1 9.5 4 7 7 0 1 0 20 14.5z"/></svg>';
    return '<div class="sun-modal" data-sun-modal>' +
      '<div class="sky-tabs" role="tablist">' +
        '<button type="button" class="sky-tab' + (active === 'sun' ? ' active' : '') + '" data-sky-tab="sun" role="tab" aria-selected="' + (active === 'sun') + '">' + sunIco + 'Sole</button>' +
        '<button type="button" class="sky-tab' + (active === 'moon' ? ' active' : '') + '" data-sky-tab="moon" role="tab" aria-selected="' + (active === 'moon') + '">' + moonIco + 'Luna</button>' +
      '</div>' +
      '<div class="sky-panel" data-sky-panel>' + this._skyPanelHtml(inst, now) + '</div>' +
    '</div>';
  }

  _bindSunModal(wrap) {
    if (!wrap || wrap._adSkyBound) return;
    wrap._adSkyBound = true;
    wrap.addEventListener('click', ev => {
      const btn = ev.target && ev.target.closest ? ev.target.closest('[data-sky-tab]') : null;
      if (!btn || this._modalKind !== 'sun') return;
      const tab = btn.getAttribute('data-sky-tab') === 'moon' ? 'moon' : 'sun';
      if (tab === this._sunTab) return;
      this._sunTab = tab;
      this._renderSkyPanel();
    });
    this._bindSunChart(wrap);
  }

  _renderSkyPanel() {
    if (this._modalKind !== 'sun') return;
    const insts = (this._state && this._state.instances) || [];
    const inst = insts.find(x => x.id === this._sunInstId);
    if (!inst) return;
    const body = this._q('mbody');
    const root = body && body.querySelector('[data-sun-modal]');
    if (!root) return;
    root.querySelectorAll('[data-sky-tab]').forEach(btn => {
      const on = (btn.getAttribute('data-sky-tab') === 'moon') === (this._sunTab === 'moon');
      btn.classList.toggle('active', on);
      btn.setAttribute('aria-selected', on ? 'true' : 'false');
    });
    const panel = root.querySelector('[data-sky-panel]');
    if (!panel) return;
    panel.innerHTML = this._skyPanelHtml(inst, new Date());
    this._sunPlot = null;
    this._bindSunChart(root);
  }

  _updateSkyNowMarker(panel, data, now) {
    const p = this._sunPlot;
    if (!p || !panel) return;
    const pct = Math.max(0, Math.min(1, (now.getTime() - p.start) / Math.max(1, p.end - p.start)));
    const x = p.L + pct * p.plotW;
    const y = p.T + ((p.yMax - data.nowEl) / Math.max(1, p.yMax - p.yMin)) * p.plotH;
    const dot = panel.querySelector('[data-sun-now-dot]');
    const halo = panel.querySelector('[data-sun-now-halo]');
    const line = panel.querySelector('[data-sun-now-line]');
    if (dot) { dot.setAttribute('cx', x.toFixed(1)); dot.setAttribute('cy', y.toFixed(1)); }
    if (halo) { halo.setAttribute('cx', x.toFixed(1)); halo.setAttribute('cy', y.toFixed(1)); }
    if (line) { line.setAttribute('x1', x.toFixed(1)); line.setAttribute('x2', x.toFixed(1)); }
  }

  _openSun(inst) {
    const id = this._sunEntityFor(inst);
    const s = this._s(id);
    if (!id || !s) {
      this._openModal('Sole e Luna', '<div class="empty-note">Nessuna entità sole disponibile. Selezionala nelle impostazioni del widget (pulsante ingranaggio).</div>', { kind: 'sun' });
      return;
    }
    this._sunInstId = (inst && inst.id) || '';
    this._sunEntityId = id;
    this._sunTab = 'sun';
    const now = new Date();
    this._sunDayKey = now.getFullYear() + '-' + now.getMonth() + '-' + now.getDate();
    this._sunSyncAt = Date.now();
    this._openModal('Sole e Luna', this._sunModalHtml(inst, now), { kind: 'sun' });
    const body = this._q('mbody');
    this._bindSunModal(body && body.querySelector('[data-sun-modal]'));
  }

  _syncSunModal() {
    if (this._modalKind !== 'sun') return;
    this._sunSyncAt = Date.now();
    const insts = (this._state && this._state.instances) || [];
    const inst = insts.find(x => x.id === this._sunInstId);
    if (!inst) return;
    const body = this._q('mbody');
    const root = body && body.querySelector('[data-sun-modal]');
    if (!root || !root.isConnected) return;
    const now = new Date();
    const key = now.getFullYear() + '-' + now.getMonth() + '-' + now.getDate();
    if (key !== this._sunDayKey) {
      this._sunDayKey = key;
      this._sunEntityId = this._sunEntityFor(inst);
      this._renderSkyPanel();
      return;
    }
    const panel = root.querySelector('[data-sky-panel]');
    if (!panel) return;
    const put = (k, v) => {
      const el = panel.querySelector('[data-sky-stat="' + k + '"]');
      if (el) el.textContent = v;
    };
    if (this._sunTab === 'moon') {
      const data = this._moonDayData(now);
      if (!data) return;
      const stats = this._moonStats(data, now);
      put('phase', stats.phase);
      put('illum', stats.illum);
      put('rise', stats.rise);
      put('set', stats.set);
      put('next', stats.next);
      const sub = panel.querySelector('[data-sky-sub]');
      if (sub) sub.textContent = stats.sub;
      this._updateSkyNowMarker(panel, data, now);
      return;
    }
    const id = this._sunEntityId || this._sunEntityFor(inst);
    const data = this._sunDayData(now);
    if (!data) return;
    const stats = this._sunStats(data, id, now);
    put('rise', stats.rise);
    put('set', stats.set);
    put('day', stats.day);
    put('now', stats.now);
    put('next', stats.next);
    const sub = panel.querySelector('[data-sky-sub]');
    if (sub) sub.textContent = stats.sub;
    this._updateSkyNowMarker(panel, data, now);
  }

  _weatherLabel(state) {
    const wmap = {
      'clear-night': 'Sereno', sunny: 'Soleggiato', partlycloudy: 'Parz. nuvoloso', cloudy: 'Nuvoloso',
      rainy: 'Piovoso', pouring: 'Pioggia forte', lightning: 'Temporale', 'lightning-rainy': 'Temporale',
      fog: 'Nebbia', windy: 'Ventoso', 'windy-variant': 'Ventoso', snowy: 'Neve', 'snowy-rainy': 'Neve/pioggia',
      hail: 'Grandine', exceptional: 'Eccezionale'
    };
    return wmap[state] || state || '--';
  }

  _openWeather(inst) {
    let id = '';
    if (inst && inst.config && typeof inst.config === 'object') {
      const raw = typeof inst.config.entity === 'string' ? inst.config.entity.trim() : '';
      id = this._resolve(raw) || (raw ? '' : this._pickDomain('weather'));
    } else {
      id = this._weatherEntity();
    }
    const s = this._s(id);
    if (!s) {
      this._openModal('Meteo', '<div class="empty-note">Nessuna entità meteo disponibile. Selezionala nelle impostazioni (pulsante penna ✎).</div>', { kind: 'weather' });
      return;
    }
    const a = s.attributes || {};
    const rows = [];
    if (a.temperature !== undefined && a.temperature !== null) rows.push(['Temperatura', Math.round(Number(a.temperature)) + '°C']);
    if (a.apparent_temperature !== undefined && a.apparent_temperature !== null) rows.push(['Percepita', Math.round(Number(a.apparent_temperature)) + '°C']);
    if (a.humidity !== undefined && a.humidity !== null) rows.push(['Umidità', a.humidity + '%']);
    if (a.pressure !== undefined && a.pressure !== null) rows.push(['Pressione', a.pressure + ' hPa']);
    if (a.wind_speed !== undefined && a.wind_speed !== null) rows.push(['Vento', a.wind_speed + (a.wind_speed_unit ? ' ' + a.wind_speed_unit : '')]);
    const html = '<div class="weather-modal" data-weather-modal>' +
      '<div class="weather-detail">' +
        '<div class="wd-main"><span class="wd-icon">' + this._weatherSvg(s.state) + '</span>' +
        '<div><div class="wd-name">' + this._esc(this._fname(id)) + '</div>' +
        '<div class="wd-state">' + this._esc(this._weatherLabel(s.state)) + '</div></div></div>' +
        (rows.length ? '<div class="wd-rows">' + rows.map(r => '<div class="wd-row"><span>' + this._esc(r[0]) + '</span><b>' + this._esc(r[1]) + '</b></div>').join('') + '</div>' : '') +
      '</div>' +
      '<div class="weather-forecast" data-weather-forecast><div class="wf-loading">Caricamento previsioni…</div></div>' +
    '</div>';
    this._openModal('Meteo', html, { kind: 'weather' });
    this._loadWeatherForecast(id);
  }

  _weatherForecastHtml(list) {
    if (!Array.isArray(list) || !list.length) {
      return '<div class="wf-title">Previsioni</div><div class="wf-empty">Previsioni non disponibili per questa entità.</div>';
    }
    const rows = list.slice(0, 8).map((f, i) => {
      f = f || {};
      const dt = new Date(f.datetime || f.datetime_iso || '');
      const valid = !isNaN(dt.getTime());
      const day = i === 0 ? 'Oggi' : (valid ? dt.toLocaleDateString('it-IT', { weekday: 'short' }) : '—');
      const date = valid ? dt.toLocaleDateString('it-IT', { day: 'numeric', month: 'short' }) : '';
      const cond = f.condition || '';
      const hiRaw = f.temperature !== undefined && f.temperature !== null ? Number(f.temperature) : (f.temp_high !== undefined ? Number(f.temp_high) : NaN);
      const loRaw = f.templow !== undefined && f.templow !== null ? Number(f.templow) : (f.temp_low !== undefined ? Number(f.temp_low) : NaN);
      const hi = isFinite(hiRaw) ? Math.round(hiRaw) + '°' : '--';
      const lo = isFinite(loRaw) ? Math.round(loRaw) + '°' : '';
      const popRaw = f.precipitation_probability !== undefined && f.precipitation_probability !== null ? Number(f.precipitation_probability) : NaN;
      const pop = isFinite(popRaw) ? Math.round(popRaw) + '%' : '';
      const precipRaw = f.precipitation !== undefined && f.precipitation !== null ? Number(f.precipitation) : NaN;
      const precip = isFinite(precipRaw) && precipRaw > 0 ? (Math.round(precipRaw * 10) / 10) + ' mm' : '';
      const detail = [pop ? 'Pioggia ' + pop : '', precip].filter(Boolean).join(' · ');
      return '<div class="wf-row">' +
        '<div class="wf-day"><b>' + this._esc(day) + '</b>' + (date ? '<span>' + this._esc(date) + '</span>' : '') + '</div>' +
        '<span class="wf-ico">' + this._weatherSvg(cond) + '</span>' +
        '<div class="wf-info"><div class="wf-cond">' + this._esc(this._weatherLabel(cond)) + '</div>' +
          (detail ? '<div class="wf-detail">' + this._esc(detail) + '</div>' : '') + '</div>' +
        '<div class="wf-temp"><b>' + this._esc(hi) + '</b>' + (lo ? '<span>' + this._esc(lo) + '</span>' : '') + '</div>' +
      '</div>';
    }).join('');
    return '<div class="wf-title">Previsioni</div><div class="wf-list">' + rows + '</div>';
  }

  _loadWeatherForecast(id) {
    const body = this._q('mbody');
    const wrap = body && body.querySelector('[data-weather-modal]');
    const box = wrap && wrap.querySelector('[data-weather-forecast]');
    if (!box) return;
    const finish = list => {
      if (!box.isConnected || this._modalKind !== 'weather') return;
      let arr = Array.isArray(list) ? list : [];
      if (!arr.length) {
        const st = this._s(id);
        if (st && st.attributes && Array.isArray(st.attributes.forecast)) arr = st.attributes.forecast;
      }
      box.innerHTML = this._weatherForecastHtml(arr);
    };
    if (!id || !this._hass || typeof this._hass.callWS !== 'function') {
      finish([]);
      return;
    }
    let p;
    try {
      p = this._hass.callWS({
        type: 'call_service',
        domain: 'weather',
        service: 'get_forecasts',
        service_data: { entity_id: id, type: 'daily' },
        return_response: true
      });
    } catch (e) {
      finish([]);
      return;
    }
    Promise.resolve(p).then(res => {
      const root = (res && typeof res === 'object' && res.response !== undefined) ? res.response : res;
      let list = [];
      if (root && Array.isArray(root.forecast)) list = root.forecast;
      else if (root && root[id] && Array.isArray(root[id].forecast)) list = root[id].forecast;
      else if (root && typeof root === 'object') {
        const key = Object.keys(root).find(k => root[k] && Array.isArray(root[k].forecast));
        if (key) list = root[key].forecast;
      }
      finish(list);
    }).catch(() => finish([]));
  }

  _catalogPreviewHtml(w) {
    const fake = { id: 'cat-prev-' + w.id, type: w.id, title: w.label, config: NEXUS_DASHBOARD_WIDGETS.defaultsFor(w.id) };
    const tmp = document.createElement('div');
    tmp.innerHTML = this._widgetHtml(fake);
    const el = tmp.firstElementChild;
    if (!el) return '<span class="cat-prev"></span>';
    el.removeAttribute('data-widget');
    el.classList.add('cat-mini-widget');
    el.querySelectorAll('.widget-tools, .widget-resize, .w-controls, .w-toggle, .w-range, .w-quick, .w-mini, button').forEach(n => n.remove());
    const widgetDef = NEXUS_DASHBOARD_WIDGETS.get(w.id);
    if (widgetDef && typeof widgetDef.updateDom === 'function') {
      try {
        widgetDef.updateDom(this, fake, { ent: '', stateObj: null, attrs: {}, now: Date.now(), node: el });
      } catch (e) {}
    }
    const demo = (widgetDef && widgetDef.previewFixture) ? widgetDef.previewFixture : ({
      lights: { state: 'warm', sub: '3 accese' },
      plugs: { state: 'eco', sub: '3 attive' },
      light: { state: 'warm', value: '78', unit: '%', sub: 'Luce cucina', gauge: 0.78, toggle: 'Spegni', range: 78 },
      climate: { state: 'warm', value: '21.5', unit: '°C', sub: 'Caldo · Auto', gauge: 0.55, toggle: 'Spegni' },
      media: { state: 'eco', value: 'Playing', unit: '', sub: 'Spotify · Brani', playing: true },
      camera: { state: 'night', sub: 'Ingresso' },
      energy: { state: 'cool', value: '1.8', unit: 'kW', sub: 'Consumo attuale', gauge: 0.62 },
      ev: { state: 'eco', value: '82', unit: '%', sub: 'Autonomia 310 km', gauge: 0.82 }
    }[w.id] || {});
    el.dataset.state = demo.state || 'cool';
    const setTxt = (sel, txt) => { const n = el.querySelector(sel); if (n && txt !== undefined) n.textContent = txt; };
    setTxt('.w-value', demo.value);
    setTxt('.w-unit', demo.unit);
    const subEl = el.querySelector('.w-sub');
    if (subEl && demo.sub !== undefined) subEl.textContent = demo.sub;
    const graph = el.querySelector('.w-graph');
    if (graph && demo.gauge !== undefined) {
      graph.setAttribute('data-mode', 'gauge');
      const arc = graph.querySelector('.w-gauge-arc');
      if (arc) arc.style.strokeDashoffset = String(201.06 * (1 - demo.gauge));
    }
    if (w.id === 'camera') {
      const grid = el.querySelector('.w-cam-grid');
      if (grid) {
        grid.style.gridTemplateColumns = '1fr';
        grid.style.gridTemplateRows = '1fr';
        const wrap = document.createElement('div');
        wrap.className = 'w-cam-wrap cat-cam-wrap';
        wrap.innerHTML = '<span class="cat-cam-shot">' + this._navSvg('cctv') + '</span>';
        grid.appendChild(wrap);
      }
    }
    return '<span class="cat-prev">' + el.outerHTML + '</span>';
  }

  _catalogHtml() {
    const cats = {};
    WIDGET_CATALOG.forEach(w => {
      if (!cats[w.category]) cats[w.category] = [];
      cats[w.category].push(w);
    });
    return '<div class="cat-wrap">' + Object.keys(cats).map(cat =>
      '<section class="cat-cat"><h4>' + this._esc(cat) + '</h4><div class="cat-grid">' +
        cats[cat].map(w =>
          '<button type="button" class="cat-item" data-add-widget="' + this._esc(w.id) + '">' +
            this._catalogPreviewHtml(w) +
            '<span class="cat-name">' + this._esc(w.label) + '</span>' +
            '<span class="cat-desc">' + this._esc(w.desc) + '</span>' +
            '<span class="cat-plus">+</span>' +
          '</button>'
        ).join('') +
      '</div></section>'
    ).join('') + '</div>';
  }

  _addWidget(typeId) {
    if (!this._isAdmin()) return;
    if (!WIDGET_CATALOG.some(w => w.id === typeId)) return;
    this._commitDoc('page', p => {
      if (!Array.isArray(p.instances)) p.instances = [];
      p.instances.push(defaultWidgetInstance(typeId, p.instances.length));
    });
    this._updateWidgets();
  }

  _openModal(title, html, opts) {
    opts = opts || {};
    this._previewSync = null;
    this._modalKind = opts.kind || 'generic';
    const modal = this._q('modal');
    const panel = this._q('mpanel');
    const mt = this._q('mtitle');
    const mb = this._q('mbody');
    if (!modal || !panel || !mt || !mb) return;
    panel.className = 'mpanel' + (opts.panelClass ? ' ' + opts.panelClass : '');
    mt.textContent = title || '';
    mb._adHtml = html || '';
    mb.innerHTML = html || '';
    mb.scrollTop = 0;
    modal.classList.add('open');
    modal.setAttribute('aria-hidden', 'false');
    this._syncModalViewport();
  }

  _closeModal() {
    const kind = this._modalKind;
    this._modalKind = null;
    this._lightsModalId = '';
    this._securityInstId = '';
    this._sunInstId = '';
    this._sunEntityId = '';
    this._sunDayKey = '';
    this._sunPlot = null;
    this._sunSyncAt = 0;
    this._sunTab = 'sun';
    this._previewSync = null;
    const modal = this._q('modal');
    if (modal) {
      modal.classList.remove('open');
      modal.setAttribute('aria-hidden', 'true');
    }
    const mb = this._q('mbody');
    if (mb) {
      mb._adHtml = '';
      mb.innerHTML = '';
    }
    this._syncModalViewport();
    if (kind === 'onboarding' && !this._onboardingResolved) this._markOnboardingCompleted();
  }

  _syncModalViewport() {
    const modal = this._q('modal');
    const panel = this._q('mpanel');
    if (!modal) return;
    if (!modal.classList.contains('open')) {
      modal.style.top = '';
      modal.style.left = '';
      modal.style.right = '';
      modal.style.bottom = '';
      modal.style.width = '';
      modal.style.height = '';
      if (panel) panel.style.maxHeight = '';
      this.style.removeProperty('--ad-vv-h');
      return;
    }
    let vh = window.innerHeight || 0;
    let vw = window.innerWidth || 0;
    let top = 0, left = 0;
    try {
      const vv = window.visualViewport;
      if (vv) {
        vh = vv.height || vh;
        vw = vv.width || vw;
        top = vv.offsetTop || 0;
        left = vv.offsetLeft || 0;
      }
    } catch (e) {}
    if (!vh || vh < 1) vh = 600;
    if (!vw || vw < 1) vw = 360;
    modal.style.top = top + 'px';
    modal.style.left = left + 'px';
    modal.style.right = 'auto';
    modal.style.bottom = 'auto';
    modal.style.width = vw + 'px';
    modal.style.height = vh + 'px';
    this.style.setProperty('--ad-vv-h', Math.round(vh) + 'px');
    if (panel) panel.style.maxHeight = Math.max(180, Math.round(vh - 24)) + 'px';
  }

  _options(items, current) {
    return items.map(it => {
      const v = Array.isArray(it) ? it[0] : it.value;
      const l = Array.isArray(it) ? it[1] : it.label;
      return '<option value="' + this._esc(v) + '"' + (String(v) === String(current) ? ' selected' : '') + '>' + this._esc(l) + '</option>';
    }).join('');
  }

  _bgPresetsHtml(kind, presets, selectedId, currentUrl) {
    let html = '';
    if (kind === 'page') {
      html += '<button type="button" class="bg-chip bg-none' + (!currentUrl ? ' active' : '') + '" data-bg-none="page">Nessuno</button>';
    }
    html += (presets || []).map(p => {
      const active = kind === 'page' && selectedId === p.id;
      if (validBgUrl(p.url).indexOf(BG_IDB_PREFIX) === 0) this._ensureBgResolved(p.url);
      const thumb = '<span class="bg-thumb" data-bg-url="' + this._esc(p.url) + '" style="background-image:' + this._esc(this._bgCss(p.url)) + '"></span>';
      const inner = thumb + '<span class="bg-name">' + this._esc(p.label) + '</span>';
      const chip = kind === 'page'
        ? '<button type="button" class="bg-chip' + (active ? ' active' : '') + '" data-bg-pick="' + this._esc(p.id) + '" data-bg-kind="page" title="' + this._esc(p.url) + '">' + inner + '</button>'
        : '<div class="bg-chip static" title="' + this._esc(p.url) + '">' + inner + '</div>';
      return '<div class="bg-preset' + (active ? ' active' : '') + '">' + chip +
        '<button type="button" class="bg-del" data-bg-del="' + this._esc(p.id) + '" data-bg-kind="' + kind + '" title="Elimina preset" aria-label="Elimina preset">×</button>' +
        '</div>';
    }).join('');
    if (!(presets && presets.length)) html += '<div class="muted bg-empty">Nessun preset salvato.</div>';
    return '<div class="bg-list">' + html + '</div>';
  }

  _settingsHtml() {
    const s = this._shared.sidebar;
    const ag = this._shared.agenda;
    const t = this._shared.theme;
    const bg = this._shared.backgrounds;
    const kiosk = this._shared.kiosk || { enabled: false, mode: 'all' };
    const fx = this._getEffectsCfg();
    const kioskAdmin = this._isAdmin();
    const st = (this._hass && this._hass.states) || {};
    const cals = Object.keys(st).filter(id => id.indexOf('calendar.') === 0).sort();
    const weathers = Object.keys(st).filter(id => id.indexOf('weather.') === 0).sort();
    const suns = Object.keys(st).filter(id => id.indexOf('sun.') === 0).sort();

    const calOpts = cals.map(id =>
      '<option value="' + this._esc(id) + '"' + (ag.calendars.indexOf(id) >= 0 ? ' selected' : '') + '>' + this._esc(this._fname(id)) + '</option>'
    ).join('');
    const weatherOpts = '<option value=""' + (!s.weatherEntity ? ' selected' : '') + '>Automatico</option>' +
      weathers.map(id => '<option value="' + this._esc(id) + '"' + (s.weatherEntity === id ? ' selected' : '') + '>' + this._esc(this._fname(id)) + '</option>').join('');
    const sunOpts = '<option value=""' + (!s.sunEntity ? ' selected' : '') + '>Automatico</option>' +
      suns.map(id => '<option value="' + this._esc(id) + '"' + (s.sunEntity === id ? ' selected' : '') + '>' + this._esc(this._fname(id)) + '</option>').join('');

    const themeOpts = this._options(SIDEBAR_THEMES.map(x => [x.id, x.label]), s.theme);

    const pageBg = this._state.canvas.background || '';
    const pagePreset = this._state.canvas.backgroundPreset || '';
    const pageTransparency = this._state.canvas.backgroundTransparency === undefined || this._state.canvas.backgroundTransparency === null || this._state.canvas.backgroundTransparency === '' || !isFinite(Number(this._state.canvas.backgroundTransparency))
      ? 80 : Math.round(clamp(Number(this._state.canvas.backgroundTransparency), 0, 100));
    const currentLabel = pageBg ? pageBg : 'Nessuno (gradiente predefinito)';
    const activeTab = SETTINGS_TABS.some(tab => tab[0] === this._settingsTab) ? this._settingsTab : 'theme';
    const tabsHtml = SETTINGS_TABS.map(tab => {
      const active = tab[0] === activeTab;
      return '<button type="button" class="set-tab' + (active ? ' active' : '') + '" id="setTab-' + tab[0] + '" role="tab" aria-selected="' + (active ? 'true' : 'false') + '" aria-controls="setPanel-' + tab[0] + '" data-set-tab="' + tab[0] + '" tabindex="' + (active ? '0' : '-1') + '">' + this._esc(tab[1]) + '</button>';
    }).join('');

    return (
      '<div class="set-tabs" role="tablist" aria-label="Sezioni impostazioni">' + tabsHtml + '</div>' +

      '<div class="set-tab-panel" id="setPanel-theme" data-set-panel="theme" role="tabpanel" aria-labelledby="setTab-theme"' + (activeTab === 'theme' ? '' : ' hidden') + '>' +
        '<div class="set-grid">' +
          '<section class="set-sec wide">' +
            '<h4>Tema globale e bordi</h4>' +
            '<div class="set-row"><span class="lbl">Raggio angoli <b id="setThemeRadiusVal">' + this._esc(t.radius) + ' px</b></span>' +
              '<input type="range" class="set-range" id="setThemeRadius" min="1" max="40" step="1" value="' + this._esc(t.radius) + '"></div>' +
            '<div class="set-row"><span class="lbl">Bordi vetro</span><label class="switch"><input type="checkbox" id="setBorderEnabled"' + (t.borderEnabled ? ' checked' : '') + '><span class="switch-ui"></span></label></div>' +
            '<div class="set-row"><span class="lbl">Intensità bordo <b id="setBorderOpacityVal">' + this._esc(t.borderOpacity) + '%</b></span>' +
              '<input type="range" class="set-range" id="setBorderOpacity" min="0" max="100" step="5" value="' + this._esc(t.borderOpacity) + '"></div>' +
            '<div class="set-row"><span class="lbl">Vetro / sfondo <b id="setGlassVal">' + this._esc(t.glass) + '%</b></span>' +
              '<input type="range" class="set-range" id="setGlass" min="40" max="100" step="5" value="' + this._esc(t.glass) + '"></div>' +
            '<div class="set-row"><span class="lbl">Colore icona</span><input type="color" class="set-color" id="setAccent" value="' + this._esc(t.accent) + '"></div>' +
          '</section>' +

          '<section class="set-sec">' +
            '<h4>Sfondo pagina (questa scheda)</h4>' +
            '<div class="muted" style="margin-bottom:8px;">Sfondo attuale: <b>' + this._esc(currentLabel) + '</b></div>' +
            '<div class="set-row"><span class="lbl">Trasparenza sfondo <b id="setBgPageTransparencyVal">' + this._esc(pageTransparency) + '%</b></span>' +
              '<input type="range" class="set-range" id="setBgPageTransparency" min="0" max="100" step="5" value="' + this._esc(pageTransparency) + '"></div>' +
            '<div class="muted" style="margin-bottom:8px;">0% = velo scuro pieno, 100% = sfondo completamente visibile.</div>' +
            this._bgPresetsHtml('page', bg.page, pagePreset, pageBg) +
            '<div class="bg-add">' +
              '<input type="text" class="set-input" id="setBgPageUrl" placeholder="/local/sfondo.jpg oppure https://…" autocomplete="off">' +
              '<input type="text" class="set-input" id="setBgPageLabel" placeholder="Nome preset (opzionale)" autocomplete="off">' +
              '<input type="file" class="bg-file-input" id="setBgPageFile" accept="image/*">' +
              '<label class="mini bg-file-btn" for="setBgPageFile" title="Seleziona un’immagine dal dispositivo">File</label>' +
              '<button type="button" class="mini primary" id="setBgPageAdd" title="Aggiungi sfondo">+</button>' +
            '</div>' +
            '<div class="err" id="setBgPageErr"></div>' +
            '<div class="muted">Usa percorsi <code>/local/...</code>, URL http(s) o carica un file immagine. I preset sono condivisi tra le schede; le immagini caricate restano leggere (URL server o archivio locale).</div>' +
          '</section>' +

          '<section class="set-sec">' +
            '<h4>Sfondi card (preset condivisi)</h4>' +
            this._bgPresetsHtml('card', bg.card, '', '') +
            '<div class="bg-add">' +
              '<input type="text" class="set-input" id="setBgCardUrl" placeholder="/local/sfondo-card.jpg oppure https://…" autocomplete="off">' +
              '<input type="text" class="set-input" id="setBgCardLabel" placeholder="Nome preset (opzionale)" autocomplete="off">' +
              '<input type="file" class="bg-file-input" id="setBgCardFile" accept="image/*">' +
              '<label class="mini bg-file-btn" for="setBgCardFile" title="Seleziona un’immagine dal dispositivo">File</label>' +
              '<button type="button" class="mini primary" id="setBgCardAdd" title="Aggiungi sfondo card">+</button>' +
            '</div>' +
            '<div class="err" id="setBgCardErr"></div>' +
            '<div class="muted">I preset sono selezionabili dal pulsante impostazioni del widget in modalità Layout &amp; Widget. Puoi anche caricare un file immagine dal dispositivo.</div>' +
          '</section>' +
        '</div>' +
      '</div>' +

      '<div class="set-tab-panel" id="setPanel-agenda" data-set-panel="agenda" role="tabpanel" aria-labelledby="setTab-agenda"' + (activeTab === 'agenda' ? '' : ' hidden') + '>' +
        '<div class="set-grid">' +
          '<section class="set-sec wide">' +
            '<h4>Agenda ed entità</h4>' +
            '<div class="set-row col"><span class="lbl">Calendari agenda</span>' +
              (cals.length
                ? '<select class="set-input" id="setCalendars" multiple size="4">' + calOpts + '</select>'
                : '<div class="muted">Nessun calendario trovato in Home Assistant.</div>') +
              '<div class="muted">Se nessun calendario è selezionato, con entità automatiche attive viene usato il calendario preferito disponibile.</div>' +
            '</div>' +
            '<div class="set-row"><span class="lbl">Entità meteo sidebar</span><select class="set-input" id="setWeather">' + weatherOpts + '</select></div>' +
            '<div class="set-row"><span class="lbl">Entità Sole</span><select class="set-input" id="setSun">' + sunOpts + '</select></div>' +
            '<label class="set-check"><input type="checkbox" id="setAuto"' + (this._autoOn() ? ' checked' : '') + '><span>Risolutore automatico entità attivo (locale al dispositivo)</span></label>' +
            '<div class="muted" style="margin-top:6px;">Le entità mancanti mostrano <b>--</b> senza errori. Le associazioni automatiche usano parole chiave e sinonimi.</div>' +
          '</section>' +
        '</div>' +
      '</div>' +

      '<div class="set-tab-panel" id="setPanel-kiosk" data-set-panel="kiosk" role="tabpanel" aria-labelledby="setTab-kiosk"' + (activeTab === 'kiosk' ? '' : ' hidden') + '>' +
        '<div class="set-grid">' +
          '<section class="set-sec wide">' +
            '<h4>Kiosk Mode</h4>' +
            '<div class="set-row"><span class="lbl">Attiva modalità Kiosk</span>' +
              '<label class="switch"><input type="checkbox" id="setKioskEnabled"' + (kiosk.enabled ? ' checked' : '') + (kioskAdmin ? '' : ' disabled') + '><span class="switch-ui"></span></label></div>' +
            '<div class="set-row col"><span class="lbl">Modalità Kiosk</span>' +
              '<select class="set-input" id="setKioskMode"' + (kioskAdmin ? '' : ' disabled') + '>' +
                this._options([
                  ['all', 'Tutti gli utenti (incluso amministratore)'],
                  ['non_admin', 'Solo utenti non amministratori']
                ], kiosk.mode) +
              '</select>' +
              '<div class="muted">Quando è attiva, la dashboard viene mostrata a tutto schermo senza la barra laterale e la barra superiore di Home Assistant.</div>' +
            '</div>' +
            '<div class="muted">Solo gli amministratori possono attivare, disattivare o cambiare questa modalità.</div>' +
          '</section>' +
        '</div>' +
      '</div>' +

      '<div class="set-tab-panel" id="setPanel-effects" data-set-panel="effects" role="tabpanel" aria-labelledby="setTab-effects"' + (activeTab === 'effects' ? '' : ' hidden') + '>' +
        '<div class="set-grid">' +
          '<section class="set-sec">' +
            '<h4>Transizioni tra schede</h4>' +
            '<div class="set-row"><span class="lbl">Transizioni attive</span><label class="switch"><input type="checkbox" id="setFxEnabled"' + (fx.transitionEnabled ? ' checked' : '') + '><span class="switch-ui"></span></label></div>' +
            '<div class="set-row"><span class="lbl">Effetto</span><select class="set-input" id="setFxEffect">' +
              this._options([
                ['none', 'Nessuno'],
                ['fade', 'Dissolvenza'],
                ['slide', 'Scorrimento'],
                ['slide-fade', 'Scorrimento + dissolvenza'],
                ['zoom', 'Zoom'],
                ['fade-zoom', 'Dissolvenza + zoom'],
                ['slide-zoom', 'Scorrimento + zoom'],
                ['rotate-fade', 'Rotazione lieve + dissolvenza'],
                ['push-back', 'Passo indietro (profondità)']
              ], fx.effectIn) +
            '</select></div>' +
            '<div class="set-row"><span class="lbl">Durata totale <b id="setFxDurationVal">' + this._esc(fx.duration) + ' ms</b></span>' +
              '<input type="range" class="set-range" id="setFxDuration" min="150" max="3000" step="10" value="' + this._esc(fx.duration) + '"></div>' +
            '<label class="set-check"><input type="checkbox" id="setFxOverrideMotion"' + (fx.overrideReducedMotion ? ' checked' : '') + '><span>Forza gli effetti anche se “Riduci animazioni” di sistema è attivo</span></label>' +
            '<div class="muted">Impostazione globale: vale per tutti gli utenti e dispositivi (solo gli amministratori possono modificarla). Durata ripartita in 40% uscita e 60% ingresso. Con “Riduci animazioni” attivo nel sistema le transizioni vengono disattivate automaticamente, salvo forzatura.' + (this._prefersReducedMotion() ? ' <b>Riduci animazioni di sistema è attivo: gli effetti sono sospesi su questo dispositivo.</b>' : '') + '</div>' +
          '</section>' +
          '<section class="set-sec">' +
            '<h4>Gesture swipe</h4>' +
            '<div class="set-row"><span class="lbl">Gesture attive</span><label class="switch"><input type="checkbox" id="setFxGestures"' + (fx.gestureEnabled ? ' checked' : '') + '><span class="switch-ui"></span></label></div>' +
            '<label class="set-check"><input type="checkbox" id="setFxHoriz"' + (fx.gestureHorizontal ? ' checked' : '') + '><span>Orizzontale (sinistra / destra)</span></label>' +
            '<label class="set-check"><input type="checkbox" id="setFxVert"' + (fx.gestureVertical ? ' checked' : '') + '><span>Verticale (su / giù)</span></label>' +
            '<label class="set-check"><input type="checkbox" id="setFxMouse"' + (fx.gestureMouse ? ' checked' : '') + '><span>Abilita anche con il mouse (trascinamento)</span></label>' +
            '<div class="set-row"><span class="lbl">Soglia distanza <b id="setFxThresholdVal">' + this._esc(fx.gestureThreshold) + ' px</b></span>' +
              '<input type="range" class="set-range" id="setFxThreshold" min="70" max="500" step="5" value="' + this._esc(fx.gestureThreshold) + '"></div>' +
            '<div class="muted">La soglia è la distanza minima (in px) che il dito deve percorrere sull’asse bloccato per cambiare scheda con un trascinamento normale; più alta = meno sensibile. Un flick rapido può scattare prima, ma sempre almeno al 65% della soglia.</div>' +
            '<div class="muted">Impostazione globale per tutti gli utenti. Swipe sinistra/su = scheda successiva; destra/giù = precedente. Input solo touch di default; il verticale è disattivato per non interferire con scroll e pull-to-refresh. Slider, controlli widget e drag interni sono esclusi.</div>' +
          '</section>' +
        '</div>' +
      '</div>' +

      '<div class="set-tab-panel" id="setPanel-users" data-set-panel="users" role="tabpanel" aria-labelledby="setTab-users"' + (activeTab === 'users' ? '' : ' hidden') + '>' +
        '<div class="set-grid">' +
          '<section class="set-sec wide">' +
            '<h4>Dashboard predefinita per utenti</h4>' +
            '<div class="muted">Gli utenti selezionati vengono reindirizzati automaticamente a questa dashboard quando aprono la pagina iniziale di Home Assistant. Possono comunque navigare verso altre pagine.</div>' +
            '<label class="set-check" style="margin-top:8px;"><input type="checkbox" id="setDefaultAll"' + (this._globalDefaultAll ? ' checked' : '') + '><span>Tutti gli utenti</span></label>' +
            '<div id="setDefaultUsersList" class="set-checks"><div class="muted">Caricamento utenti…</div></div>' +
            '<div class="muted">Solo gli amministratori possono modificare questa impostazione.</div>' +
          '</section>' +
        '</div>' +
      '</div>'
    );
  }

  _closeSidebarOptions() {
    const pop = this._q('sidebarOptsPopup');
    if (pop) pop.hidden = true;
    const btn = this._q('sidebarEditOpts');
    if (btn) btn.setAttribute('aria-expanded', 'false');
  }

  _toggleSidebarOptions() {
    if (!this._isAdmin() || !this._sidebarEditing) return;
    const pop = this._q('sidebarOptsPopup');
    if (!pop) return;
    if (!pop.hidden) {
      this._closeSidebarOptions();
      return;
    }
    this._renderSidebarOptionsPopup();
    pop.hidden = false;
    const btn = this._q('sidebarEditOpts');
    if (btn) btn.setAttribute('aria-expanded', 'true');
  }

  _renderSidebarOptionsPopup() {
    const body = this._q('sidebarOptsBody');
    if (!body || !this._shared) return;
    const s = this._shared.sidebar;
    const themeOpts = this._options(SIDEBAR_THEMES.map(x => [x.id, x.label]), s.theme);
    const borderWidth = s.borderWidth === undefined || s.borderWidth === null || s.borderWidth === '' || !isFinite(Number(s.borderWidth))
      ? 1 : Math.round(clamp(Number(s.borderWidth), 0, 8));
    const borderColor = isHexColor(s.borderColor) ? s.borderColor.trim() : '';
    const borderColorInput = /^#[0-9a-f]{6}$/i.test(borderColor) ? borderColor : '#94a3b8';
    const radius = s.radius === undefined || s.radius === null || s.radius === '' || !isFinite(Number(s.radius))
      ? 0 : Math.round(clamp(Number(s.radius), 0, 40));
    const opacity = s.opacity === undefined || s.opacity === null || s.opacity === '' || !isFinite(Number(s.opacity))
      ? 100 : clamp(Number(s.opacity), 0, 100);
    const transparency = Math.round(100 - opacity);
    const activeShape = ['rounded', 'circle', 'square'].indexOf(s.activeShape) >= 0 ? s.activeShape : 'rounded';
    const activeRadius = s.activeRadius === undefined || s.activeRadius === null || s.activeRadius === '' || !isFinite(Number(s.activeRadius))
      ? 20 : Math.round(clamp(Number(s.activeRadius), 0, 40));
    const activeBorderWidth = s.activeBorderWidth === undefined || s.activeBorderWidth === null || s.activeBorderWidth === '' || !isFinite(Number(s.activeBorderWidth))
      ? 1 : Math.round(clamp(Number(s.activeBorderWidth), 0, 6));
    const clockScale = s.clockScale === undefined || s.clockScale === null || s.clockScale === '' || !isFinite(Number(s.clockScale))
      ? 100 : Math.round(clamp(Number(s.clockScale), 60, 150));
    const weatherScale = s.weatherScale === undefined || s.weatherScale === null || s.weatherScale === '' || !isFinite(Number(s.weatherScale))
      ? 100 : Math.round(clamp(Number(s.weatherScale), 60, 150));
    const agendaScale = s.agendaScale === undefined || s.agendaScale === null || s.agendaScale === '' || !isFinite(Number(s.agendaScale))
      ? 100 : Math.round(clamp(Number(s.agendaScale), 60, 150));
    const navView = ['both', 'icons', 'text'].indexOf(s.navView) >= 0 ? s.navView : 'both';
    const navWeightRaw = Math.round(Number(s.navTextWeight));
    const navWeight = [300, 400, 500, 600, 700, 800, 900].indexOf(navWeightRaw) >= 0 ? navWeightRaw : 500;
    const navTextSize = (s.navTextSize === undefined || s.navTextSize === null || !isFinite(Number(s.navTextSize))) ? 0 : Math.round(clamp(Number(s.navTextSize), 9, 28));
    const navTextGap = (s.navTextGap === undefined || s.navTextGap === null || s.navTextGap === '' || !isFinite(Number(s.navTextGap))) ? 6 : Math.round(clamp(Number(s.navTextGap), 0, 32));
    const infoPos = s.infoPosition === 'bottom' ? 'bottom' : 'top';
    const agendaPos = s.agendaPosition === 'top' ? 'top' : 'bottom';
    body.innerHTML =
      '<div class="set-row"><span class="lbl">Sidebar visibile</span><label class="switch"><input type="checkbox" id="sopEnabled"' + (s.enabled ? ' checked' : '') + '><span class="switch-ui"></span></label></div>' +
      '<div class="set-row"><span class="lbl">Formato sidebar</span><select class="set-input" id="sopFormat">' +
        this._options([['auto', 'Automatico (adattivo)'], ['minimal', 'Minimal (compatto)'], ['large', 'Large (orologio, meteo, agenda)']], s.autoFormat !== false ? 'auto' : s.format) +
      '</select></div>' +
      '<div class="set-row"><span class="lbl">Contenuto voci</span><select class="set-input" id="sopNavView">' +
        this._options([['both', 'Predefinito (formato sidebar)'], ['icons', 'Solo icone'], ['text', 'Solo testo']], navView) +
      '</select></div>' +
      '<div id="sopNavTextRows" style="display:' + (navView === 'text' ? '' : 'none') + ';">' +
        '<div class="set-row"><span class="lbl">Peso carattere</span><select class="set-input" id="sopNavTextWeight">' +
          this._options([[300, 'Light'], [400, 'Regular'], [500, 'Medium'], [600, 'Semibold'], [700, 'Bold'], [800, 'ExtraBold'], [900, 'Black']], navWeight) +
        '</select></div>' +
        '<div class="set-row"><span class="lbl">Maiuscole</span><select class="set-input" id="sopNavTextUpper">' +
          this._options([['none', 'Normale'], ['upper', 'MAIUSCOLO']], s.navTextUpper === true ? 'upper' : 'none') +
        '</select></div>' +
        '<div class="set-row"><span class="lbl">Tipo di carattere</span><select class="set-input" id="sopNavTextFont">' +
          this._options([['inherit', 'Predefinito'], ['Inter', 'Inter'], ['Roboto', 'Roboto'], ['Montserrat', 'Montserrat'], ['Poppins', 'Poppins'], ['Open Sans', 'Open Sans'], ['Lato', 'Lato'], ['Oswald', 'Oswald'], ['Playfair Display', 'Playfair Display'], ['Georgia', 'Georgia'], ['Courier New', 'Courier New'], ['orbitron', 'Orbitron (futuristic)'], ['rajdhani', 'Rajdhani (tech)'], ['exo2', 'Exo 2 (modern)'], ['audiowide', 'Audiowide (futuristic)'], ['sharetechmono', 'Share Tech Mono (digitale)'], ['oxanium', 'Oxanium (tech)'], ['michroma', 'Michroma (futuristic)'], ['digital7', 'Digitale (Orbitron stack)'], ['techmono', 'Mono tech (Share Tech Mono)']], (s.navTextFont || 'inherit')) +
        '</select></div>' +
        '<div class="set-row"><span class="lbl">Dimensione testo <b id="sopNavTextSizeVal">' + (navTextSize > 0 ? this._esc(navTextSize) + ' px' : 'Auto') + '</b></span>' +
          '<input type="range" class="set-range" id="sopNavTextSize" min="0" max="28" step="1" value="' + this._esc(navTextSize) + '"></div>' +
        '<div class="set-row"><span class="lbl">Spaziatura testi <b id="sopNavTextGapVal">' + this._esc(navTextGap) + ' px</b></span>' +
          '<input type="range" class="set-range" id="sopNavTextGap" min="0" max="32" step="1" value="' + this._esc(navTextGap) + '"></div>' +
      '</div>' +
      '<div class="set-row"><span class="lbl">Posizione</span><select class="set-input" id="sopPosition">' +
        this._options([['left', 'Sinistra'], ['right', 'Destra'], ['top', 'Alto'], ['bottom', 'Basso']], s.position) +
      '</select></div>' +
      '<div class="set-row"><span class="lbl">Su smartphone</span><select class="set-input" id="sopPhonePosition">' +
        this._options([['auto', 'Automatico (verticale sotto / landscape sopra)'], ['bottom', 'Sotto le card'], ['top', 'Sopra le card']], s.phonePosition || 'auto') +
      '</select></div>' +
      '<div class="set-row"><span class="lbl">Allineamento</span><select class="set-input" id="sopAlign">' +
        this._options([['top', 'Inizio'], ['center', 'Centro'], ['bottom', 'Fine']], s.align) +
      '</select></div>' +
      '<div class="set-row"><span class="lbl">Tema sidebar</span><select class="set-input" id="sopTheme">' + themeOpts + '</select></div>' +
      '<div class="set-row"><span class="lbl">Dimensione icone <b id="sopSizeVal">' + this._esc(s.size) + ' px</b></span>' +
        '<input type="range" class="set-range" id="sopSize" min="36" max="96" step="2" value="' + this._esc(s.size) + '"></div>' +
      '<div class="set-row"><span class="lbl">Spaziatura <b id="sopGapVal">' + this._esc(s.gap) + ' px</b></span>' +
        '<input type="range" class="set-range" id="sopGap" min="0" max="40" step="1" value="' + this._esc(s.gap) + '"></div>' +
      '<div class="set-row"><span class="lbl">Trasparenza sidebar <b id="sopTransparencyVal">' + this._esc(transparency) + '%</b></span>' +
        '<input type="range" class="set-range" id="sopTransparency" min="0" max="100" step="5" value="' + this._esc(transparency) + '"></div>' +
      '<div class="muted" style="margin:0 0 8px;">0% = piena, 100% = completamente trasparente.</div>' +
      '<div class="set-row"><span class="lbl">Bordi sidebar <b id="sopBorderWidthVal">' + this._esc(borderWidth) + ' px</b></span>' +
        '<div class="qb-inline sop-border-inline">' +
          '<input type="range" class="set-range" id="sopBorderWidth" min="0" max="8" step="1" value="' + this._esc(borderWidth) + '">' +
          '<input type="color" class="set-color" id="sopBorderColor" value="' + this._esc(borderColorInput) + '" title="Colore bordo sidebar" aria-label="Colore bordo sidebar">' +
          '<button type="button" class="mini" id="sopBorderColorReset" title="Ripristina colore bordo predefinito" aria-label="Ripristina colore bordo predefinito">↺</button>' +
        '</div></div>' +
      '<div class="set-row"><span class="lbl">Raggio angoli sidebar <b id="sopRadiusVal">' + this._esc(radius) + ' px</b></span>' +
        '<input type="range" class="set-range" id="sopRadius" min="0" max="40" step="1" value="' + this._esc(radius) + '"></div>' +
      '<div class="muted" style="margin:12px 0 4px;font-weight:700;color:#bae6fd;">Icone evidenziate</div>' +
      '<div class="set-row"><span class="lbl">Forma icona evidenziata</span><select class="set-input" id="sopActiveShape">' +
        this._options([['rounded', 'Arrotondata'], ['circle', 'Cerchio'], ['square', 'Quadrata']], activeShape) +
      '</select></div>' +
      '<div class="set-row"><span class="lbl">Raggio icona evidenziata <b id="sopActiveRadiusVal">' + this._esc(activeRadius) + ' px</b></span>' +
        '<input type="range" class="set-range" id="sopActiveRadius" min="0" max="40" step="1" value="' + this._esc(activeRadius) + '"></div>' +
      '<div class="set-row"><span class="lbl">Spessore bordo icona <b id="sopActiveBorderWidthVal">' + this._esc(activeBorderWidth) + ' px</b></span>' +
        '<input type="range" class="set-range" id="sopActiveBorderWidth" min="0" max="6" step="1" value="' + this._esc(activeBorderWidth) + '"></div>' +
      '<div class="muted" style="margin:12px 0 4px;font-weight:700;color:#bae6fd;">Dimensioni widget sidebar</div>' +
      '<div class="set-row"><span class="lbl">Orologio <b id="sopClockScaleVal">' + this._esc(clockScale) + '%</b></span>' +
        '<input type="range" class="set-range" id="sopClockScale" min="60" max="150" step="5" value="' + this._esc(clockScale) + '"></div>' +
      '<div class="set-row"><span class="lbl">Meteo <b id="sopWeatherScaleVal">' + this._esc(weatherScale) + '%</b></span>' +
        '<input type="range" class="set-range" id="sopWeatherScale" min="60" max="150" step="5" value="' + this._esc(weatherScale) + '"></div>' +
      '<div class="set-row"><span class="lbl">Agenda <b id="sopAgendaScaleVal">' + this._esc(agendaScale) + '%</b></span>' +
        '<input type="range" class="set-range" id="sopAgendaScale" min="60" max="150" step="5" value="' + this._esc(agendaScale) + '"></div>' +
      '<div class="muted" style="margin:12px 0 4px;font-weight:700;color:#bae6fd;">Disposizione blocchi sidebar</div>' +
      '<div class="set-row"><span class="lbl">Orologio e meteo</span><select class="set-input" id="sopInfoPos">' +
        this._options([['top', 'In alto'], ['bottom', 'In basso']], infoPos) +
      '</select></div>' +
      '<div class="set-row"><span class="lbl">Agenda</span><select class="set-input" id="sopAgendaPos">' +
        this._options([['bottom', 'In basso'], ['top', 'In alto']], agendaPos) +
      '</select></div>' +
      '<div class="set-row"><span class="lbl">Effetto rilievo (ombra)</span><label class="switch"><input type="checkbox" id="sopEmboss"' + (s.emboss !== false ? ' checked' : '') + '><span class="switch-ui"></span></label></div>' +
      '<div class="set-row"><span class="lbl">Posizione orologio mini</span><select class="set-input" id="sopMiniClockPos">' +
        this._options([['above', 'Sopra il meteo'], ['below', 'Sotto il meteo']], s.miniClockPosition === 'below' ? 'below' : 'above') +
      '</select></div>' +
      '<div class="set-checks">' +
        '<label class="set-check"><input type="checkbox" id="sopClock"' + (s.showClock ? ' checked' : '') + '><span>Orologio e saluto (large)</span></label>' +
        '<label class="set-check"><input type="checkbox" id="sopMiniClock"' + (s.showMiniClock ? ' checked' : '') + '><span>Orologio/data mini (minimal)</span></label>' +
        '<label class="set-check"><input type="checkbox" id="sopWeather"' + (s.showWeather ? ' checked' : '') + '><span>Meteo</span></label>' +
        '<label class="set-check"><input type="checkbox" id="sopSun"' + (s.showSun ? ' checked' : '') + '><span>Alba / tramonto</span></label>' +
        '<label class="set-check"><input type="checkbox" id="sopAgenda"' + (s.showAgenda ? ' checked' : '') + '><span>Agenda</span></label>' +
      '</div>';

    const get = id => body.querySelector('#' + id);
    const on = (id, ev, fn) => { const el = get(id); if (el) el.addEventListener(ev, fn); };
    const commitShared = fn => this._commitDoc('shared', fn);

    on('sopEnabled', 'change', e => commitShared(st => { st.sidebar.enabled = !!e.target.checked; }));
    on('sopFormat', 'change', e => {
      const v = e.target.value;
      commitShared(st => {
        if (v === 'auto') {
          st.sidebar.autoFormat = true;
        } else {
          st.sidebar.autoFormat = false;
          st.sidebar.format = v === 'large' ? 'large' : 'minimal';
        }
      });
    });
    const navViewSel = get('sopNavView');
    const navTextRows = get('sopNavTextRows');
    const syncNavTextRows = () => {
      if (navTextRows) navTextRows.style.display = navViewSel && navViewSel.value === 'text' ? '' : 'none';
    };
    on('sopNavView', 'change', e => {
      const v = ['both', 'icons', 'text'].indexOf(e.target.value) >= 0 ? e.target.value : 'both';
      commitShared(st => { st.sidebar.navView = v; });
      syncNavTextRows();
    });
    on('sopNavTextWeight', 'change', e => {
      const raw = Math.round(Number(e.target.value));
      commitShared(st => { st.sidebar.navTextWeight = [300, 400, 500, 600, 700, 800, 900].indexOf(raw) >= 0 ? raw : 500; });
    });
    on('sopNavTextUpper', 'change', e => commitShared(st => { st.sidebar.navTextUpper = e.target.value === 'upper'; }));
    on('sopNavTextFont', 'change', e => {
      const v = String(e.target.value || 'inherit');
      commitShared(st => { st.sidebar.navTextFont = v || 'inherit'; });
    });
    const navSizeEl = get('sopNavTextSize');
    const navSizeLab = get('sopNavTextSizeVal');
    if (navSizeEl) navSizeEl.addEventListener('input', () => {
      const v = Math.round(clamp(Number(navSizeEl.value), 0, 28));
      if (navSizeLab) navSizeLab.textContent = v > 0 ? (v + ' px') : 'Auto';
      commitShared(st => { st.sidebar.navTextSize = v; });
    });
    const navGapEl = get('sopNavTextGap');
    const navGapLab = get('sopNavTextGapVal');
    if (navGapEl) navGapEl.addEventListener('input', () => {
      const v = Math.round(clamp(Number(navGapEl.value), 0, 32));
      if (navGapLab) navGapLab.textContent = v + ' px';
      commitShared(st => { st.sidebar.navTextGap = v; });
    });
    on('sopInfoPos', 'change', e => commitShared(st => { st.sidebar.infoPosition = e.target.value === 'bottom' ? 'bottom' : 'top'; }));
    on('sopAgendaPos', 'change', e => commitShared(st => { st.sidebar.agendaPosition = e.target.value === 'top' ? 'top' : 'bottom'; }));
    on('sopPosition', 'change', e => commitShared(st => {
      const v = e.target.value;
      st.sidebar.position = ['left', 'right', 'top', 'bottom'].indexOf(v) >= 0 ? v : 'left';
    }));
    on('sopPhonePosition', 'change', e => commitShared(st => {
      const v = e.target.value;
      st.sidebar.phonePosition = ['auto', 'top', 'bottom'].indexOf(v) >= 0 ? v : 'auto';
    }));
    on('sopAlign', 'change', e => commitShared(st => {
      const v = e.target.value;
      st.sidebar.align = ['top', 'center', 'bottom'].indexOf(v) >= 0 ? v : 'center';
    }));
    on('sopTheme', 'change', e => commitShared(st => {
      st.sidebar.theme = SIDEBAR_THEMES.some(t => t.id === e.target.value) ? e.target.value : 'glass';
    }));

    const bindRange = (id, valId, suffix, fn) => {
      const el = get(id);
      const lab = get(valId);
      if (!el) return;
      el.addEventListener('input', () => {
        if (lab) lab.textContent = el.value + suffix;
        commitShared(st => fn(st, Number(el.value)));
      });
    };
    bindRange('sopSize', 'sopSizeVal', ' px', (st, v) => { st.sidebar.size = clamp(v, 36, 96); });
    bindRange('sopGap', 'sopGapVal', ' px', (st, v) => { st.sidebar.gap = clamp(v, 0, 40); });
    bindRange('sopTransparency', 'sopTransparencyVal', '%', (st, v) => { st.sidebar.opacity = 100 - clamp(v, 0, 100); });
    bindRange('sopBorderWidth', 'sopBorderWidthVal', ' px', (st, v) => { st.sidebar.borderWidth = Math.round(clamp(v, 0, 8)); });
    bindRange('sopRadius', 'sopRadiusVal', ' px', (st, v) => { st.sidebar.radius = Math.round(clamp(v, 0, 40)); });
    on('sopActiveShape', 'change', e => {
      const v = ['rounded', 'circle', 'square'].indexOf(e.target.value) >= 0 ? e.target.value : 'rounded';
      commitShared(st => { st.sidebar.activeShape = v; });
    });
    bindRange('sopActiveRadius', 'sopActiveRadiusVal', ' px', (st, v) => { st.sidebar.activeRadius = Math.round(clamp(v, 0, 40)); });
    bindRange('sopActiveBorderWidth', 'sopActiveBorderWidthVal', ' px', (st, v) => { st.sidebar.activeBorderWidth = Math.round(clamp(v, 0, 6)); });
    bindRange('sopClockScale', 'sopClockScaleVal', '%', (st, v) => { st.sidebar.clockScale = Math.round(clamp(v, 60, 150)); });
    bindRange('sopWeatherScale', 'sopWeatherScaleVal', '%', (st, v) => { st.sidebar.weatherScale = Math.round(clamp(v, 60, 150)); });
    bindRange('sopAgendaScale', 'sopAgendaScaleVal', '%', (st, v) => { st.sidebar.agendaScale = Math.round(clamp(v, 60, 150)); });
    on('sopBorderColor', 'change', e => {
      const v = String(e.target.value || '').trim();
      if (isHexColor(v)) commitShared(st => { st.sidebar.borderColor = v; });
    });
    on('sopBorderColorReset', 'click', () => {
      const inp = get('sopBorderColor');
      if (inp) inp.value = '#94a3b8';
      commitShared(st => { st.sidebar.borderColor = ''; });
    });
    on('sopEmboss', 'change', e => commitShared(st => { st.sidebar.emboss = !!e.target.checked; }));

    on('sopClock', 'change', e => commitShared(st => { st.sidebar.showClock = !!e.target.checked; }));
    on('sopMiniClock', 'change', e => commitShared(st => { st.sidebar.showMiniClock = !!e.target.checked; }));
    on('sopMiniClockPos', 'change', e => commitShared(st => { st.sidebar.miniClockPosition = e.target.value === 'below' ? 'below' : 'above'; }));
    on('sopWeather', 'change', e => commitShared(st => { st.sidebar.showWeather = !!e.target.checked; }));
    on('sopSun', 'change', e => commitShared(st => { st.sidebar.showSun = !!e.target.checked; }));
    on('sopAgenda', 'change', e => {
      const onNow = !!e.target.checked;
      commitShared(st => { st.sidebar.showAgenda = onNow; });
      if (onNow) this._loadAgenda(true);
    });
  }

  _openSettings(preserveScroll, tab) {
    if (!this._isAdmin()) return;
    if (tab && SETTINGS_TABS.some(t => t[0] === tab)) this._settingsTab = tab;
    else if (!preserveScroll) this._settingsTab = 'theme';
    const mb = this._q('mbody');
    const scroll = preserveScroll && mb ? mb.scrollTop : 0;
    this._openModal('Impostazioni dashboard', this._settingsHtml(), { kind: 'settings', panelClass: 'wide settings-panel' });
    this._bindSettings();
    if (this._settingsTab === 'users') this._loadHaUsers(false);
    if (scroll) {
      requestAnimationFrame(() => {
        const b = this._q('mbody');
        if (b) b.scrollTop = scroll;
      });
    }
  }

  _bindSettings() {
    const body = this._q('mbody');
    if (!body || !this._isAdmin()) return;
    const get = id => body.querySelector('#' + id);
    const on = (id, ev, fn) => { const el = get(id); if (el) el.addEventListener(ev, fn); };
    const commitShared = fn => this._commitDoc('shared', fn);
    const commitPage = fn => this._commitDoc('page', fn);

    body.querySelectorAll('[data-set-tab]').forEach(btn => {
      btn.addEventListener('click', () => {
        const tab = btn.getAttribute('data-set-tab');
        if (!SETTINGS_TABS.some(t => t[0] === tab)) return;
        this._settingsTab = tab;
        body.querySelectorAll('[data-set-tab]').forEach(b => {
          const active = b === btn;
          b.classList.toggle('active', active);
          b.setAttribute('aria-selected', active ? 'true' : 'false');
          b.tabIndex = active ? 0 : -1;
        });
        body.querySelectorAll('[data-set-panel]').forEach(panel => {
          panel.hidden = panel.getAttribute('data-set-panel') !== tab;
        });
        if (tab === 'users') {
          this._renderDefaultUsersList();
          this._loadHaUsers(false);
        }
        const mb = this._q('mbody');
        if (mb) mb.scrollTop = 0;
      });
    });

    on('setSbEnabled', 'change', e => commitShared(s => { s.sidebar.enabled = !!e.target.checked; }));
    on('setSbFormat', 'change', e => {
      const v = e.target.value;
      commitShared(s => {
        if (v === 'auto') {
          s.sidebar.autoFormat = true;
        } else {
          s.sidebar.autoFormat = false;
          s.sidebar.format = v === 'large' ? 'large' : 'minimal';
        }
      });
      this._openSettings(true);
    });
    on('setSbPosition', 'change', e => commitShared(s => {
      const v = e.target.value;
      s.sidebar.position = ['left', 'right', 'top', 'bottom'].indexOf(v) >= 0 ? v : 'left';
    }));
    on('setSbAlign', 'change', e => commitShared(s => {
      const v = e.target.value;
      s.sidebar.align = ['top', 'center', 'bottom'].indexOf(v) >= 0 ? v : 'center';
    }));
    on('setSbTheme', 'change', e => commitShared(s => {
      s.sidebar.theme = SIDEBAR_THEMES.some(t => t.id === e.target.value) ? e.target.value : 'glass';
    }));

    const bindRangeShared = (id, valId, suffix, fn) => {
      const el = get(id);
      const val = get(valId);
      if (!el) return;
      el.addEventListener('input', () => { if (val) val.textContent = el.value + suffix; });
      el.addEventListener('change', () => { commitShared(s => fn(s, Number(el.value))); });
    };
    bindRangeShared('setSbSize', 'setSbSizeVal', ' px', (s, v) => { s.sidebar.size = clamp(v, 36, 96); });
    bindRangeShared('setSbGap', 'setSbGapVal', ' px', (s, v) => { s.sidebar.gap = clamp(v, 0, 40); });
    bindRangeShared('setSbOpacity', 'setSbOpacityVal', '%', (s, v) => { s.sidebar.opacity = clamp(v, 20, 100); });

    on('setSbShowClock', 'change', e => commitShared(s => { s.sidebar.showClock = !!e.target.checked; }));
    on('setSbShowWeather', 'change', e => commitShared(s => { s.sidebar.showWeather = !!e.target.checked; }));
    on('setSbShowSun', 'change', e => commitShared(s => { s.sidebar.showSun = !!e.target.checked; }));
    on('setSbShowAgenda', 'change', e => {
      const onNow = !!e.target.checked;
      commitShared(s => { s.sidebar.showAgenda = onNow; });
      if (onNow) this._loadAgenda(true);
    });

    body.querySelectorAll('.sb-item-on').forEach(cb => {
      cb.addEventListener('change', () => {
        const id = cb.getAttribute('data-key');
        commitShared(s => {
          const it = (s.sidebar.items || []).find(x => x.id === id);
          if (it) it.enabled = !!cb.checked;
        });
      });
    });
    const moveItem = (id, dir) => {
      commitShared(s => {
        const arr = s.sidebar.items || [];
        const i = arr.findIndex(x => x.id === id);
        const j = i + dir;
        if (i < 0 || j < 0 || j >= arr.length) return;
        const tmp = arr[i]; arr[i] = arr[j]; arr[j] = tmp;
      });
      this._openSettings(true);
    };
    body.querySelectorAll('[data-sb-up]').forEach(b => b.addEventListener('click', () => moveItem(b.getAttribute('data-sb-up'), -1)));
    body.querySelectorAll('[data-sb-down]').forEach(b => b.addEventListener('click', () => moveItem(b.getAttribute('data-sb-down'), 1)));

    const calSel = get('setCalendars');
    if (calSel) calSel.addEventListener('change', () => {
      const sel = Array.from(calSel.selectedOptions || []).map(o => o.value).filter(Boolean);
      commitShared(s => { s.agenda.calendars = sel; });
      this._loadAgenda(true);
    });
    on('setWeather', 'change', e => commitShared(s => { s.sidebar.weatherEntity = String(e.target.value || '').trim(); }));
    on('setSun', 'change', e => commitShared(s => { s.sidebar.sunEntity = String(e.target.value || '').trim(); }));
    on('setAuto', 'change', e => this._setAuto(!!e.target.checked));

    const commitFx = fn => {
      commitShared(s => {
        if (!s.effects || typeof s.effects !== 'object') s.effects = {};
        fn(s.effects);
      });
      if (this._shared && this._shared.effects) this._saveEffectsGlobal(this._shared.effects);
    };
    on('setFxEnabled', 'change', e => commitFx(fx => { fx.transitionEnabled = !!e.target.checked; }));
    on('setFxEffect', 'change', e => {
      const v = NAV_EFFECTS.indexOf(e.target.value) >= 0 ? e.target.value : 'slide';
      commitFx(fx => { fx.effect = v; fx.effectIn = v; fx.effectOut = v; });
    });
    const fxDurEl = get('setFxDuration');
    const fxDurLab = get('setFxDurationVal');
    if (fxDurEl) {
      fxDurEl.addEventListener('input', () => { if (fxDurLab) fxDurLab.textContent = fxDurEl.value + ' ms'; });
      fxDurEl.addEventListener('change', () => {
        const v = Math.round(clamp(Number(fxDurEl.value) || 300, 150, 3000));
        fxDurEl.value = String(v);
        if (fxDurLab) fxDurLab.textContent = v + ' ms';
        commitFx(fx => { fx.duration = v; });
      });
    }
    on('setFxOverrideMotion', 'change', e => commitFx(fx => { fx.overrideReducedMotion = !!e.target.checked; }));
    on('setFxGestures', 'change', e => commitFx(fx => { fx.gestureEnabled = !!e.target.checked; }));
    on('setFxHoriz', 'change', e => commitFx(fx => { fx.gestureHorizontal = !!e.target.checked; }));
    on('setFxVert', 'change', e => commitFx(fx => { fx.gestureVertical = !!e.target.checked; }));
    on('setFxMouse', 'change', e => commitFx(fx => { fx.gestureMouse = !!e.target.checked; }));
    const fxThEl = get('setFxThreshold');
    const fxThLab = get('setFxThresholdVal');
    if (fxThEl) {
      fxThEl.addEventListener('input', () => { if (fxThLab) fxThLab.textContent = fxThEl.value + ' px'; });
      fxThEl.addEventListener('change', () => {
        const v = Math.round(clamp(Number(fxThEl.value) || 80, 70, 500));
        fxThEl.value = String(v);
        if (fxThLab) fxThLab.textContent = v + ' px';
        commitFx(fx => { fx.gestureThreshold = v; });
      });
    }

    on('setKioskEnabled', 'change', e => {
      if (!this._isAdmin()) return;
      const onNow = !!e.target.checked;
      const cur = this._globalKiosk || this._shared.kiosk || { enabled: false, mode: 'all' };
      const k = { enabled: onNow, mode: cur.mode === 'non_admin' ? 'non_admin' : 'all' };
      commitShared(s => { s.kiosk = { enabled: k.enabled, mode: k.mode }; });
      this._saveKioskGlobal(k);
    });
    on('setKioskMode', 'change', e => {
      if (!this._isAdmin()) return;
      const cur = this._globalKiosk || this._shared.kiosk || { enabled: false, mode: 'all' };
      const k = { enabled: !!cur.enabled, mode: e.target.value === 'non_admin' ? 'non_admin' : 'all' };
      commitShared(s => { s.kiosk = { enabled: k.enabled, mode: k.mode }; });
      this._saveKioskGlobal(k);
    });
    on('setDefaultAll', 'change', e => {
      if (!this._isAdmin()) return;
      this._globalDefaultAll = !!e.target.checked;
      this._renderDefaultUsersList();
      this._saveDefaultUsers(this._globalDefaultUsers, this._globalDefaultAll);
    });
    const usersList = get('setDefaultUsersList');
    if (usersList) usersList.addEventListener('change', e => {
      if (!this._isAdmin()) return;
      const cb = e.target && e.target.closest ? e.target.closest('input[data-default-user]') : null;
      if (!cb || cb.disabled) return;
      const uid = cb.getAttribute('data-default-user');
      if (!uid) return;
      const set = new Set(this._globalDefaultUsers);
      if (cb.checked) set.add(uid); else set.delete(uid);
      this._globalDefaultUsers = Array.from(set);
      this._saveDefaultUsers(this._globalDefaultUsers, false);
    });

    const bindRangeSharedTheme = (id, valId, suffix, fn) => {
      const el = get(id);
      const val = get(valId);
      if (!el) return;
      el.addEventListener('input', () => { if (val) val.textContent = el.value + suffix; });
      el.addEventListener('change', () => { commitShared(s => fn(s, Number(el.value))); });
    };
    bindRangeSharedTheme('setThemeRadius', 'setThemeRadiusVal', ' px', (s, v) => { s.theme.radius = clamp(v, 1, 40); });
    on('setBorderEnabled', 'change', e => commitShared(s => { s.theme.borderEnabled = !!e.target.checked; }));
    bindRangeSharedTheme('setBorderOpacity', 'setBorderOpacityVal', '%', (s, v) => { s.theme.borderOpacity = clamp(v, 0, 100); });
    bindRangeSharedTheme('setGlass', 'setGlassVal', '%', (s, v) => { s.theme.glass = clamp(v, 40, 100); });
    on('setAccent', 'change', e => {
      const v = String(e.target.value || '').trim();
      if (isHexColor(v)) commitShared(s => { s.theme.accent = v; });
    });

    const bindRangePage = (id, valId, suffix, fn) => {
      const el = get(id);
      const val = get(valId);
      if (!el) return;
      el.addEventListener('input', () => {
        if (val) val.textContent = el.value + suffix;
        commitPage(p => fn(p, Number(el.value)));
      });
    };
    bindRangePage('setBgPageTransparency', 'setBgPageTransparencyVal', '%', (p, v) => { p.canvas.backgroundTransparency = clamp(v, 0, 100); });

    body.querySelectorAll('[data-bg-pick]').forEach(b => b.addEventListener('click', () => {
      const kind = b.getAttribute('data-bg-kind');
      const id = b.getAttribute('data-bg-pick');
      if (kind !== 'page') return;
      const p = (this._shared.backgrounds.page || []).find(x => x.id === id);
      if (!p) return;
      commitPage(page => { page.canvas.background = p.url; page.canvas.backgroundPreset = p.id; });
      this._openSettings(true);
    }));
    body.querySelectorAll('[data-bg-none]').forEach(b => b.addEventListener('click', () => {
      if (b.getAttribute('data-bg-none') !== 'page') return;
      commitPage(page => { page.canvas.background = ''; page.canvas.backgroundPreset = ''; });
      this._openSettings(true);
    }));
    body.querySelectorAll('[data-bg-del]').forEach(b => b.addEventListener('click', () => {
      this._deleteBgPreset(b.getAttribute('data-bg-kind'), b.getAttribute('data-bg-del'));
    }));
    on('setBgPageAdd', 'click', () => {
      const urlEl = get('setBgPageUrl');
      if (!String(urlEl ? urlEl.value : '').trim()) {
        const fileEl = get('setBgPageFile');
        if (fileEl) fileEl.click();
        return;
      }
      this._addBgPreset('page');
    });
    on('setBgCardAdd', 'click', () => {
      const urlEl = get('setBgCardUrl');
      if (!String(urlEl ? urlEl.value : '').trim()) {
        const fileEl = get('setBgCardFile');
        if (fileEl) fileEl.click();
        return;
      }
      this._addBgPreset('card');
    });
    [['setBgPageFile', 'page'], ['setBgCardFile', 'card']].forEach(pair => {
      on(pair[0], 'change', e => {
        const file = e.target.files && e.target.files[0];
        e.target.value = '';
        if (file) this._addBgFile(pair[1], file);
      });
    });
    ['setBgPageUrl', 'setBgPageLabel', 'setBgCardUrl', 'setBgCardLabel'].forEach(id => {
      const el = get(id);
      if (el) el.addEventListener('keydown', e => {
        if (e.key === 'Enter') {
          e.preventDefault();
          this._addBgPreset(id.indexOf('Page') >= 0 ? 'page' : 'card');
        }
      });
    });

  }

  _haUrl(path) {
    const p = String(path || '');
    if (!p || /^https?:\/\//i.test(p)) return p;
    const h = this._hass || {};
    try {
      if (typeof h.hassUrl === 'function') {
        const u = h.hassUrl(p);
        if (u) return u;
      } else if (typeof h.hassUrl === 'string' && h.hassUrl) {
        return h.hassUrl.replace(/\/+$/, '') + '/' + p.replace(/^\/+/, '');
      }
    } catch (e) {}
    return p;
  }

  _uploadBgFile(file) {
    const upload = () => {
      if (typeof fetch !== 'function' || typeof FormData === 'undefined') {
        return Promise.reject(new Error('Upload non disponibile'));
      }
      const auth = this._hass && this._hass.auth && this._hass.auth.data;
      const token = auth && auth.access_token;
      const fd = new FormData();
      fd.append('file', file);
      const headers = token ? { Authorization: 'Bearer ' + token } : {};
      return fetch(this._haUrl('/api/image/upload'), { method: 'POST', headers: headers, body: fd })
        .then(res => {
          if (!res || !res.ok) throw new Error('HTTP ' + (res ? res.status : ''));
          return res.json();
        })
        .then(data => {
          const root = data && data.data ? data.data : data;
          const id = root && (root.id || root.image_id);
          if (!id) throw new Error('Risposta upload non valida');
          return '/api/image/serve/' + encodeURIComponent(String(id)) + '/original';
        });
    };
    return upload().catch(() => compressBgImage(file, 1600, 0.8).then(blob => {
      if (!blob) throw new Error('Compressione non riuscita');
      const id = uid('img');
      return bgDbSet(id, blob).then(() => BG_IDB_PREFIX + id);
    }));
  }

  _addBgFile(kind, file, opts) {
    opts = opts || {};
    if (!file) return;
    const widgetMode = !!opts.widgetId && this._modalKind === 'widget';
    const errEl = widgetMode
      ? this._q('wgBgErr')
      : this._q(kind === 'page' ? 'setBgPageErr' : 'setBgCardErr');
    if (file.type && file.type.indexOf('image/') !== 0) {
      if (errEl) errEl.textContent = 'Seleziona un file immagine valido.';
      return;
    }
    const list = (this._shared && this._shared.backgrounds && this._shared.backgrounds[kind]) || [];
    if (list.length >= 50) {
      if (errEl) errEl.textContent = 'Limite di 50 sfondi raggiunto.';
      return;
    }
    if (errEl) errEl.textContent = 'Caricamento immagine…';
    this._uploadBgFile(file).then(url => {
      if (!validBgUrl(url)) throw new Error('Riferimento immagine non valido');
      let label = '';
      if (!widgetMode) {
        const labelEl = this._q(kind === 'page' ? 'setBgPageLabel' : 'setBgCardLabel');
        if (labelEl) label = String(labelEl.value || '').trim();
      }
      if (!label) label = String(file.name || 'Sfondo').replace(/\.[^.]+$/, '').trim();
      label = (label || 'Sfondo').slice(0, 60);
      let newId = '';
      this._commitDoc('shared', s => {
        if (!Array.isArray(s.backgrounds[kind])) s.backgrounds[kind] = [];
        newId = uid('bg');
        s.backgrounds[kind].push({ id: newId, label: label, url: url });
      });
      if (opts.widgetId) {
        this._commitDoc('page', p => {
          const it = (p.instances || []).find(x => x.id === opts.widgetId);
          if (!it) return;
          it.config = Object.assign({}, it.config || {}, { background: url, backgroundPreset: newId });
        });
        if (this._modalKind === 'widget') {
          this._widgetTab = 'look';
          this._openWidgetSettings(opts.widgetId);
        }
      } else {
        if (kind === 'page') {
          this._commitDoc('page', p => {
            p.canvas.background = url;
            p.canvas.backgroundPreset = newId;
          });
        }
        this._openSettings(true);
      }
    }).catch(err => {
      if (errEl) errEl.textContent = 'Caricamento non riuscito: ' + (err && err.message ? err.message : 'immagine non valida');
    });
  }

  _addBgPreset(kind) {
    const prefix = kind === 'page' ? 'setBgPage' : 'setBgCard';
    const urlEl = this._q(prefix + 'Url');
    const labelEl = this._q(prefix + 'Label');
    const errEl = this._q(prefix + 'Err');
    const rawUrl = urlEl ? urlEl.value : '';
    const url = validBgUrl(rawUrl);
    if (!url) {
      if (errEl) errEl.textContent = 'Inserisci un percorso /local/... o un URL http(s) valido. Le immagini base64 non sono supportate.';
      if (urlEl) urlEl.focus();
      return;
    }
    const labelRaw = labelEl ? labelEl.value.trim() : '';
    let label = labelRaw ? labelRaw.slice(0, 60) : '';
    if (!label) {
      const parts = url.split('/').filter(Boolean);
      label = parts.length ? decodeSafe(parts[parts.length - 1]).slice(0, 60) : 'Sfondo';
    }
    const id = uid('bg');
    this._commitDoc('shared', s => {
      if (!Array.isArray(s.backgrounds[kind])) s.backgrounds[kind] = [];
      s.backgrounds[kind].push({ id: id, label: label, url: url });
    });
    if (kind === 'page') {
      this._commitDoc('page', p => {
        p.canvas.background = url;
        p.canvas.backgroundPreset = id;
      });
    }
    this._openSettings(true);
  }

  _deleteBgPreset(kind, id) {
    if (!id) return;
    const list = (this._shared && this._shared.backgrounds && this._shared.backgrounds[kind]) || [];
    const target = list.find(p => p.id === id);
    this._commitDoc('shared', s => {
      if (Array.isArray(s.backgrounds[kind])) {
        s.backgrounds[kind] = s.backgrounds[kind].filter(p => p.id !== id);
      }
    });
    if (kind === 'page' && this._state.canvas.backgroundPreset === id) {
      this._commitDoc('page', p => {
        p.canvas.background = '';
        p.canvas.backgroundPreset = '';
      });
    }
    const url = target ? validBgUrl(target.url) : '';
    if (url.indexOf(BG_IDB_PREFIX) === 0) {
      const allBg = (this._shared && this._shared.backgrounds) || {};
      let stillUsed = ['page', 'card'].some(k =>
        (allBg[k] || []).some(p => p && p.url === url)
      );
      if (!stillUsed && this._state) {
        stillUsed = ((this._state.canvas && this._state.canvas.background) || '') === url ||
          (this._state.instances || []).some(it => ((it.config && it.config.background) || '') === url);
      }
      if (!stillUsed) {
        const objUrl = this._bgObjUrls[url];
        if (objUrl) {
          try { URL.revokeObjectURL(objUrl); } catch (e) {}
        }
        delete this._bgObjUrls[url];
        delete this._bgLoads[url];
        bgDbDel(url.slice(BG_IDB_PREFIX.length));
      }
    }
    this._openSettings(true);
  }

  _openConfirm(title, text, fn) {
    this._openModal(title,
      '<div class="confirm-text">' + this._esc(text) + '</div>' +
      '<div class="set-actions">' +
        '<button type="button" class="mini" data-close>Annulla</button>' +
        '<button type="button" class="mini danger" id="confirmOk">Conferma</button>' +
      '</div>', { kind: 'confirm' });
    const ok = this._q('confirmOk');
    if (ok) ok.addEventListener('click', () => {
      this._closeModal();
      fn();
    });
  }

  _openExport() {
    if (!this._isAdmin()) return;
    let json = '{}';
    this._openModal('Esporta impostazioni',
      '<div class="muted" style="margin-bottom:8px;">Copia il JSON per backup o trasferimento su un’altra installazione.</div>' +
      '<textarea class="set-textarea" id="expJson" readonly>Caricamento…</textarea>' +
      '<div class="set-actions">' +
        '<button type="button" class="mini primary" id="expCopy" disabled>Copia negli appunti</button>' +
        '<button type="button" class="mini" data-close>Chiudi</button>' +
      '</div>', { kind: 'export' });
    this._buildExportPayload().then(payload => {
      json = JSON.stringify(payload, null, 2);
      const ta = this._q('expJson');
      if (ta) ta.value = json;
      const cp = this._q('expCopy');
      if (cp) cp.disabled = false;
    }).catch(err => {
      const ta = this._q('expJson');
      if (ta) ta.value = (err && err.message) || 'Esportazione non riuscita.';
    });
    const copy = this._q('expCopy');
    if (copy) copy.addEventListener('click', () => {
      const ta = this._q('expJson');
      if (!ta) return;
      ta.focus();
      ta.select();
      let ok = false;
      try { ok = document.execCommand && document.execCommand('copy'); } catch (e) { ok = false; }
      if (!ok && navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(json).then(() => { copy.textContent = 'Copiato'; }).catch(() => { copy.textContent = 'Seleziona e copia manualmente'; });
      } else {
        copy.textContent = ok ? 'Copiato' : 'Seleziona e copia manualmente';
      }
    });
  }

  _openImport() {
    if (!this._isAdmin()) return;
    this._openModal('Importa impostazioni',
      '<div class="muted" style="margin-bottom:8px;">Incolla un JSON esportato. Verranno ripristinati documento condiviso e schede presenti nel file.</div>' +
      '<textarea class="set-textarea" id="impJson" placeholder="{ &quot;shared&quot;: { … }, &quot;pages&quot;: { … } }"></textarea>' +
      '<div class="err" id="impErr"></div>' +
      '<div class="set-actions">' +
        '<button type="button" class="mini primary" id="impApply">Importa</button>' +
        '<button type="button" class="mini" data-close>Annulla</button>' +
      '</div>', { kind: 'import' });
    const apply = this._q('impApply');
    if (apply) apply.addEventListener('click', () => {
      const ta = this._q('impJson');
      const err = this._q('impErr');
      if (!ta) return;
      let obj = null;
      try { obj = JSON.parse(ta.value); } catch (e) { obj = null; }
      if (!obj || typeof obj !== 'object') {
        if (err) err.textContent = 'JSON non valido.';
        return;
      }
      apply.disabled = true;
      this._importJsonObject(obj).then(ok => {
        apply.disabled = false;
        if (!ok) {
          if (err) err.textContent = 'Il JSON non contiene un documento “shared”, “pages” o “page” riconoscibile.';
          return;
        }
        this._closeModal();
        this._openSettings();
      }).catch(() => {
        apply.disabled = false;
        if (err) err.textContent = 'Importazione non riuscita.';
      });
    });
  }

  _ensureFontLinks() {
    try {
      if (typeof document === 'undefined' || !document.head) return;
      if (!document.getElementById('ad-vt-styles')) {
        const vst = document.createElement('style');
        vst.id = 'ad-vt-styles';
        vst.textContent =
          "::view-transition-group(root){animation:none !important;}" +
          "::view-transition-old(root),::view-transition-new(root){animation-duration:var(--ad-vt-dur,300ms) !important;animation-timing-function:cubic-bezier(0.22,1,0.36,1) !important;animation-fill-mode:both !important;}" +
          "html.ad-vt-fade::view-transition-old(root){animation-name:ad-vt-old-fade;}" +
          "html.ad-vt-fade::view-transition-new(root){animation-name:ad-vt-new-fade;}" +
          "html.ad-vt-fwd.ad-vt-fx-slide::view-transition-old(root){animation-name:ad-vt-old-slide-left;}" +
          "html.ad-vt-fwd.ad-vt-fx-slide::view-transition-new(root){animation-name:ad-vt-new-slide-right;}" +
          "html.ad-vt-back.ad-vt-fx-slide::view-transition-old(root){animation-name:ad-vt-old-slide-right;}" +
          "html.ad-vt-back.ad-vt-fx-slide::view-transition-new(root){animation-name:ad-vt-new-slide-left;}" +
          "html.ad-vt-fwd.ad-vt-fx-slide-fade::view-transition-old(root){animation-name:ad-vt-old-slide-fade-left;}" +
          "html.ad-vt-fwd.ad-vt-fx-slide-fade::view-transition-new(root){animation-name:ad-vt-new-slide-fade-right;}" +
          "html.ad-vt-back.ad-vt-fx-slide-fade::view-transition-old(root){animation-name:ad-vt-old-slide-fade-right;}" +
          "html.ad-vt-back.ad-vt-fx-slide-fade::view-transition-new(root){animation-name:ad-vt-new-slide-fade-left;}" +
          "html.ad-vt-zoom::view-transition-old(root){animation-name:ad-vt-old-zoom;}" +
          "html.ad-vt-zoom::view-transition-new(root){animation-name:ad-vt-new-zoom;}" +
          "html.ad-vt-fade-zoom::view-transition-old(root){animation-name:ad-vt-old-fade-zoom;}" +
          "html.ad-vt-fade-zoom::view-transition-new(root){animation-name:ad-vt-new-fade-zoom;}" +
          "html.ad-vt-fwd.ad-vt-fx-slide-zoom::view-transition-old(root){animation-name:ad-vt-old-slide-zoom-left;}" +
          "html.ad-vt-fwd.ad-vt-fx-slide-zoom::view-transition-new(root){animation-name:ad-vt-new-slide-zoom-right;}" +
          "html.ad-vt-back.ad-vt-fx-slide-zoom::view-transition-old(root){animation-name:ad-vt-old-slide-zoom-right;}" +
          "html.ad-vt-back.ad-vt-fx-slide-zoom::view-transition-new(root){animation-name:ad-vt-new-slide-zoom-left;}" +
          "html.ad-vt-fwd.ad-vt-fx-rotate-fade::view-transition-old(root){animation-name:ad-vt-old-rotate-left;}" +
          "html.ad-vt-fwd.ad-vt-fx-rotate-fade::view-transition-new(root){animation-name:ad-vt-new-rotate-right;}" +
          "html.ad-vt-back.ad-vt-fx-rotate-fade::view-transition-old(root){animation-name:ad-vt-old-rotate-right;}" +
          "html.ad-vt-back.ad-vt-fx-rotate-fade::view-transition-new(root){animation-name:ad-vt-new-rotate-left;}" +
          "html.ad-vt-fwd.ad-vt-fx-push-back::view-transition-old(root){animation-name:ad-vt-old-push-back-left;}" +
          "html.ad-vt-fwd.ad-vt-fx-push-back::view-transition-new(root){animation-name:ad-vt-new-push-back-right;}" +
          "html.ad-vt-back.ad-vt-fx-push-back::view-transition-old(root){animation-name:ad-vt-old-push-back-right;}" +
          "html.ad-vt-back.ad-vt-fx-push-back::view-transition-new(root){animation-name:ad-vt-new-push-back-left;}" +
          "@keyframes ad-vt-old-fade{from{opacity:1;}to{opacity:0;}}" +
          "@keyframes ad-vt-new-fade{from{opacity:0;}to{opacity:1;}}" +
          "@keyframes ad-vt-old-slide-left{from{transform:translateX(var(--ad-vt-shift,0px));}to{transform:translateX(-100%);}}" +
          "@keyframes ad-vt-new-slide-right{from{transform:translateX(calc(100% + var(--ad-vt-shift,0px)));}to{transform:translateX(0);}}" +
          "@keyframes ad-vt-old-slide-right{from{transform:translateX(var(--ad-vt-shift,0px));}to{transform:translateX(100%);}}" +
          "@keyframes ad-vt-new-slide-left{from{transform:translateX(calc(-100% + var(--ad-vt-shift,0px)));}to{transform:translateX(0);}}" +
          "@keyframes ad-vt-old-slide-fade-left{from{transform:translateX(0);opacity:1;}to{transform:translateX(-60%);opacity:0;}}" +
          "@keyframes ad-vt-new-slide-fade-right{from{transform:translateX(60%);opacity:0;}to{transform:translateX(0);opacity:1;}}" +
          "@keyframes ad-vt-old-slide-fade-right{from{transform:translateX(0);opacity:1;}to{transform:translateX(60%);opacity:0;}}" +
          "@keyframes ad-vt-new-slide-fade-left{from{transform:translateX(-60%);opacity:0;}to{transform:translateX(0);opacity:1;}}" +
          "@keyframes ad-vt-old-zoom{from{transform:scale(1);opacity:1;}to{transform:scale(0.92);opacity:0;}}" +
          "@keyframes ad-vt-new-zoom{from{transform:scale(1.06);opacity:0;}to{transform:scale(1);opacity:1;}}" +
          "@keyframes ad-vt-old-fade-zoom{from{transform:scale(1);opacity:1;}to{transform:scale(0.96);opacity:0;}}" +
          "@keyframes ad-vt-new-fade-zoom{from{transform:scale(1.04);opacity:0;}to{transform:scale(1);opacity:1;}}" +
          "@keyframes ad-vt-old-slide-zoom-left{from{transform:translateX(0) scale(1);opacity:1;}to{transform:translateX(-38%) scale(0.9);opacity:0;}}" +
          "@keyframes ad-vt-new-slide-zoom-right{from{transform:translateX(38%) scale(1.08);opacity:0;}to{transform:translateX(0) scale(1);opacity:1;}}" +
          "@keyframes ad-vt-old-slide-zoom-right{from{transform:translateX(0) scale(1);opacity:1;}to{transform:translateX(38%) scale(0.9);opacity:0;}}" +
          "@keyframes ad-vt-new-slide-zoom-left{from{transform:translateX(-38%) scale(1.08);opacity:0;}to{transform:translateX(0) scale(1);opacity:1;}}" +
          "@keyframes ad-vt-old-rotate-left{from{transform:rotate(0deg) scale(1);opacity:1;}to{transform:rotate(-3deg) scale(0.95);opacity:0;}}" +
          "@keyframes ad-vt-new-rotate-right{from{transform:rotate(3deg) scale(1.05);opacity:0;}to{transform:rotate(0deg) scale(1);opacity:1;}}" +
          "@keyframes ad-vt-old-rotate-right{from{transform:rotate(0deg) scale(1);opacity:1;}to{transform:rotate(3deg) scale(0.95);opacity:0;}}" +
          "@keyframes ad-vt-new-rotate-left{from{transform:rotate(-3deg) scale(1.05);opacity:0;}to{transform:rotate(0deg) scale(1);opacity:1;}}" +
          "@keyframes ad-vt-old-push-back-left{from{transform:translateX(0) scale(1);opacity:1;}to{transform:translateX(-16%) scale(0.9);opacity:0;}}" +
          "@keyframes ad-vt-new-push-back-right{from{transform:translateX(16%) scale(1.04);opacity:0;}to{transform:translateX(0) scale(1);opacity:1;}}" +
          "@keyframes ad-vt-old-push-back-right{from{transform:translateX(0) scale(1);opacity:1;}to{transform:translateX(16%) scale(0.9);opacity:0;}}" +
          "@keyframes ad-vt-new-push-back-left{from{transform:translateX(-16%) scale(1.04);opacity:0;}to{transform:translateX(0) scale(1);opacity:1;}}";
        document.head.appendChild(vst);
      }
      const href = 'https://fonts.googleapis.com/css2?family=Inter:wght@300;400;500;600;700;800;900&family=Roboto:wght@300;400;500;600;700;800;900&family=Montserrat:wght@300;400;500;600;700;800;900&family=Poppins:wght@300;400;500;600;700;800;900&family=Open+Sans:wght@300;400;500;600;700;800&family=Lato:wght@300;400;700;900&family=Oswald:wght@300;400;500;600;700&family=Playfair+Display:wght@400;500;600;700;800;900&family=Orbitron:wght@400;500;600;700;800;900&family=Rajdhani:wght@400;500;600;700&family=Exo+2:wght@400;500;600;700&family=Audiowide&family=Share+Tech+Mono&family=Oxanium:wght@400;500;600;700&family=Michroma&display=swap';
      let link = document.getElementById('ad-google-fonts');
      if (!link) {
        link = document.createElement('link');
        link.id = 'ad-google-fonts';
        link.rel = 'stylesheet';
        document.head.appendChild(link);
      }
      if (link.getAttribute('href') !== href) link.setAttribute('href', href);
      if (!document.getElementById('ad-digital-font-face')) {
        const st = document.createElement('style');
        st.id = 'ad-digital-font-face';
        st.textContent = "@font-face{font-family:'Digital 7';src:local('Digital-7'),local('Digital7'),local('DSEG7 Classic'),local('Orbitron');unicode-range:U+0020-007E;font-display:swap;}";
        document.head.appendChild(st);
      }
    } catch (e) {}
  }

  _renderSkeleton() {
    this._ensureFontLinks();
    let pendingNav = null;
    if (!this._isNavPreview) {
      if (this.isConnected) pendingNav = this._consumeNavTransition(this._cardKey(), window.location.pathname);
      else this._navConsumePending = true;
    }
    if (pendingNav) this._pendingNav = pendingNav;
    this._bindScrollPerf();
    this.shadowRoot.innerHTML = `
      <style>
        @font-face {
          font-family: 'Digital 7';
          src: local('Digital-7'), local('Digital7'), local('DSEG7 Classic'), local('Orbitron');
          unicode-range: U+0020-007E;
          font-display: swap;
        }
        :host {
          --ad-radius: 22px;
          --ad-border-width: 1px;
          --ad-border-strength: 0.7;
          --ad-glass-alpha: 1;
          --ad-accent: #38bdf8;
          --gh-state-color: #38bdf8;
          --gh-state-glow: rgba(56, 189, 248, 0.22);
          --gh-text-primary: #f8fafc;
          --gh-text-secondary: #94a3b8;
          --gh-text-muted: rgba(148, 163, 184, 0.65);
          display: block;
          height: 100%;
          min-height: 0;
          container-type: inline-size;
          color: #eef2f7;
          font-family: var(--paper-font-body1_-_font-family, Roboto, Helvetica, Arial, sans-serif);
          -webkit-tap-highlight-color: transparent;
        }
        :host([data-kiosk="on"]) {
          position: fixed !important;
          inset: 0 !important;
          width: 100vw !important;
          height: 100vh !important;
          height: 100dvh !important;
          min-height: 100vh !important;
          max-height: 100vh !important;
          margin: 0 !important;
          z-index: 50 !important;
        }
        *, *::before, *::after { box-sizing: border-box; }
        button, input, select, textarea { font: inherit; }
        code {
          font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
          font-size: 0.92em;
          color: #bae6fd;
          background: rgba(56, 189, 248, 0.10);
          border: 1px solid rgba(56, 189, 248, 0.18);
          border-radius: 6px;
          padding: 1px 5px;
        }

        .page {
          position: relative;
          width: 100%;
          height: 100%;
          min-height: 0;
          overflow: hidden;
          display: grid;
          gap: 12px;
          padding: 14px;
          background:
            radial-gradient(circle at 18% 12%, rgba(56, 189, 248, 0.10), transparent 46%),
            radial-gradient(circle at 86% 88%, rgba(129, 140, 248, 0.08), transparent 50%),
            linear-gradient(145deg, #070b14 0%, #0b1220 48%, #0d1728 100%);
          background-size: cover;
          background-position: center;
        }
        .page[data-grid="on"]::before {
          content: "";
          position: absolute;
          inset: 0;
          pointer-events: none;
          z-index: 0;
          background-image:
            linear-gradient(rgba(56, 189, 248, 0.085) 1px, transparent 1px),
            linear-gradient(90deg, rgba(56, 189, 248, 0.085) 1px, transparent 1px);
          background-size:
            calc(100% / var(--ad-grid-cols, 10)) calc(100% / var(--ad-grid-rows, 10)),
            calc(100% / var(--ad-grid-cols, 10)) calc(100% / var(--ad-grid-rows, 10));
          opacity: calc(0.75 * var(--ad-grid-opacity, 1));
        }
        .page[data-sb-position="left"] { grid-template-columns: var(--rail-width, 64px) minmax(0, 1fr); grid-template-rows: minmax(0, 1fr); }
        .page[data-sb-position="right"] { grid-template-columns: minmax(0, 1fr) var(--rail-width, 64px); grid-template-rows: minmax(0, 1fr); }
        .page[data-sb-position="top"] { grid-template-columns: minmax(0, 1fr); grid-template-rows: auto minmax(0, 1fr); }
        .page[data-sb-position="bottom"] { grid-template-columns: minmax(0, 1fr); grid-template-rows: minmax(0, 1fr) auto; }
        .page[data-sb-position="right"] .rail { grid-column: 2; grid-row: 1; }
        .page[data-sb-position="right"] .canvas { grid-column: 1; grid-row: 1; }
        .page[data-sb-position="left"] .rail { grid-column: 1; grid-row: 1; }
        .page[data-sb-position="left"] .canvas { grid-column: 2; grid-row: 1; }
        .page[data-sb-position="top"] .rail { grid-column: 1; grid-row: 1; }
        .page[data-sb-position="top"] .canvas { grid-column: 1; grid-row: 2; }
        .page[data-sb-position="bottom"] .rail { grid-column: 1; grid-row: 2; }
        .page[data-sb-position="bottom"] .canvas { grid-column: 1; grid-row: 1; }
        .page[data-sb-enabled="0"] { grid-template-columns: minmax(0, 1fr) !important; grid-template-rows: minmax(0, 1fr) !important; }
        .page[data-sb-enabled="0"] .rail { display: none !important; }
        .page[data-sb-enabled="0"] .canvas { grid-column: 1 !important; grid-row: 1 !important; }

        /* Sidebar themes: dedicate CSS variables, add new blocks for future themes */
        .rail {
          --sb-radius: 0px;
          --sb-border-width: 1px;
          --sb-border-color: #94a3b8;
          --sb-border-strength: 16%;
          --sb-bg: linear-gradient(145deg, rgba(255, 255, 255, 0.085) 0%, rgba(15, 23, 42, 0.68) 100%);
          --sb-border: color-mix(in srgb, var(--sb-border-color, #94a3b8) var(--sb-border-strength, 16%), transparent);
          --sb-shadow:
            0 18px 40px -12px rgba(0, 0, 0, calc(0.72 * var(--rail-opacity, 1))),
            0 3px 10px rgba(0, 0, 0, calc(0.42 * var(--rail-opacity, 1))),
            inset 0 1px 0 rgba(255, 255, 255, calc(0.26 * var(--rail-opacity, 1))),
            inset 0 -2px 3px rgba(0, 0, 0, calc(0.42 * var(--rail-opacity, 1))),
            inset 2px 0 3px rgba(255, 255, 255, calc(0.10 * var(--rail-opacity, 1))),
            inset -2px 0 3px rgba(0, 0, 0, calc(0.28 * var(--rail-opacity, 1)));
          --sb-text: #f8fafc;
          --sb-muted: #94a3b8;
          --sb-icon: #9fb0c7;
          --sb-icon-hover-bg: rgba(255, 255, 255, calc(0.07 * var(--rail-opacity, 1)));
          --sb-active-bg: color-mix(in srgb, var(--sb-accent, #38bdf8) 18%, rgba(15, 23, 42, 0.55));
          --sb-active-color: var(--sb-accent, #38bdf8);
          --sb-active-border: color-mix(in srgb, var(--sb-accent, #38bdf8) 45%, transparent);
          --sb-panel-bg: rgba(255, 255, 255, calc(0.045 * var(--rail-opacity, 1)));
          --sb-panel-border: rgba(148, 163, 184, calc(0.15 * var(--rail-opacity, 1)));
          --sb-panel-hover: rgba(255, 255, 255, calc(0.075 * var(--rail-opacity, 1)));
          position: relative;
          z-index: 1;
          contain: layout style;
          display: flex;
          flex-direction: column;
          align-items: center;
          gap: 10px;
          width: var(--rail-width, calc(var(--ic, 64px) + 18px));
          height: 100%;
          min-height: 0;
          padding: 10px 8px;
          border-radius: var(--sb-radius);
          background: var(--sb-bg);
          border: var(--sb-border-width, 1px) solid var(--sb-border);
          box-shadow: var(--sb-shadow);
          color: var(--sb-text);
          backdrop-filter: blur(var(--rail-blur, 22px)) saturate(var(--rail-sat, 1.65));
          -webkit-backdrop-filter: blur(var(--rail-blur, 22px)) saturate(var(--rail-sat, 1.65));
          transition: background 0.25s ease, border-color 0.25s ease, box-shadow 0.25s ease, backdrop-filter 0.25s ease;
          overflow: hidden;
        }
        .rail[data-sb-theme="glass"] {
          --sb-bg: linear-gradient(145deg, rgba(255, 255, 255, calc(0.085 * var(--rail-opacity, 1))) 0%, rgba(15, 23, 42, calc(0.68 * var(--rail-opacity, 1))) 100%);
        }
        .rail[data-sb-emboss="off"] { --sb-shadow: none !important; }
        .rail::before {
          content: "";
          position: absolute;
          inset: 0;
          border-radius: inherit;
          padding: var(--sb-border-width, 1px);
          background: linear-gradient(135deg, rgba(255, 255, 255, calc(0.26 * var(--rail-opacity, 1))) 0%, rgba(56, 189, 248, calc(0.12 * var(--rail-opacity, 1))) 42%, rgba(255, 255, 255, calc(0.02 * var(--rail-opacity, 1))) 100%);
          -webkit-mask: linear-gradient(#fff 0 0) content-box, linear-gradient(#fff 0 0);
          -webkit-mask-composite: xor;
          mask-composite: exclude;
          pointer-events: none;
        }
        .rail-head { display: none; flex-direction: column; gap: 4px; padding: 9px 10px; border-radius: 16px; background: var(--sb-panel-bg); border: 1px solid var(--sb-panel-border); width: 100%; flex: none; }
        .rh-top { display: flex; align-items: flex-start; justify-content: space-between; gap: 8px; flex-wrap: wrap; }
        .rh-left { display: flex; flex-direction: column; gap: 4px; min-width: 0; }
        .rh-clock { font-size: calc(34px * var(--sb-clock-scale, 1)); font-weight: 200; line-height: 1; letter-spacing: -1px; font-variant-numeric: tabular-nums; white-space: nowrap; }
        .rh-date { font-size: calc(11.5px * var(--sb-clock-scale, 1)); color: var(--sb-muted); }
        .rh-greet { font-size: calc(15px * var(--sb-clock-scale, 1)); font-weight: 300; color: var(--sb-text); }
        .rh-weather { display: flex; align-items: center; gap: 6px; cursor: pointer; min-width: 0; flex-wrap: wrap; justify-content: flex-end; text-align: right; }
        .rh-wicon { display: inline-flex; align-items: center; justify-content: center; width: calc(24px * var(--sb-weather-scale, 1)); height: calc(24px * var(--sb-weather-scale, 1)); color: var(--sb-muted); flex: none; }
        .rh-wicon svg { width: 100%; height: 100%; }
        .rh-wtemp { font-size: calc(18px * var(--sb-weather-scale, 1)); font-weight: 600; font-variant-numeric: tabular-nums; }
        .rh-wdesc { display: none; width: 100%; font-size: calc(11px * var(--sb-weather-scale, 1)); color: var(--sb-muted); text-align: right; }
        .rh-sunrow-wrap { display: flex; justify-content: flex-end; }
        .rh-sun { display: flex; gap: 10px; font-size: calc(11px * var(--sb-weather-scale, 1)); color: var(--sb-muted); cursor: pointer; font-variant-numeric: tabular-nums; }
        .rh-sunrow { display: inline-flex; align-items: center; gap: 4px; }
        .rh-sunarrow { color: #fbbf24; }
        .rh-sun b { color: var(--sb-text); font-weight: 600; }
        .rail-mini-bar {
          display: flex; flex-direction: column; align-items: center; gap: 6px;
          width: 100%; flex: none;
        }
        .rail-mini-clock {
          display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 1px;
          width: 100%; min-height: calc(34px * var(--sb-clock-scale, 1)); padding: 5px 2px; border-radius: 12px;
          background: var(--sb-panel-bg); border: 1px solid var(--sb-panel-border);
          color: var(--sb-text); flex: none; line-height: 1;
        }
        .rail-mini-clock b { font-size: calc(12px * var(--sb-clock-scale, 1)); font-weight: 600; font-variant-numeric: tabular-nums; }
        .rail-mini-clock span { font-size: calc(8.5px * var(--sb-clock-scale, 1)); color: var(--sb-muted); white-space: nowrap; }
        .rail-mini-weather {
          display: inline-flex; align-items: center; justify-content: center; gap: 2px;
          width: 100%; min-height: calc(34px * var(--sb-weather-scale, 1)); padding: 4px 2px; border-radius: 12px;
          background: var(--sb-panel-bg); border: 1px solid var(--sb-panel-border);
          color: var(--sb-text); cursor: pointer; flex: none;
        }
        .rail-mini-weather:hover { background: var(--sb-panel-hover); }
        .rail-mini-weather .rh-wtemp { font-size: calc(11px * var(--sb-weather-scale, 1)); }
        .rail-mini-weather .rh-wicon { width: calc(18px * var(--sb-weather-scale, 1)); height: calc(18px * var(--sb-weather-scale, 1)); }
        .rail-nav {
          flex: 1 1 auto; min-height: 0; width: 100%;
          display: flex; flex-direction: column; align-items: center;
          gap: var(--icgap, 12px); padding: 2px; overflow-y: auto; overflow-x: hidden;
          scrollbar-width: none; -ms-overflow-style: none;
        }
        .rail-nav::-webkit-scrollbar { width: 0; height: 0; }
        .rail[data-sb-align="top"] .rail-nav { justify-content: flex-start; }
        .rail[data-sb-align="center"] .rail-nav { justify-content: safe center; }
        .rail[data-sb-align="bottom"] .rail-nav { justify-content: safe flex-end; }
        .sb-item {
          appearance: none; border: 0; background: transparent; color: var(--sb-icon);
          width: var(--ic, 64px); height: var(--ic, 64px); flex: none;
          display: flex; align-items: center; justify-content: center;
          border-radius: calc(var(--ic, 64px) * 0.32); cursor: pointer; padding: 0;
          transition: background 0.18s ease, color 0.18s ease, box-shadow 0.18s ease, transform 0.18s ease;
        }
        .sb-item:hover { background: var(--sb-icon-hover-bg); color: #fff; }
        .sb-item:active { transform: scale(0.94); }
        .sb-item svg, .sb-item .ad-ha-icon, .sb-item .ad-icon-img { width: calc(var(--ic, 64px) * 0.50); height: calc(var(--ic, 64px) * 0.50); --mdc-icon-size: calc(var(--ic, 64px) * 0.50); flex: none; }
        .sb-item.active {
          background: var(--sb-active-bg); color: var(--sb-active-color);
          box-shadow: inset 0 0 0 var(--sb-active-border-width, 1px) var(--sb-active-border), 0 0 24px color-mix(in srgb, var(--sb-active-color) 26%, transparent);
        }
        .rail[data-sb-active-shape="rounded"] .sb-item.active { border-radius: var(--sb-active-radius, 20px); }
        .rail[data-sb-active-shape="circle"] .sb-item.active { border-radius: 999px; }
        .rail[data-sb-active-shape="square"] .sb-item.active { border-radius: 0; }
        .sb-label { display: none; }
        .rail-foot { display: flex; flex-direction: column; align-items: center; gap: 8px; width: 100%; flex: none; }
        .rail-foot-actions { display: flex; flex-direction: column; align-items: center; gap: 8px; width: 100%; }
        .rail-agenda-full { display: none; width: 100%; padding: 9px 10px; border-radius: 16px; background: var(--sb-panel-bg); border: 1px solid var(--sb-panel-border); cursor: pointer; min-width: 0; }
        .ra-head { display: flex; align-items: center; justify-content: space-between; font-size: calc(10px * var(--sb-agenda-scale, 1)); font-weight: 700; letter-spacing: 0.06em; text-transform: uppercase; color: var(--sb-muted); margin-bottom: 4px; }
        .ra-head b { color: var(--sb-text); }
        .ra-list { display: flex; flex-direction: column; gap: 3px; max-height: calc(116px * var(--sb-agenda-scale, 1)); overflow: hidden; }
        .ra-ev { display: flex; align-items: baseline; gap: 6px; font-size: calc(11.5px * var(--sb-agenda-scale, 1)); line-height: 1.25; min-width: 0; }
        .ra-time { color: #7dd3fc; font-weight: 700; flex: none; min-width: calc(34px * var(--sb-agenda-scale, 1)); font-variant-numeric: tabular-nums; }
        .ra-title { color: var(--sb-text); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
        .ra-more, .ra-empty { font-size: calc(11px * var(--sb-agenda-scale, 1)); color: var(--sb-muted); }
        .rail-agenda-mini {
          appearance: none; border: 1px solid var(--sb-panel-border); background: var(--sb-panel-bg); color: var(--sb-icon);
          width: var(--ic, 64px); height: calc(var(--ic, 64px) * 0.72); min-height: 38px; border-radius: 14px;
          display: inline-flex; align-items: center; justify-content: center; gap: 4px; cursor: pointer; padding: 0;
          position: relative; transition: background 0.18s ease, color 0.18s ease;
        }
        .rail-agenda-mini:hover { background: var(--sb-panel-hover); color: #fff; }
        .rail-agenda-mini svg { width: calc(22px * var(--sb-agenda-scale, 1)); height: calc(22px * var(--sb-agenda-scale, 1)); }
        .ra-mini-count { font-size: calc(10px * var(--sb-agenda-scale, 1)); font-weight: 700; color: var(--sb-accent, #38bdf8); font-variant-numeric: tabular-nums; }
        .ra-mini-count:empty { display: none; }

        /* Large sidebar */
        .page[data-sb-format="large"] { --rail-width: clamp(196px, 22cqw, 282px); }
        .page[data-sb-format="large"] .rail {
          width: var(--rail-width); align-items: stretch; gap: 8px; padding: 11px 10px;
        }
        .page[data-sb-format="large"] .rail-head { display: flex; }
        .page[data-sb-format="large"] .rh-wdesc { display: block; }
        .page[data-sb-format="large"] .rail-mini-bar { display: none; }
        .page[data-sb-format="large"] .rail-mini-weather { display: none; }
        .page[data-sb-format="large"] .rail-nav { align-items: stretch; gap: 5px; padding: 0; }
        .page[data-sb-format="large"] .sb-item {
          width: 100%; height: clamp(36px, calc(var(--ic, 64px) * 0.72), 58px);
          flex-direction: row; justify-content: flex-start; gap: 10px; padding: 0 11px; border-radius: 13px;
        }
        .page[data-sb-format="large"] .sb-item svg, .page[data-sb-format="large"] .sb-item .ad-ha-icon, .page[data-sb-format="large"] .sb-item .ad-icon-img { width: calc(var(--ic, 64px) * 0.36); height: calc(var(--ic, 64px) * 0.36); --mdc-icon-size: calc(var(--ic, 64px) * 0.36); }
        .page[data-sb-format="large"] .sb-label {
          display: block; font-size: clamp(12px, calc(var(--ic, 64px) * 0.20), 15px); font-weight: 500; line-height: 1.1;
          white-space: nowrap; overflow: hidden; text-overflow: ellipsis;
        }
        .page[data-sb-format="large"] .rail-foot { align-items: stretch; gap: 6px; }
        .page[data-sb-format="large"] .rail-foot-actions { flex-direction: row; align-items: center; }
        .page[data-sb-format="large"] .rail-agenda-full { display: block; }
        .page[data-sb-format="large"] .rail-agenda-mini { display: none; }

        /* Horizontal sidebar positions */
        .page[data-sb-position="top"] .rail,
        .page[data-sb-position="bottom"] .rail {
          flex-direction: row; align-items: center; width: 100%; height: auto; padding: 8px 10px; gap: 8px;
          overflow-x: auto; overflow-y: hidden;
        }
        .page[data-sb-position="top"] .rail-head,
        .page[data-sb-position="bottom"] .rail-head { display: none; }
        .page[data-sb-position="top"] .rail-mini-bar,
        .page[data-sb-position="bottom"] .rail-mini-bar {
          display: flex; flex-direction: row; align-items: center; width: auto; flex: none; gap: 6px;
        }
        .page[data-sb-position="top"] .rail-mini-clock,
        .page[data-sb-position="bottom"] .rail-mini-clock {
          width: auto; min-height: 0; flex-direction: row; gap: 5px; padding: 4px 9px;
        }
        .page[data-sb-position="top"] .rail-mini-weather,
        .page[data-sb-position="bottom"] .rail-mini-weather { display: inline-flex; width: auto; flex: none; padding: 4px 9px; }
        .page[data-sb-position="top"] .rail-nav,
        .page[data-sb-position="bottom"] .rail-nav {
          flex-direction: row; flex: 1 1 auto; width: auto; overflow-x: auto; overflow-y: hidden; padding: 0; gap: 8px;
        }
        .page[data-sb-position="top"] .rail[data-sb-align="top"] .rail-nav,
        .page[data-sb-position="bottom"] .rail[data-sb-align="top"] .rail-nav { justify-content: flex-start; }
        .page[data-sb-position="top"] .rail[data-sb-align="center"] .rail-nav,
        .page[data-sb-position="bottom"] .rail[data-sb-align="center"] .rail-nav { justify-content: safe center; }
        .page[data-sb-position="top"] .rail[data-sb-align="bottom"] .rail-nav,
        .page[data-sb-position="bottom"] .rail[data-sb-align="bottom"] .rail-nav { justify-content: safe flex-end; }
        .page[data-sb-position="top"] .rail-foot,
        .page[data-sb-position="bottom"] .rail-foot { flex-direction: row; align-items: center; width: auto; flex: none; }
        .page[data-sb-position="top"] .rail-foot-actions,
        .page[data-sb-position="bottom"] .rail-foot-actions { flex-direction: row; align-items: center; width: auto; }
        .page[data-sb-position="top"] .rail-agenda-full,
        .page[data-sb-position="bottom"] .rail-agenda-full { display: none !important; }
        .page[data-sb-position="top"] .rail-agenda-mini,
        .page[data-sb-position="bottom"] .rail-agenda-mini { display: inline-flex; }
        .page[data-sb-position="top"] .sb-item,
        .page[data-sb-position="bottom"] .sb-item { flex-direction: row; width: auto; padding: 0 10px; gap: 7px; }
        .page[data-sb-position="top"] .sb-label,
        .page[data-sb-position="bottom"] .sb-label { display: none; }
        .page[data-sb-position="top"][data-sb-format="large"] .sb-label,
        .page[data-sb-position="bottom"][data-sb-format="large"] .sb-label { display: block; }
        /* Barra orizzontale: 3 colonne fisse così le icone restano sempre centrate
           a prescindere dai widget aggiunti (meteo, orologio, agenda). */
        .page[data-sb-position="top"] .rail,
        .page[data-sb-position="bottom"] .rail {
          display: grid;
          grid-template-columns: minmax(0, 1fr) auto minmax(0, 1fr);
          align-items: center;
        }
        .page[data-sb-position="top"] .rail[data-sb-format="large"][data-sb-nav-view="both"],
        .page[data-sb-position="bottom"] .rail[data-sb-format="large"][data-sb-nav-view="both"] {
          grid-template-columns: auto minmax(0, 1fr) auto;
        }
        .page[data-sb-position="top"] .rail[data-sb-format="large"][data-sb-nav-view="both"] .rail-nav,
        .page[data-sb-position="bottom"] .rail[data-sb-format="large"][data-sb-nav-view="both"] .rail-nav {
          grid-column: 2 !important;
        }
        .page[data-sb-position="top"] .rail[data-sb-format="large"][data-sb-nav-view="both"] > .rail-head,
        .page[data-sb-position="top"] .rail[data-sb-format="large"][data-sb-nav-view="both"] > .rail-mini-bar,
        .page[data-sb-position="top"] .rail[data-sb-format="large"][data-sb-nav-view="both"] > .rail-agenda-block,
        .page[data-sb-position="bottom"] .rail[data-sb-format="large"][data-sb-nav-view="both"] > .rail-head,
        .page[data-sb-position="bottom"] .rail[data-sb-format="large"][data-sb-nav-view="both"] > .rail-mini-bar,
        .page[data-sb-position="bottom"] .rail[data-sb-format="large"][data-sb-nav-view="both"] > .rail-agenda-block {
          grid-column: 3 !important;
        }
        .page[data-sb-position="top"] .rail-nav,
        .page[data-sb-position="bottom"] .rail-nav {
          grid-column: 2; grid-row: 1;
          flex: 0 1 auto; width: auto; min-width: 0;
          justify-content: center !important; align-items: center;
        }
        .page[data-sb-position="top"] .rail > .rail-foot,
        .page[data-sb-position="bottom"] .rail > .rail-foot {
          grid-column: 1; grid-row: 1; justify-self: start; align-self: center;
        }
        .page[data-sb-position="top"] .rail > .rail-head,
        .page[data-sb-position="top"] .rail > .rail-mini-bar,
        .page[data-sb-position="top"] .rail > .rail-agenda-block,
        .page[data-sb-position="bottom"] .rail > .rail-head,
        .page[data-sb-position="bottom"] .rail > .rail-mini-bar,
        .page[data-sb-position="bottom"] .rail > .rail-agenda-block {
          grid-column: 3; grid-row: 1; justify-self: end; align-self: center;
        }
        .page[data-sb-position="top"] .rail > .rail-head,
        .page[data-sb-position="bottom"] .rail > .rail-head { display: none; }
        .page[data-sb-position="top"] .rail,
        .page[data-sb-position="bottom"] .rail { column-gap: 10px; }

        /* Canvas */
        .canvas {
          position: relative; contain: layout style; min-width: 0; min-height: 0; overflow: hidden;
          touch-action: pan-y;
          border-radius: calc(var(--ad-radius, 22px) + 4px);
          background:
            radial-gradient(circle at 16% 10%, rgba(56, 189, 248, 0.10), transparent 44%),
            linear-gradient(145deg, rgba(255, 255, 255, var(--ad-glass-alpha, 1)) 0%, rgba(15, 23, 42, 0.30) 100%);
          background-color: transparent;
          border: var(--ad-border-width, 1px) solid rgba(148, 163, 184, calc(0.16 * var(--ad-border-strength, 1)));
          box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.08);
        }
        .page.has-bg .canvas {
          background: rgba(8, 12, 22, calc(0.16 * var(--page-veil, 1)));
          border-color: rgba(148, 163, 184, calc(0.16 * var(--ad-border-strength, 1) * var(--page-veil, 1)));
          box-shadow: inset 0 1px 0 rgba(255, 255, 255, calc(0.08 * var(--page-veil, 1)));
          backdrop-filter: blur(calc(2px * var(--page-veil, 1)));
          -webkit-backdrop-filter: blur(calc(2px * var(--page-veil, 1)));
        }
        .page[data-canvas-overflow="on"] .canvas { overflow-y: auto; overscroll-behavior: contain; }
        .wireframe-guide { position: absolute; inset: 0; pointer-events: none; display: block; }
        .wireframe-guide[hidden] { display: none !important; }
        .wf-slot {
          position: absolute; border: 1px dashed rgba(125, 211, 252, 0.72);
          border-radius: calc(var(--ad-radius, 22px) - 4px);
          background: linear-gradient(145deg, rgba(56, 189, 248, 0.10), rgba(99, 102, 241, 0.05));
          box-shadow: inset 0 0 0 1px rgba(15, 23, 42, 0.22);
        }
        .wf-slot-tag {
          position: absolute; left: 8px; top: 6px; max-width: calc(100% - 16px);
          padding: 2px 6px; border-radius: 6px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap;
          font-size: 10px; font-weight: 600; letter-spacing: 0.02em; color: rgba(224, 242, 254, 0.92);
          background: rgba(8, 13, 24, 0.55); border: 1px solid rgba(125, 211, 252, 0.24);
        }
        .wf-guide-badge {
          position: absolute; left: 10px; bottom: 10px; padding: 4px 9px; border-radius: 999px;
          font-size: 10px; font-weight: 600; color: rgba(224, 242, 254, 0.9);
          background: rgba(8, 13, 24, 0.62); border: 1px solid rgba(125, 211, 252, 0.26);
          backdrop-filter: blur(10px); -webkit-backdrop-filter: blur(10px);
          pointer-events: none;
        }
        .wireframe-guide.is-editing { pointer-events: auto; z-index: 20; }
        .wireframe-guide.is-editing .wf-slot {
          pointer-events: auto; cursor: move; touch-action: none;
          border-style: solid; border-color: rgba(125, 211, 252, 0.95);
          background: linear-gradient(145deg, rgba(56, 189, 248, 0.22), rgba(99, 102, 241, 0.12));
          box-shadow: inset 0 0 0 1px rgba(125, 211, 252, 0.3), 0 8px 22px rgba(0, 0, 0, 0.25);
        }
        .wireframe-guide.is-editing .wf-slot.is-moving,
        .wireframe-guide.is-editing .wf-slot.is-resizing {
          border-color: #38bdf8;
          box-shadow: 0 0 0 2px rgba(56, 189, 248, 0.35), 0 10px 28px rgba(0, 0, 0, 0.35);
        }
        .wireframe-guide.is-editing .wf-slot-tag { max-width: calc(100% - 44px); }
        .wf-slot-del { display: none; }
        .wireframe-guide.is-editing .wf-slot-del {
          display: grid; place-items: center; position: absolute; top: 4px; right: 4px; width: 20px; height: 20px;
          padding: 0; border-radius: 6px; border: 1px solid rgba(251, 113, 133, 0.6);
          background: rgba(251, 113, 133, 0.92); color: #2b0b12; font-size: 14px; font-weight: 700; line-height: 1;
          cursor: pointer; box-shadow: 0 2px 8px rgba(0, 0, 0, 0.4); touch-action: none;
        }
        .wireframe-guide.is-editing .wf-slot-del:hover { background: #fb7185; }
        .wf-slot-handle { display: none; }
        .wireframe-guide.is-editing .wf-slot-handle {
          display: block; position: absolute; right: 4px; bottom: 4px; width: 18px; height: 18px;
          border-radius: 6px; background: linear-gradient(135deg, #7dd3fc, #38bdf8);
          border: 2px solid rgba(8, 13, 24, 0.85); box-shadow: 0 2px 8px rgba(0, 0, 0, 0.45);
          cursor: nwse-resize; touch-action: none;
        }
        .wireframe-guide.is-editing .wf-slot-handle::after {
          content: ''; position: absolute; right: 3px; bottom: 3px; width: 6px; height: 6px;
          border-right: 1.5px solid rgba(8, 13, 24, 0.7); border-bottom: 1.5px solid rgba(8, 13, 24, 0.7);
        }
        .page[data-wf-edit="on"] .widget { opacity: 0.35; pointer-events: none; z-index: auto !important; }
        .canvas-grid { position: absolute; inset: 0; pointer-events: none; opacity: 0; transition: opacity 0.25s ease; }
        .page[data-grid="on"] .canvas-grid {
          opacity: var(--ad-grid-opacity, 1);
          background-image:
            linear-gradient(rgba(125, 211, 252, 0.42) 1px, transparent 1px),
            linear-gradient(90deg, rgba(125, 211, 252, 0.42) 1px, transparent 1px),
            linear-gradient(rgba(56, 189, 248, 0.2) 1px, transparent 1px),
            linear-gradient(90deg, rgba(56, 189, 248, 0.2) 1px, transparent 1px);
          background-size:
            calc(500% / var(--ad-grid-cols, 10)) calc(500% / var(--ad-grid-rows, 10)),
            calc(500% / var(--ad-grid-cols, 10)) calc(500% / var(--ad-grid-rows, 10)),
            calc(100% / var(--ad-grid-cols, 10)) calc(100% / var(--ad-grid-rows, 10)),
            calc(100% / var(--ad-grid-cols, 10)) calc(100% / var(--ad-grid-rows, 10));
          background-position: 0 0;
        }
        .instances { position: absolute; inset: 0; padding: 0; pointer-events: none; }
        .layout-bar {
          position: absolute; top: 10px; right: 10px; left: auto; transform: none; z-index: 30;
          display: none; flex-direction: column; align-items: flex-end; gap: 6px;
          width: auto; max-width: calc(100% - 20px); max-height: calc(100% - 20px);
          pointer-events: none;
        }
        .layout-bar-head {
          display: flex; align-items: center; justify-content: flex-end; gap: 6px; flex-wrap: wrap;
          pointer-events: auto; max-width: 100%;
        }
        .layout-tabs { display: flex; align-items: center; gap: 6px; flex-wrap: wrap; justify-content: flex-end; max-width: 100%; }
        .layout-tab {
          appearance: none; border: 1px solid rgba(56, 189, 248, 0.35); background: rgba(15, 23, 42, 0.74);
          color: #e2e8f0; border-radius: 999px; padding: 7px 12px; font: inherit; font-size: 11px; font-weight: 600;
          cursor: pointer; white-space: nowrap; backdrop-filter: blur(12px); -webkit-backdrop-filter: blur(12px);
          box-shadow: 0 4px 14px rgba(0, 0, 0, 0.3);
          transition: background 0.18s ease, color 0.18s ease, border-color 0.18s ease;
        }
        .layout-tab:hover { background: rgba(30, 41, 59, 0.9); color: #fff; }
        .layout-tab.active { color: #052e16; background: #34d399; border-color: #6ee7b7; }
        .layout-tab:focus-visible { outline: 2px solid #38bdf8; outline-offset: 2px; }
        .layout-panel {
          width: min(420px, calc(100vw - 36px)); max-width: 100%;
          max-height: min(72vh, 520px); overflow-y: auto; overscroll-behavior: contain;
          pointer-events: auto; padding: 12px 14px; border-radius: 18px;
          background: rgba(10, 16, 28, 0.9);
          border: 1px solid rgba(148, 163, 184, 0.22);
          backdrop-filter: blur(18px) saturate(145%); -webkit-backdrop-filter: blur(18px) saturate(145%);
          box-shadow: 0 12px 36px rgba(0, 0, 0, 0.42), inset 0 1px 0 rgba(255, 255, 255, 0.10);
        }
        .layout-panel[hidden] { display: none !important; }
        .layout-panel[data-layout-panel="add"] { width: min(620px, calc(100vw - 36px)); max-height: min(78vh, 620px); }
        .layout-panel[data-layout-panel="add"] .cat-wrap { margin-top: 10px; }
        .layout-panel .set-sec { padding: 0; background: transparent; border: 0; }
        .layout-panel .muted { margin-top: 6px; }
        .page[data-layout-edit="on"] .layout-bar { display: flex; }
        .canvas-settings {
          position: absolute; right: 10px; bottom: 10px; z-index: 28; pointer-events: auto;
          appearance: none; width: 34px; height: 34px; padding: 0; border-radius: 50%;
          display: inline-flex; align-items: center; justify-content: center;
          border: 1px solid rgba(255, 255, 255, 0.18);
          background: rgba(15, 23, 42, 0.42); color: #e2e8f0;
          opacity: 0.38; cursor: pointer;
          backdrop-filter: blur(12px) saturate(140%); -webkit-backdrop-filter: blur(12px) saturate(140%);
          box-shadow: 0 4px 14px rgba(0, 0, 0, 0.25);
          transition: opacity 0.18s ease, background 0.18s ease, transform 0.18s ease, border-color 0.18s ease;
        }
        .canvas-settings svg { width: 17px; height: 17px; display: block; }
        .canvas-settings:hover, .canvas-settings:focus-visible { opacity: 1; background: rgba(15, 23, 42, 0.78); border-color: rgba(56, 189, 248, 0.42); }
        .canvas-settings:active { transform: scale(0.94); }
        .canvas-settings:focus-visible { outline: 2px solid #38bdf8; outline-offset: 2px; }
        .canvas-settings[hidden] { display: none !important; }
        .sidebar-restore {
          position: absolute; top: 10px; left: 10px; z-index: 34; pointer-events: auto;
          appearance: none; height: 32px; padding: 0 11px 0 9px; border-radius: 999px;
          display: inline-flex; align-items: center; gap: 6px;
          border: 1px solid rgba(255, 255, 255, 0.18);
          background: rgba(15, 23, 42, 0.58); color: #e2e8f0;
          font: inherit; font-size: 11px; font-weight: 600; cursor: pointer;
          opacity: 0.62;
          backdrop-filter: blur(12px) saturate(140%); -webkit-backdrop-filter: blur(12px) saturate(140%);
          box-shadow: 0 4px 14px rgba(0, 0, 0, 0.25);
          transition: opacity 0.18s ease, background 0.18s ease, transform 0.18s ease, border-color 0.18s ease;
        }
        .sidebar-restore svg { width: 16px; height: 16px; display: block; }
        .sidebar-restore:hover, .sidebar-restore:focus-visible { opacity: 1; background: rgba(15, 23, 42, 0.82); border-color: rgba(56, 189, 248, 0.42); }
        .sidebar-restore:active { transform: scale(0.96); }
        .sidebar-restore:focus-visible { outline: 2px solid #38bdf8; outline-offset: 2px; }
        .sidebar-restore[hidden] { display: none !important; }
        .page[data-layout-edit="on"] .sidebar-restore,
        .page[data-sidebar-edit="on"] .sidebar-restore { display: none !important; }
        .page[data-layout-edit="on"] .canvas-settings { display: none !important; }
        .page[data-sidebar-edit="on"] .canvas-settings { display: none !important; }
        .page[data-sidebar-edit="on"] .layout-bar { display: none !important; }
        .page[data-user-readonly="on"] .layout-bar,
        .page[data-user-readonly="on"] .canvas-settings,
        .page[data-user-readonly="on"] .canvas-menu,
        .page[data-user-readonly="on"] .sidebar-edit-bar,
        .page[data-user-readonly="on"] .widget-tools,
        .page[data-user-readonly="on"] .widget-resize,
        .page[data-user-readonly="on"] .sb-admin-edit { display: none !important; }
        .sidebar-edit-bar {
          position: absolute; bottom: 14px; left: 50%; transform: translateX(-50%); z-index: 32;
          display: none; align-items: center; gap: 10px; padding: 7px 14px; border-radius: 999px;
          border: 1px solid rgba(148, 163, 184, 0.25);
          background: linear-gradient(160deg, rgba(24, 34, 52, 0.88), rgba(10, 16, 28, 0.88));
          backdrop-filter: blur(20px) saturate(150%); -webkit-backdrop-filter: blur(20px) saturate(150%);
          color: #e2e8f0; font-size: 12.5px; font-weight: 700; pointer-events: auto;
          box-shadow: 0 16px 50px rgba(0, 0, 0, 0.55), inset 0 1px 0 rgba(255, 255, 255, 0.08);
        }
        .sidebar-edit-bar[hidden] { display: none !important; }
        .page[data-sidebar-edit="on"] .sidebar-edit-bar { display: inline-flex; }
        .seb-label { opacity: 0.95; }
        .seb-opts {
          appearance: none; border: 1px solid rgba(148, 163, 184, 0.32);
          background: rgba(255, 255, 255, 0.08); color: #e2e8f0;
          border-radius: 8px; padding: 5px 10px; font: inherit; font-size: 12px; font-weight: 600;
          cursor: pointer;
        }
        .seb-opts:hover { background: rgba(255, 255, 255, 0.15); color: #fff; }
        .seb-opts[aria-expanded="true"] { background: rgba(56, 189, 248, 0.22); border-color: rgba(56, 189, 248, 0.55); color: #bae6fd; }
        .sidebar-opts-popup {
          position: absolute; bottom: 64px; left: 50%; transform: translateX(-50%); z-index: 33;
          width: min(440px, calc(100% - 24px)); max-height: calc(100% - 78px);
          display: flex; flex-direction: column; overflow: hidden;
          border-radius: 18px; padding: 14px 16px;
          background: linear-gradient(160deg, rgba(24, 34, 52, 0.92), rgba(10, 16, 28, 0.94));
          backdrop-filter: blur(28px) saturate(155%); -webkit-backdrop-filter: blur(28px) saturate(155%);
          border: 1px solid rgba(255, 255, 255, 0.16);
          box-shadow: 0 22px 64px rgba(0, 0, 0, 0.6), inset 0 1px 0 rgba(255, 255, 255, 0.10);
          pointer-events: auto;
        }
        .sidebar-opts-popup[hidden] { display: none !important; }
        .sop-head { display: flex; align-items: center; justify-content: space-between; gap: 10px; margin-bottom: 10px; flex: none; }
        .sop-head h4 { margin: 0; font-size: 14px; font-weight: 700; letter-spacing: 0.03em; text-transform: uppercase; color: #e2e8f0; }
        .sop-close {
          appearance: none; border: 1px solid rgba(255, 255, 255, 0.14); background: rgba(255, 255, 255, 0.07);
          color: #eef2f7; width: 28px; height: 28px; border-radius: 50%; font-size: 18px; line-height: 1; cursor: pointer;
        }
        .sop-close:hover { background: rgba(255, 255, 255, 0.16); }
        .sop-body { overflow: auto; min-height: 0; padding-right: 2px; scrollbar-width: thin; }
        #sidebarEditDone {
          appearance: none; border: 1px solid rgba(56, 189, 248, 0.55);
          background: linear-gradient(90deg, #38bdf8, #22d3ee); color: #06121f;
          border-radius: 8px; padding: 5px 14px; font: inherit; font-size: 12px; font-weight: 800;
          cursor: pointer;
        }
        #sidebarEditDone:hover { background: linear-gradient(90deg, #2ec4f0, #1cc7ec); }
        #sidebarEditDone:active { transform: scale(0.95); }
        .canvas-menu {
          position: absolute; right: 56px; bottom: 56px; z-index: 31; pointer-events: auto;
          display: flex; flex-direction: column; gap: 6px; padding: 7px; min-width: 200px; border-radius: 14px;
          border: 1px solid rgba(148, 163, 184, 0.22);
          background: linear-gradient(160deg, rgba(24, 34, 52, 0.86), rgba(10, 16, 28, 0.86));
          backdrop-filter: blur(24px) saturate(150%); -webkit-backdrop-filter: blur(24px) saturate(150%);
          color: #e2e8f0; font-size: 12.5px; font-weight: 600;
          box-shadow: 0 20px 60px rgba(0, 0, 0, 0.55), inset 0 1px 0 rgba(255, 255, 255, 0.10);
        }
        .canvas-menu[hidden] { display: none !important; }
        .canvas-menu button {
          width: 100%; text-align: left; padding: 8px 10px; border-radius: 10px; border: 1px solid transparent;
          background: rgba(255, 255, 255, 0.03); color: #e2e8f0; cursor: pointer; font: inherit;
          font-size: 12.5px; font-weight: 600; display: inline-flex; align-items: center; gap: 8px;
        }
        .canvas-menu button:hover { background: rgba(255, 255, 255, 0.08); border-color: rgba(56, 189, 248, 0.35); }
        .canvas-menu button:focus-visible { outline: 2px solid #38bdf8; outline-offset: 2px; }
        .canvas-menu .menu-field {
          display: flex; align-items: center; justify-content: space-between; gap: 10px;
          padding: 7px 10px; border-radius: 10px; background: rgba(255, 255, 255, 0.03);
          color: #cbd5e1; font-size: 12px; font-weight: 600; cursor: pointer;
        }
        .canvas-menu .menu-field select {
          appearance: none; border: 1px solid rgba(148, 163, 184, 0.28); border-radius: 8px;
          background: rgba(8, 13, 24, 0.7); color: #e2e8f0; padding: 4px 8px; font: inherit; font-size: 12px;
        }
        .canvas-menu .menu-field input[type="checkbox"] {
          width: 16px; height: 16px; accent-color: #38bdf8; cursor: pointer;
        }
        .sb-drop-marker { flex: 0 0 auto; border-radius: 2px; background: var(--sb-accent, #38bdf8); opacity: 0.95; box-shadow: 0 0 10px var(--sb-accent, #38bdf8); }
        .page[data-sidebar-edit="on"][data-sb-position="left"] .sb-drop-marker,
        .page[data-sidebar-edit="on"][data-sb-position="right"] .sb-drop-marker { height: 3px; width: 100%; margin: 0 6px; }
        .page[data-sidebar-edit="on"][data-sb-position="top"] .sb-drop-marker,
        .page[data-sidebar-edit="on"][data-sb-position="bottom"] .sb-drop-marker { width: 3px; height: 100%; margin: 6px 0; }
        .page[data-sidebar-edit="on"] .rail-nav { position: relative; }
        .page[data-sidebar-edit="on"] .sb-edit-row { display: flex; align-items: center; justify-content: center; gap: 6px; width: 100%; position: relative; }
        .page[data-sidebar-edit="on"][data-sb-position="top"] .sb-edit-row,
        .page[data-sidebar-edit="on"][data-sb-position="bottom"] .sb-edit-row { width: auto; flex: none; }
        .page[data-sidebar-edit="on"] .sb-edit-row.is-hidden { opacity: 0.55; }
        .page[data-sidebar-edit="on"] .sb-edit-row.is-hidden .sb-item { opacity: 0.38; filter: grayscale(0.7) saturate(0.4); }
        .page[data-sidebar-edit="on"] .sb-item { cursor: default; }
        .page[data-sidebar-edit="on"] .sb-item:active { transform: none; }
        .sb-drag-handle, .sb-item-cfg, .sb-vis-toggle {
          width: 20px; height: 20px; border-radius: 6px; display: grid; place-items: center;
          font-size: 11px; line-height: 1; cursor: pointer; border: 1px solid rgba(148, 163, 184, 0.24);
          background: rgba(255, 255, 255, 0.07); color: #cbd5e1; user-select: none; touch-action: none; flex: none;
        }
        .sb-drag-handle { cursor: grab; }
        .sb-drag-handle:active { cursor: grabbing; background: rgba(255, 255, 255, 0.14); color: #fff; }
        .sb-vis-toggle[aria-pressed="true"] { background: var(--sb-accent, #38bdf8); color: #052537; border-color: transparent; }
        .sb-vis-toggle svg, .sb-item-cfg svg { width: 13px; height: 13px; display: block; }
        .sb-item-cfg:hover { background: rgba(56, 189, 248, 0.22); border-color: rgba(56, 189, 248, 0.55); color: #fff; }
        .sb-item { position: relative; }
        .sb-admin-edit { color: var(--sb-accent, #38bdf8); }
        .sb-admin-edit:hover { color: #fff; }
        .sb-item.has-color { color: var(--sb-ic-color); }
        .sb-item.has-color.active, .sb-item.has-color.is-active, .sb-item.has-color[aria-current="page"] {
          border-color: var(--sb-ic-color) !important;
          box-shadow: inset 0 0 0 var(--sb-active-border-width, 1px) color-mix(in srgb, var(--sb-ic-color) 45%, transparent), 0 0 12px color-mix(in srgb, var(--sb-ic-color) 26%, transparent);
        }
        .sb-badge {
          position: absolute; top: 3px; right: 3px; z-index: 2;
          min-width: 17px; height: 17px; padding: 0 4px; border-radius: 999px;
          display: inline-flex; align-items: center; justify-content: center;
          font-size: 9.5px; font-weight: 700; line-height: 1; letter-spacing: -0.01em;
          color: #0b1220; background: #38bdf8;
          border: 1.5px solid rgba(11, 18, 32, 0.85);
          box-shadow: 0 2px 6px rgba(0, 0, 0, 0.45);
          pointer-events: none; font-variant-numeric: tabular-nums;
        }
        .sb-badge[hidden] { display: none !important; }
        .sb-badge.is-amber { background: #fbbf24; color: #1e1b18; }
        .sb-badge.is-cyan { background: #38bdf8; color: #082f49; }
        .sb-badge.is-green { background: #4ade80; color: #052e16; }
        .sb-badge.is-red { background: #f87171; color: #450a0a; }
        .sb-badge.is-violet { background: #c084fc; color: #2e1065; }
        .sb-badge.is-dot { min-width: 9px; width: 9px; height: 9px; padding: 0; top: 5px; right: 5px; }
        .sb-badge.is-dot.is-on { background: #4ade80; box-shadow: 0 0 0 2px rgba(11, 18, 32, 0.8), 0 0 8px rgba(74, 222, 128, 0.75); }
        .sb-badge.is-dot.is-alert { background: #f87171; box-shadow: 0 0 0 2px rgba(11, 18, 32, 0.8), 0 0 8px rgba(248, 113, 113, 0.8); }
        .sb-badge.is-dot.is-amber { background: #fbbf24; box-shadow: 0 0 0 2px rgba(11, 18, 32, 0.8), 0 0 8px rgba(251, 191, 36, 0.75); }
        .sb-admin-pill {
          position: absolute; bottom: 2px; left: 3px; z-index: 2;
          padding: 1px 4px; border-radius: 5px; font-size: 8px; font-weight: 700; letter-spacing: 0.04em;
          background: rgba(245, 158, 11, 0.24); color: #fcd34d;
          border: 1px solid rgba(245, 158, 11, 0.45); pointer-events: none;
        }
        .sb-divider {
          display: block; flex: none; width: 72%; height: 1px; margin: 4px auto;
          background: linear-gradient(90deg, transparent, rgba(148, 163, 184, 0.34), transparent);
        }
        .sb-divider.is-vert {
          width: 1px; height: 28px; margin: auto 4px;
          background: linear-gradient(180deg, transparent, rgba(148, 163, 184, 0.34), transparent);
        }
        .sb-is-dragging { opacity: 0.45; background: rgba(255, 255, 255, 0.06); }
        .page[data-sidebar-edit="on"][data-sb-format="large"] .sb-item { width: auto; flex: 1 1 0; min-width: 0; }
        .page[data-sidebar-edit="on"][data-sb-position="top"][data-sb-format="large"] .sb-item,
        .page[data-sidebar-edit="on"][data-sb-position="bottom"][data-sb-format="large"] .sb-item { width: auto; flex: 1 1 0; min-width: 0; }
        .layout-toggle {
          appearance: none; display: inline-flex; align-items: center; gap: 6px;
          border: 1px solid rgba(56, 189, 248, 0.35); background: rgba(15, 23, 42, 0.74); color: #e2e8f0;
          border-radius: 999px; padding: 7px 12px; font: inherit; font-size: 11px; font-weight: 600;
          cursor: pointer; backdrop-filter: blur(12px); -webkit-backdrop-filter: blur(12px);
          box-shadow: 0 4px 14px rgba(0, 0, 0, 0.3); flex: none;
        }
        .layout-toggle:hover { background: rgba(30, 41, 59, 0.9); }
        .layout-toggle.active { color: #052e16; background: #34d399; border-color: #6ee7b7; }
        .lt-ico { width: 14px; height: 14px; display: inline-flex; flex: none; }
        .lt-ico svg { width: 100%; height: 100%; display: block; }
        .page[data-layout-edit="off"] .widget-head { cursor: default; }
        .page[data-layout-edit="on"] .widget-head { cursor: grab; }
        .page[data-layout-edit="on"] .widget-head:active { cursor: grabbing; }
        .page[data-layout-edit="off"] .widget-resize { display: none !important; }
        .page[data-layout-edit="on"] .widget-resize { display: block; }
        .page[data-layout-edit="off"] .widget-tools,
        .page[data-layout-edit="off"] [data-widget-gear],
        .page[data-layout-edit="off"] [data-widget-clone],
        .page[data-layout-edit="off"] [data-widget-delete] { display: none !important; }
        .widget-tools { position: absolute; bottom: 10px; right: 28px; z-index: 4; display: none; align-items: center; gap: 4px; pointer-events: auto; }
        .page[data-layout-edit="on"] .widget-tools { display: flex; gap: 6px; z-index: 8; }
        .w-remove { appearance: none; border: 1px solid rgba(251, 113, 133, 0.38); background: rgba(251, 113, 133, 0.13); color: #fecdd3; width: 24px; height: 24px; border-radius: 8px; display: inline-flex; align-items: center; justify-content: center; cursor: pointer; padding: 0; flex: none; font: inherit; font-size: 16px; line-height: 1; font-weight: 600; }
        .w-remove:hover { background: rgba(251, 113, 133, 0.26); color: #fff; }
        .page[data-layout-edit="on"] .widget { outline: 1px dashed rgba(56, 189, 248, 0.32); outline-offset: 2px; }
        .page.clone-picking .widget.clone-source { outline: 2px dashed rgba(52, 211, 153, 0.72); outline-offset: 2px; cursor: crosshair; }
        .page.clone-picking .widget.clone-source:hover { outline: 2px solid #34d399; box-shadow: 0 0 0 4px rgba(52, 211, 153, 0.18), 0 14px 34px -12px rgba(0, 0, 0, 0.6); }
        .page.clone-picking .widget.clone-target { outline: 2px solid rgba(251, 191, 36, 0.82); outline-offset: 2px; }
        .clone-hint { position: fixed; left: 50%; bottom: 20px; transform: translateX(-50%); z-index: 76; max-width: min(92vw, 520px); padding: 10px 14px; border-radius: 14px; background: rgba(15, 23, 42, 0.95); border: 1px solid rgba(52, 211, 153, 0.42); color: #d1fae5; font-size: 12px; font-weight: 600; box-shadow: 0 12px 30px rgba(0, 0, 0, 0.45); backdrop-filter: blur(16px); -webkit-backdrop-filter: blur(16px); pointer-events: none; text-align: center; }
        .clone-pop { position: fixed; z-index: 80; width: 240px; box-sizing: border-box; padding: 12px; border-radius: 16px; background: rgba(15, 23, 42, 0.96); border: 1px solid rgba(148, 163, 184, 0.3); box-shadow: 0 18px 44px rgba(0, 0, 0, 0.55); backdrop-filter: blur(18px); -webkit-backdrop-filter: blur(18px); color: #e2e8f0; }
        .wcp-title { font-size: 12px; font-weight: 700; color: #f8fafc; margin: 0 2px 8px; }
        .wcp-opt { display: flex; align-items: center; gap: 8px; padding: 6px 8px; border-radius: 10px; font-size: 11.5px; color: #e2e8f0; cursor: pointer; }
        .wcp-opt:hover { background: rgba(255, 255, 255, 0.06); }
        .wcp-opt input { width: 14px; height: 14px; margin: 0; accent-color: #38bdf8; flex: none; }
        .wcp-note { margin: 6px 4px 8px; font-size: 10px; line-height: 1.35; color: #94a3b8; }
        .wcp-actions { display: flex; justify-content: flex-end; gap: 6px; }
        .wcp-cancel, .wcp-start { appearance: none; border-radius: 9px; padding: 6px 10px; font: inherit; font-size: 11px; font-weight: 700; cursor: pointer; }
        .wcp-cancel { border: 1px solid rgba(148, 163, 184, 0.28); background: rgba(255, 255, 255, 0.05); color: #cbd5e1; }
        .wcp-cancel:hover { background: rgba(255, 255, 255, 0.1); color: #fff; }
        .wcp-start { border: 1px solid rgba(56, 189, 248, 0.55); background: rgba(14, 116, 144, 0.82); color: #f0f9ff; }
        .wcp-start:hover { background: rgba(56, 189, 248, 0.42); }
        .wcp-start:disabled { opacity: 0.45; cursor: not-allowed; }
        .clone-toast { position: fixed; left: 50%; bottom: 20px; transform: translateX(-50%); z-index: 90; display: flex; align-items: center; gap: 10px; max-width: min(92vw, 440px); padding: 10px 12px 10px 14px; border-radius: 14px; background: rgba(15, 23, 42, 0.96); border: 1px solid rgba(56, 189, 248, 0.4); color: #e2e8f0; font-size: 12px; box-shadow: 0 14px 34px rgba(0, 0, 0, 0.5); backdrop-filter: blur(16px); -webkit-backdrop-filter: blur(16px); }
        .ct-msg { min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
        .ct-undo { appearance: none; border: 1px solid rgba(56, 189, 248, 0.55); background: rgba(56, 189, 248, 0.16); color: #e0f2fe; border-radius: 9px; padding: 5px 9px; font: inherit; font-size: 11px; font-weight: 700; cursor: pointer; flex: none; }
        .ct-undo:hover { background: rgba(56, 189, 248, 0.32); color: #fff; }
        .sb-item.view-drop-hover {
          transform: scale(1.08);
          background: rgba(56, 189, 248, 0.24) !important;
          color: #fff !important;
          box-shadow: inset 0 0 0 2px rgba(125, 211, 252, 0.95), 0 0 24px rgba(56, 189, 248, 0.55) !important;
        }
        .widget.view-dragging { opacity: 0.55; transition: opacity 0.16s ease; }
        .widget.view-drop-armed { opacity: 0.25; }
        .widget-view-dock {
          position: fixed; left: 50%; bottom: max(16px, env(safe-area-inset-bottom)); transform: translateX(-50%);
          z-index: 84; display: flex; flex-direction: column; align-items: center; gap: 6px;
          max-width: min(92vw, 720px); padding: 9px 12px 10px; border-radius: 18px;
          background: rgba(10, 16, 28, 0.88); border: 1px solid rgba(56, 189, 248, 0.32);
          box-shadow: 0 16px 40px rgba(0, 0, 0, 0.5), inset 0 1px 0 rgba(255, 255, 255, 0.08);
          backdrop-filter: blur(18px) saturate(145%); -webkit-backdrop-filter: blur(18px) saturate(145%);
          pointer-events: none; animation: wvd-in 0.18s cubic-bezier(0.22, 1, 0.36, 1);
        }
        .wvd-title { font-size: 9.5px; letter-spacing: 0.08em; text-transform: uppercase; color: #94a3b8; font-weight: 700; }
        .wvd-list { display: flex; align-items: center; gap: 6px; max-width: 100%; overflow: hidden; flex-wrap: wrap; justify-content: center; }
        .wvd-chip {
          display: inline-flex; align-items: center; gap: 6px; padding: 7px 11px; border-radius: 999px;
          border: 1px solid rgba(148, 163, 184, 0.24); background: rgba(255, 255, 255, 0.055);
          color: #cbd5e1; font-size: 11px; font-weight: 600; white-space: nowrap;
          transition: transform 0.16s cubic-bezier(0.22, 1, 0.36, 1), background 0.16s ease, border-color 0.16s ease, color 0.16s ease, box-shadow 0.16s ease;
        }
        .wvd-ico, .wdg-ico { width: 16px; height: 16px; display: inline-flex; align-items: center; justify-content: center; flex: none; color: #38bdf8; }
        .wvd-ico svg, .wdg-ico svg, .wvd-ico .ad-icon-img, .wdg-ico .ad-icon-img, .wvd-ico .ad-ha-icon, .wdg-ico .ad-ha-icon { width: 100%; height: 100%; --mdc-icon-size: 16px; display: block; }
        .wvd-chip.view-drop-hover {
          transform: translateY(-3px) scale(1.05); background: rgba(56, 189, 248, 0.28);
          border-color: rgba(125, 211, 252, 0.95); color: #fff;
          box-shadow: 0 8px 22px rgba(56, 189, 248, 0.32);
        }
        .widget-drag-ghost {
          position: fixed; left: 0; top: 0; z-index: 86; pointer-events: none;
          display: flex; align-items: center; gap: 8px; padding: 7px 11px; border-radius: 14px;
          background: rgba(15, 23, 42, 0.92); border: 1px solid rgba(56, 189, 248, 0.45);
          color: #f8fafc; box-shadow: 0 12px 30px rgba(0, 0, 0, 0.5);
          backdrop-filter: blur(16px); -webkit-backdrop-filter: blur(16px);
          will-change: transform; max-width: 240px;
        }
        .wdg-body { display: flex; flex-direction: column; gap: 1px; min-width: 0; }
        .wdg-title { font-size: 11.5px; font-weight: 700; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
        .wdg-hint { font-size: 9.5px; color: #7dd3fc; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
        @keyframes wvd-in { from { opacity: 0; transform: translate(-50%, 12px) scale(0.96); } to { opacity: 1; transform: translate(-50%, 0) scale(1); } }
        .widget {
          position: absolute; pointer-events: auto; display: flex; flex-direction: column;
          min-width: 0; min-height: 0; overflow: hidden;
          border-radius: var(--ad-radius, 22px);
          background: linear-gradient(145deg, rgba(255, 255, 255, calc(0.075 * var(--ad-glass-alpha, 1))) 0%, rgba(15, 23, 42, calc(0.62 * var(--ad-glass-alpha, 1))) 100%);
          border: var(--ad-border-width, 1px) solid rgba(148, 163, 184, calc(0.16 * var(--ad-border-strength, 1)));
          box-shadow: 0 12px 30px -12px rgba(0, 0, 0, 0.55), inset 0 1px 0 rgba(255, 255, 255, 0.14);
          backdrop-filter: blur(18px) saturate(150%); -webkit-backdrop-filter: blur(18px) saturate(150%);
          transition: box-shadow 0.25s ease, border-color 0.25s ease;
        }
        .widget[data-state="warm"] { --ad-accent: #fbbf24; }
        .widget[data-state="eco"] { --ad-accent: #34d399; }
        .widget[data-state="alert"] { --ad-accent: #fb7185; }
        .widget[data-state="night"] { --ad-accent: #818cf8; }
        .widget[data-state="cool"] { --ad-accent: #38bdf8; }
        .widget[data-state]:not([data-state="off"]) { box-shadow: 0 12px 30px -12px rgba(0, 0, 0, 0.55), inset 0 1px 0 rgba(255, 255, 255, 0.14), 0 0 26px color-mix(in srgb, var(--ad-accent, #38bdf8) 18%, transparent); }
        .widget-head { display: flex; align-items: center; gap: 7px; padding: 8px 9px 4px; cursor: grab; flex: none; }
        .widget-head:active { cursor: grabbing; }
        .w-ico { width: var(--w-ico-size, 18px); height: var(--w-ico-size, 18px); color: var(--ad-accent, #38bdf8); flex: none; display: inline-flex; }
        .w-ico svg, .w-ico .ad-ha-icon, .w-ico .ad-icon-img { width: 100%; height: 100%; --mdc-icon-size: var(--w-ico-size, 18px); display: block; }
        .w-title { flex: 1 1 auto; min-width: 0; font-size: 11.5px; font-weight: 600; letter-spacing: 0.02em; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; color: #e2e8f0; }
        .w-gear, .w-clone { appearance: none; border: 1px solid rgba(148, 163, 184, 0.18); background: rgba(255, 255, 255, 0.045); color: #94a3b8; width: 24px; height: 24px; border-radius: 8px; display: inline-flex; align-items: center; justify-content: center; cursor: pointer; padding: 0; flex: none; }
        .w-gear:hover, .w-clone:hover { color: #fff; background: rgba(255, 255, 255, 0.09); }
        .w-gear svg, .w-clone svg { width: 14px; height: 14px; }
        .page[data-layout-edit="on"] .w-gear,
        .page[data-layout-edit="on"] .w-clone {
          width: 32px; height: 32px; border-radius: 10px;
          border: 1px solid rgba(125, 211, 252, 0.78);
          background: rgba(14, 116, 144, 0.78);
          color: #f0f9ff;
          box-shadow: 0 4px 14px rgba(0, 0, 0, 0.45), 0 0 0 2px rgba(56, 189, 248, 0.16);
        }
        .page[data-layout-edit="on"] .w-gear:hover,
        .page[data-layout-edit="on"] .w-clone:hover { background: rgba(56, 189, 248, 0.36); border-color: #bae6fd; color: #fff; }
        .page[data-layout-edit="on"] .w-gear svg,
        .page[data-layout-edit="on"] .w-clone svg { width: 17px; height: 17px; }
        .page[data-layout-edit="on"][data-density="compact"] .widget-head { padding-right: 118px; }
        .widget-body { flex: 1 1 auto; min-height: 0; contain: layout style; padding: 2px 11px 10px; display: flex; flex-direction: column; justify-content: center; gap: 3px; }
        .w-main { display: flex; align-items: baseline; gap: 3px; min-width: 0; }
        .w-value { font-size: clamp(18px, 3.2cqw, 30px); font-weight: 600; line-height: 1.05; letter-spacing: -0.02em; font-variant-numeric: tabular-nums; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
        .w-unit { font-size: 11px; color: var(--gh-text-secondary); }
        .w-sub { font-size: 10.5px; color: var(--gh-text-muted); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
        .w-toggle { appearance: none; align-self: flex-start; margin-top: 4px; border: 1px solid rgba(148, 163, 184, 0.22); background: rgba(255, 255, 255, 0.055); color: #e2e8f0; border-radius: 8px; padding: 4px 9px; font-size: 10.5px; font-weight: 600; cursor: pointer; }
        .w-toggle:hover { background: rgba(255, 255, 255, 0.10); }
        .widget[data-transparent="1"] {
          background: transparent !important;
          background-image: none !important;
          border-width: 0 !important;
          border-color: transparent !important;
          box-shadow: none !important;
          backdrop-filter: none !important;
          -webkit-backdrop-filter: none !important;
        }
        .widget[data-popup-enabled="1"] { cursor: pointer; }
        .widget.summary-card { --w-ico-size: 26px; justify-content: center; }
        .page[data-layout-edit="on"] .widget[data-popup-enabled="1"],
        .page[data-layout-edit="on"] .widget.summary-card { cursor: default; }
        .widget[data-popup-enabled="0"] .w-lights-btn { cursor: default; }
        .page[data-layout-edit="on"] .widget[data-hide-head="1"],
        .page[data-layout-edit="on"] .widget[data-clean="1"],
        .page[data-layout-edit="on"] .widget[data-hide-head="1"] .w-lights-btn,
        .page[data-layout-edit="on"] .widget[data-clean="1"] .w-lights-btn { cursor: grab; }
        .page[data-layout-edit="on"] .widget[data-hide-head="1"]:active,
        .page[data-layout-edit="on"] .widget[data-clean="1"]:active { cursor: grabbing; }
        .widget.summary-card .widget-head { padding: 0 12px; gap: 8px; align-items: center; }
        .w-lights-headtext { flex: 1 1 auto; min-width: 0; display: flex; flex-direction: column; gap: 2px; }
        .widget.summary-card .w-lights-headtext .w-title { flex: none; font-size: calc(14px * var(--summary-text-scale, 1)); font-weight: 600; letter-spacing: 0; line-height: 1.15; color: var(--w-text, #f8fafc); }
        .widget.summary-card .w-lights-headtext .w-sub { display: block; margin: 0; font-size: calc(12px * var(--summary-text-scale, 1)); line-height: 1.15; color: var(--w-text-secondary, var(--w-text, var(--gh-text-secondary))); }
        .widget.summary-card .widget-body { justify-content: flex-start; padding: 2px 12px 0; gap: 4px; }
        .widget.summary-card .w-lights-chips { margin-left: calc(var(--w-ico-size, 26px) + 8px); padding: 0; }
        .widget.summary-card .w-lights-chips:empty { display: none; }
        .widget.summary-card[data-summary-chips="0"] .widget-body { display: none; }
        .widget.summary-card .w-lights-headtext { flex: 0 1 auto; }
        .widget.summary-card[data-summary-align="left"] .widget-head { justify-content: flex-start; }
        .widget.summary-card[data-summary-align="center"] .widget-head { justify-content: center; }
        .widget.summary-card[data-summary-align="right"] .widget-head { justify-content: flex-end; }
        .widget.summary-card[data-summary-align="center"] .w-lights-chips { justify-content: center; margin-left: 0; }
        .widget.summary-card[data-summary-align="right"] .w-lights-chips { justify-content: flex-end; margin-left: 0; }
        .widget.summary-card[data-summary-layout="icon-top"] .widget-head,
        .widget.summary-card[data-summary-layout="icon-bottom"] .widget-head {
          flex-direction: column; align-items: center; justify-content: center; gap: 4px; text-align: center;
        }
        .widget.summary-card[data-summary-layout="icon-bottom"] .widget-head { flex-direction: column-reverse; }
        .widget.summary-card[data-summary-layout="icon-top"] .w-lights-headtext,
        .widget.summary-card[data-summary-layout="icon-bottom"] .w-lights-headtext { align-items: center; text-align: center; flex: 0 0 auto; }
        .widget.summary-card[data-summary-layout="icon-top"] .w-lights-chips,
        .widget.summary-card[data-summary-layout="icon-bottom"] .w-lights-chips { justify-content: center; margin-left: 0; }
        .widget[data-weather-align] .adw-weather { width: 100%; }
        .widget[data-weather-align] .adw-weather-head { display: flex; align-items: center; justify-content: flex-start; gap: 10px; min-width: 0; }
        .widget[data-weather-align] .adw-weather-text { flex: 1 1 auto; min-width: 0; display: flex; flex-direction: column; align-items: flex-start; text-align: left; gap: 2px; }
        .widget[data-weather-align] .adw-weather-ico { width: var(--wx-ico-size, 40px); height: var(--wx-ico-size, 40px); }
        .widget[data-weather-align] .adw-weather-text .adw-big { font-size: calc(clamp(20px, 8cqw, 34px) * var(--wx-text-scale, 1)); white-space: nowrap; }
        .widget[data-weather-align] .adw-weather-text .adw-sub { font-size: calc(11px * var(--wx-text-scale, 1)); max-width: 100%; }
        .widget[data-weather-align][data-weather-align="center"] .adw-weather-head { justify-content: center; }
        .widget[data-weather-align][data-weather-align="right"] .adw-weather-head { justify-content: flex-end; }
        .widget[data-weather-align][data-weather-align="center"] .adw-weather-text { align-items: center; text-align: center; }
        .widget[data-weather-align][data-weather-align="right"] .adw-weather-text { align-items: flex-end; text-align: right; }
        .widget[data-weather-align][data-weather-layout="icon-right"] .adw-weather-head { flex-direction: row-reverse; }
        .widget[data-weather-align][data-weather-layout="icon-top"] .adw-weather-head,
        .widget[data-weather-align][data-weather-layout="icon-bottom"] .adw-weather-head { flex-direction: column; align-items: center; justify-content: center; }
        .widget[data-weather-align][data-weather-layout="icon-bottom"] .adw-weather-head { flex-direction: column-reverse; }
        .widget[data-weather-align][data-weather-layout="icon-top"] .adw-weather-text,
        .widget[data-weather-align][data-weather-layout="icon-bottom"] .adw-weather-text { align-items: center; text-align: center; flex: 0 0 auto; }
        .widget[data-weather-align][data-weather-layout="icon-top"][data-weather-align="left"] .adw-weather-head,
        .widget[data-weather-align][data-weather-layout="icon-bottom"][data-weather-align="left"] .adw-weather-head { align-items: flex-start; }
        .widget[data-weather-align][data-weather-layout="icon-top"][data-weather-align="right"] .adw-weather-head,
        .widget[data-weather-align][data-weather-layout="icon-bottom"][data-weather-align="right"] .adw-weather-head { align-items: flex-end; }
        .widget[data-weather-align][data-weather-layout="icon-top"][data-weather-align="left"] .adw-weather-text,
        .widget[data-weather-align][data-weather-layout="icon-bottom"][data-weather-align="left"] .adw-weather-text { align-items: flex-start; text-align: left; }
        .widget[data-weather-align][data-weather-layout="icon-top"][data-weather-align="right"] .adw-weather-text,
        .widget[data-weather-align][data-weather-layout="icon-bottom"][data-weather-align="right"] .adw-weather-text { align-items: flex-end; text-align: right; }
        .widget[data-sun-align] .adw-sun { width: 100%; }
        .widget[data-sun-align] .adw-sun-head { display: flex; align-items: center; justify-content: flex-start; gap: 11px; min-width: 0; }
        .widget[data-sun-align] .adw-sun-ico { width: var(--sun-ico-size, 34px); height: var(--sun-ico-size, 34px); }
        .widget[data-sun-align] .adw-sun-times { flex: 0 1 auto; min-width: 0; align-items: flex-start; text-align: left; }
        .widget[data-sun-align] .adw-sun-time { font-size: calc(clamp(15px, 5.4cqw, 20px) * var(--sun-text-scale, 1)); }
        .widget[data-sun-align] .adw-sun-lbl { font-size: calc(11px * var(--sun-text-scale, 1)); color: var(--gh-text-muted, #94a3b8); white-space: nowrap; }
        .widget[data-sun-align][data-sun-text-mode="minimal"] .adw-sun-lbl { display: none; }
        .widget[data-sun-align][data-sun-align="center"] .adw-sun-head { justify-content: center; }
        .widget[data-sun-align][data-sun-align="right"] .adw-sun-head { justify-content: flex-end; }
        .widget[data-sun-align][data-sun-align="center"] .adw-sun-times { align-items: center; text-align: center; }
        .widget[data-sun-align][data-sun-align="right"] .adw-sun-times { align-items: flex-end; text-align: right; }
        .widget[data-sun-align][data-sun-layout="icon-right"] .adw-sun-head { flex-direction: row-reverse; }
        .widget[data-sun-align][data-sun-layout="icon-top"] .adw-sun-head,
        .widget[data-sun-align][data-sun-layout="icon-bottom"] .adw-sun-head { flex-direction: column; align-items: center; justify-content: center; }
        .widget[data-sun-align][data-sun-layout="icon-bottom"] .adw-sun-head { flex-direction: column-reverse; }
        .widget[data-sun-align][data-sun-layout="icon-top"] .adw-sun-times,
        .widget[data-sun-align][data-sun-layout="icon-bottom"] .adw-sun-times { align-items: center; text-align: center; flex: 0 0 auto; }
        .widget[data-sun-align][data-sun-layout="icon-top"][data-sun-align="left"] .adw-sun-head,
        .widget[data-sun-align][data-sun-layout="icon-bottom"][data-sun-align="left"] .adw-sun-head { align-items: flex-start; }
        .widget[data-sun-align][data-sun-layout="icon-top"][data-sun-align="right"] .adw-sun-head,
        .widget[data-sun-align][data-sun-layout="icon-bottom"][data-sun-align="right"] .adw-sun-head { align-items: flex-end; }
        .widget[data-sun-align][data-sun-layout="icon-top"][data-sun-align="left"] .adw-sun-times,
        .widget[data-sun-align][data-sun-layout="icon-bottom"][data-sun-align="left"] .adw-sun-times { align-items: flex-start; text-align: left; }
        .widget[data-sun-align][data-sun-layout="icon-top"][data-sun-align="right"] .adw-sun-times,
        .widget[data-sun-align][data-sun-layout="icon-bottom"][data-sun-align="right"] .adw-sun-times { align-items: flex-end; text-align: right; }
        .w-lights-btn {
          appearance: none; border: 0; background: transparent; color: inherit; font: inherit;
          width: 100%; min-height: 0; margin: 0; padding: 0; text-align: left;
          display: flex; flex-direction: column; justify-content: center; gap: 3px; cursor: pointer;
        }
        .w-lights-btn:focus-visible { outline: 2px solid var(--ad-accent, #38bdf8); outline-offset: 4px; border-radius: 8px; }
        .w-lights-chips { display: flex; flex-wrap: wrap; gap: 4px; margin-top: 2px; max-height: 42px; overflow: hidden; }
        .w-lights-chip {
          display: inline-flex; align-items: center; gap: 4px; max-width: 100%;
          padding: 2px 7px; border-radius: 999px; border: 1px solid color-mix(in srgb, var(--ad-accent, #fbbf24) 34%, transparent);
          background: color-mix(in srgb, var(--ad-accent, #fbbf24) 14%, transparent);
          color: #f8fafc; font-size: 9.5px; font-weight: 600; line-height: 1.3;
          white-space: nowrap; overflow: hidden; text-overflow: ellipsis;
        }
        .w-lights-chip b { font-variant-numeric: tabular-nums; color: var(--ad-accent, #fbbf24); }
        .widget.has-bg {
          background-image: linear-gradient(160deg, rgba(8, 12, 22, 0.42) 0%, rgba(8, 12, 22, 0.80) 100%), var(--w-bg, none);
          background-size: cover; background-position: center;
        }
        .w-controls { display: flex; align-items: center; gap: 5px; margin-top: 4px; flex: none; flex-wrap: wrap; pointer-events: auto; }
        .w-controls .w-toggle { margin-top: 0; align-self: center; }
        .w-mini { appearance: none; border: 1px solid rgba(148, 163, 184, 0.22); background: rgba(255, 255, 255, 0.055); color: #e2e8f0; border-radius: 8px; padding: 4px 7px; font-size: 10.5px; font-weight: 600; cursor: pointer; display: inline-flex; align-items: center; justify-content: center; min-width: 26px; }
        .w-mini:hover { background: rgba(255, 255, 255, 0.10); }
        .w-mini svg { width: 13px; height: 13px; display: block; }
        .mi-play, .mi-pause { display: inline-flex; align-items: center; }
        .w-play .mi-pause { display: none; }
        .w-play[data-playing="1"] .mi-play { display: none; }
        .w-play[data-playing="1"] .mi-pause { display: inline-flex; }
        .w-range { flex: 1 1 70px; min-width: 40px; height: 18px; accent-color: var(--ad-accent, #38bdf8); cursor: pointer; }
        .w-graph { position: relative; flex: 0 0 auto; width: 100%; min-height: 0; margin-top: 2px; display: flex; align-items: center; justify-content: center; overflow: hidden; }
        .w-graph[data-mode="value"], .w-graph[data-mode="camera"] { display: none; }
        .w-gauge { display: none; width: 72px; height: 72px; max-height: 100%; overflow: visible; }
        .w-graph[data-mode="gauge"] .w-gauge { display: block; }
        .w-gauge .g-track { stroke: rgba(255, 255, 255, 0.08); }
        .w-gauge .g-arc { stroke: var(--ad-accent, #38bdf8); transition: stroke-dashoffset 0.55s cubic-bezier(0.22, 1, 0.36, 1); }
        .w-spark { display: none; width: 100%; height: 42px; max-height: 100%; overflow: visible; }
        .w-graph[data-mode="sparkline"] .w-spark { display: block; }
        .w-spark .sp-stop { stop-color: var(--ad-accent, #38bdf8); }
        .w-spark-line { fill: none; stroke: var(--ad-accent, #38bdf8); stroke-width: 2.2; stroke-linecap: round; stroke-linejoin: round; }
        .w-spark-area { stroke: none; }
        .widget[data-type="camera"] .widget-body { justify-content: flex-start; padding: 0 0 6px; gap: 2px; }
        .widget[data-type="camera"] .w-main, .widget[data-type="camera"] .w-sub { padding: 0 10px; }
        .widget[data-type="camera"] .w-main { margin-top: 4px; }
        .widget[data-type="camera"] .w-value { font-size: clamp(13px, 2.4cqw, 18px); }
        .w-cam-wrap { position: relative; flex: 1 1 auto; min-height: 0; margin: 0 4px; border-radius: calc(var(--ad-radius, 22px) - 8px); overflow: hidden; background: rgba(2, 6, 16, 0.55); display: flex; align-items: center; justify-content: center; cursor: pointer; }
        .w-cam { width: 100%; height: 100%; object-fit: cover; display: block; opacity: 0; transition: opacity 0.3s ease; }
        .w-cam-wrap.has-img .w-cam { opacity: 1; }
        .w-cam-stream { position: absolute; inset: 0; z-index: 1; width: 100%; height: 100%; display: block; pointer-events: none; }
        .w-cam-wrap.is-live .w-cam,
        .w-cam-wrap.is-live .w-cam-off { display: none; }
        .w-cam-off { position: absolute; inset: 0; display: flex; align-items: center; justify-content: center; padding: 8px; text-align: center; font-size: 10.5px; color: #94a3b8; }
        .w-cam-wrap.has-img .w-cam-off { display: none; }
        .w-cam-grid { display: grid; grid-template-columns: repeat(var(--cam-cols, 1), minmax(0, 1fr)); gap: 4px; flex: 1 1 auto; min-height: 0; width: 100%; }
        .w-cam-grid .w-cam-wrap { margin: 0; min-width: 0; min-height: 0; }
        .page[data-layout-edit="on"] .w-cam-wrap { cursor: grab; touch-action: none; }
        .page[data-layout-edit="on"] .w-cam-wrap > :not(.w-quick) { pointer-events: none !important; }
        .page[data-layout-edit="on"] .w-cam-wrap.is-cam-dragging { cursor: grabbing; z-index: 3; opacity: 0.88; outline: 2px solid #38bdf8; outline-offset: -2px; box-shadow: inset 0 0 0 999px rgba(56, 189, 248, 0.10); }
        .widget .w-value, .widget .w-title { color: var(--w-text, #f8fafc); }
        .widget .w-sub, .widget .w-unit { color: var(--w-text-secondary, var(--w-text, var(--gh-text-muted))); }
        .widget[data-hide-head="1"] .widget-head { display: none; }
        .widget[data-hide-extra="1"] .w-sub, .widget[data-hide-extra="1"] .w-unit { display: none; }
        .widget[data-clean="1"] .widget-head, .widget[data-clean="1"] .w-main, .widget[data-clean="1"] .w-sub { display: none; }
        .widget[data-clean="1"] .widget-body { padding: 0 !important; gap: 0; justify-content: stretch; }
        .widget[data-clean="1"] .w-cam-grid { flex: 1 1 auto; height: 100%; gap: var(--cam-clean-gap, 0px); }
        .widget[data-clean="1"] .w-cam-wrap { margin: 0; border-radius: 0; }
        .widget[data-clean="1"] .w-cam-off { display: none; }
        .w-quick { display: flex; flex-wrap: wrap; gap: var(--wq-gap, 5px); margin-top: 5px; pointer-events: auto; }
        .w-quick-btn { appearance: none; display: inline-flex; align-items: center; justify-content: center; gap: calc(var(--wq-icon-gap, 4px) * var(--wq-scale, 1)); border-width: var(--wq-bw, 1px); border-style: solid; border-color: var(--wq-bc, rgba(148, 163, 184, 0.26)); background: rgba(255, 255, 255, 0.065); color: #e8eef8; border-radius: var(--wq-br, 999px); padding: calc(var(--wq-py, 4px) * var(--wq-scale, 1)) calc(var(--wq-px, 9px) * var(--wq-scale, 1)); font: inherit; font-size: calc(var(--wq-fs, 10.5px) * var(--wq-scale, 1)); font-weight: 600; line-height: 1.15; cursor: pointer; white-space: nowrap; pointer-events: auto; transition: background 0.2s ease, border-color 0.2s ease, transform 0.15s ease; }
        .w-quick-btn.wq-disp-icon { gap: 0; padding: calc((var(--wq-py, 4px) + 2px) * var(--wq-scale, 1)); }
        .w-quick-btn.wq-disp-icon .wq-label { display: none; }
        .w-quick-btn.wq-disp-text .wq-ico { display: none; }
        .w-quick-btn.wq-transparent { background: transparent !important; backdrop-filter: none !important; -webkit-backdrop-filter: none !important; box-shadow: none !important; }
        .w-quick-btn.wq-transparent .wq-ico, .w-quick-btn.wq-transparent .wq-label { filter: drop-shadow(0 1px 4px rgba(0, 0, 0, 0.85)); }
        .w-quick-btn.wq-transparent:hover { background: rgba(255, 255, 255, 0.12) !important; }
        .w-quick-btn.wq-pure-icon { border-width: 0 !important; border-color: transparent !important; padding: calc(4px * var(--wq-scale, 1)); }
        .wq-size-sm { --wq-fs: 10.5px; --wq-py: 4px; --wq-px: 9px; --wq-ico: 13px; --wq-icon-gap: 4px; }
        .wq-size-md { --wq-fs: 12px; --wq-py: 6px; --wq-px: 11px; --wq-ico: 15px; --wq-icon-gap: 5px; }
        .wq-size-lg { --wq-fs: 14px; --wq-py: 8px; --wq-px: 14px; --wq-ico: 18px; --wq-icon-gap: 6px; }
        .wq-size-xl { --wq-fs: 17px; --wq-py: 10px; --wq-px: 18px; --wq-ico: 22px; --wq-icon-gap: 7px; }
        .w-quick-btn:hover { background: rgba(56, 189, 248, 0.18); border-color: rgba(56, 189, 248, 0.45); }
        .w-quick-btn:active { transform: scale(0.95); }
        .w-quick-btn.is-fired { animation: wq-fire 0.42s cubic-bezier(0.22, 1, 0.36, 1); background: rgba(56, 189, 248, 0.4); border-color: rgba(125, 211, 252, 0.95); box-shadow: 0 0 20px rgba(56, 189, 248, 0.55); backdrop-filter: none !important; -webkit-backdrop-filter: none !important; }
        .widget.is-dragging,
        .widget.is-resizing,
        .widget.is-dragging .w-quick-overlay .w-quick-btn,
        .widget.is-resizing .w-quick-overlay .w-quick-btn { backdrop-filter: none !important; -webkit-backdrop-filter: none !important; }
        @keyframes wq-fire { 0% { transform: scale(0.92); } 55% { transform: scale(1.08); } 100% { transform: scale(1); } }
        @keyframes wq-fire-free { 0% { transform: translate(-50%, -50%) scale(0.92); } 55% { transform: translate(-50%, -50%) scale(1.08); } 100% { transform: translate(-50%, -50%) scale(1); } }
        .widget .w-quick-btn { color: var(--w-text, #e8eef8); }
        .wq-ico { width: var(--wq-ico-custom, calc(var(--wq-ico, 13px) * var(--wq-scale, 1))); height: var(--wq-ico-custom, calc(var(--wq-ico, 13px) * var(--wq-scale, 1))); display: inline-flex; flex: none; }
        .wq-ico svg, .wq-ico .ad-ha-icon, .wq-ico .ad-icon-img { width: 100%; height: 100%; --mdc-icon-size: var(--wq-ico-custom, calc(var(--wq-ico, 13px) * var(--wq-scale, 1))); display: block; }
        .ad-ha-icon { display: inline-flex; align-items: center; justify-content: center; line-height: 1; }
        .ad-icon-img { object-fit: contain; border-radius: 4px; }
        .ic-picker { display: flex; flex-direction: column; gap: 6px; margin-bottom: 6px; }
        .ic-top, .ic-bottom, .qb-icon-bar { display: flex; align-items: center; gap: 6px; flex-wrap: wrap; }
        .ic-preview {
          width: 36px; height: 36px; border-radius: 10px; flex: none;
          display: inline-flex; align-items: center; justify-content: center;
          background: rgba(15, 23, 42, 0.65); border: 1px solid rgba(148, 163, 184, 0.26);
          color: var(--ad-accent, #38bdf8); padding: 6px;
        }
        .ic-preview svg, .ic-preview .ad-ha-icon, .ic-preview .ad-icon-img { width: 100%; height: 100%; --mdc-icon-size: 22px; display: block; }
        .qb-ico-prev { width: 32px; height: 32px; padding: 5px; }
        .qb-ico-prev svg, .qb-ico-prev .ad-ha-icon, .qb-ico-prev .ad-icon-img { --mdc-icon-size: 18px; }
        .ic-top .ic-preset, .ic-bottom .ic-custom, .qb-icon-bar .qb-icon-custom { flex: 1 1 150px; min-width: 110px; }
        .w-quick-overlay { position: absolute; inset: 0; z-index: 5; margin: 0; padding: 8px; align-content: flex-end; align-items: flex-end; justify-content: center; pointer-events: none; }
        .w-quick-overlay.corner-top-left { align-content: flex-start; align-items: flex-start; justify-content: flex-start; }
        .w-quick-overlay.corner-top-center { align-content: flex-start; align-items: flex-start; justify-content: center; }
        .w-quick-overlay.corner-top-right { align-content: flex-start; align-items: flex-start; justify-content: flex-end; }
        .w-quick-overlay.corner-bottom-left { align-content: flex-end; align-items: flex-end; justify-content: flex-start; }
        .w-quick-overlay.corner-bottom-center { align-content: flex-end; align-items: flex-end; justify-content: center; }
        .w-quick-overlay.corner-bottom-right { align-content: flex-end; align-items: flex-end; justify-content: flex-end; }
        .w-quick-overlay .w-quick-btn { pointer-events: auto; background: rgba(15, 23, 42, 0.74); border-color: var(--wq-bc, rgba(255, 255, 255, 0.2)); backdrop-filter: blur(8px); -webkit-backdrop-filter: blur(8px); }
        .w-quick-free { display: block; padding: 0; }
        .w-quick-free .w-quick-btn { position: absolute; transform: translate(-50%, -50%); }
        .w-quick-free .w-quick-btn.is-fired { animation-name: wq-fire-free; }
        .w-quick-free .w-quick-btn:active { transform: translate(-50%, -50%) scale(0.95); }
        .page[data-layout-edit="on"] .w-quick-free .w-quick-btn { outline: 1px dashed rgba(56, 189, 248, 0.75); outline-offset: 2px; cursor: grab; touch-action: none; }
        .page[data-layout-edit="on"] .w-quick-free .w-quick-btn:active { cursor: grabbing; }
        .widget[data-clean="1"] .w-quick-overlay { padding: 7px; }
        .widget-resize { position: absolute; right: 0; bottom: 0; width: 18px; height: 18px; cursor: nwse-resize; background: linear-gradient(135deg, transparent 50%, rgba(148, 163, 184, 0.55) 50%); border-bottom-right-radius: var(--ad-radius, 22px); }
        .widget { container-type: inline-size; container-name: ad-widget; }
        @container ad-widget (max-width: 132px) {
          .w-sub { display: none; }
          .w-title { font-size: 10.5px; }
          .w-toggle { padding: 3px 7px; font-size: 10px; }
          .w-graph { display: none; }
          .w-range { display: none; }
        }
        .page[data-density="compact"] { padding: 8px; gap: 7px; }
        .page[data-density="compact"] .rail { padding: 7px 5px; gap: 7px; }
        .page[data-density="compact"] .widget-head { padding: 6px 7px 2px; gap: 5px; }
        .page[data-density="compact"] .widget-body { padding: 1px 8px 8px; gap: 2px; }
        .page[data-density="compact"] .w-sub { display: none; }
        .page[data-density="compact"] .w-title { font-size: 10.5px; }
        .page[data-density="compact"] .w-value { font-size: clamp(13px, 4.2cqw, 20px); }
        .page[data-density="compact"]:not([data-layout-edit="on"]) .w-gear { width: 20px; height: 20px; }
        .page[data-density="compact"] .w-toggle { padding: 3px 7px; font-size: 10px; margin-top: 2px; }
        .page[data-density="compact"] .w-controls .w-toggle { margin-top: 0; }
        .page[data-density="compact"] .w-mini { padding: 3px 5px; min-width: 22px; }
        .page[data-density="compact"] .w-graph { display: none; }
        .page[data-density="compact"] .w-range { display: none; }
        .page[data-density="compact"] .empty-card { padding: 18px 14px; }
        .page[data-density="compact"] .empty-card h2 { font-size: 16px; }
        .page[data-density="compact"] .empty-card p { font-size: 11.5px; }
        .page[data-density="expanded"] .widget-head { padding: 10px 12px 5px; }
        .page[data-density="expanded"] .widget-body { padding: 2px 14px 12px; }
        .page[data-density="expanded"] .w-title { font-size: 12.5px; }
        .page[data-density="expanded"] .w-sub { font-size: 11.5px; }
        .page[data-density="expanded"] .w-gauge { width: 86px; height: 86px; }
        .page[data-density="expanded"] .w-spark { height: 52px; }
        .page[data-density="expanded"] .empty-card { max-width: 480px; padding: 34px 30px; }
        .widget[data-density="compact"] .widget-head { padding: 5px 6px 2px; gap: 5px; }
        .widget[data-density="compact"] .widget-body { padding: 1px 7px 7px; gap: 2px; }
        .widget[data-density="compact"] .w-sub { display: none; }
        .widget[data-density="compact"] .w-title { font-size: 10px; }
        .widget[data-density="compact"] .w-value { font-size: clamp(13px, 4.2cqw, 20px); }
        .widget[data-density="compact"] .w-toggle { padding: 3px 7px; font-size: 10px; margin-top: 2px; }
        .widget[data-density="compact"] .w-controls .w-toggle { margin-top: 0; }
        .widget[data-density="compact"] .w-mini { padding: 3px 5px; min-width: 22px; }
        .widget[data-density="compact"] .w-graph,
        .widget[data-density="compact"] .w-range { display: none; }
        .widget[data-density="expanded"] .widget-head { padding: 10px 12px 5px; gap: 8px; }
        .widget[data-density="expanded"] .widget-body { padding: 2px 14px 12px; gap: 4px; }
        .widget[data-density="expanded"] .w-title { font-size: 12.5px; }
        .widget[data-density="expanded"] .w-sub { font-size: 11.5px; }
        .widget[data-density="expanded"] .w-value { font-size: clamp(20px, 3.6cqw, 34px); }
        .widget[data-density="expanded"] .w-gauge { width: 86px; height: 86px; }
        .widget[data-density="expanded"] .w-spark { height: 52px; }
        .page[data-layout-preset^="3-6_"] .w-sub { display: none; }
        .page[data-layout-preset="3-6_wall_micro"] .widget-head { padding: 5px 6px 1px; }
        .page[data-layout-preset="3-6_wall_micro"] .widget-body { padding: 1px 6px 6px; }
        .page[data-layout-preset^="7-10_"] .widget-head { padding: 8px 9px 3px; }
        .page[data-layout-preset^="11-27_"] .widget-head { padding: 10px 12px 5px; }
        .page[data-layout-mode="phone"] {
          display: flex; flex-direction: column; padding: 8px; gap: 7px;
          overflow: hidden; height: 100%; max-height: 100%;
        }
        .page[data-layout-mode="phone"] .canvas {
          order: 1; position: relative; flex: 1 1 0%; width: 100%;
          height: auto; max-height: none; min-height: 0;
          overflow-y: auto; overflow-x: hidden; overscroll-behavior: contain;
          contain: none; scrollbar-width: none;
        }
        .page[data-layout-mode="phone"] .canvas::-webkit-scrollbar { width: 0; height: 0; }
        .page[data-layout-mode="phone"] .canvas-grid { display: none; }
        .page[data-layout-mode="phone"] .wireframe-guide { display: none !important; }
        .page[data-layout-mode="phone"] .instances {
          position: relative; inset: auto; top: auto; right: auto; bottom: auto; left: auto;
          display: flex; flex-direction: column; gap: 10px; padding: 12px 10px 22px;
          min-height: 0; width: 100%; box-sizing: border-box; pointer-events: auto;
        }
        .page[data-layout-mode="phone"] .rail-head,
        .page[data-layout-mode="phone"] .rail-mini-bar,
        .page[data-layout-mode="phone"] .rail-agenda-full,
        .page[data-layout-mode="phone"] .rail-agenda-mini { display: none !important; }
        .page[data-layout-mode="phone"] .rail {
          order: 2; position: relative; z-index: 25; flex: 0 0 auto;
        }
        .page[data-layout-mode="phone"][data-sb-position="top"] .rail { order: 0; }
        .page[data-layout-mode="phone"] .canvas-settings {
          position: fixed; right: 14px; bottom: 14px; z-index: 55;
        }
        .page[data-layout-mode="phone"] .sidebar-restore {
          position: fixed; top: 10px; left: 10px; z-index: 56;
        }
        .page[data-layout-mode="phone"][data-sb-position="bottom"] .sidebar-edit-bar { bottom: 84px; }
        .page[data-layout-mode="phone"][data-sb-position="bottom"] .sidebar-opts-popup { bottom: 134px; }
        .page[data-layout-mode="phone"][data-sb-enabled="1"] .canvas-settings { display: none !important; }
        .page[data-layout-mode="phone"] .canvas-menu {
          position: fixed; right: 14px; bottom: 86px; z-index: 60;
        }
        .page[data-layout-mode="phone"] .widget {
          position: relative !important; left: auto !important; top: auto !important;
          width: 100% !important; height: auto !important; min-height: clamp(112px, 18vh, 150px);
          flex: 0 0 auto; z-index: auto !important; pointer-events: auto;
        }
        .page[data-layout-mode="phone"] .widget[data-type="camera"] { min-height: clamp(220px, 50vh, 340px); }
        .page[data-layout-mode="phone"] .widget-head { padding: 8px 11px 4px; gap: 7px; cursor: default; }
        .page[data-layout-mode="phone"] .widget-body { padding: 2px 12px 11px; gap: 3px; }
        .page[data-layout-mode="phone"] .w-title { font-size: 12.5px; }
        .page[data-layout-mode="phone"] .w-sub { display: block; font-size: 11.5px; }
        .page[data-layout-mode="phone"] .w-value { font-size: clamp(22px, 6cqw, 34px); }
        .page[data-layout-mode="phone"] .w-toggle { padding: 5px 10px; font-size: 11px; }
        .page[data-layout-mode="phone"] .widget-resize { display: none !important; }
        .page[data-layout-mode="phone"] .w-quick-free .w-quick-btn { cursor: pointer; outline: none !important; }
        .cat-wrap { display: flex; flex-direction: column; gap: 12px; }
        .cat-cat h4 { margin: 0 0 7px; font-size: 12px; font-weight: 700; letter-spacing: 0.05em; text-transform: uppercase; color: #cbd5e1; }
        .cat-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(164px, 1fr)); gap: 9px; }
        .cat-item { position: relative; appearance: none; border: 1px solid rgba(148, 163, 184, 0.18); background: rgba(255, 255, 255, 0.04); color: #e2e8f0; border-radius: 14px; padding: 9px 9px 10px; cursor: pointer; display: flex; flex-direction: column; align-items: stretch; gap: 3px; text-align: left; transition: background 0.2s ease, border-color 0.2s ease, transform 0.15s ease; }
        .cat-item:hover { background: rgba(255, 255, 255, 0.08); border-color: color-mix(in srgb, var(--ad-accent, #38bdf8) 45%, transparent); }
        .cat-item:active { transform: scale(0.97); }
        .cat-prev { position: relative; display: flex; align-items: center; justify-content: center; width: 100%; height: 86px; margin-bottom: 4px; border-radius: 10px; overflow: hidden; flex: none; pointer-events: none; background: radial-gradient(120% 120% at 50% 0%, rgba(56, 189, 248, 0.14), rgba(2, 6, 16, 0.55)); border: 1px solid rgba(148, 163, 184, 0.14); }
        .cat-prev .cat-mini-widget { position: relative !important; left: auto !important; top: auto !important; width: 180px !important; height: 116px !important; flex: none; transform: scale(0.68); transform-origin: center center; pointer-events: none; z-index: 0 !important; box-shadow: 0 10px 24px -10px rgba(0, 0, 0, 0.6); }
        .cat-prev .cat-mini-widget .widget-head { cursor: default; }
        .cat-prev .cat-mini-widget[data-type="camera"] .w-main,
        .cat-prev .cat-mini-widget[data-type="camera"] .w-sub { display: none; }
        .cat-cam-wrap { height: 100%; margin: 0 7px 7px; }
        .cat-cam-shot { position: absolute; inset: 0; display: flex; align-items: center; justify-content: center; background: radial-gradient(circle at 30% 20%, rgba(129, 140, 248, 0.45), rgba(2, 6, 16, 0.9) 70%); color: #c7d2fe; }
        .cat-cam-shot svg { width: 28px; height: 28px; opacity: 0.85; }
        .cat-name { font-size: 12.5px; font-weight: 600; line-height: 1.25; }
        .cat-desc { font-size: 10px; line-height: 1.3; color: #94a3b8; }
        .cat-plus { position: absolute; top: 8px; right: 8px; z-index: 2; width: 24px; height: 24px; border-radius: 50%; display: grid; place-items: center; font-size: 16px; font-weight: 400; line-height: 1; color: #e0f2fe; background: rgba(14, 116, 144, 0.72); border: 1px solid rgba(125, 211, 252, 0.55); backdrop-filter: blur(6px); -webkit-backdrop-filter: blur(6px); }
        .empty {
          position: absolute; inset: 0; z-index: 1; display: grid; place-items: center; padding: 24px;
          pointer-events: none;
        }
        .empty-card {
          pointer-events: auto; max-width: 430px; width: min(100%, 430px); padding: 30px 28px;
          display: flex; flex-direction: column; align-items: center; text-align: center; gap: 10px;
          position: relative; border-radius: var(--ad-radius, 22px);
          background: linear-gradient(145deg, rgba(255, 255, 255, calc(0.075 * var(--ad-glass-alpha, 1))) 0%, rgba(15, 23, 42, calc(0.62 * var(--ad-glass-alpha, 1))) 100%);
          backdrop-filter: blur(22px) saturate(165%); -webkit-backdrop-filter: blur(22px) saturate(165%);
          box-shadow: 0 16px 38px -12px rgba(0, 0, 0, 0.65), inset 0 1px 0 rgba(255, 255, 255, 0.16);
          color: var(--gh-text-primary); overflow: hidden;
        }
        .empty-card::before {
          content: ""; position: absolute; inset: 0; border-radius: inherit; padding: var(--ad-border-width, 1px);
          background: linear-gradient(135deg, rgba(255, 255, 255, calc(0.30 * var(--ad-border-strength, 1))) 0%, rgba(56, 189, 248, calc(0.18 * var(--ad-border-strength, 1))) 42%, rgba(255, 255, 255, 0.02) 100%);
          -webkit-mask: linear-gradient(#fff 0 0) content-box, linear-gradient(#fff 0 0);
          -webkit-mask-composite: xor; mask-composite: exclude; pointer-events: none; z-index: 2;
        }
        .empty-card::after {
          content: ""; position: absolute; top: -40%; left: -30%; width: 160%; height: 160%;
          background: radial-gradient(circle at 28% 22%, color-mix(in srgb, var(--ad-accent, #38bdf8) 22%, transparent), transparent 55%);
          pointer-events: none; z-index: 0;
        }
        .empty-card > * { position: relative; z-index: 1; }
        .empty-icon {
          width: 54px; height: 54px; border-radius: 17px; display: grid; place-items: center;
          background: rgba(255, 255, 255, 0.05); border: 1px solid rgba(148, 163, 184, 0.18);
          color: var(--ad-accent, #38bdf8); box-shadow: 0 0 22px color-mix(in srgb, var(--ad-accent, #38bdf8) 22%, transparent);
        }
        .empty-icon svg { width: 26px; height: 26px; }
        .empty-card h2 { margin: 4px 0 0; font-size: 21px; font-weight: 600; letter-spacing: -0.01em; }
        .empty-card p { margin: 0; font-size: 13px; line-height: 1.45; color: var(--gh-text-secondary); }
        .gh-btn {
          appearance: none; border: 1px solid rgba(148, 163, 184, 0.18); background: rgba(255, 255, 255, 0.055);
          color: var(--gh-text-primary); border-radius: 14px; min-height: 42px; padding: 10px 16px;
          cursor: pointer; display: inline-flex; align-items: center; justify-content: center; gap: 8px;
          font-weight: 600; font-size: 13px; box-shadow: 0 4px 12px rgba(0, 0, 0, 0.35), inset 0 1px 0 rgba(255, 255, 255, 0.14);
          transition: transform 0.2s ease, background 0.25s ease, border-color 0.25s ease;
        }
        .gh-btn:hover { background: rgba(255, 255, 255, 0.10); }
        .gh-btn:active { transform: scale(0.96); }
        .empty-btn {
          margin-top: 8px; border-color: color-mix(in srgb, var(--ad-accent, #38bdf8) 42%, transparent);
          background: color-mix(in srgb, var(--ad-accent, #38bdf8) 15%, rgba(15, 23, 42, 0.55));
          color: var(--ad-accent, #38bdf8);
        }
        .empty-btn:hover { background: color-mix(in srgb, var(--ad-accent, #38bdf8) 22%, rgba(15, 23, 42, 0.55)); }
        .sb-snapshots-btn, .sb-user-themes { color: var(--ad-accent, #38bdf8); }
        .sb-user-themes:hover { color: #fff; }
        .sb-user-themes.has-update { color: #fbbf24; }
        .sb-user-themes.has-update:hover { color: #fde68a; }
        .sb-theme-dot {
          position: absolute; top: 5px; right: 5px; z-index: 3; width: 10px; height: 10px; border-radius: 50%;
          background: #fbbf24; border: 1.5px solid rgba(11, 18, 32, 0.88);
          box-shadow: 0 0 0 2px rgba(11, 18, 32, 0.55), 0 0 10px rgba(251, 191, 36, 0.8);
          pointer-events: none;
        }
        .empty-btn[hidden] { display: none !important; }

        /* Modal and settings */
        .modal {
          position: fixed; inset: 0; z-index: 9999; display: none; align-items: center; justify-content: center;
          padding: 22px; background: rgba(2, 6, 14, 0.62); backdrop-filter: blur(10px); -webkit-backdrop-filter: blur(10px);
          overscroll-behavior: contain;
        }
        .modal.open { display: flex; }
        .mpanel {
          position: relative; z-index: 5; width: min(680px, 95vw); max-height: min(88vh, var(--ad-vv-h, 88vh));
          display: flex; flex-direction: column; overflow: hidden; overscroll-behavior: contain;
          border-radius: 18px; padding: 16px 18px;
          background: linear-gradient(160deg, rgba(24, 34, 52, 0.88), rgba(10, 16, 28, 0.90));
          backdrop-filter: blur(34px) saturate(155%); -webkit-backdrop-filter: blur(34px) saturate(155%);
          border: 1px solid rgba(255, 255, 255, 0.16);
          box-shadow: 0 24px 80px rgba(0, 0, 0, 0.55), inset 0 1px 0 rgba(255, 255, 255, 0.10);
        }
        .mpanel.wide { width: min(920px, 96vw); }
        .mpanel.lights-panel { width: min(560px, 95vw); }
        .lm-wrap { display: flex; flex-direction: column; gap: 12px; }
        .lm-top { display: flex; align-items: center; justify-content: space-between; gap: 10px; flex-wrap: wrap; }
        .lm-actions { display: flex; align-items: center; gap: 6px; }
        .lm-total { font-size: 13px; color: #cbd5e1; }
        .lm-total b { font-size: 20px; color: #f8fafc; font-variant-numeric: tabular-nums; }
        .lm-empty { padding: 22px 12px; text-align: center; color: #94a3b8; font-size: 13px; border: 1px dashed rgba(148, 163, 184, 0.25); border-radius: 14px; }
        .lm-group { border: 1px solid rgba(148, 163, 184, 0.18); border-radius: 14px; background: rgba(255, 255, 255, 0.035); overflow: hidden; }
        .lm-group-head { display: flex; align-items: center; justify-content: space-between; gap: 8px; padding: 9px 12px; background: rgba(255, 255, 255, 0.04); }
        .lm-group-title { font-size: 12px; font-weight: 700; letter-spacing: 0.04em; text-transform: uppercase; color: #e2e8f0; }
        .lm-count { min-width: 22px; text-align: center; padding: 1px 7px; border-radius: 999px; font-size: 11px; font-weight: 700; background: rgba(251, 191, 36, 0.16); color: #fde68a; border: 1px solid rgba(251, 191, 36, 0.3); font-variant-numeric: tabular-nums; }
        .lm-list { display: flex; flex-direction: column; }
        .lm-row { display: flex; align-items: center; flex-wrap: wrap; gap: 8px; padding: 8px 12px; border-top: 1px solid rgba(148, 163, 184, 0.10); }
        .lm-row:first-child { border-top: 0; }
        .lm-ico { width: 18px; height: 18px; color: #fbbf24; flex: none; display: inline-flex; }
        .lm-ico svg { width: 100%; height: 100%; }
        .lm-info { flex: 1 1 120px; min-width: 0; }
        .lm-name { font-size: 12.5px; font-weight: 600; color: #f1f5f9; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
        .lm-meta { font-size: 10.5px; color: #94a3b8; }
        .lm-ctrls { flex: 1 1 100%; display: flex; flex-wrap: wrap; align-items: flex-end; gap: 8px 12px; padding: 2px 0 2px 26px; }
        .lm-ctl { flex: 1 1 150px; min-width: 110px; display: flex; flex-direction: column; gap: 2px; font-size: 10px; color: #94a3b8; }
        .lm-ctl > span { display: flex; align-items: center; justify-content: space-between; gap: 6px; }
        .lm-ctl b { color: #e2e8f0; font-variant-numeric: tabular-nums; }
        .lm-ctl-color { flex: 0 0 auto; min-width: 0; align-items: flex-start; }
        .lm-color { width: 42px; height: 26px; padding: 0; border: 1px solid rgba(148, 163, 184, 0.3); border-radius: 8px; background: transparent; cursor: pointer; }
        .lm-range { width: 100%; min-width: 60px; height: 18px; accent-color: #fbbf24; cursor: pointer; }
        .lm-btn { appearance: none; border: 1px solid rgba(251, 113, 133, 0.35); background: rgba(251, 113, 133, 0.12); color: #fecdd3; border-radius: 8px; padding: 5px 9px; font: inherit; font-size: 10.5px; font-weight: 700; cursor: pointer; flex: none; }
        .lm-btn:hover { background: rgba(251, 113, 133, 0.22); color: #fff; }
        .mhead { display: flex; align-items: center; justify-content: space-between; gap: 10px; margin-bottom: 10px; flex: none; }
        .mhead h3 { margin: 0; font-size: 18px; font-weight: 600; letter-spacing: -0.01em; }
        .mclose {
          appearance: none; border: 1px solid rgba(255, 255, 255, 0.14); background: rgba(255, 255, 255, 0.07);
          color: #eef2f7; width: 36px; height: 36px; border-radius: 50%; font-size: 22px; line-height: 1; cursor: pointer; flex: none;
        }
        .mclose:hover { background: rgba(255, 255, 255, 0.14); }
        #mbody {
          flex: 1 1 auto; overflow-y: auto; overflow-x: hidden; min-height: 0; padding-right: 4px;
          touch-action: pan-y; overscroll-behavior: contain; -webkit-overflow-scrolling: touch;
          scrollbar-width: thin; scrollbar-color: rgba(148, 163, 184, 0.35) transparent;
        }
        .snap-top { display: flex; flex-direction: column; gap: 10px; margin-bottom: 12px; }
        .snap-desc { font-size: 12.5px; line-height: 1.5; color: #cbd5e1; }
        .snap-form { display: flex; gap: 8px; flex-wrap: wrap; align-items: center; }
        .snap-form .set-input { flex: 1 1 220px; min-width: 0; }
        .snap-list { display: flex; flex-direction: column; gap: 8px; }
        .snap-row {
          display: flex; align-items: center; justify-content: space-between; gap: 10px;
          padding: 10px 12px; border-radius: 14px; background: rgba(255, 255, 255, 0.045);
          border: 1px solid rgba(255, 255, 255, 0.08);
        }
        .snap-row.snap-clickable { cursor: pointer; transition: background 0.18s ease, border-color 0.18s ease; }
        .snap-row.snap-clickable:hover, .snap-row.snap-clickable:focus-visible {
          background: rgba(56, 189, 248, 0.1); border-color: rgba(56, 189, 248, 0.35);
        }
        .snap-row.snap-clickable:focus-visible { outline: 2px solid #38bdf8; outline-offset: 2px; }
        .snap-row.is-update {
          border-color: rgba(251, 191, 36, 0.42);
          background: linear-gradient(135deg, rgba(251, 191, 36, 0.10), rgba(255, 255, 255, 0.04));
        }
        .snap-row.is-update.snap-clickable:hover, .snap-row.is-update.snap-clickable:focus-visible {
          border-color: rgba(251, 191, 36, 0.62);
          background: linear-gradient(135deg, rgba(251, 191, 36, 0.16), rgba(255, 255, 255, 0.06));
        }
        .snap-update-tag {
          display: inline-flex; align-items: center; gap: 4px; width: fit-content;
          font-size: 10.5px; font-weight: 700; color: #fde68a;
          background: rgba(251, 191, 36, 0.14); border: 1px solid rgba(251, 191, 36, 0.35);
          border-radius: 999px; padding: 2px 8px; margin-bottom: 5px;
        }
        .snap-info { min-width: 0; flex: 1 1 auto; }
        .snap-name { font-size: 13.5px; font-weight: 700; color: #f8fafc; overflow-wrap: anywhere; }
        .snap-meta { font-size: 11.5px; color: #94a3b8; margin: 2px 0 6px; }
        .snap-actions { display: flex; gap: 6px; flex-wrap: wrap; }
        .snap-hint { font-size: 11.5px; color: #7dd3fc; font-weight: 700; white-space: nowrap; }
        .snap-msg { font-size: 12px; color: #34d399; min-height: 16px; }
        .snap-warn { font-size: 12px; color: #fbbf24; }
        .onb-wrap { display: flex; flex-direction: column; gap: 12px; }
        .set-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 12px; align-items: start; }
        .set-tabs {
          position: sticky; top: 0; z-index: 4; display: flex; align-items: center; gap: 6px;
          padding: 4px 0 10px; margin: -4px 0 2px; overflow-x: auto; scrollbar-width: none;
          background: linear-gradient(180deg, rgba(16, 24, 40, 0.96), rgba(16, 24, 40, 0.74) 78%, transparent);
          backdrop-filter: blur(12px); -webkit-backdrop-filter: blur(12px);
        }
        .set-tabs::-webkit-scrollbar { display: none; }
        .wg-top {
          position: sticky; top: 0; z-index: 5; margin: -4px 0 6px; padding: 6px 0 8px;
          background: linear-gradient(180deg, rgba(16, 24, 40, 0.97), rgba(16, 24, 40, 0.86) 86%, transparent);
          backdrop-filter: blur(14px); -webkit-backdrop-filter: blur(14px);
        }
        .wg-top .set-tabs { position: static; margin: 0; padding: 4px 0 0; background: none; backdrop-filter: none; -webkit-backdrop-filter: none; }
        .wg-preview {
          display: flex; align-items: center; gap: 10px; padding: 6px 8px; margin-bottom: 4px;
          border-radius: 16px; border: 1px solid rgba(148, 163, 184, 0.14);
          background: radial-gradient(circle at 50% 20%, rgba(56, 189, 248, 0.10), rgba(8, 13, 24, 0.42));
        }
        .wg-preview-lbl { flex: none; font-size: 10px; font-weight: 700; letter-spacing: 0.08em; text-transform: uppercase; color: #94a3b8; writing-mode: vertical-rl; transform: rotate(180deg); }
        .wg-preview-stage { flex: 1 1 auto; min-width: 0; height: 122px; display: flex; align-items: center; justify-content: center; overflow: hidden; }
        .wg-preview-stage .widget.wg-preview-card {
          position: relative !important; left: auto !important; top: auto !important;
          width: 250px !important; max-width: 100% !important; height: 112px !important;
          min-height: 0 !important; z-index: auto !important; flex: none;
          pointer-events: none !important; cursor: default !important; margin: 0 auto;
        }
        .wg-preview-stage .wg-preview-card .widget-head { cursor: default !important; padding-right: 12px !important; }
        .wg-preview-stage .wg-preview-card .widget-tools,
        .wg-preview-stage .wg-preview-card .widget-resize { display: none !important; }
        .wg-preview-empty { font-size: 11.5px; color: #94a3b8; }
        .set-tab {
          appearance: none; border: 1px solid rgba(148, 163, 184, 0.22); background: rgba(255, 255, 255, 0.045);
          color: #cbd5e1; border-radius: 999px; padding: 7px 12px; font: inherit; font-size: 12px; font-weight: 700;
          cursor: pointer; white-space: nowrap; transition: background 0.18s ease, color 0.18s ease, border-color 0.18s ease;
        }
        .set-tab:hover { background: rgba(255, 255, 255, 0.09); color: #fff; }
        .set-tab.active {
          color: #06121f; background: linear-gradient(90deg, #38bdf8, #22d3ee);
          border-color: transparent; box-shadow: 0 4px 16px rgba(56, 189, 248, 0.25);
        }
        .set-tab:focus-visible { outline: 2px solid #38bdf8; outline-offset: 2px; }
        .set-tab-panel[hidden] { display: none !important; }
        .set-sec {
          position: relative; margin: 0; padding: 10px 12px; border-radius: 14px;
          background: rgba(255, 255, 255, 0.035); border: 1px solid rgba(255, 255, 255, 0.08); min-width: 0;
        }
        .set-sec.wide { grid-column: 1 / -1; }
        .set-sec h4 { margin: 0 0 7px; font-size: 12px; font-weight: 700; letter-spacing: 0.04em; text-transform: uppercase; color: #cbd5e1; }
        .set-sec h5 { margin: 10px 0 6px; font-size: 11.5px; font-weight: 700; letter-spacing: 0.03em; color: #cbd5e1; }
        .set-row {
          display: flex; align-items: center; justify-content: space-between; gap: 8px;
          padding: 5px 9px; margin-bottom: 5px; border-radius: 10px; background: rgba(255, 255, 255, 0.04); flex-wrap: wrap;
        }
        .set-row.col { flex-direction: column; align-items: stretch; gap: 5px; }
        .set-row .lbl { flex: 0 1 155px; min-width: 105px; font-size: 12px; color: #dbe4ef; }
        .set-row.col .lbl { flex: 0 0 auto; min-width: 0; font-size: 11.5px; color: #94a3b8; }
        .set-row .lbl b { color: #f8fafc; font-variant-numeric: tabular-nums; }
        .set-input {
          width: auto; min-width: 120px; max-width: 100%; flex: 1 1 160px;
          padding: 6px 9px; border-radius: 9px; border: 1px solid rgba(148, 163, 184, 0.24);
          background: rgba(15, 23, 42, 0.55); color: #eef2f7; font-size: 12px; line-height: 1.3;
        }
        .set-row.col .set-input { flex: 0 0 auto; width: 100%; min-width: 0; }
        select.set-input[multiple] { width: 100%; flex-basis: 100%; min-height: 92px; padding: 6px; }
        .set-input:focus { outline: none; border-color: var(--ad-accent, #38bdf8); box-shadow: 0 0 0 2px color-mix(in srgb, var(--ad-accent, #38bdf8) 22%, transparent); }
        .set-textarea {
          width: 100%; min-height: 230px; resize: vertical; padding: 12px; border-radius: 12px;
          border: 1px solid rgba(148, 163, 184, 0.24); background: rgba(8, 13, 24, 0.72); color: #dbeafe;
          font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace; font-size: 11.5px; line-height: 1.4;
          margin-bottom: 10px;
        }
        .set-textarea:focus { outline: none; border-color: var(--ad-accent, #38bdf8); }
        .set-range { flex: 1 1 150px; accent-color: var(--ad-accent, #38bdf8); min-width: 110px; }
        .set-color { width: 46px; height: 32px; padding: 2px; border-radius: 9px; border: 1px solid rgba(255, 255, 255, 0.18); background: rgba(255, 255, 255, 0.06); cursor: pointer; }
        .sop-border-inline { flex-wrap: nowrap; }
        .sop-border-inline .set-range { min-width: 70px; }
        .set-check { display: inline-flex; align-items: center; gap: 8px; font-size: 12.5px; color: #dbe4ef; cursor: pointer; padding: 4px 0; }
        .set-check input { width: 15px; height: 15px; accent-color: var(--ad-accent, #38bdf8); }
        .set-checks { display: grid; grid-template-columns: 1fr 1fr; gap: 2px 10px; margin: 4px 0 2px; }
        .switch { position: relative; display: inline-flex; align-items: center; cursor: pointer; flex: none; }
        .switch input { position: absolute; opacity: 0; width: 0; height: 0; }
        .switch-ui { width: 38px; height: 22px; border-radius: 999px; background: rgba(148, 163, 184, 0.25); border: 1px solid rgba(148, 163, 184, 0.25); position: relative; transition: background 0.2s ease, border-color 0.2s ease; }
        .switch-ui::after { content: ""; position: absolute; top: 2px; left: 2px; width: 16px; height: 16px; border-radius: 50%; background: #e2e8f0; transition: transform 0.2s ease; box-shadow: 0 1px 4px rgba(0, 0, 0, 0.4); }
        .switch input:checked + .switch-ui { background: color-mix(in srgb, var(--ad-accent, #38bdf8) 55%, rgba(15, 23, 42, 0.5)); border-color: color-mix(in srgb, var(--ad-accent, #38bdf8) 55%, transparent); }
        .switch input:checked + .switch-ui::after { transform: translateX(16px); background: #fff; }
        .sb-order { display: flex; flex-direction: column; gap: 5px; }
        .sb-order-row { display: flex; align-items: center; gap: 6px; padding: 5px 8px; border-radius: 10px; background: rgba(255, 255, 255, 0.035); }
        .sb-order-row .set-check { flex: 1; min-width: 0; }
        .mini {
          appearance: none; border: 1px solid rgba(148, 163, 184, 0.26); background: rgba(255, 255, 255, 0.055);
          color: #eef2f7; border-radius: 9px; padding: 6px 10px; font-size: 12px; font-weight: 600; cursor: pointer; white-space: nowrap;
        }
        .mini:hover { background: rgba(255, 255, 255, 0.10); }
        .mini.primary { background: linear-gradient(90deg, #38bdf8, #22d3ee); color: #06121f; border-color: transparent; }
        .mini.danger { background: rgba(251, 113, 133, 0.14); border-color: rgba(251, 113, 133, 0.45); color: #fecdd3; }
        .set-actions { display: flex; flex-wrap: wrap; gap: 8px; margin-top: 8px; }
        .lg-list { display: flex; flex-direction: column; gap: 8px; }
        .lg-row { display: flex; align-items: center; flex-wrap: wrap; gap: 8px; }
        .lg-row .lg-title { flex: 1 1 140px; min-width: 120px; }
        .lg-row .lg-search { flex: 1 1 150px; min-width: 130px; }
        .lg-row .lg-entity { flex: 2 1 220px; min-width: 180px; }
        .lg-row .lg-del { flex: none; }
        .mini:disabled { opacity: 0.42; cursor: not-allowed; filter: grayscale(0.35); }
        .wf-cats { display: flex; flex-wrap: wrap; gap: 6px; margin-top: 9px; }
        .wf-cat {
          appearance: none; border: 1px solid rgba(148, 163, 184, 0.22); background: rgba(255, 255, 255, 0.045);
          color: #cbd5e1; border-radius: 999px; padding: 4px 9px; font-size: 11px; font-weight: 600; cursor: pointer;
          display: inline-flex; align-items: center; gap: 5px;
        }
        .wf-cat span { font-size: 10px; opacity: 0.7; font-variant-numeric: tabular-nums; }
        .wf-cat:hover { background: rgba(255, 255, 255, 0.085); border-color: rgba(56, 189, 248, 0.36); }
        .wf-cat.active { background: color-mix(in srgb, #38bdf8 22%, rgba(15, 23, 42, 0.6)); border-color: #38bdf8; color: #f0f9ff; }
        .wf-gallery {
          display: grid; grid-template-columns: repeat(auto-fill, minmax(165px, 1fr)); gap: 8px;
          max-height: 350px; overflow: auto; overscroll-behavior: contain; margin: 9px 0 4px; padding: 2px;
        }
        .wf-card {
          appearance: none; display: flex; flex-direction: column; gap: 6px; padding: 7px; min-width: 0;
          text-align: left; border-radius: 12px; cursor: pointer;
          border: 1px solid rgba(148, 163, 184, 0.2); background: rgba(255, 255, 255, 0.035); color: #e2e8f0;
          transition: border-color 0.18s ease, background 0.18s ease, transform 0.18s ease, box-shadow 0.18s ease;
        }
        .wf-card:hover { background: rgba(255, 255, 255, 0.065); border-color: rgba(56, 189, 248, 0.45); transform: translateY(-1px); }
        .wf-card.active {
          border-color: #38bdf8; background: rgba(56, 189, 248, 0.10);
          box-shadow: 0 0 0 1px rgba(56, 189, 248, 0.35), 0 8px 22px rgba(2, 132, 199, 0.18);
        }
        .wf-card:focus-visible { outline: 2px solid #38bdf8; outline-offset: 2px; }
        .wf-thumb { display: block; width: 100%; aspect-ratio: 160 / 96; border-radius: 8px; overflow: hidden; }
        .wf-svg { display: block; width: 100%; height: 100%; }
        .wf-meta { display: flex; flex-direction: column; gap: 2px; min-width: 0; padding: 0 2px 1px; }
        .wf-name { font-size: 11.5px; font-weight: 700; color: #f1f5f9; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
        .wf-sub { font-size: 10px; color: #94a3b8; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; font-variant-numeric: tabular-nums; }
        #setWireframeMsg.warn { color: #fbbf24; }
        #setWireframePanel .set-check { padding: 2px 0; }
        .muted { font-size: 11.5px; line-height: 1.4; color: #94a3b8; }
        .err { min-height: 16px; margin-top: 5px; font-size: 11.5px; color: #fb7185; }
        .bg-list { display: grid; grid-template-columns: repeat(auto-fill, minmax(112px, 1fr)); gap: 8px; margin-bottom: 9px; }
        .bg-preset { position: relative; min-width: 0; }
        .bg-chip {
          appearance: none; width: 100%; border: 1px solid rgba(148, 163, 184, 0.22); background: rgba(255, 255, 255, 0.035);
          color: #dbe4ef; border-radius: 11px; padding: 5px; cursor: pointer; display: flex; flex-direction: column; gap: 4px; text-align: left; overflow: hidden;
        }
        .bg-chip:hover { border-color: color-mix(in srgb, var(--ad-accent, #38bdf8) 45%, transparent); background: rgba(255, 255, 255, 0.065); }
        .bg-chip.active { border-color: var(--ad-accent, #38bdf8); box-shadow: 0 0 0 1px color-mix(in srgb, var(--ad-accent, #38bdf8) 45%, transparent), 0 0 16px color-mix(in srgb, var(--ad-accent, #38bdf8) 20%, transparent); }
        .bg-chip.static { cursor: default; }
        .bg-chip.bg-none { align-items: center; justify-content: center; min-height: 70px; font-size: 12px; font-weight: 600; }
        .bg-thumb { display: block; width: 100%; height: 48px; border-radius: 7px; background-color: rgba(15, 23, 42, 0.6); background-size: cover; background-position: center; border: 1px solid rgba(255, 255, 255, 0.08); }
        .bg-name { display: block; font-size: 10.5px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; padding: 0 2px; }
        .bg-del {
          position: absolute; top: -5px; right: -5px; width: 20px; height: 20px; border-radius: 50%; padding: 0;
          border: 1px solid rgba(255, 255, 255, 0.2); background: rgba(251, 113, 133, 0.92); color: #2b0b12;
          font-size: 14px; font-weight: 700; line-height: 1; cursor: pointer; display: grid; place-items: center;
          box-shadow: 0 2px 8px rgba(0, 0, 0, 0.4);
        }
        .bg-del:hover { background: #fb7185; }
        .bg-empty { grid-column: 1 / -1; }
        .bg-add { display: flex; gap: 7px; align-items: stretch; flex-wrap: wrap; }
        .bg-add .set-input { flex: 1 1 150px; min-width: 0; }
        .bg-add .mini { min-width: 38px; font-size: 17px; line-height: 1; }
        .bg-file-input { position: absolute; width: 1px; height: 1px; opacity: 0; pointer-events: none; }
        .bg-file-btn { display: inline-flex; align-items: center; justify-content: center; min-width: 52px; font-size: 12px !important; cursor: pointer; }
        .bg-file-btn:hover { background: rgba(255, 255, 255, 0.10); }
        .ent-list { display: flex; flex-direction: column; gap: 3px; max-height: 145px; overflow: auto; padding: 4px; border-radius: 10px; border: 1px solid rgba(148, 163, 184, 0.16); background: rgba(8, 13, 24, 0.35); }
        .ent-item { display: flex; align-items: center; gap: 8px; padding: 5px 7px; border-radius: 7px; font-size: 12px; color: #dbe4ef; cursor: pointer; }
        .ent-item:hover { background: rgba(255, 255, 255, 0.055); }
        .ent-item input { width: 15px; height: 15px; accent-color: var(--ad-accent, #38bdf8); flex: none; }
        .ent-item span { min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
        .wg-dims { display: grid; grid-template-columns: repeat(auto-fit, minmax(165px, 1fr)); gap: 7px; }
        .wg-dims .set-row { margin-bottom: 0; }
        .wg-dims .set-input { min-width: 70px; flex-basis: 90px; }
        .set-row .set-color { flex: none; }
        .qb-list { display: flex; flex-direction: column; gap: 7px; }
        .qb-row { display: flex; flex-direction: column; gap: 5px; padding: 7px; border-radius: 10px; background: rgba(255, 255, 255, 0.035); border: 1px solid rgba(148, 163, 184, 0.14); }
        .qb-top, .qb-bottom { display: flex; align-items: center; gap: 5px; flex-wrap: wrap; }
        .qb-top .qb-label { flex: 1 1 150px; min-width: 110px; }
        .qb-top .qb-icon { flex: 0 1 110px; min-width: 86px; }
        .qb-top .qb-size { flex: 0 1 125px; min-width: 104px; }
        .qb-bottom .set-input { flex: 1 1 150px; min-width: 110px; }
        .qb-bottom .qb-action { flex: 0 1 210px; min-width: 150px; }
        .qb-bottom .qb-service { flex: 1 1 130px; min-width: 105px; }
        .qb-bottom .qb-entity { flex: 1 1 170px; min-width: 120px; }
        .qb-xy { display: inline-flex; align-items: center; gap: 6px; flex: 0 1 auto; }
        .qb-xy label { display: inline-flex; align-items: center; gap: 4px; font-size: 12px; color: #94a3b8; }
        .qb-xy .set-input { flex: 0 0 72px; width: 72px; min-width: 72px; padding: 4px 6px; }
        .qb-del { width: 28px; height: 28px; padding: 0; font-size: 16px; line-height: 1; flex: none; }
        .qb-layout-box { display: grid; grid-template-columns: repeat(auto-fit, minmax(220px, 1fr)); gap: 7px; padding: 7px; margin-bottom: 8px; border-radius: 10px; background: rgba(56, 189, 248, 0.055); border: 1px solid rgba(56, 189, 248, 0.18); }
        .qb-layout-box .set-row { margin-bottom: 0; }
        .qb-cam-corners { grid-column: 1 / -1; display: grid; grid-template-columns: repeat(auto-fit, minmax(220px, 1fr)); gap: 7px; padding-top: 4px; border-top: 1px dashed rgba(56, 189, 248, 0.24); }
        .qb-style-box { display: grid; grid-template-columns: repeat(auto-fit, minmax(220px, 1fr)); gap: 7px; padding: 7px; margin-bottom: 8px; border-radius: 10px; background: rgba(255, 255, 255, 0.035); border: 1px solid rgba(148, 163, 184, 0.16); }
        .qb-style-box .set-row { margin-bottom: 0; }
        .qb-inline { display: inline-flex; align-items: center; gap: 6px; flex: 1 1 130px; justify-content: flex-end; }
        .qb-top .qb-display { flex: 0 1 140px; min-width: 112px; }
        .qb-cam-bar { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; padding: 5px 8px; border-radius: 8px; background: rgba(56, 189, 248, 0.08); border: 1px solid rgba(56, 189, 248, 0.24); }
        .qb-cam-lbl { font-size: 11.5px; font-weight: 600; color: #bae6fd; white-space: nowrap; flex: none; }
        .qb-cam-bar .qb-cam { flex: 1 1 180px; min-width: 140px; }
        .confirm-text { font-size: 13.5px; line-height: 1.55; color: #dbe4ef; padding: 4px 0 8px; }
        .empty-note { padding: 28px 10px; text-align: center; color: #94a3b8; font-size: 13px; }
        .mpanel.security-panel { width: min(560px, 95vw); }
        .sec-wrap { display: flex; flex-direction: column; gap: 10px; }
        .sec-status { display: flex; align-items: center; gap: 11px; padding: 10px 12px; border-radius: 14px; border: 1px solid rgba(148, 163, 184, 0.18); background: rgba(255, 255, 255, 0.035); }
        .sec-status-ico { width: 34px; height: 34px; flex: none; display: inline-flex; align-items: center; justify-content: center; color: #64748b; }
        .sec-status-ico svg, .sec-status-ico .ad-ha-icon { width: 100%; height: 100%; display: block; }
        .sec-status-text { min-width: 0; flex: 1 1 auto; }
        .sec-status-title { font-size: 13.5px; font-weight: 700; color: #f8fafc; line-height: 1.15; }
        .sec-status-state { font-size: 15px; font-weight: 700; line-height: 1.2; margin-top: 2px; }
        .sec-tone-eco { color: #00e676; }
        .sec-tone-alert { color: #ff5252; }
        .sec-tone-warm { color: #f39c12; }
        .sec-tone-cool { color: #38bdf8; }
        .sec-tone-off { color: #64748b; }
        .sec-status-ico.sec-tone-eco { animation: sec-ok-glow 4s ease-in-out infinite; }
        .sec-status-ico.sec-tone-alert { animation: sec-alarm-glow 3s ease-in-out infinite; }
        .sec-status-ico.sec-tone-warm { animation: sec-night-glow 3s ease-in-out infinite; }
        @keyframes sec-ok-glow { 0%, 100% { opacity: 1; filter: drop-shadow(0 0 8px rgba(0, 230, 118, 0.8)); } 50% { opacity: 0.5; filter: drop-shadow(0 0 2px rgba(0, 230, 118, 0.2)); } }
        @keyframes sec-alarm-glow { 0%, 100% { opacity: 1; filter: drop-shadow(0 0 8px rgba(255, 82, 82, 0.8)); } 50% { opacity: 0.5; filter: drop-shadow(0 0 2px rgba(255, 82, 82, 0.2)); } }
        @keyframes sec-night-glow { 0%, 100% { opacity: 1; filter: drop-shadow(0 0 8px rgba(243, 156, 18, 0.8)); } 50% { opacity: 0.5; filter: drop-shadow(0 0 2px rgba(243, 156, 18, 0.2)); } }
        .sec-open-list { font-size: 11.5px; line-height: 1.35; color: #cbd5e1; margin-top: 4px; overflow-wrap: anywhere; }
        .sec-open-list b { color: #f8fafc; }
        .sec-open-list.sec-open-none { color: #94a3b8; }
        .sec-actions { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 8px; }
        .sec-act { appearance: none; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 5px; min-height: 70px; padding: 8px 6px; border-radius: 12px; border: 1px solid rgba(148, 163, 184, 0.28); background: rgba(255, 255, 255, 0.045); font: inherit; font-size: 11.5px; font-weight: 700; cursor: pointer; text-align: center; transition: filter 0.18s ease, transform 0.12s ease; }
        .sec-act:hover { filter: brightness(1.16); }
        .sec-act:active { transform: scale(0.98); }
        .sec-act svg, .sec-act .ad-ha-icon { width: 24px; height: 24px; flex: none; --mdc-icon-size: 24px; display: block; }
        .sec-pin-row { display: flex; align-items: center; gap: 8px; }
        .sec-pin-row .sec-pin { flex: 1 1 auto; min-width: 0; }
        .sec-msg { font-size: 11px; color: #fb7185; }
        .sec-msg:empty { display: none; }
        .sec-cats { display: flex; flex-direction: column; gap: 8px; }
        .sec-cat { border: 1px solid rgba(148, 163, 184, 0.16); border-radius: 14px; background: rgba(255, 255, 255, 0.035); overflow: hidden; }
        .sec-cat-head { display: flex; align-items: center; justify-content: space-between; gap: 8px; padding: 8px 12px; background: rgba(255, 255, 255, 0.045); }
        .sec-cat-title { font-size: 11.5px; font-weight: 700; letter-spacing: 0.06em; text-transform: uppercase; color: #e2e8f0; }
        .sec-cat-count { font-size: 10.5px; font-weight: 700; color: #94a3b8; padding: 1px 7px; border-radius: 999px; background: rgba(148, 163, 184, 0.14); border: 1px solid rgba(148, 163, 184, 0.22); font-variant-numeric: tabular-nums; }
        .sec-cat-count.active { color: #fecdd3; background: rgba(251, 113, 133, 0.16); border-color: rgba(251, 113, 133, 0.35); }
        .sec-cat-list { display: flex; flex-direction: column; }
        .sec-row { display: flex; align-items: center; gap: 9px; padding: 8px 12px; border-top: 1px solid rgba(148, 163, 184, 0.10); }
        .sec-row:first-child { border-top: 0; }
        .sec-row-ico { width: 18px; height: 18px; flex: none; color: #94a3b8; display: inline-flex; align-items: center; justify-content: center; }
        .sec-row-ico svg, .sec-row-ico .ad-ha-icon { width: 100%; height: 100%; --mdc-icon-size: 18px; display: block; }
        .sec-row.on .sec-row-ico { color: #fb7185; filter: drop-shadow(0 0 6px rgba(251, 113, 133, 0.55)); }
        .sec-row-name { flex: 1 1 auto; min-width: 0; font-size: 12.5px; font-weight: 600; color: #f1f5f9; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
        .sec-row-state { font-size: 11px; font-weight: 600; color: #94a3b8; flex: none; }
        .sec-row.on .sec-row-state { color: #fb7185; }
        .sec-empty { padding: 10px 12px; font-size: 11.5px; color: #94a3b8; }
        .agenda-list { display: flex; flex-direction: column; gap: 6px; }
        .agenda-row { display: flex; align-items: baseline; gap: 10px; padding: 8px 10px; border-radius: 10px; background: rgba(255, 255, 255, 0.04); font-size: 13px; }
        .agenda-title { flex: 1; min-width: 0; color: #eef2f7; }
        .agenda-loc { font-size: 11px; color: #94a3b8; }
        .sun-modal { display: flex; flex-direction: column; gap: 14px; }
        .sky-tabs {
          display: inline-flex; align-self: flex-start; padding: 3px; gap: 3px; border-radius: 11px;
          background: rgba(255, 255, 255, 0.045); border: 1px solid rgba(148, 163, 184, 0.14);
        }
        .sky-tab {
          appearance: none; border: 1px solid transparent; background: transparent; color: #94a3b8;
          font: inherit; font-size: 12px; font-weight: 650; padding: 6px 12px; border-radius: 8px; cursor: pointer;
          display: inline-flex; align-items: center; gap: 6px;
          transition: background 0.18s ease, color 0.18s ease, border-color 0.18s ease;
        }
        .sky-tab svg { width: 15px; height: 15px; }
        .sky-tab:hover { color: #e2e8f0; background: rgba(255, 255, 255, 0.06); }
        .sky-tab.active {
          color: #f8fafc; border-color: rgba(251, 191, 36, 0.28);
          background: linear-gradient(145deg, rgba(251, 191, 36, 0.22), rgba(251, 191, 36, 0.08));
          box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.08);
        }
        .sky-tab[data-sky-tab="moon"].active {
          border-color: rgba(165, 180, 252, 0.32);
          background: linear-gradient(145deg, rgba(165, 180, 252, 0.22), rgba(165, 180, 252, 0.08));
        }
        .sky-panel { display: flex; flex-direction: column; gap: 14px; }
        .sun-head { display: flex; align-items: center; gap: 11px; }
        .sun-head-ico {
          width: 38px; height: 38px; flex: none; display: grid; place-items: center; border-radius: 12px;
          color: #fbbf24; background: radial-gradient(circle at 35% 30%, rgba(251, 191, 36, 0.28), rgba(251, 191, 36, 0.06));
          border: 1px solid rgba(251, 191, 36, 0.26);
        }
        .sun-head-ico svg { width: 23px; height: 23px; }
        .sun-head-ico.moon {
          color: #c7d2fe;
          background: radial-gradient(circle at 35% 30%, rgba(165, 180, 252, 0.28), rgba(165, 180, 252, 0.06));
          border-color: rgba(165, 180, 252, 0.26);
        }
        .sun-head-ico.moon svg { width: 28px; height: 28px; }
        .sun-head-info { min-width: 0; }
        .sun-head-title { font-size: 15px; font-weight: 650; color: #f8fafc; }
        .sun-head-sub { font-size: 12px; color: #94a3b8; font-variant-numeric: tabular-nums; }
        .sun-chart-wrap {
          position: relative; border-radius: 14px; padding: 6px 6px 2px; overflow: hidden; touch-action: pan-y;
          background: linear-gradient(180deg, rgba(14, 23, 42, 0.72), rgba(8, 14, 27, 0.55));
          border: 1px solid rgba(148, 163, 184, 0.16);
        }
        .sun-svg { display: block; width: 100%; height: auto; }
        .sun-grid { stroke: rgba(148, 163, 184, 0.14); stroke-width: 1; }
        .sun-grid-h { stroke-dasharray: 2 5; }
        .sun-horizon { stroke: rgba(251, 191, 36, 0.45); stroke-width: 1.4; stroke-dasharray: 5 5; }
        .sun-axis { fill: #94a3b8; font-size: 10px; font-family: inherit; font-variant-numeric: tabular-nums; }
        .sun-curve {
          fill: none; stroke: #fbbf24; stroke-width: 2.4; stroke-linecap: round; stroke-linejoin: round;
          stroke-dasharray: 1; stroke-dashoffset: 1;
          animation: sunDraw 1.1s cubic-bezier(0.22, 1, 0.36, 1) forwards;
          filter: drop-shadow(0 0 6px rgba(251, 191, 36, 0.35));
        }
        @keyframes sunDraw { to { stroke-dashoffset: 0; } }
        .sun-mark-line { stroke: rgba(251, 191, 36, 0.24); stroke-width: 1; stroke-dasharray: 3 5; }
        .sun-mark-dot { fill: #fbbf24; stroke: rgba(15, 23, 42, 0.9); stroke-width: 1.5; }
        .sun-mark-lbl { fill: #fde68a; font-size: 10.5px; font-weight: 600; font-family: inherit; font-variant-numeric: tabular-nums; }
        .sun-now-line { stroke: rgba(248, 250, 252, 0.28); stroke-width: 1; stroke-dasharray: 2 4; }
        .sun-now-dot { fill: #fff7d6; stroke: #f59e0b; stroke-width: 2; filter: drop-shadow(0 0 6px rgba(251, 191, 36, 0.8)); }
        .sun-now-halo {
          fill: rgba(251, 191, 36, 0.18); transform-box: fill-box; transform-origin: center;
          animation: sunPulse 2.4s ease-out infinite;
        }
        @keyframes sunPulse {
          0% { transform: scale(0.55); opacity: 0.85; }
          70% { transform: scale(1.5); opacity: 0; }
          100% { transform: scale(1.5); opacity: 0; }
        }
        .sun-hline { stroke: rgba(248, 250, 252, 0.55); stroke-width: 1; stroke-dasharray: 3 3; opacity: 0; }
        .sun-hdot { fill: #f8fafc; stroke: #0f172a; stroke-width: 1.5; opacity: 0; }
        .sun-tip {
          position: absolute; z-index: 2; transform: translate(-50%, -145%); padding: 4px 8px; border-radius: 7px;
          background: rgba(8, 13, 25, 0.92); border: 1px solid rgba(251, 191, 36, 0.34);
          color: #fde68a; font-size: 10.5px; font-weight: 600; white-space: nowrap; pointer-events: none;
          opacity: 0; transition: opacity 0.12s ease; font-variant-numeric: tabular-nums;
          box-shadow: 0 6px 18px rgba(0, 0, 0, 0.35);
        }
        .sun-tip.show { opacity: 1; }
        .sun-chart-wrap.moon .sun-curve { stroke: #a5b4fc; filter: drop-shadow(0 0 6px rgba(165, 180, 252, 0.45)); }
        .sun-chart-wrap.moon .sun-horizon { stroke: rgba(165, 180, 252, 0.45); }
        .sun-chart-wrap.moon .sun-mark-line { stroke: rgba(165, 180, 252, 0.24); }
        .sun-chart-wrap.moon .sun-mark-dot { fill: #a5b4fc; }
        .sun-chart-wrap.moon .sun-mark-lbl { fill: #c7d2fe; }
        .sun-chart-wrap.moon .sun-now-dot { fill: #eef2ff; stroke: #818cf8; filter: drop-shadow(0 0 6px rgba(165, 180, 252, 0.85)); }
        .sun-chart-wrap.moon .sun-now-halo { fill: rgba(165, 180, 252, 0.18); }
        .sun-chart-wrap.moon .sun-tip { border-color: rgba(165, 180, 252, 0.34); color: #c7d2fe; }
        .sun-stats { display: grid; grid-template-columns: repeat(auto-fit, minmax(112px, 1fr)); gap: 7px; }
        .sun-stat {
          display: flex; flex-direction: column; gap: 3px; padding: 9px 10px; border-radius: 11px; min-width: 0;
          background: rgba(255, 255, 255, 0.04); border: 1px solid rgba(148, 163, 184, 0.12);
        }
        .sun-stat-lbl { font-size: 10px; font-weight: 600; letter-spacing: 0.03em; text-transform: uppercase; color: #94a3b8; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
        .sun-stat-val { font-size: 13px; font-weight: 650; color: #f1f5f9; font-variant-numeric: tabular-nums; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
        .weather-detail { display: flex; flex-direction: column; gap: 12px; }
        .wd-main { display: flex; align-items: center; gap: 10px; }
        .wd-icon { width: 34px; height: 34px; display: inline-flex; color: #fbbf24; }
        .wd-icon svg { width: 100%; height: 100%; }
        .wd-name { font-size: 16px; font-weight: 600; }
        .wd-state { font-size: 12px; color: #94a3b8; }
        .wd-rows { display: grid; grid-template-columns: 1fr 1fr; gap: 6px; }
        .wd-row { display: flex; justify-content: space-between; gap: 8px; padding: 8px 10px; border-radius: 10px; background: rgba(255, 255, 255, 0.04); font-size: 12.5px; }
        .wd-row span { color: #94a3b8; }
        .weather-modal { display: flex; flex-direction: column; gap: 16px; }
        .weather-forecast { display: flex; flex-direction: column; gap: 8px; }
        .wf-title { font-size: 13px; font-weight: 650; color: #e2e8f0; letter-spacing: .01em; }
        .wf-loading, .wf-empty { padding: 12px 4px; font-size: 12.5px; color: #94a3b8; }
        .wf-list { display: flex; flex-direction: column; gap: 6px; }
        .wf-row { display: flex; align-items: center; gap: 10px; padding: 8px 10px; border-radius: 10px; background: rgba(255, 255, 255, 0.04); min-width: 0; }
        .wf-day { flex: 0 0 62px; display: flex; flex-direction: column; gap: 1px; min-width: 0; }
        .wf-day b { font-size: 12.5px; font-weight: 600; color: #eef2f7; }
        .wf-day span { font-size: 10.5px; color: #94a3b8; }
        .wf-ico { width: 26px; height: 26px; flex: none; display: inline-flex; align-items: center; justify-content: center; }
        .wf-ico svg { width: 100%; height: 100%; }
        .wf-info { flex: 1 1 auto; min-width: 0; display: flex; flex-direction: column; gap: 1px; }
        .wf-cond { font-size: 12.5px; color: #eef2f7; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
        .wf-detail { font-size: 10.5px; color: #94a3b8; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
        .wf-temp { flex: none; display: flex; align-items: baseline; gap: 5px; font-variant-numeric: tabular-nums; }
        .wf-temp b { font-size: 13.5px; font-weight: 650; color: #f8fafc; }
        .wf-temp span { font-size: 11.5px; color: #94a3b8; }
        .cat-soon { display: flex; flex-direction: column; align-items: center; text-align: center; gap: 8px; padding: 14px 8px 6px; }
        .cat-soon-ico { width: 52px; height: 52px; border-radius: 16px; display: grid; place-items: center; background: rgba(56, 189, 248, 0.12); color: var(--ad-accent, #38bdf8); border: 1px solid rgba(56, 189, 248, 0.25); }
        .cat-soon-ico svg { width: 26px; height: 26px; }
        .cat-soon h4 { margin: 4px 0 0; font-size: 16px; }
        .cat-soon p { margin: 0; max-width: 480px; font-size: 13px; line-height: 1.5; color: #94a3b8; }
        .cat-soon .set-actions { justify-content: center; }

        @container (max-width: 700px) {
          .set-grid { grid-template-columns: 1fr; }
          .wd-rows { grid-template-columns: 1fr; }
          .set-checks { grid-template-columns: 1fr; }
        }
        @container (max-width: 480px) {
          .page { padding: 8px; gap: 7px; }
          .rail { padding: 7px 5px; gap: 7px; }
          .page[data-sb-format="large"] { --rail-width: clamp(172px, 46cqw, 210px); }
          .page[data-sb-format="large"] .rail { padding: 8px 7px; }
          .rail-head { padding: 7px 8px; }
          .rh-clock { font-size: calc(27px * var(--sb-clock-scale, 1)); }
          .empty-card { padding: 22px 18px; }
          .empty-card h2 { font-size: 18px; }
          .modal { padding: 10px; }
          .mpanel { padding: 15px 14px; border-radius: 16px; }
          .wf-gallery { grid-template-columns: repeat(auto-fill, minmax(135px, 1fr)); max-height: 42vh; }
        }
        /* Sidebar layout optimization: block positions, nav display modes, centered icons */
        .rail-agenda-block { display: flex; flex-direction: column; align-items: center; gap: 8px; width: 100%; flex: none; }
        .page[data-sb-position="top"] .rail-agenda-block,
        .page[data-sb-position="bottom"] .rail-agenda-block { flex-direction: row; align-items: center; width: auto; gap: 6px; }
        .rail[data-sb-nav-view="icons"] .sb-item:not(.sb-admin-edit) .sb-label { display: none !important; }
        .rail[data-sb-nav-view="icons"] .rail-nav .sb-item:not(.sb-admin-edit),
        .rail[data-sb-nav-view="icons"] .rail-foot-actions .sb-item:not(.sb-admin-edit) { justify-content: center; gap: 0; padding: 0; }
        .page[data-sb-position="top"] .rail[data-sb-nav-view="icons"] .rail-nav .sb-item:not(.sb-admin-edit),
        .page[data-sb-position="bottom"] .rail[data-sb-nav-view="icons"] .rail-nav .sb-item:not(.sb-admin-edit) { padding: 0 10px; }
        .rail[data-sb-nav-view="text"] .sb-item:not(.sb-admin-edit) > svg,
        .rail[data-sb-nav-view="text"] .sb-item:not(.sb-admin-edit) > .ad-ha-icon,
        .rail[data-sb-nav-view="text"] .sb-item:not(.sb-admin-edit) > .ad-icon-img { display: none !important; }
        .rail[data-sb-nav-view="text"] .sb-label {
          display: block !important; width: auto; max-width: 100%;
          font-family: var(--sb-nav-font, inherit);
          font-size: var(--sb-nav-size, clamp(12px, calc(var(--ic, 64px) * 0.20), 15px));
          font-weight: var(--sb-nav-weight, 500); line-height: 1.15; letter-spacing: normal;
          white-space: nowrap; overflow: hidden; text-overflow: ellipsis;
        }
        .rail[data-sb-nav-view="text"][data-sb-nav-upper="on"] .sb-label { text-transform: uppercase; letter-spacing: 0.045em; }
        .rail[data-sb-nav-view="text"] .rail-nav,
        .rail[data-sb-nav-view="text"] .rail-foot-actions { gap: var(--sb-nav-textgap, 6px); }
        .rail[data-sb-nav-view="text"] .rail-nav .sb-item:not(.sb-admin-edit) {
          width: 100%; height: clamp(34px, calc(var(--ic, 64px) * 0.72), 54px);
          flex-direction: row; justify-content: center; gap: 0; padding: 0 10px; border-radius: 13px;
        }
        .rail[data-sb-nav-view="text"] .rail-foot-actions .sb-item:not(.sb-admin-edit) { justify-content: center; padding: 0 8px; }
        .page[data-sb-position="top"] .rail[data-sb-nav-view="text"] .rail-nav .sb-item:not(.sb-admin-edit),
        .page[data-sb-position="bottom"] .rail[data-sb-nav-view="text"] .rail-nav .sb-item:not(.sb-admin-edit) { width: auto; padding: 0 13px; }
        .sb-item:active { transform: none; }
        .page[data-sidebar-edit="on"] .sb-edit-row {
          display: flex; align-items: center; justify-content: center; gap: 0; width: 100%; position: relative;
        }
        .page[data-sidebar-edit="on"] .sb-edit-row .sb-drag-handle { position: absolute; left: -10px; top: 50%; transform: translateY(-50%); z-index: 2; }
        .page[data-sidebar-edit="on"] .sb-edit-row .sb-item-cfg,
        .page[data-sidebar-edit="on"] .sb-edit-row .sb-vis-toggle { position: absolute; top: 50%; transform: translateY(-50%); z-index: 2; }
        .page[data-sidebar-edit="on"] .sb-edit-row .sb-vis-toggle { right: 0; }
        .page[data-sidebar-edit="on"] .sb-edit-row .sb-item-cfg { right: 26px; }
        .page[data-sidebar-edit="on"][data-sb-format="large"] .rail[data-sb-nav-view="both"] .sb-edit-row .sb-item { padding-left: 11px; padding-right: 76px; }
        .page[data-sidebar-edit="on"] .rail[data-sb-nav-view="text"] .sb-edit-row .sb-item { padding-left: 46px; padding-right: 46px; }
        .page[data-sidebar-edit="on"][data-sb-position="top"] .sb-edit-row,
        .page[data-sidebar-edit="on"][data-sb-position="bottom"] .sb-edit-row { justify-content: center; padding: 0 78px 0 0; }
        .page[data-sidebar-edit="on"][data-sb-position="top"] .sb-edit-row .sb-drag-handle,
        .page[data-sidebar-edit="on"][data-sb-position="bottom"] .sb-edit-row .sb-drag-handle { left: auto; right: 52px; }
        .ad-hs-scroll { text-overflow: clip !important; text-indent: 0; transition: text-indent var(--ad-hs-dur, 2s) linear; will-change: text-indent; }
        .ad-hs-scroll.ad-hs-run { text-indent: var(--ad-hs-shift, 0px); }
        .page.ad-nav-anim { will-change: transform, opacity; }
        .page.ad-nav-anim:not(.ad-fx-fade):not(.ad-nav-keepblur) * { backdrop-filter: none !important; -webkit-backdrop-filter: none !important; }
        .page.ad-nav-noblur * { backdrop-filter: none !important; -webkit-backdrop-filter: none !important; }
        .page.ad-swipe-drag * { backdrop-filter: none !important; -webkit-backdrop-filter: none !important; }
        .page.ad-swipe-drag { will-change: transform; }
        .page.ad-scrolling .canvas * { backdrop-filter: none !important; -webkit-backdrop-filter: none !important; }
        .ad-nav-exit, .ad-nav-enter { animation-fill-mode: both; }
        .ad-nav-exit, .ad-nav-enter { animation-timing-function: cubic-bezier(0.22, 1, 0.36, 1); }
        .ad-nav-exit.ad-fx-fade { animation-name: ad-nav-exit-fade; }
        .ad-nav-enter.ad-fx-fade { animation-name: ad-nav-enter-fade; }
        .ad-nav-enter.ad-fx-fade.ad-nav-fade-delay { animation-name: ad-nav-enter-fade-delayed; }
        .ad-nav-exit.ad-fx-slide.ad-nav-fwd { animation-name: ad-nav-exit-slide-left; }
        .ad-nav-enter.ad-fx-slide.ad-nav-fwd { animation-name: ad-nav-enter-slide-right; }
        .ad-nav-exit.ad-fx-slide.ad-nav-back { animation-name: ad-nav-exit-slide-right; }
        .ad-nav-enter.ad-fx-slide.ad-nav-back { animation-name: ad-nav-enter-slide-left; }
        .ad-nav-exit.ad-fx-slide-fade.ad-nav-fwd { animation-name: ad-nav-exit-slide-fade-left; }
        .ad-nav-enter.ad-fx-slide-fade.ad-nav-fwd { animation-name: ad-nav-enter-slide-fade-right; }
        .ad-nav-exit.ad-fx-slide-fade.ad-nav-back { animation-name: ad-nav-exit-slide-fade-right; }
        .ad-nav-enter.ad-fx-slide-fade.ad-nav-back { animation-name: ad-nav-enter-slide-fade-left; }
        .ad-nav-exit.ad-fx-zoom { animation-name: ad-nav-exit-zoom; }
        .ad-nav-enter.ad-fx-zoom { animation-name: ad-nav-enter-zoom; }
        .ad-nav-exit.ad-fx-fade-zoom { animation-name: ad-nav-exit-fade-zoom; }
        .ad-nav-enter.ad-fx-fade-zoom { animation-name: ad-nav-enter-fade-zoom; }
        .ad-nav-exit.ad-fx-slide-zoom.ad-nav-fwd { animation-name: ad-nav-exit-slide-zoom-left; }
        .ad-nav-enter.ad-fx-slide-zoom.ad-nav-fwd { animation-name: ad-nav-enter-slide-zoom-right; }
        .ad-nav-exit.ad-fx-slide-zoom.ad-nav-back { animation-name: ad-nav-exit-slide-zoom-right; }
        .ad-nav-enter.ad-fx-slide-zoom.ad-nav-back { animation-name: ad-nav-enter-slide-zoom-left; }
        .ad-nav-exit.ad-fx-rotate-fade.ad-nav-fwd { animation-name: ad-nav-exit-rotate-left; }
        .ad-nav-enter.ad-fx-rotate-fade.ad-nav-fwd { animation-name: ad-nav-enter-rotate-right; }
        .ad-nav-exit.ad-fx-rotate-fade.ad-nav-back { animation-name: ad-nav-exit-rotate-right; }
        .ad-nav-enter.ad-fx-rotate-fade.ad-nav-back { animation-name: ad-nav-enter-rotate-left; }
        .ad-nav-exit.ad-fx-push-back.ad-nav-fwd { animation-name: ad-nav-exit-push-back-left; }
        .ad-nav-enter.ad-fx-push-back.ad-nav-fwd { animation-name: ad-nav-enter-push-back-right; }
        .ad-nav-exit.ad-fx-push-back.ad-nav-back { animation-name: ad-nav-exit-push-back-right; }
        .ad-nav-enter.ad-fx-push-back.ad-nav-back { animation-name: ad-nav-enter-push-back-left; }
        @keyframes ad-nav-exit-fade { from { opacity: 1; } to { opacity: 0; } }
        @keyframes ad-nav-enter-fade { from { opacity: 0; } to { opacity: 1; } }
        @keyframes ad-nav-enter-fade-delayed { 0% { opacity: 0; visibility: hidden; } 0.01% { opacity: 0; visibility: visible; } 100% { opacity: 1; visibility: visible; } }
        @keyframes ad-nav-exit-slide-left { from { transform: translateX(var(--ad-nav-exit-shift, 0px)); opacity: 1; } to { transform: translateX(-100%); opacity: 1; } }
        @keyframes ad-nav-enter-slide-right { from { transform: translateX(calc(100% + var(--ad-nav-enter-shift, 0px))); opacity: 1; } to { transform: translateX(0); opacity: 1; } }
        @keyframes ad-nav-exit-slide-right { from { transform: translateX(var(--ad-nav-exit-shift, 0px)); opacity: 1; } to { transform: translateX(100%); opacity: 1; } }
        @keyframes ad-nav-enter-slide-left { from { transform: translateX(calc(-100% + var(--ad-nav-enter-shift, 0px))); opacity: 1; } to { transform: translateX(0); opacity: 1; } }
        @keyframes ad-nav-exit-slide-fade-left { from { transform: translateX(0); opacity: 1; } to { transform: translateX(-60%); opacity: 0; } }
        @keyframes ad-nav-enter-slide-fade-right { from { transform: translateX(60%); opacity: 0; } to { transform: translateX(0); opacity: 1; } }
        @keyframes ad-nav-exit-slide-fade-right { from { transform: translateX(0); opacity: 1; } to { transform: translateX(60%); opacity: 0; } }
        @keyframes ad-nav-enter-slide-fade-left { from { transform: translateX(-60%); opacity: 0; } to { transform: translateX(0); opacity: 1; } }
        @keyframes ad-nav-exit-zoom { from { transform: scale(1); opacity: 1; } to { transform: scale(0.92); opacity: 0; } }
        @keyframes ad-nav-enter-zoom { from { transform: scale(1.06); opacity: 0; } to { transform: scale(1); opacity: 1; } }
        @keyframes ad-nav-exit-fade-zoom { from { transform: scale(1); opacity: 1; } to { transform: scale(0.96); opacity: 0; } }
        @keyframes ad-nav-enter-fade-zoom { from { transform: scale(1.04); opacity: 0; } to { transform: scale(1); opacity: 1; } }
        @keyframes ad-nav-exit-slide-zoom-left { from { transform: translateX(0) scale(1); opacity: 1; } to { transform: translateX(-38%) scale(0.9); opacity: 0; } }
        @keyframes ad-nav-enter-slide-zoom-right { from { transform: translateX(38%) scale(1.08); opacity: 0; } to { transform: translateX(0) scale(1); opacity: 1; } }
        @keyframes ad-nav-exit-slide-zoom-right { from { transform: translateX(0) scale(1); opacity: 1; } to { transform: translateX(38%) scale(0.9); opacity: 0; } }
        @keyframes ad-nav-enter-slide-zoom-left { from { transform: translateX(-38%) scale(1.08); opacity: 0; } to { transform: translateX(0) scale(1); opacity: 1; } }
        @keyframes ad-nav-exit-rotate-left { from { transform: rotate(0deg) scale(1); opacity: 1; } to { transform: rotate(-3deg) scale(0.95); opacity: 0; } }
        @keyframes ad-nav-enter-rotate-right { from { transform: rotate(3deg) scale(1.05); opacity: 0; } to { transform: rotate(0deg) scale(1); opacity: 1; } }
        @keyframes ad-nav-exit-rotate-right { from { transform: rotate(0deg) scale(1); opacity: 1; } to { transform: rotate(3deg) scale(0.95); opacity: 0; } }
        @keyframes ad-nav-enter-rotate-left { from { transform: rotate(-3deg) scale(1.05); opacity: 0; } to { transform: rotate(0deg) scale(1); opacity: 1; } }
        @keyframes ad-nav-exit-push-back-left { from { transform: translateX(0) scale(1); opacity: 1; } to { transform: translateX(-16%) scale(0.9); opacity: 0; } }
        @keyframes ad-nav-enter-push-back-right { from { transform: translateX(16%) scale(1.04); opacity: 0; } to { transform: translateX(0) scale(1); opacity: 1; } }
        @keyframes ad-nav-exit-push-back-right { from { transform: translateX(0) scale(1); opacity: 1; } to { transform: translateX(16%) scale(0.9); opacity: 0; } }
        @keyframes ad-nav-enter-push-back-left { from { transform: translateX(-16%) scale(1.04); opacity: 0; } to { transform: translateX(0) scale(1); opacity: 1; } }
        @media (prefers-reduced-motion: reduce) {
          .ad-nav-exit:not(.ad-nav-force), .ad-nav-enter:not(.ad-nav-force) { animation: none !important; }
        }
        @container (max-width: 380px) {
          .page[data-sb-format="large"] { --rail-width: 132px; }
          .page[data-sb-format="large"] .sb-label { display: none; }
          .page[data-sb-format="large"] .sb-item { justify-content: center; padding: 0; }
          .page[data-sb-format="large"] .rail-head { display: none; }
          .page[data-sb-format="large"] .rail-mini-bar { display: flex; }
          .page[data-sb-format="large"] .rail-mini-weather { display: inline-flex; }
          .page[data-sb-format="large"] .rail-agenda-full { display: none; }
          .page[data-sb-format="large"] .rail-foot-actions { flex-direction: column; }
          .page[data-sb-format="large"] .rail-agenda-mini { display: inline-flex; }
        }
      </style>
      <div class="page glass-card" id="page" data-density="standard" data-layout-mode="grid" data-sb-position="left" data-sb-enabled="1" data-sb-format="minimal" data-sb-align="center">
        <nav class="rail" id="sidebar" data-sb-theme="glass" data-sb-format="minimal" data-sb-position="left" data-sb-align="center" aria-label="Navigazione dashboard"></nav>
        <div class="sidebar-edit-bar" id="sidebarEditBar" role="toolbar" aria-label="Modifica sidebar" hidden>
          <span class="seb-label">Modifica sidebar</span>
          <button type="button" class="seb-opts" id="sidebarEditOpts" aria-expanded="false" title="Apri opzioni sidebar">⚙ Opzioni</button>
          <button type="button" id="sidebarEditDone" title="Salva ed esci" aria-label="Salva ed esci">✓ Fine</button>
        </div>
        <div class="sidebar-opts-popup" id="sidebarOptsPopup" role="dialog" aria-label="Opzioni sidebar" hidden>
          <div class="sop-head">
            <h4>Opzioni sidebar</h4>
            <button type="button" class="sop-close" id="sidebarOptsClose" aria-label="Chiudi">×</button>
          </div>
          <div class="sop-body" id="sidebarOptsBody"></div>
        </div>
        <main class="canvas" id="canvas">
          <div class="canvas-grid" aria-hidden="true"></div>
          <div class="wireframe-guide" id="wireframeGuide" aria-hidden="true" hidden></div>
          <div class="layout-bar" id="layoutBar">
            <div class="layout-bar-head">
              <div class="layout-tabs" role="tablist" aria-label="Opzioni modifica layout">
                <button type="button" class="layout-tab" id="layoutTab-add" data-layout-tab="add" role="tab" aria-selected="false" aria-controls="layoutPanel-add" tabindex="-1">Aggiungi widget</button>
                <button type="button" class="layout-tab active" id="layoutTab-screen" data-layout-tab="screen" role="tab" aria-selected="true" aria-controls="layoutPanel-screen" tabindex="0">Adattamento schermo</button>
                <button type="button" class="layout-tab" id="layoutTab-grid" data-layout-tab="grid" role="tab" aria-selected="false" aria-controls="layoutPanel-grid" tabindex="-1">Griglia &amp; Aggancio</button>
                <button type="button" class="layout-tab" id="layoutTab-wireframe" data-layout-tab="wireframe" role="tab" aria-selected="false" aria-controls="layoutPanel-wireframe" tabindex="-1">Schemi wireframe</button>
              </div>
              <button type="button" class="layout-toggle" id="layoutToggle" aria-pressed="false" title="Esci dalla modifica layout">
                <span class="lt-ico lt-done"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m5 12.5 4.5 4.5L19 7.5"/></svg></span>
                <span class="lt-label">Fine</span>
              </button>
            </div>

            <div class="layout-panel" id="layoutPanel-add" data-layout-panel="add" role="tabpanel" aria-labelledby="layoutTab-add" hidden>
              <section class="set-sec">
                <h4>Catalogo widget</h4>
                <div class="muted">Scegli un widget per aggiungerlo alla scheda.</div>
                <div id="layoutCatalog">${this._catalogHtml()}</div>
              </section>
            </div>

            <div class="layout-panel" id="layoutPanel-screen" data-layout-panel="screen" role="tabpanel" aria-labelledby="layoutTab-screen">
              <section class="set-sec">
                <h4>Adattamento schermo (questo dispositivo)</h4>
                <div class="muted" data-ref="respInfo">${this._esc(this._respInfoText())}</div>
                <div class="set-row"><span class="lbl">Preset layout</span><select class="set-input" id="setLayoutPreset">
                  ${this._options(LAYOUT_PRESET_OPTIONS, this._layoutPresetSelection())}
                </select></div>
                <div class="set-row"><span class="lbl">Densità</span><select class="set-input" id="setDensity">
                  ${this._options(DENSITY_OPTIONS, this._densitySelection())}
                </select></div>
                <div class="set-row"><span class="lbl">Sidebar adattiva su PC/tablet (formato e posizione)</span><label class="switch"><input type="checkbox" id="setSbAutoFormat"><span class="switch-ui"></span></label></div>
                <div class="muted">Auto: preset e densità seguono la larghezza del contenitore (3"–6" compatta, 7"–10" standard, 11"–27" espansa). Sui display stretti la sidebar diventa un rail orizzontale; da 11" passa a large. Preset e densità valgono solo per questo dispositivo. Su smartphone la sidebar usa sempre il rail minimal in alto (landscape) o in basso (verticale), senza modificare le preferenze PC/tablet.</div>
                <div class="set-row"><span class="lbl">Nascondi sidebar in questa scheda (schermo intero)</span><label class="switch"><input type="checkbox" id="setHideSidebar"><span class="switch-ui"></span></label></div>
                <div class="muted">Utile per la scheda Telecamere: la scheda usa tutta la larghezza e un pulsante in alto a sinistra permette di ripristinare la sidebar. L’impostazione vale solo per questa scheda.</div>
                <div class="set-actions"><button type="button" class="mini" id="setResetResponsive">Ripristina automatico</button></div>
              </section>
            </div>

            <div class="layout-panel" id="layoutPanel-grid" data-layout-panel="grid" role="tabpanel" aria-labelledby="layoutTab-grid" hidden>
              <section class="set-sec">
                <h4>Griglia &amp; Aggancio</h4>
                <div class="set-row"><span class="lbl">Griglia in modifica layout</span><label class="switch"><input type="checkbox" id="layoutShowGrid"><span class="switch-ui"></span></label></div>
                <div class="set-row"><span class="lbl">Formato griglia</span><select class="set-input" id="layoutGridFormat">
                  <option value="5">5 colonne</option>
                  <option value="10">10 colonne</option>
                  <option value="15">15 colonne</option>
                  <option value="20">20 colonne</option>
                  <option value="30">30 colonne</option>
                  <option value="40">40 colonne</option>
                  <option value="50">50 colonne</option>
                  <option value="60">60 colonne</option>
                  <option value="70">70 colonne</option>
                  <option value="80">80 colonne</option>
                  <option value="90">90 colonne</option>
                  <option value="100">100 colonne</option>
                </select></div>
                <div class="set-row"><span class="lbl">Forma griglia</span><select class="set-input" id="layoutGridShape">
                  <option value="rect">Rettangolare (righe = colonne)</option>
                  <option value="square">Quadretti (celle quadrate)</option>
                </select></div>
                <div class="set-row"><span class="lbl">Trasparenza griglia <b id="layoutGridTransparencyVal">0%</b></span>
                  <input type="range" class="set-range" id="layoutGridTransparency" min="0" max="100" step="5" value="0"></div>
                <div class="muted">0% = linee piene, 100% = griglia invisibile. Con “Quadretti” le righe vengono calcolate dall’aspect ratio del canvas per mantenere le celle quadrate.</div>
                <div class="set-row"><span class="lbl">Aggancio</span><select class="set-input" id="layoutSnap">
                  <option value="grid">Griglia</option>
                  <option value="free">Libero</option>
                </select></div>
                <div class="muted">La griglia mostra le linee di riferimento del canvas. Con aggancio su griglia i widget si allineano automaticamente al formato selezionato durante il trascinamento e il ridimensionamento.</div>
              </section>
            </div>

            <div class="layout-panel" id="layoutPanel-wireframe" data-layout-panel="wireframe" role="tabpanel" aria-labelledby="layoutTab-wireframe" hidden>
              <section class="set-sec" id="setWireframePanel">
                <h4>Schemi wireframe layout (questa scheda)</h4>
                <div class="muted">Scegli un layout di riferimento: la guida tratteggiata appare in modifica layout e i widget si agganciano agli slot al rilascio. I widget oltre gli slot vengono accodati sotto lo schema senza essere eliminati.</div>
                <div class="set-row" style="margin-top:8px;"><span class="lbl">Guida attiva <b id="setWireframeCurrent">Nessuna guida / Libero</b></span>
                  <label class="set-check"><input type="checkbox" id="setWireframeGuide"><span>Mostra guida in modifica layout</span></label></div>
                <div class="set-row"><span class="lbl">Aggancio widget</span>
                  <label class="set-check"><input type="checkbox" id="setWireframeSnap" checked><span>Vincola widget agli slot</span></label></div>
                <div class="set-row"><span class="lbl">Blocco schema</span>
                  <label class="set-check"><input type="checkbox" id="setWireframeSchemaLock"><span>Blocca schema (slot non modificabili)</span></label></div>
                <div class="wf-cats" id="setWireframeCats" role="group" aria-label="Categorie schemi wireframe">${this._wireframeCatsHtml()}</div>
                <div class="wf-gallery" id="setWireframeGallery" aria-label="Schemi wireframe disponibili">${this._wireframeGalleryHtml()}</div>
                <div class="set-actions">
                  <button type="button" class="mini" id="setWireframeEdit" disabled>Modifica schema</button>
                  <button type="button" class="mini" id="setWireframeNew">Nuovo schema (da zero)</button>
                  <button type="button" class="mini" id="setWireframeClone" disabled>Clona schema</button>
                  <button type="button" class="mini" id="setWireframeAdd" disabled>Aggiungi riquadro</button>
                  <button type="button" class="mini" id="setWireframeSave" disabled>Salva riquadri personalizzati</button>
                  <button type="button" class="mini" id="setWireframeReset" disabled>Ripristina preset</button>
                  <button type="button" class="mini" id="setWireframeDelete" disabled>Elimina schema</button>
                  <button type="button" class="mini primary" id="setWireframeApply" disabled>Applica schema ai widget</button>
                  <button type="button" class="mini" id="setWireframeUndo" disabled>Annulla ultimo layout</button>
                  <button type="button" class="mini" id="setWireframeFree" disabled>Nessuna guida / Libero</button>
                </div>
                <div class="muted" id="setWireframeMsg" role="status" style="margin-top:7px;"></div>
                <div class="muted" style="margin-top:7px;">Con “Nuovo schema (da zero)” crei uno schema vuoto in “Personalizzati” da compilare con “Aggiungi riquadro”. Con “Clona schema” crei una copia indipendente dello schema selezionato (sezione “Personalizzati”) da modificare senza alterare l’originale; con “Elimina schema” rimuovi definitivamente uno schema clonato. Con “Modifica schema” puoi spostare gli slot trascinandoli, ridimensionarli dalla maniglia in basso a destra, inserire nuovi riquadri con “Aggiungi riquadro” e rimuoverli con ×. I riquadri personalizzati vengono salvati per ogni schema e restano disponibili dopo il ricaricamento. Durante l’editing i widget non sono interattivi. “Blocca schema” impedisce le modifiche agli slot, mentre “Blocca posizione” nelle impostazioni del singolo widget resta indipendente. Per escludere un singolo widget dai vincoli, attiva “Consenti fuori schema” in Posizione &amp; Misure.</div>
              </section>
            </div>
          </div>
          <div class="instances" id="instances"></div>
          <div class="empty" id="emptyState">
            <div class="glass-card empty-card">
              <div class="empty-icon">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="4" width="7" height="7" rx="2"/><rect x="14" y="4" width="7" height="7" rx="2"/><rect x="3" y="15" width="7" height="5" rx="2"/><path d="M14 15h7M14 19h7M17.5 15v5"/></svg>
              </div>
              <h2>Nessun widget</h2>
              <p>Questa scheda è vuota. Componi la tua dashboard aggiungendo widget dal catalogo: ogni widget avrà posizione, dimensioni e configurazione indipendenti.</p>
              <button type="button" class="gh-btn empty-btn" id="emptyAdd">+ Aggiungi Widget dal Catalogo</button>
              <button type="button" class="gh-btn empty-btn" id="emptyImport" hidden>Importa uno snapshot</button>
            </div>
          </div>
          <button type="button" class="canvas-settings" id="canvasSettings" title="Impostazioni dashboard" aria-label="Impostazioni dashboard" hidden>
            <svg viewBox='0 0 24 24' fill='none' stroke='currentColor' stroke-width='1.8' stroke-linecap='round' stroke-linejoin='round' aria-hidden='true'><path d="M12 20h9"/><path d="M16.5 3.5a2.12 2.12 0 0 1 3 3L7 19l-4 1 1-4Z"/></svg>
          </button>
          <div class="canvas-menu" id="canvasMenu" role="menu" aria-label="Azioni dashboard" hidden>
            <button type="button" class="menu-item" data-canvas-action="layout">Layout &amp; Widget</button>
            <button type="button" class="menu-item" data-canvas-action="sidebar">Sidebar</button>
            <button type="button" class="menu-item" data-canvas-action="snapshots">Snapshot &amp; Condivisione</button>
            <button type="button" class="menu-item" data-canvas-action="settings">Impostazioni</button>
          </div>
        </main>
        <button type="button" class="sidebar-restore" id="sidebarRestore" title="Mostra sidebar" aria-label="Mostra sidebar" hidden>
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="4" width="18" height="16" rx="2"/><path d="M9 4v16"/><path d="m12 10 2 2-2 2"/></svg>
          <span>Sidebar</span>
        </button>
      </div>
      <div class="modal" id="modal" aria-hidden="true">
        <div class="mpanel" id="mpanel" role="dialog" aria-modal="true" aria-labelledby="mtitle">
          <div class="mhead"><h3 id="mtitle"></h3><button type="button" class="mclose" id="mclose" aria-label="Chiudi">×</button></div>
          <div id="mbody"></div>
        </div>
      </div>
    `;

    const modal = this._q('modal');
    if (modal) modal.addEventListener('click', ev => { if (ev.target === modal) this._closeModal(); });
    const mclose = this._q('mclose');
    if (mclose) mclose.addEventListener('click', () => this._closeModal());
    const mbody = this._q('mbody');
    if (mbody) mbody.addEventListener('click', ev => {
      const t = ev.target && ev.target.closest ? ev.target.closest('[data-close]') : null;
      if (t) this._closeModal();
    });

    const sidebar = this._q('sidebar');
    if (sidebar) {
      sidebar.addEventListener('pointerdown', ev => {
        const h = ev.target && ev.target.closest ? ev.target.closest('.sb-drag-handle') : null;
        if (h) this._startSidebarDrag(h, ev);
      });
      sidebar.addEventListener('click', ev => {
        const adminMenu = ev.target && ev.target.closest ? ev.target.closest('[data-sb-admin-menu]') : null;
        if (adminMenu) {
          if (this._isAdmin()) {
            ev.preventDefault();
            ev.stopPropagation();
            this._toggleCanvasMenu();
          }
          return;
        }
        const cfgBtn = ev.target && ev.target.closest ? ev.target.closest('[data-sb-item-cfg]') : null;
        if (cfgBtn) {
          if (this._sidebarEditing) {
            ev.preventDefault();
            ev.stopPropagation();
            this._openSidebarItemModal(cfgBtn.getAttribute('data-sb-item-cfg'));
          }
          return;
        }
        const toggle = ev.target && ev.target.closest ? ev.target.closest('[data-sb-vis-toggle]') : null;
        if (toggle) {
          if (this._sidebarEditing) {
            ev.preventDefault();
            this._toggleSidebarItem(toggle.getAttribute('data-sb-vis-toggle'), toggle.getAttribute('aria-pressed') !== 'true');
          }
          return;
        }
        const themesBtn = ev.target && ev.target.closest ? ev.target.closest('[data-sb-user-themes],[data-sb-snapshots]') : null;
        if (themesBtn) {
          if (this._isAdmin() || this._sidebarEditing) return;
          ev.preventDefault();
          ev.stopPropagation();
          this._openSnapshots();
          return;
        }
        const nav = ev.target && ev.target.closest ? ev.target.closest('[data-nav]') : null;
        if (nav) {
          if (this._sidebarEditing) return;
          this._navigate(nav.getAttribute('data-nav'));
          return;
        }
        const act = ev.target && ev.target.closest ? ev.target.closest('[data-action]') : null;
        if (!act) return;
        const a = act.getAttribute('data-action');
        if (a === 'weather') this._openWeather();
        else if (a === 'agenda') this._openAgenda();
      });
    }

    const emptyAdd = this._q('emptyAdd');
    if (emptyAdd) emptyAdd.addEventListener('click', () => {
      this._setLayoutEditing(true);
      this._setLayoutTab('add');
    });
    const emptyImport = this._q('emptyImport');
    if (emptyImport) emptyImport.addEventListener('click', () => this._openSnapshots());
    const sbRestore = this._q('sidebarRestore');
    if (sbRestore) sbRestore.addEventListener('click', () => {
      if (!this._state || !this._state.sidebarHidden) return;
      this._commitDoc('page', p => { p.sidebarHidden = false; }, { allowUser: true });
      this._renderSidebar();
      this._syncLayoutBarControls();
    });
    const layoutToggle = this._q('layoutToggle');
    if (layoutToggle) layoutToggle.addEventListener('click', () => this._setLayoutEditing(!this._layoutEditing));
    this._bindLayoutBar();
    const canvasSettings = this._q('canvasSettings');
    const canvasMenu = this._q('canvasMenu');
    if (canvasSettings) canvasSettings.addEventListener('click', ev => { ev.stopPropagation(); if (this._isAdmin()) this._toggleCanvasMenu(); });
    if (canvasMenu) canvasMenu.querySelectorAll('[data-canvas-action]').forEach(b => {
      b.addEventListener('click', () => {
        const action = b.getAttribute('data-canvas-action');
        this._closeCanvasMenu();
        if (action === 'layout') this._setLayoutEditing(true);
        else if (action === 'sidebar') this._setSidebarEditing(true);
        else if (action === 'snapshots') this._openSnapshots();
        else if (action === 'settings') this._openSettings();
      });
    });
    this.shadowRoot.addEventListener('click', ev => {
      if (!canvasMenu || canvasMenu.hidden) return;
      const path = ev.composedPath ? ev.composedPath() : [];
      if (path.includes(canvasSettings) || path.includes(canvasMenu)) return;
      this._closeCanvasMenu();
    });
    this.shadowRoot.addEventListener('pointerover', ev => this._onHoverScrollOver(ev));
    this.shadowRoot.addEventListener('pointerout', ev => this._onHoverScrollOut(ev));
    this.shadowRoot.addEventListener('click', ev => {
      if (Date.now() < this._swipeSuppressClickUntil) {
        ev.preventDefault();
        ev.stopPropagation();
        this._swipeSuppressClickUntil = 0;
      }
    }, true);
    const canvasEl = this._q('canvas');
    if (canvasEl) canvasEl.addEventListener('pointerdown', ev => this._onCanvasPointerDown(ev));
    const sidebarEditOpts = this._q('sidebarEditOpts');
    if (sidebarEditOpts) sidebarEditOpts.addEventListener('click', ev => { ev.stopPropagation(); this._toggleSidebarOptions(); });
    const sidebarOptsClose = this._q('sidebarOptsClose');
    if (sidebarOptsClose) sidebarOptsClose.addEventListener('click', () => { this._closeSidebarOptions(); });
    const sidebarEditDone = this._q('sidebarEditDone');
    if (sidebarEditDone) sidebarEditDone.addEventListener('click', () => { this._setSidebarEditing(false); });

    this._built = true;
    this._applyShared();
    this._renderPage();
    this._scheduleReadyNotify();
    this._refreshSnapshotUi();
    this._scheduleSnapshotsLoad(150);
  }

  static configSchema() {
    return [
      { name: 'storage_key', label: 'Chiave scheda (storage_key)', selector: { text: {} } },
      { name: 'sync_server', label: 'Sincronizza preferenze sul server (per utente)', selector: { boolean: {} } },
      {
        name: 'layout_preset',
        label: 'Preset layout (auto o forzato)',
        selector: { select: { options: LAYOUT_PRESET_OPTIONS.map(o => ({ value: o[0], label: o[1] })) } }
      },
      {
        name: 'density',
        label: 'Densità (auto o forzata)',
        selector: { select: { options: DENSITY_OPTIONS.map(o => ({ value: o[0], label: o[1] })) } }
      },
      {
        name: 'sidebar_format',
        label: 'Formato sidebar predefinito (prima installazione)',
        selector: { select: { options: [
          { value: 'minimal', label: 'Minimal' },
          { value: 'large', label: 'Large' }
        ] } }
      },
      { name: 'nav_prefix', label: 'Prefisso navigazione dashboard (override)', selector: { text: {} } },
      { name: 'background', label: 'Sfondo pagina predefinito (percorso /local/... o URL)', selector: { text: {} } },
      { name: 'default_calendars', label: 'Calendari agenda predefiniti (prima installazione)', selector: { entity: { domain: 'calendar', multiple: true } } },
      { name: 'weather_entity', label: 'Entità meteo sidebar (auto se vuoto)', selector: { entity: { domain: 'weather' } } }
    ];
  }

  static getConfigForm() {
    return {
      schema: NexusDashboard.configSchema(),
      computeLabel: s => s.label || s.name
    };
  }

  static getConfigElement() {
    return document.createElement('nexus-dashboard-editor');
  }

  static getStubConfig() {
    return {
      storage_key: 'home',
      sync_server: true,
      layout_preset: 'auto',
      density: 'auto',
      sidebar_format: 'minimal',
      nav_prefix: '/dashboard-agent'
    };
  }

  getGridOptions() {
    return {
      columns: 12,
      rows: 12,
      min_columns: 3,
      min_rows: 4,
      max_columns: 12,
      max_rows: 64
    };
  }

  getCardSize() {
    return 12;
  }
}

class NexusDashboardEditor extends HTMLElement {
  setConfig(config) {
    this._config = config || {};
    this._render();
  }

  set hass(hass) {
    this._hass = hass;
    if (this._form) this._form.hass = hass;
  }

  _render() {
    if (!this._form) {
      this._form = document.createElement('ha-form');
      this._form.computeLabel = s => s.label || s.name;
      this._form.addEventListener('value-changed', ev => {
        this._config = ev.detail.value;
        this.dispatchEvent(new CustomEvent('config-changed', { detail: { config: this._config }, bubbles: true, composed: true }));
      });
      this.appendChild(this._form);
    }
    this._form.hass = this._hass;
    this._form.schema = NexusDashboard.configSchema();
    this._form.data = this._config || {};
  }
}

if (!customElements.get(TAG)) customElements.define(TAG, NexusDashboard);
if (!customElements.get(TAG + '-editor')) customElements.define(TAG + '-editor', NexusDashboardEditor);

window.customCards = window.customCards || [];
if (!window.customCards.some(c => c && c.type === TAG)) {
  window.customCards.push({
    type: TAG,
    name: 'Nexus Dashboard',
    description: 'Motore dashboard modulare con sidebar condivisa, catalogo widget Multi-Istanza e layout libero',
    version: APP_VERSION,
    preview: true
  });
}

const AD_REDIRECT_SESSION_PREFIX = 'nexus-dashboard:default-redirect:';
let adRedirectCheckRunning = false;

function adWait(ms) {
  return new Promise(resolve => setTimeout(resolve, ms));
}

function adIsHomePath(pathname) {
  const p = String(pathname || '/').replace(/\/+$/, '') || '/';
  return p === '/' || p === '/lovelace' || p.indexOf('/lovelace/') === 0;
}

function adGetHomeAssistantHass() {
  try {
    const el = document.querySelector('home-assistant');
    if (el && el.hass && el.hass.user && el.hass.user.id) return el.hass;
  } catch (e) {}
  return null;
}

async function adResolveHomeAssistant() {
  let hass = adGetHomeAssistantHass();
  if (hass) return hass;
  try {
    if (typeof window.hassConnection !== 'undefined' && window.hassConnection && typeof window.hassConnection.then === 'function') {
      const res = await Promise.race([window.hassConnection, adWait(1500)]);
      if (res && res.hass && res.hass.user && res.hass.user.id) return res.hass;
      const conn = res && res.conn ? res.conn : res;
      const user = conn && (conn.user || (res && res.user));
      if (conn && user && user.id) return { connection: conn, user: user };
    }
  } catch (e) {}
  for (let i = 0; i < 60; i++) {
    await adWait(200);
    hass = adGetHomeAssistantHass();
    if (hass) return hass;
  }
  return null;
}

async function adMaybeRedirectToDefaultDashboard() {
  if (typeof window === 'undefined' || typeof document === 'undefined') return;
  if (adRedirectCheckRunning) return;
  if (!adIsHomePath(window.location.pathname)) return;
  adRedirectCheckRunning = true;
  try {
    const hass = await adResolveHomeAssistant();
    if (!hass) return;
    const conn = hass.connection || (hass.hass && hass.hass.connection);
    const user = hass.user || (hass.hass && hass.hass.user);
    if (!user || !user.id) return;
    let callWS = null;
    if (typeof hass.callWS === 'function') callWS = msg => hass.callWS(msg);
    else if (conn && typeof conn.callWS === 'function') callWS = msg => conn.callWS(msg);
    else if (conn && typeof conn.sendMessagePromise === 'function') callWS = msg => conn.sendMessagePromise(msg);
    if (!callWS) return;
    const res = await callWS({ type: 'nexus_dashboard/get_settings' });
    if (!res || typeof res !== 'object') return;
    const all = res.default_dashboard_all === true;
    const users = Array.isArray(res.default_dashboard_users) ? res.default_dashboard_users : [];
    if (!all && users.indexOf(user.id) < 0) return;
    const dash = typeof res.dashboard_path === 'string' && res.dashboard_path.charAt(0) === '/'
      ? res.dashboard_path : '/nexus-dashboard';
    const cur = String(window.location.pathname || '/').replace(/\/+$/, '') || '/';
    const target = dash.replace(/\/+$/, '') || '/nexus-dashboard';
    if (cur === target) return;
    const skey = AD_REDIRECT_SESSION_PREFIX + user.id;
    try {
      if (window.sessionStorage.getItem(skey)) return;
      window.sessionStorage.setItem(skey, String(Date.now()));
    } catch (e) {}
    window.location.replace(dash);
  } catch (e) {
  } finally {
    adRedirectCheckRunning = false;
  }
}

window.agentDashboardMaybeRedirect = adMaybeRedirectToDefaultDashboard;
if (typeof document !== 'undefined') {
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => { adMaybeRedirectToDefaultDashboard(); }, { once: true });
  } else {
    adMaybeRedirectToDefaultDashboard();
  }
}
try { window.addEventListener('location-changed', () => { adMaybeRedirectToDefaultDashboard(); }); } catch (e) {}

export default NexusDashboard;




