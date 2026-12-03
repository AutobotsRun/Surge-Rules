// AMap Pure UserCenter Experiment 01 — exact switch diagnostic.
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


function cleanNewUserCenter(body) {
  const unchanged = reason => ({body,changed:0,reason});
  if(typeof body!=="string")return unchanged("nontext");
  try {
    const root=JSON.parse(body);
    if(root?.result!==true||root.code!==1)return unchanged("not-success");
    const entry=root?.data?.amap_basemap_config;
    if(entry?.status!==1||typeof entry.value!=="string"||!entry.value)return unchanged("not-full-config");
    const cfg=JSON.parse(entry.value);
    if(!cfg||typeof cfg!=="object"||Array.isArray(cfg)||!Object.prototype.hasOwnProperty.call(cfg,"2026_new_usercenter")||cfg["2026_new_usercenter"]!==1)return unchanged("not-numeric-one");
    cfg["2026_new_usercenter"]=0;
    entry.value=JSON.stringify(cfg);
    return {body:JSON.stringify(root),changed:1,reason:"disabled"};
  } catch(_) {return unchanged("invalid-json");}
}

try {
  const r=cleanSearchConfig($response.body);
  const c=cleanC3HintText(r.body);
  const u=cleanNewUserCenter(c.body);
  console.log('[AMap Pure] searchConfig switches='+r.changed+' c3Hint='+c.changed+' usercenter='+u.changed+' reason='+u.reason);
  $done(r.changed||c.changed||u.changed?{body:u.body}:{});
} catch (_) { $done({}); }
