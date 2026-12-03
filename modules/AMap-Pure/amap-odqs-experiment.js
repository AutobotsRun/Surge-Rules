// AMap Pure ODQS route recommendation experiment — fail-open on unknown streams.
function cleanOdqs(body) {
  const unchanged = () => ({out:body,removed:0,groups:0});
  if(typeof body!=="string"||!/^event:\s*COMPLETE\s*$/m.test(body)) return unchanged();
  const blocks=body.split(/(\r?\n\r?\n)/);
  const events=[];
  const grouped=new Map();
  let terminal=false, taskId;
  for(let i=0;i<blocks.length;i+=2){
    if(!blocks[i].trim())continue;
    const lines=blocks[i].split(/\r?\n/);
    if(lines.length!==2||!/^data:[ \t]*/.test(lines[1]))return unchanged();
    if(lines[0]==="event: COMPLETE"){
      if(terminal)return unchanged();
      terminal=true;
      continue;
    }
    if(terminal||lines[0]!=="event: data")return unchanged();
    let e;
    try{e=JSON.parse(lines[1].replace(/^data:[ \t]*/,""));}catch(_){return unchanged();}
    if(typeof e.task_id!=="string"||!e.task_id||typeof e.seq!=="string"||!/^\d+$/.test(e.seq))return unchanged();
    if(taskId===undefined)taskId=e.task_id;
    if(taskId!==e.task_id)return unchanged();
    if(events.length&&Number(e.seq)<=Number(events[events.length-1].e.seq))return unchanged();
    const d=e.component?.data;
    const m=typeof d?.extra_info?.content_belong==="string"?d.extra_info.content_belong.match(/^(card\d+):(description|panel|card)$/):null;
    const v={i,e,d,m,track:d?.extra_info?.track_log};
    events.push(v);
    if(m){const arr=grouped.get(m[1])??[];arr.push(v);grouped.set(m[1],arr);}
  }
  if(!terminal||!events.length||events[events.length-1].e.is_done!==true)return unchanged();
  const targets=new Set(["场站-特色推荐-餐饮工具","场站-特色推荐-咖啡奶茶工具","场站-特色推荐-购物工具"]);
  const eligible=v=>v.e.is_done===false&&v.e.component?.is_done===false;
  const markdown=v=>eligible(v)&&v.m?.[2]==="description"&&v.d?.id==="Markdown"&&v.d.type==="Markdown"&&typeof v.d.data==="string"&&!!v.d.data.trim();
  const panel=v=>{
    if(!eligible(v)||v.m?.[2]!=="panel"||v.d?.id!=="A2UI"||v.d.type!=="A2UI"||!Array.isArray(v.d.data)||v.d.data.length!==3)return false;
    const [c,u,m]=v.d.data;
    if(![c,u,m].every(x=>x?.version==="v0.9"&&Object.keys(x).length===2))return false;
    if(!c.createSurface||!u.updateComponents||!m.updateDataModel)return false;
    const ids=u.updateComponents.components;
    const model=m.updateDataModel;
    if(c.createSurface.surfaceId!=="default"||u.updateComponents.surfaceId!=="default"||model.surfaceId!=="default"||model.path!=="/"||!Array.isArray(ids))return false;
    const expected=["root","item-list","item-card","item-header","item-icon","item-prefix","item-title","item-desc","item-image","item-image-cell","item-image-cell-box","item-image-inner"];
    if(ids.length!==expected.length||ids.some((x,i)=>x.id!==expected[i]))return false;
    if(!model.value||Object.keys(model.value).length!==1||!Array.isArray(model.value.items)||!model.value.items.length)return false;
    return model.value.items.every(x=>x&&typeof x.title==="string"&&typeof x.titleSchema==="string"&&typeof x.description==="string");
  };
  const removed=new Set();let groups=0;
  for(const arr of grouped.values()){
    const t=arr[0].track;
    if(!arr.every(v=>v.track===t))continue;
    if(targets.has(t)&&arr.length===3&&arr[1].i===arr[0].i+2&&arr[2].i===arr[1].i+2&&markdown(arr[0])&&markdown(arr[1])&&panel(arr[2])){
      arr.forEach(v=>removed.add(v.i));groups++;
    }else if(t==="用户反馈评价工具"&&arr.length===1){
      const v=arr[0];
      const data=v.d?.data?.data?.data;
      if(eligible(v)&&v.m?.[2]==="panel"&&v.d.id==="UserFeedback"&&v.d.type==="LocalCard"&&data?.title==="你对本次推荐内容满意么？"&&Array.isArray(data.rating?.options)&&data.submitButton?.text==="提交"){
        removed.add(v.i);groups++;
      }
    }
  }
  if(!removed.size)return unchanged();
  for(const i of removed){blocks[i]="";if(i+1<blocks.length)blocks[i+1]="";}
  return {out:blocks.join(""),removed:removed.size,groups};
}
try {
  const r=cleanOdqs($response.body);
  console.log('[AMap Pure] odqs groups='+r.groups+' removed='+r.removed);
  $done(r.removed?{body:r.out}:{});
} catch (_) { $done({}); }
