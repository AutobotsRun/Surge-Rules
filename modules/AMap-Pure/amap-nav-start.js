// AMap Pure v0.5.1-alpha — route preview recommendations, strictly scoped to nav_start.
// Preserve parking, future travel time, unknown/mixed events, sequence values and terminal messages.
function cleanNavStart(body) {
  if (typeof body !== 'string' || !/^event:\s*COMPLETE\s*$/m.test(body)) return {out:body,removed:0};
  const agents = [
    '终点景点购票工具',
    '终点精选笔记推荐工具',
    '终点附近扫街榜单推荐工具',
    '终点附近优惠加油站推荐工具',
    '终点附近优选休闲娱乐好店推荐工具',
    '终点附近优选餐厅推荐工具',
    '终点附近优选饮品甜品推荐工具',
    '代驾工具'
  ];
  let removed = 0;
  const blocks = body.split(/(\r?\n\r?\n)/);
  for (let i = 0; i < blocks.length; i += 2) {
    const lines = blocks[i].split(/\r?\n/);
    if (lines.length !== 2 || lines[0] !== 'event: data' || !/^data:[ \t]*/.test(lines[1])) continue;
    let e, meta;
    try {
      e = JSON.parse(lines[1].replace(/^data:[ \t]*/, ''));
      meta = JSON.parse(decodeURIComponent(e.component.extra_info.meta_info));
    } catch (_) { continue; }
    const c = e?.component, d = c?.data, layout = d?.data;
    const name = meta?.agent_name;
    const modules = layout?.modules, region = layout?.regions?.content;
    const card = modules?.PmtMultiCard_0, children = card?.data?.props?.children;
    if (e?.is_done !== false || c?.type !== 'container' || d?.type !== 'pmt' ||
        !agents.includes(name) || layout?.template !== 'aiPmtGenerate' ||
        !Array.isArray(region) || !region.includes('PmtMultiCard_0') ||
        card?.card_id !== 'NestCard' || !Array.isArray(children) || !children.length) continue;
    // Guard against mixed events: preserve any unknown/functional sibling module.
    const keys = Object.keys(modules);
    let track;
    if (name === '代驾工具') {
      const second = modules.PmtMultiCard_1;
      if (keys.length !== 2 || !region.includes('PmtMultiCard_1') ||
          second?.card_id !== 'C2DrivingCard' || second.data?.ruleType !== 'D_001' ||
          second.data?.functionType !== 'D_Chauffeur') continue;
      try { track = JSON.parse(second.data.agentDataPointInfo.transferDataInfo); } catch (_) { continue; }
    } else {
      if (keys.length !== 1) continue;
      try { track = JSON.parse(children[0].log_param.__track_info__); } catch (_) { continue; }
    }
    if (track?.sceneId !== 'nav_start' || track?.from !== 'car' ||
        !(track.agentName === name || (name === '终点附近扫街榜单推荐工具' && track.agentName === 'AI_Tag搜'))) continue;
    blocks[i] = '';
    if (i + 1 < blocks.length) blocks[i + 1] = '';
    removed++;
  }
  return {out:blocks.join(''),removed};
}
try {
  const r = cleanNavStart($response.body);
  console.log('[AMap Pure] navStart removed=' + r.removed);
  $done(r.removed ? {body: r.out} : {});
} catch (_) { $done({}); }
