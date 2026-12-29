// Keep the automatic install invitation mobile-only and non-intrusive.
export function mobileInstallPlatform(userAgent="",platform="",touchPoints=0){
  if(/iPhone|iPad|iPod/i.test(userAgent)||(platform==="MacIntel"&&touchPoints>1))return "ios";
  if(/Android/i.test(userAgent))return "android";
  return "desktop";
}
export function shouldInviteInstall({platform,standalone,installed,seen,busy,online=true}){
  return (platform==="android"||platform==="ios")&&!standalone&&!installed&&!seen&&!busy&&online;
}

// Embedded social browsers usually cannot install a PWA themselves.
export function isEmbeddedBrowser(ua=""){
  return /Instagram|Threads|Barcelona|FBAN|FBAV|FB_IAB|FB4A|Messenger|;\s*wv\b|\bWebView\b|Version\/4\.0.*Chrome\//i.test(ua);
}
export function installRoute({platform,ua="",hasPrompt=false}){
  if(hasPrompt)return "native";
  if(platform==="android"&&(isEmbeddedBrowser(ua)||!/\bChrome\//i.test(ua)))return "chrome";
  return "manual";
}
// Explicit, user-initiated Android Chrome link; keep the exact Pricely offer
// query and add a one-time invitation on arrival. Never send to another host.
export function androidChromeInstallLink(href){
  const source=new URL(href,"https://www.pricely.site/");
  const target=new URL("https://www.pricely.site/");
  if(source.protocol==="https:"&&["pricely.site","www.pricely.site"].includes(source.hostname)){
    target.pathname=source.pathname;
    target.search=source.search;
  }
  target.searchParams.set("install","1");
  return "intent://"+target.host+target.pathname+target.search+"#Intent;scheme=https;action=android.intent.action.VIEW;category=android.intent.category.BROWSABLE;package=com.android.chrome;S.browser_fallback_url="+encodeURIComponent(target.href)+";end";
}
