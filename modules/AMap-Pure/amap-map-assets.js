// AMap Pure v0.5.5-alpha — experimental removal of the exact verified ranking icon.
// Preserve other fields, map objects, notifications, parking, charging and unknown responses.
function cleanMapAssets(body) {
  if (typeof body !== 'string') return {body, changed:0};
  let root;
  try { root = JSON.parse(body); } catch (_) { return {body, changed:0}; }
  if (root?.result !== true || root?.code !== '1' || !root.data) return {body, changed:0};
  let changed = 0;
  function isRankIcon(icon) {
    return icon?.name === 'saojiebangceshi' &&
      icon.aosBizType === 4 && icon.widgetType === 1 &&
      icon.userGroupType === 'newIcon' && ['0','1'].includes(icon.switch) &&
      typeof icon.scheme === 'string' &&
      icon.scheme.startsWith('amapuri://ajx_landingpage/rankLanding?') &&
      typeof icon.lottieUrl === 'string' &&
      /^https:\/\/faas-image\.amap\.com\/shaolin\/images\/saojiebang\/texticon\.zip(?:\?|$)/.test(icon.lottieUrl);
  }
  if (isRankIcon(root.data.business_position)) {
    delete root.data.business_position;
    changed++;
  }
  if (Array.isArray(root.data.mapBizList)) {
    for (const card of root.data.mapBizList) {
      if (card?.dataKey === 'UserAssetsVirtualCard' &&
          card.cardName === 'UserAssetsVirtualCard' &&
          isRankIcon(card.bizData?.newIcon)) {
        delete card.bizData.newIcon;
        changed++;
      }
    }
  }
  return {body: changed ? JSON.stringify(root) : body, changed};
}
try {
  const r = cleanMapAssets($response.body);
  console.log('[AMap Pure] mapAssets removedIcons=' + r.changed);
  $done(r.changed ? {body: r.body} : {});
} catch (_) { $done({}); }
