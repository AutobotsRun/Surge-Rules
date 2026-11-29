// AMap Pure v0.6.4-alpha — bounded portal quick-link switch experiment, retaining previous switches.
// Preserve versions, history, navigation and unrelated entries.
function cleanSearchConfig(body) {
  if (typeof body !== 'string') return {body, changed: 0};
  let root;
  try { root = JSON.parse(body); } catch (_) { return {body, changed: 0}; }
  if (root?.result !== true) return {body, changed: 0};
  const targets = {
    his_input_tip: ['pretext_roll_swich', 'new_hotword_flag', 'his_recommend_bangdan'],
    search_home_config: ['shadingWordsSwitch']
  };
  let changed = 0;
  for (const [group, fields] of Object.entries(targets)) {
    const entry = root?.data?.[group];
    if (entry?.status !== 1 || typeof entry.value !== 'string' || !entry.value) continue;
    let cfg;
    try { cfg = JSON.parse(entry.value); } catch (_) { continue; }
    if (!cfg || typeof cfg !== 'object' || Array.isArray(cfg)) continue;
    let n = 0;
    for (const key of fields) {
      if (Object.prototype.hasOwnProperty.call(cfg, key) && cfg[key] === 1) {
        cfg[key] = 0;
        n++;
      }
    }
    if (n) { entry.value = JSON.stringify(cfg); changed += n; }
  }
  return {body: changed ? JSON.stringify(root) : body, changed};
}

function cleanC3HintText(body) {
  if (typeof body !== 'string') return {body, changed:0};
  let root, cfg;
  try {
    root = JSON.parse(body);
    if (root?.result !== true) return {body, changed:0};
    const entry = root?.data?.solutions_c3;
    if (entry?.status !== 1 || typeof entry.value !== 'string' || !entry.value) return {body, changed:0};
    cfg = JSON.parse(entry.value);
    if (!cfg || typeof cfg !== 'object' || Array.isArray(cfg)) return {body, changed:0};
    const hint = cfg['c3.hint_text'];
    if (!hint || typeof hint !== 'object' || Array.isArray(hint) ||
        hint.native !== 1 || hint.open !== 1) return {body, changed:0};
    hint.open = 0;
    entry.value = JSON.stringify(cfg);
    return {body:JSON.stringify(root), changed:1};
  } catch (_) { return {body, changed:0}; }
}

function cleanC3HomeChannels(body) {
  if (typeof body !== 'string') return {body, changed:0};
  try {
    const root = JSON.parse(body);
    if (root?.result !== true) return {body, changed:0};
    const entry = root?.data?.solutions_c3;
    if (entry?.status !== 1 || typeof entry.value !== 'string' || !entry.value) return {body, changed:0};
    const cfg = JSON.parse(entry.value);
    if (!cfg || typeof cfg !== 'object' || Array.isArray(cfg)) return {body, changed:0};
    const channel = cfg['c3.homepage_recommend_channels'];
    if (!channel || typeof channel !== 'object' || Array.isArray(channel) ||
        channel.native !== 1 || channel.open !== 1) return {body, changed:0};
    channel.open = 0;
    entry.value = JSON.stringify(cfg);
    return {body:JSON.stringify(root), changed:1};
  } catch (_) { return {body, changed:0}; }
}

function cleanHomeOperate(body) {
  if (typeof body !== 'string') return {body, changed:0};
  try {
    const root = JSON.parse(body);
    if (root?.result !== true) return {body, changed:0};
    const entry = root?.data?.MaphomeOperateConfig;
    if (entry?.status !== 1 || typeof entry.value !== 'string' || !entry.value) return {body, changed:0};
    const cfg = JSON.parse(entry.value);
    if (!cfg || typeof cfg !== 'object' || Array.isArray(cfg) || cfg.isMaphomeOperateByAjx !== true) return {body, changed:0};
    cfg.isMaphomeOperateByAjx = false;
    entry.value = JSON.stringify(cfg);
    return {body:JSON.stringify(root), changed:1};
  } catch (_) { return {body, changed:0}; }
}

function cleanRedesignAB(body) {
  if(typeof body !== 'string') return {body,changed:0};
  try {
    const root=JSON.parse(body);
    if(root?.result!==true) return {body,changed:0};
    const entry=root?.data?.redesign_ab;
    if(entry?.status!==1||typeof entry.value!=='string'||!entry.value) return {body,changed:0};
    const cfg=JSON.parse(entry.value);
    if(!cfg||typeof cfg!=='object'||Array.isArray(cfg)||cfg.redesign_new!==1||cfg.ccard_nofaas!==0) return {body,changed:0};
    cfg.redesign_new=0;
    entry.value=JSON.stringify(cfg);
    return {body:JSON.stringify(root),changed:1};
  } catch (_) {return {body,changed:0};}
}

function cleanPortalQuickLink(body) {
  if (typeof body !== 'string') return {body,changed:0};
  try {
    const root=JSON.parse(body);
    if(root?.result!==true) return {body,changed:0};
    const entry=root?.data?.portal_config;
    if(entry?.status!==1||typeof entry.value!=='string'||!entry.value) return {body,changed:0};
    const cfg=JSON.parse(entry.value);
    if(!cfg||typeof cfg!=='object'||Array.isArray(cfg)||cfg.portal_use_new_quick_link!==1) return {body,changed:0};
    cfg.portal_use_new_quick_link=0;
    entry.value=JSON.stringify(cfg);
    return {body:JSON.stringify(root),changed:1};
  } catch (_) {return {body,changed:0};}
}

try {
  const r = cleanSearchConfig($response.body);
  const c = cleanC3HintText(r.body);
  const h = cleanC3HomeChannels(c.body);
  const m = cleanHomeOperate(h.body);
  const a = cleanRedesignAB(m.body);
  const q = cleanPortalQuickLink(a.body);
  console.log('[AMap Pure] searchConfig switches=' + r.changed + ' c3Hint=' + c.changed + ' homeChannels=' + h.changed + ' homeOperate=' + m.changed + ' redesignAB=' + a.changed + ' portalQuickLink=' + q.changed);
  $done(r.changed || c.changed || h.changed || m.changed || a.changed || q.changed ? {body: q.body} : {});
} catch (_) { $done({}); }
