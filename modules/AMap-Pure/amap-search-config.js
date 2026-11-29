// AMap Pure v0.3-alpha — narrowly scoped AOCS search-presentation switches.
// Do not change cache versions, navigation settings or search history.
function cleanSearchConfig(body) {
  if (typeof body !== 'string') return {body, changed: 0};
  let root, cfg;
  try {
    root = JSON.parse(body);
    const entry = root?.data?.his_input_tip;
    if (root.result !== true || entry?.status !== 1 || typeof entry.value !== 'string' || !entry.value) return {body, changed: 0};
    cfg = JSON.parse(entry.value);
    if (!cfg || typeof cfg !== 'object' || Array.isArray(cfg)) return {body, changed: 0};
    const fields = ['pretext_roll_swich', 'new_hotword_flag', 'his_recommend_bangdan'];
    let changed = 0;
    for (const key of fields) {
      if (Object.prototype.hasOwnProperty.call(cfg, key) && cfg[key] === 1) {
        cfg[key] = 0;
        changed++;
      }
    }
    if (!changed) return {body, changed: 0};
    entry.value = JSON.stringify(cfg);
    return {body: JSON.stringify(root), changed};
  } catch (_) { return {body, changed: 0}; }
}
try {
  const r = cleanSearchConfig($response.body);
  console.log('[AMap Pure] searchConfig switches=' + r.changed);
  $done(r.changed ? {body: r.body} : {});
} catch (_) { $done({}); }
