import test from "node:test";
import assert from "node:assert/strict";
import {mobileInstallPlatform,shouldInviteInstall} from "../src/pwaInstall.js";
const defaults={platform:"android",standalone:false,installed:false,seen:false,busy:false,online:true};
test("Android, iPhone and iPad classification",()=>{assert.equal(mobileInstallPlatform("Mozilla Android 15"),"android");assert.equal(mobileInstallPlatform("Mozilla iPhone"),"ios");assert.equal(mobileInstallPlatform("Mozilla Mac OS","MacIntel",5),"ios");assert.equal(mobileInstallPlatform("Mozilla Windows"),"desktop")});
test("first mobile visit displays an invitation",()=>{assert(shouldInviteInstall(defaults));assert(shouldInviteInstall({...defaults,platform:"ios"}))});
test("no invitation on desktop, installed app or repeated session",()=>{for(const condition of [{platform:"desktop"},{standalone:true},{installed:true},{seen:true},{busy:true},{online:false}])assert(!shouldInviteInstall({...defaults,...condition}))});
