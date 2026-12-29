import test from "node:test";
import assert from "node:assert/strict";
import {mobileInstallPlatform,shouldInviteInstall,isEmbeddedBrowser,installRoute,androidChromeInstallLink} from "../src/pwaInstall.js";
const defaults={platform:"android",standalone:false,installed:false,seen:false,busy:false,online:true};
test("Android, iPhone and iPad classification",()=>{assert.equal(mobileInstallPlatform("Mozilla Android 15"),"android");assert.equal(mobileInstallPlatform("Mozilla iPhone"),"ios");assert.equal(mobileInstallPlatform("Mozilla Mac OS","MacIntel",5),"ios");assert.equal(mobileInstallPlatform("Mozilla Windows"),"desktop")});
test("first mobile visit displays an invitation",()=>{assert(shouldInviteInstall(defaults));assert(shouldInviteInstall({...defaults,platform:"ios"}))});
test("no invitation on desktop, installed app or repeated session",()=>{for(const condition of [{platform:"desktop"},{standalone:true},{installed:true},{seen:true},{busy:true},{online:false}])assert(!shouldInviteInstall({...defaults,...condition}))});
test("native prompt takes precedence, embedded Android opens Chrome and regular browsers use manual fallback",()=>{
  const threads="Mozilla/5.0 (Linux; Android 17; Pixel 7; wv) AppleWebKit/537.36 Version/4.0 Chrome/131.0 Mobile Safari/537.36 Threads";
  assert(isEmbeddedBrowser(threads));assert(isEmbeddedBrowser("Instagram 361.0"));
  assert.equal(installRoute({platform:"android",ua:threads}),"chrome");
  assert.equal(installRoute({platform:"android",ua:threads,hasPrompt:true}),"native");
  assert.equal(installRoute({platform:"android",ua:"Mozilla Android Chrome/131.0 Mobile Safari/537.36"}),"manual");
  assert.equal(installRoute({platform:"ios",ua:"Instagram iPhone"}),"manual");
});
test("Android Chrome link preserves offer id, uses Pricely only and has a web fallback",()=>{
  const link=androidChromeInstallLink("https://pricely.site/?offer=B0CL9625YG&name=TV+LED");
  assert.match(link,/^intent:\/\/www\.pricely\.site\/\?offer=B0CL9625YG&name=TV\+LED&install=1#Intent;/);
  assert.match(link,/package=com\.android\.chrome;/);
  const fallback=decodeURIComponent(link.match(/S\.browser_fallback_url=([^;]+);/)[1]);
  assert.equal(new URL(fallback).searchParams.get("offer"),"B0CL9625YG");
  assert.equal(new URL(fallback).searchParams.get("install"),"1");
  assert.match(androidChromeInstallLink("https://evil.example/?offer=bad"),/^intent:\/\/www\.pricely\.site\/\?install=1#Intent;/);
});
