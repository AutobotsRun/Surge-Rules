// AMap Pure v0.6.7-alpha — only known home_qs recommendation cards.
// No network calls, storage, or logging of response contents.
function clean(body) {
  let removed = 0, changed = 0;
  const out = body.replace(/^data:[ \t]*([^\r\n]+)(?=\r?$)/gm, (line, json) => {
    let event;
    try { event = JSON.parse(json); } catch (_) { return line; }
    const data = event?.component?.data?.data?.modules?.AiCardContainer_0?.data;
    if (!Array.isArray(data?.list)) return line;
    const unwanted = c => ['hourlyWeather', 'tipsRanking'].includes(c?.extra_info?.cardName);
    const keep = data.list.filter(card => {
      // Verified home coupon card; leave other taxi containers untouched.
      if (card?.card_id === 'C2TaxiBizContainer' &&
          card.data?.ruleType === 'biz_4833' &&
          card.data?.functionType === 'biz_80001' &&
          Array.isArray(card.data?.cardData?.dataList) &&
          card.data.cardData.dataList.length === 1 &&
          card.data.cardData.dataList[0]?.protocol?.cardInfo?.title === '打车惊喜优惠券') return false;
      // Verified driver-recruitment promotion from home_qs; preserve other taxi cards.
      if (card?.card_id === 'C2TaxiBizContainer' &&
          card.data?.ruleType === 'biz_5052' &&
          card.data?.functionType === 'biz_80032' &&
          Array.isArray(card.data?.cardData?.dataList) &&
          card.data.cardData.dataList.length === 1 &&
          card.data.cardData.dataList[0]?.biz?.title === '顺路接送乘客，出行更划算' &&
          card.data.cardData.dataList[0]?.biz?.button?.text === '成为车主' &&
          Array.isArray(card.data.cardData.dataList[0]?.biz?.tag) &&
          card.data.cardData.dataList[0].biz.tag.some(t => t?.text === '首单奖30元')) return false;
      const children = card?.data?.props?.children;
      if (card?.card_id !== 'NestCard' || !Array.isArray(children)) return true;
      const named = children.filter(c => typeof c?.extra_info?.cardName === 'string');
      return !(named.length && named.every(unwanted) && children.every(c => unwanted(c) || (!c?.extra_info?.cardName && c?.data == null)));
    });
    if (keep.length === data.list.length) return line;
    removed += data.list.length - keep.length;
    changed++;
    data.list = keep;
    return 'data: ' + JSON.stringify(event);
  });
  return { out, removed, changed };
}
function hideFeedTab(body) {
  let removed = 0;
  const out = body.replace(/^data:[ \t]*([^\r\n]+)(?=\r?$)/gm, (line, json) => {
    let event;
    try { event = JSON.parse(json); } catch (_) { return line; }
    const layout = event?.component?.data?.data;
    const region = layout?.regions?.content;
    // Experimental: only the observed home layout, never other region types.
    if (!layout?.modules?.AiCardContainer_0 || !Array.isArray(region) || !region.includes('FeedTab')) return line;
    layout.regions.content = region.filter(name => name !== 'FeedTab');
    removed += region.length - layout.regions.content.length;
    return 'data: ' + JSON.stringify(event);
  });
  return { out, removed };
}

function cleanPmtPromotion(body) {
  let removed = 0, feedTabs = 0;
  const out = body.replace(/^data:[ \t]*([^\r\n]+)(?=\r?$)/gm, (line, json) => {
    let event;
    try { event = JSON.parse(json); } catch (_) { return line; }
    const layout = event?.component?.data?.data;
    const region = layout?.regions?.content;
    const card = layout?.modules?.PmtContainer;
    const items = card?.data?.cardData?.dataList;
    if (!Array.isArray(region) || !region.includes('PmtContainer') ||
        card?.card_id !== 'C2TaxiBizContainer' ||
        card.data?.ruleType !== 'biz_4681' || card.data?.functionType !== 'biz_80011' ||
        !Array.isArray(items) || items.length !== 1) return line;
    const item = items[0];
    if (item?.protocol?.cardType !== '80011' || item.protocol?.btnText !== '去打车' ||
        item.biz?.button?.text !== '去打车' ||
        typeof item.biz?.title !== 'string' || !/^现在出发，最快\d+分钟接驾$/.test(item.biz.title) ||
        item.protocol?.cardTitle !== item.biz.title ||
        !Array.isArray(item.biz?.tag) ||
        !['行程保镖','车费保镖'].every(t => item.biz.tag.some(x => x?.text === t))) return line;
    delete layout.modules.PmtContainer;
    layout.regions.content = region.filter(name => name !== 'PmtContainer' && name !== 'FeedTab');
    feedTabs += region.filter(name => name === 'FeedTab').length;
    removed++;
    return 'data: ' + JSON.stringify(event);
  });
  return {out, removed, feedTabs};
}

function cleanDestinationTaxi(body) {
  let removed = 0;
  const out = body.replace(/^data:[ \t]*([^\r\n]+)(?=\r?$)/gm, (line, json) => {
    let event, meta;
    try {
      event = JSON.parse(json);
      meta = JSON.parse(decodeURIComponent(event.component.extra_info.meta_info));
    } catch (_) { return line; }
    const c = event?.component, d = c?.data, layout = d?.data;
    const region = layout?.regions?.content, modules = layout?.modules;
    const card = modules?.PmtContainer, items = card?.data?.cardData?.dataList;
    if (event?.is_done !== false || c?.type !== 'container' || d?.type !== 'pmt' ||
        d.sub_type !== 'c2_default' || layout?.template !== 'aiPmtGenerate' ||
        meta?.agent_name !== '打车QS卡工具' ||
        !Array.isArray(region) || !region.includes('PmtContainer') ||
        Object.keys(modules ?? {}).length !== 1 ||
        card?.card_id !== 'C2TaxiBizContainer' ||
        card.data?.ruleType !== 'biz_4362' || card.data?.functionType !== 'biz_80013' ||
        !Array.isArray(items) || items.length !== 1) return line;
    const item = items[0], dest = item?.protocol?.endName;
    if (item?.protocol?.cardType !== '2' || typeof dest !== 'string' || !dest.trim() ||
        item.biz?.title !== '去' + dest || item.biz?.button?.text !== '去打车' ||
        !Array.isArray(item.biz?.tag) || !item.biz.tag.some(t => t?.text === '行程有保障')) return line;
    delete layout.modules.PmtContainer;
    layout.regions.content = region.filter(name => name !== 'PmtContainer' && name !== 'FeedTab');
    removed++;
    return 'data: ' + JSON.stringify(event);
  });
  return {out, removed};
}

function cleanAiTaxiGuide(body) {
  let removed = 0;
  const out = body.replace(/^data:[ \t]*([^\r\n]+)(?=\r?$)/gm, (line, json) => {
    let e, meta;
    try {
      e = JSON.parse(json);
      meta = JSON.parse(decodeURIComponent(e.component.extra_info.meta_info));
    } catch (_) { return line; }
    const c = e?.component, d = c?.data, layout = d?.data;
    const modules = layout?.modules, region = layout?.regions?.content;
    const card = modules?.PmtContainer, items = card?.data?.cardData?.dataList;
    // Verified standalone home promotion; retain active taxi/order and unknown cards.
    if (e?.is_done !== false || c?.type !== 'container' ||
        c.extra_info?.cardName !== 'taxiQS' ||
        c.log_param?.__agent__scene_id !== 'home_qs' ||
        meta?.agent_name !== '打车QS卡工具' ||
        d?.type !== 'pmt' || d.sub_type !== 'c2_default' ||
        layout?.template !== 'aiPmtGenerate' ||
        !Array.isArray(region) || !region.includes('PmtContainer') ||
        Object.keys(modules ?? {}).length !== 1 ||
        card?.card_id !== 'C2TaxiBizContainer' ||
        card.data?.ruleType !== 'biz_4392' ||
        card.data?.functionType !== 'biz_80011' ||
        !Array.isArray(items) || items.length !== 1) return line;
    const item = items[0], biz = item?.biz;
    if (item?.protocol?.cardType !== '80011' ||
        biz?.templateId !== '1175' ||
        biz.title !== '我想要一辆空气清新的车' ||
        biz.describe !== '一句话定制你的专属座驾' ||
        biz.query !== '我要打车去' || biz.queryAction !== 'focus_input' ||
        biz.actionType !== '6' || biz.actionUrl !== '' ||
        biz.button?.text !== 'AI叫车' ||
        biz.button.actionType !== '6' || biz.button.actionUrl !== '') return line;
    delete modules.PmtContainer;
    layout.regions.content = region.filter(name => name !== 'PmtContainer');
    removed++;
    return 'data: ' + JSON.stringify(e);
  });
  return {out, removed};
}

function hideContentCenterFeed(body) {
  let removed = 0;
  const blocks = body.split(/(\r?\n\r?\n)/);
  for (let i = 0; i < blocks.length; i += 2) {
    const lines = blocks[i].split(/\r?\n/);
    if (lines.length !== 2 || lines[0] !== 'event: data' || !/^data:[ \t]*/.test(lines[1])) continue;
    let e;
    try { e = JSON.parse(lines[1].replace(/^data:[ \t]*/, '')); } catch (_) { continue; }
    const c = e?.component, d = c?.data, layout = d?.data;
    const region = layout?.regions?.content, modules = layout?.modules;
    const card = modules?.AiCardContainer_0;
    if (e?.is_done !== false || c?.type !== 'container' || d?.type !== 'pmt' ||
        d.sub_type !== 'content_center_feed' || d.module_type !== 'content_center_feed' ||
        c.extra_info?.cardName !== 'contentCenterFeed' ||
        c.log_param?.__agent_schema_name !== 'feed_static_pmt' ||
        layout?.template !== 'aiPmtGenerate' || !Array.isArray(region) ||
        region.length !== 1 || region[0] !== 'AiCardContainer_0' ||
        Object.keys(modules ?? {}).length !== 1 || card?.card_id !== 'WaterfallContainer' ||
        !Array.isArray(card.data?.list) || card.data.list.length !== 0) continue;
    // Suppress only this verified standalone empty feed activation event.
    // Retain all other events, sequence values, and the terminal COMPLETE.
    blocks[i] = '';
    if (i + 1 < blocks.length) blocks[i + 1] = '';
    removed++;
  }
  return {out: blocks.join(''), removed};
}

function hideStargazingPromo(body) {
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
    const modules = layout?.modules, region = layout?.regions?.content;
    const card = modules?.AiCardContainer_0, list = card?.data?.list;
    if (e?.is_done !== false || c?.type !== 'container' || d?.type !== 'pmt' ||
        d.sub_type !== 'double_feed' || d.module_type !== 'qs_feeds' ||
        meta?.agent_name !== 'AI观星引导卡' || layout?.template !== 'aiPmtGenerate' ||
        !Array.isArray(region) || !region.includes('AiCardContainer_0') ||
        Object.keys(modules ?? {}).length !== 1 || card?.card_id !== 'WaterfallContainer' ||
        !Array.isArray(list) || list.length !== 1 || list[0]?.card_id !== 'NestCard') continue;
    const children = list[0].data?.props?.children;
    if (!Array.isArray(children) || children.length !== 1) continue;
    const child = children[0];
    if (child?.log_param?.__agent_schema_name !== 'AI观星引导卡' ||
        child.extra_info?.topic !== 'AI观星引导！' ||
        child.data?.AiAtomButton_2c1757f8?.text !== '去观星' ||
        child.data?.AiAtomText_116f582b?.text !== '抬头看看，今晚有哪些星座？') continue;
    blocks[i] = '';
    if (i + 1 < blocks.length) blocks[i + 1] = '';
    removed++;
  }
  return {out: blocks.join(''), removed};
}

try {
  const body = $response.body;
  // Only touch a complete SSE response; fail open on partial/unknown content.
  if (typeof body !== 'string' || !/^event:\s*COMPLETE\s*$/m.test(body)) {
    console.log('[AMap Pure] pass: not a complete SSE response');
    $done({});
  } else {
    const r = clean(body);
    const p = cleanPmtPromotion(r.out);
    const t = cleanDestinationTaxi(p.out);
    const a = cleanAiTaxiGuide(t.out);
    const f = hideFeedTab(a.out);
    const c = hideContentCenterFeed(f.out);
    const s = hideStargazingPromo(c.out);
    console.log('[AMap Pure] removed=' + r.removed + ' events=' + r.changed + ' feedTabs=' + (f.removed + p.feedTabs) + ' pmt=' + p.removed + ' contentFeed=' + c.removed + ' destinationTaxi=' + t.removed + ' aiTaxiGuide=' + a.removed + ' stargazing=' + s.removed);
    $done(r.changed || f.removed || p.removed || c.removed || t.removed || a.removed || s.removed ? {body: s.out} : {});
  }
} catch (_) {
  console.log('[AMap Pure] pass: unexpected structure');
  $done({});
}
