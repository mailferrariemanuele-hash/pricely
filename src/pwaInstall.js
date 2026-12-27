// Keep the automatic install invitation mobile-only and non-intrusive.
export function mobileInstallPlatform(userAgent="",platform="",touchPoints=0){
  if(/iPhone|iPad|iPod/i.test(userAgent)||(platform==="MacIntel"&&touchPoints>1))return "ios";
  if(/Android/i.test(userAgent))return "android";
  return "desktop";
}
export function shouldInviteInstall({platform,standalone,installed,seen,busy,online=true}){
  return (platform==="android"||platform==="ios")&&!standalone&&!installed&&!seen&&!busy&&online;
}
