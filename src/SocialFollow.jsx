import React from "react";

const profiles=[
  {name:"Instagram",key:"instagram",href:"https://www.instagram.com/pricely.site/"},
  {name:"Facebook",key:"facebook",href:"https://www.facebook.com/1601394219712810"},
  {name:"TikTok",key:"tiktok",href:"https://www.tiktok.com/@pricely.offerte"},
  {name:"Telegram",key:"telegram",href:"https://t.me/+ZuTNAsunxqw0Mjk8",background:"#229ED9"}
];

function SocialIcon({network}){
  if(network==="instagram")return <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false"><rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4"/><path d="M17.5 6.5h.01" strokeWidth="2.8"/></svg>;
  if(network==="facebook")return <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" focusable="false"><path d="M14 21v-8h2.7l.4-3H14V8.1c0-.9.3-1.6 1.6-1.6H17V3.8c-.3 0-1.3-.1-2.4-.1-2.7 0-4.6 1.7-4.6 4.7V10H7v3h3v8z"/></svg>;
  if(network==="telegram")return <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" focusable="false"><path d="M21.7 3.2 2.4 10.6c-1.3.5-1.3 1.2-.2 1.6l5 1.6L18.6 6.6c.5-.3.9-.1.5.2l-9.2 8.3-.4 5c.6 0 .9-.3 1.3-.6l2.4-2.3 5.1 3.8c.9.5 1.5.2 1.8-1l3.2-15.5c.3-1.3-.5-1.9-1.6-1.3Z"/></svg>;
  return <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" focusable="false"><path d="M16.5 2h-3.4v13.2a3.1 3.1 0 1 1-3.1-3.1c.3 0 .6 0 .9.1V8.7l-.9-.1a6.6 6.6 0 1 0 6.6 6.6V8.5a8.3 8.3 0 0 0 4.9 1.6V6.6A5 5 0 0 1 16.5 2Z"/></svg>;
}

export default function SocialFollow(){
  return <nav className="social-follow" aria-label="Seguici sui social">
    <span className="social-follow-label">Seguici</span>
    {profiles.map(({name,key,href,background})=><a key={key} className={"social-follow-link social-follow-"+key} href={href} style={background?{background}:undefined} target="_blank" rel="noopener noreferrer" aria-label={"Seguici su "+name} title={name}><SocialIcon network={key}/></a>)}
  </nav>;
}
