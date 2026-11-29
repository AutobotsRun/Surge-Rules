// AMap Pure v0.4.1-alpha — only known home_qs recommendation cards.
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

try {
  const body = $response.body;
  // Only touch a complete SSE response; fail open on partial/unknown content.
  if (typeof body !== 'string' || !/^event:\s*COMPLETE\s*$/m.test(body)) {
    console.log('[AMap Pure] pass: not a complete SSE response');
    $done({});
  } else {
    const r = clean(body);
    const f = hideFeedTab(r.out);
    console.log('[AMap Pure] removed=' + r.removed + ' events=' + r.changed + ' feedTabs=' + f.removed);
    $done(r.changed || f.removed ? {body: f.out} : {});
  }
} catch (_) {
  console.log('[AMap Pure] pass: unexpected structure');
  $done({});
}
