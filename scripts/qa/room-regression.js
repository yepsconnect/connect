// Run through the skill's headless screenshot tool at /?regression.
const zenScreenshot = new URLSearchParams(location.search).has('zen');
const $ = id => document.getElementById(id);
const pause = ms => new Promise(resolve => setTimeout(resolve, ms));
async function until(check) {
  for (let i=0;i<100;i++) { if (check()) return; await pause(50); }
  throw new Error('Timed out: '+Object.keys(checks).at(-1)+'; '+location.pathname+'; disabled='+$('start').disabled+'; '+$('lobby-error').textContent);
}
const checks = {};
function verify(name, condition) { if (!condition) throw new Error(name); checks[name] = true; window.roomRegression = {checks};  }
try {
  await until(()=>$('start')?.onclick);
  const initialHistory = history.length;
  $('start').click();
  await until(()=>!$('call').hidden && !$('start').disabled);
  const path = location.pathname;
  if(innerWidth<=820) verify('mobileCameraBudget',window.testMediaConstraints.video.frameRate.max===20 && window.testMediaConstraints.video.width.max===640);
  verify('singleLocalVideoSink',$('preview-video').srcObject===null);
  const cameraTracks = $('local-video').srcObject.getVideoTracks();
  $('camera').click();await until(()=>cameraTracks.every(track=>track.readyState==='ended'));
  verify('cameraOffStopsCapture',cameraTracks.every(track=>track.readyState==='ended'));
  $('camera').click();await until(()=>$('local-video').srcObject.getVideoTracks().some(track=>track.readyState==='live'));

  verify('permanentRoomURL', /^\/room\/[\w-]{24}$/.test(path));
  verify('creationPushesHistory',history.length === initialHistory+1);
  verify('settingsInToolbar', $('settings').closest('.toolbar') !== null);
  $('settings').click();verify('settingsOpen',$('call-settings').open);
  verify('invitationInSettings',$('invite').closest('#call-settings') !== null);
  $('invite').click();await until(()=>$('settings-feedback').textContent.includes('скопировано'));
  verify('copyFromSettings',$('settings-feedback').textContent.includes('скопировано'));
  $('video-quality').value='economy';$('video-quality').dispatchEvent(new Event('change'));
  await until(()=>$('settings-feedback').textContent.length>0);
  verify('qualitySaved',JSON.parse(localStorage.getItem('connect-video-settings')).quality==='economy');
  $('video-resolution').value='480';$('video-resolution').dispatchEvent(new Event('change'));
  await until(()=>$('settings-feedback').textContent.length>0);
  verify('resolutionSaved',JSON.parse(localStorage.getItem('connect-video-settings')).resolution==='480');
  $('video-quality').value='auto';$('video-quality').dispatchEvent(new Event('change'));
  $('video-resolution').value='auto';$('video-resolution').dispatchEvent(new Event('change'));
  await until(()=>$('settings-feedback').textContent.length>0);
  $('zen-mode').click();verify('zenEnabled',$('call').classList.contains('zen-mode'));
  $('zen-mode').click();verify('zenDisabled',!$('call').classList.contains('zen-mode'));
  $('close-settings').click();verify('settingsClose',!$('call-settings').open);
  verify('noCallHeader',document.querySelector('.call-heading').getBoundingClientRect().height<=1 && getComputedStyle(document.querySelector('body>.header')).display==='none');
  verify('extraControlsInSettings',['fullscreen'].every(id=>$(id).closest('#call-settings')));
  verify('screenInToolbar',$('screen').closest('.toolbar')!==null);
  verify('noGlobalCover',!$('video-fit'));
  verify('noThumbnailFit',!$('local-fit'));
  verify('noFooter',!document.querySelector('footer'));
  verify('videoFillsViewport',Math.abs($('stage').getBoundingClientRect().height-innerHeight)<2);
  verify('thumbnailFills',getComputedStyle($('local-video')).objectFit==='cover');
  verify('timerInBottomPanel', $('timer').closest('.bottom-message') !== null);
  verify('removedCallCopy',!$('call').textContent.includes('Все в одной комнате') && !$('call').textContent.includes('Зашифрованный звонок') && !$('exit-fullscreen'));
  await pause(1100);
  verify('timerRuns', $('timer').textContent !== '00:00');
  const localTracks = $('local-video').srcObject.getTracks();
  history.back(); await until(()=>location.pathname==='/' && !$('lobby').hidden);
  verify('backStopsDevices',localTracks.every(track=>track.readyState==='ended'));
  history.forward(); await until(()=>location.pathname===path && !$('lobby').hidden);
  verify('forwardShowsSameRoom',$('start-label').textContent==='Присоединиться к звонку');
  const length = history.length;
  $('start').click();await until(()=>!$('call').hidden && !$('start').disabled);
  verify('joinPreservesHistory',history.length===length && location.pathname===path);
  verify('rejoinAcquiresMedia',$('local-video').srcObject.getTracks().some(track=>track.readyState==='live'));
  $('hangup').click(); verify('hangupAsksFirst',$('hangup-dialog').open && $('ended').hidden); $('hangup-cancel').click(); verify('hangupCancelKeepsCall',!$('hangup-dialog').open && $('ended').hidden); $('hangup').click(); $('hangup-confirm').click(); verify('hangupPreservesURL',location.pathname===path && !$('ended').hidden);
  $('rejoin').click();await until(()=>!$('call').hidden && !$('start').disabled);
  verify('rejoinSameRoom',location.pathname===path && history.length===length);
  const response = await fetch(path);
  verify('directPageLoad',response.ok && (await response.text()).includes('id="start-label"'));
  $('toast').hidden=true;
  $('name').value='Очень длинное имя участника'; $('name').dispatchEvent(new Event('input'));
  verify('compactName',getComputedStyle($('local-name-text')).whiteSpace==='nowrap' && parseFloat(getComputedStyle($('local-name-text')).fontSize)<=11);
  verify('noHorizontalOverflow',document.documentElement.scrollWidth<=innerWidth);
  const buttons=[...document.querySelectorAll('.toolbar .tool')].filter(button=>!button.hidden).map(button=>button.getBoundingClientRect());
  verify('singleControlRow',buttons.every(rect=>Math.abs(rect.top-buttons[0].top)<1));
  verify('controlsFit',buttons.length===6 && buttons.every(rect=>rect.width>=44 && rect.height>=44 && rect.left>=0 && rect.right<=innerWidth));
  if (zenScreenshot) {
    $('zen-mode').click();
    const toolbar=document.querySelector('.toolbar').getBoundingClientRect();
    verify('zenCompactCorner',innerWidth-toolbar.right<=20 && toolbar.width<=56 && toolbar.height<=56);
    verify('zenSingleButton',[...document.querySelectorAll('.toolbar>.tool')].filter(button=>getComputedStyle(button).display!=='none').map(button=>button.id).join(',')==='settings');
    $('settings').click();verify('zenActionsInsideSettings',$('zen-actions').querySelectorAll('button').length===5);
    $('close-settings').click();
    verify('timerBottomLeft',$('timer').getBoundingClientRect().left<30);
  }
  window.roomRegression = {passed:true,width:innerWidth,checks};
} catch(error) { window.roomRegression = {passed:false,width:innerWidth,checks,error:error.message}; }
$('rtc-test-status').textContent = `Room regression: ${window.roomRegression.passed?'PASS':'FAIL '+window.roomRegression.error}`;
await fetch('/qa/report',{method:'POST',body:JSON.stringify(window.roomRegression)});
