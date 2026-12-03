// AMap Pure Profile Feed Experiment 01 — remove only the verified empty feed marker; fail open otherwise.
function cleanProfileFeed(body){
 const unchanged=reason=>({body,removed:0,reason});
 const plain=x=>!!x&&typeof x==="object"&&!Array.isArray(x);
 if(typeof body!=="string")return unchanged("nontext");
 try{
  const root=JSON.parse(body);
  if(root?.code!=="1"||root.result!=="true")return unchanged("not-success");
  const list=root?.data?.cardList;
  if(!Array.isArray(list)||!list.length||!list.every(x=>plain(x)&&typeof x.dataKey==="string"&&typeof x.dataType==="string"))return unchanged("unknown-list");
  const name="ContentCenterFeedCard";
  const candidates=list.filter(x=>x.dataKey===name||x.dataType===name);
  if(candidates.length!==1)return unchanged(candidates.length?"ambiguous-target":"target-absent");
  const c=candidates[0];
  if(c.dataKey!==name||c.dataType!==name||c.localCache!==true||c.pageNo!==1||!plain(c.content)||Object.keys(c.content).length!==0)return unchanged("unknown-target");
  root.data.cardList=list.filter(x=>x!==c);
  return {body:JSON.stringify(root),removed:1,reason:"feed-removed"};
 }catch(_){return unchanged("invalid-json");}
}
try {
 const r=cleanProfileFeed($response.body);
 console.log('[AMap Pure] profileFeed removed='+r.removed+' reason='+r.reason);
 $done(r.removed?{body:r.body}:{});
} catch (_) { $done({}); }
