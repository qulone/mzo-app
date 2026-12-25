// Read the outer fragment once. Keep the original inner query intact for server verification.
export function launchContext(hash, sdkData = '', hosted = false) {
  const params = new URLSearchParams((hash || '').replace(/^#(?:[^?]*\?)?/, ''));
  const mini = hosted || !!sdkData || ['Data','Platform','Version'].some(k=>params.has('tgWebApp'+k));
  if(!mini) return {mini:false, proof:'', scope:'web'};
  const raw = params.get('tgWebAppData') || sdkData;
  if(raw && raw.length <= 16384) {
    try {
      const fields = new URLSearchParams(raw);
      const id = JSON.parse(fields.get('user'))?.id;
      // This id has no authority. It is a storage partition hint only.
      if(Number.isSafeInteger(id) && id > 0 && fields.getAll('user').length === 1 && fields.get('signature'))
        return {mini:true, proof:raw, scope:'tg.'+id};
    } catch {}
  }
  return {mini:true, proof:'', scope:null};
}

// Do not restore a saved Telegram account from a fragment pasted in a browser.
// Web Telegram runs in a frame. Desktop and mobile clients have a native bridge.
export function telegramHost(win) {
  try {
    return !!(win.TelegramWebviewProxy?.postEvent || win.external?.notify || win.external?.invoke ||
      win.webkit?.messageHandlers?.performAction || (win.parent && win.parent !== win.self &&
        /^https:\/\/web(?:k|z)?\.telegram\.org(?:\/|$)/.test(win.location?.ancestorOrigins?.[0]||win.document?.referrer)));
  } catch { return false }
}

// The SDK is optional for first paint. Never put launch data or a token in a bridge event.
export function signalReady(win){
  const type='web_app_ready',payload=JSON.stringify({eventType:type,eventData:{}});
  try {
    if(win.TelegramWebviewProxy?.postEvent)win.TelegramWebviewProxy.postEvent(type,'{}');
    else if(win.external?.notify)win.external.notify(payload);
    else if(win.parent&&win.parent!==win.self){
      const origin=win.location?.ancestorOrigins?.[0]||win.document?.referrer;
      if(/^https:\/\/web(?:k|z)?\.telegram\.org(?:\/|$)/.test(origin))
        win.parent.postMessage(payload,new URL(origin).origin);
    }
  } catch {}
}
