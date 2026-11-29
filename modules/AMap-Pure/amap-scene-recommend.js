// AMap Pure v0.6.6-alpha — verified home entrance IDs only.
// Preserve other scene data, unknown entries, ordering and error responses.
function cleanSceneRecommend(body) {
  if (typeof body !== 'string') return {body, removed:0};
  let root;
  try { root = JSON.parse(body); } catch (_) { return {body, removed:0}; }
  if (root?.result !== true || root.code !== 1 || root.data?.toolsRecommend?.result !== true || root.data.toolsRecommend.code !== '1') return {body, removed:0};
  const data = root.data.toolsRecommend.data;
  if (!Array.isArray(data?.default)) return {body, removed:0};
  const targets = {'168':'租车','483':'高德扫街榜'};
  const before = data.default;
  const after = before.filter(item => !(item && Object.prototype.hasOwnProperty.call(targets, String(item.id)) && item.name === targets[String(item.id)]));
  const removed = before.length - after.length;
  if (!removed) return {body, removed:0};
  data.default = after;
  return {body:JSON.stringify(root), removed};
}
try {
  const r = cleanSceneRecommend($response.body);
  console.log('[AMap Pure] sceneRecommend removedTools=' + r.removed);
  $done(r.removed ? {body:r.body} : {});
} catch (_) { $done({}); }
