// AMap Pure v0.4.2-alpha — experimental search shading switch only.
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

try {
  const r = cleanSearchConfig($response.body);
  console.log('[AMap Pure] searchConfig switches=' + r.changed);
  $done(r.changed ? {body: r.body} : {});
} catch (_) { $done({}); }
