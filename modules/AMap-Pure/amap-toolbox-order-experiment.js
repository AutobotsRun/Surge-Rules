// AMap Pure Toolbox Order Experiment 01 (2026-12-01).
// Diagnostic only: preserve all 14 real tool objects and every other field.
// No network calls, storage or logging of response contents.
function reorderSceneRecommend(body) {
  if(typeof body!=="string") return {body,changed:false,reason:"nontext"};
  let root;
  try { root=JSON.parse(body); } catch (_) { return {body,changed:false,reason:"invalid-json"}; }
  if(root?.result!==true || root.code!==1 || root.data?.toolsRecommend?.result!==true || root.data.toolsRecommend.code!=="1") return {body,changed:false,reason:"not-success"};
  const d=root.data.toolsRecommend.data, list=d?.default;
  if(!Array.isArray(list)||list.length!==14 || list.some(x=>!x||typeof x!=="object"||!["string","number"].includes(typeof x.id)||!String(x.id).match(/^\d+$/))) return {body,changed:false,reason:"unknown-shape"};
  const before=list.map(x=>String(x.id));
  if(new Set(before).size!==before.length) return {body,changed:false,reason:"duplicate-id"};
  const rent=list.find(x=>String(x.id)==="168"&&x.name==="租车"), rank=list.find(x=>String(x.id)==="483"&&x.name==="高德扫街榜");
  if(!rent||!rank) return {body,changed:false,reason:"target-not-present"};
  const next=list.filter(x=>x!==rent&&x!==rank).concat(rent,rank);
  const after=next.map(x=>String(x.id));
  if(before.join(",")===after.join(",")) return {body,changed:false,reason:"already-ordered",before,after};
  d.default=next;
  return {body:JSON.stringify(root),changed:true,reason:"reordered",before,after};
}
try {
  const r=reorderSceneRecommend($response.body);
  console.log('[AMap Pure] toolboxOrder reason='+r.reason+' before='+(r.before||[]).join(',')+' after='+(r.after||[]).join(','));
  $done(r.changed?{body:r.body}:{});
} catch (_) { $done({}); }
