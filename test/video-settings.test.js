import {test} from 'node:test';
import assert from 'node:assert/strict';
import {videoProfile} from '../public/video-settings.js';

test('automatic mobile and group video budgets reduce capture and encoding work',()=>{
  const desktop=videoProfile(),phone=videoProfile({lowPower:true}),group=videoProfile({lowPower:true,group:true});
  assert.equal(desktop.height,720);assert.equal(desktop.frameRate,30);
  assert.equal(phone.width,640);assert.equal(phone.frameRate,20);assert.equal(phone.maxBitrate,500000);
  assert.equal(group.frameRate,15);assert.equal(group.maxBitrate,300000);
});
test('a phone receiver lowers the remote sender budget even on a desktop',()=>{
  const profile=videoProfile({receiverLowPower:true});
  assert.equal(profile.height,360);assert.equal(profile.frameRate,20);assert.equal(profile.maxBitrate,500000);
});
test('quality and resolution are independent explicit choices',()=>{
  const economyHD=videoProfile({quality:'economy',resolution:'1080',lowPower:true});
  assert.equal(economyHD.height,1080);assert.equal(economyHD.width,1920);assert.equal(economyHD.frameRate,15);assert.equal(economyHD.maxBitrate,250000);
  const highSmall=videoProfile({quality:'high',resolution:'360',lowPower:true,group:true});
  assert.equal(highSmall.height,360);assert.equal(highSmall.frameRate,30);assert.equal(highSmall.maxBitrate,2500000);
});
test('screen sharing keeps readable resolution and a lower frame rate',()=>{
  const profile=videoProfile({quality:'high',resolution:'360',lowPower:true,screen:true});
  assert.equal(profile.height,null);assert.equal(profile.frameRate,15);assert.equal(profile.maxBitrate,700000);
});
test('invalid stored preferences fall back to automatic settings',()=>{
  assert.deepEqual(videoProfile({quality:'unknown',resolution:'unknown'}),videoProfile());
});
