// AMap Pure v0.4.3-alpha — only the verified map ranking floating icon.
// Preserve notifications, parking, charging, other map objects and unknown responses.
function cleanMapAssets(body) {
  if (typeof body !== 'string') return {body, changed: 0};
  let root;
  try { root = JSON.parse(body); } catch (_) { return {body, changed: 0}; }
  if (root?.result !== true || root?.code !== '1' || !root.data) return {body, changed: 0};
  let changed = 0;
  function disableIcon(icon) {
    if (icon?.name === 'saojiebangceshi' &&
        icon.aosBizType === 4 && icon.widgetType === 1 &&
        icon.userGroupType === 'newIcon' && icon.switch === '1' &&
        typeof icon.scheme === 'string' &&
        icon.scheme.startsWith('amapuri://ajx_landingpage/rankLanding?') &&
        typeof icon.lottieUrl === 'string' &&
        icon.lottieUrl.startsWith('https://faas-image.amap.com/shaolin/images/saojiebang/')) {
      icon.switch = '0'; changed++;
    }
  }
  disableIcon(root.data.business_position);
  if (Array.isArray(root.data.mapBizList)) {
    for (const card of root.data.mapBizList) {
      if (card?.dataKey === 'UserAssetsVirtualCard' && card.cardName === 'UserAssetsVirtualCard') disableIcon(card.bizData?.newIcon);
    }
  }
  return {body: changed ? JSON.stringify(root) : body, changed};
}
try {
  const r = cleanMapAssets($response.body);
  console.log('[AMap Pure] mapAssets switches=' + r.changed + ' bodyType=' + typeof $response.body);
  $done(r.changed ? {body: r.body} : {});
} catch (_) { $done({}); }
