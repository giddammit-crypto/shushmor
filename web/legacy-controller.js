

(function(){
var fs=document.createElement('button');fs.id='fullscreen-toggle';fs.type='button';fs.setAttribute('aria-label','Развернуть на весь экран');fs.title='Развернуть на весь экран';fs.textContent='⛶';document.body.appendChild(fs);
function sync(){var on=!!document.fullscreenElement;fs.textContent=on?'✕':'⛶';fs.title=on?'Выйти из полноэкранного режима':'Развернуть на весь экран';fs.setAttribute('aria-label',fs.title)}
fs.addEventListener('click',function(){if(document.fullscreenElement){document.exitFullscreen&&document.exitFullscreen()}else{document.documentElement.requestFullscreen&&document.documentElement.requestFullscreen().catch(function(){})}});document.addEventListener('fullscreenchange',sync);sync();
var levels=[{key:'kikimora',name:'Кикимора',title:'Тина у порога',scene:'boss-kikimora-dialogue.webp',avatar:'boss-kikimora-avatar.webp',intro:'Не зови огонь. В топи он тонет.',dialogue:['Не зови огонь. В топи он тонет.', 'Под водой слышно даже то, о чём ты молчишь.', 'Назови своё имя — и я покажу дорогу к сердцу болота.'],beats:[0,3.2,6.6],defeat:'Вода отступает, оставляя на камнях первый змеиный знак.'},{key:'bolotnik',name:'Болотник',title:'Чёрная речка',scene:'boss-bolotnik-dialogue-wide.webp',avatar:'boss-bolotnik-avatar.webp',intro:'Плата за брод — память.',dialogue:['Плата за брод — память.', 'Чужие воспоминания кормят корни лучше крови.', 'Выбирай: шагни дальше — или останься частью берега.'],beats:[0,2.4,5.6],defeat:'Течение разворачивается; в камышах слышно, как кто-то шипит.'},{key:'baba-yaga',name:'Баба-Яга',title:'Избушка на костях',scene:'boss-baba-yaga-dialogue.webp',avatar:'boss-baba-yaga-avatar.webp',intro:'Три карты за один ответ, охотник.',dialogue:['Три карты за один ответ, охотник.', 'Первая покажет, чего ты боишься.', 'Последняя — что ты готов потерять.'],beats:[0,3.25,6.25],defeat:'Дверь захлопнулась сама. На пороге осталась костяная игла.'},{key:'koschei',name:'Кощей Бессмертный',title:'Каменный круг',scene:'boss-koschei-dialogue-wide.webp',avatar:'boss-koschei-avatar.webp',intro:'Сломай тело — сердце спрятано глубже.',dialogue:['Сломай тело — сердце спрятано глубже.', 'Игла хранит яйцо, яйцо — смерть мою.', 'Но пока ты ищешь, я проживу ещё тысячу зим.'],beats:[0,4.35,8.85],defeat:'Каменный круг разомкнулся. За ним нет дороги — только дыхание.'},{key:'ur',name:'УР!',title:'Змеиное сердце',scene:'boss-ur-dialogue.webp',avatar:'boss-ur-avatar.webp',intro:'Ты пришёл за рассветом. Рассвет — моя чешуя.',dialogue:['Ты пришёл за рассветом. Рассвет — моя чешуя.', 'Под каждым камнем бьётся моё сердце.', 'Когда оно откроет глаз, солнце забудет дорогу.'],beats:[0,5.85,9.1],defeat:'Змеиное сердце замолкло. Но в треснувшем камне ещё теплится один глаз.'}];
var root=document.createElement('div');root.id='shushmor-dialogue';root.setAttribute('role','dialog');root.setAttribute('aria-modal','true');root.innerHTML='<img class="sd-scene" alt=""><div class="sd-scrim"></div><section class="sd-panel"><span class="sd-avatar-wrap"><img class="sd-avatar" alt=""></span><div class="sd-name"></div><div class="sd-title"></div><div class="sd-line" aria-live="polite"></div><div class="sd-actions"><button class="sd-btn sd-btn--sound" type="button">▶ Прослушать</button><button class="sd-btn sd-btn--primary" type="button">В бой</button></div></section>';document.body.appendChild(root);
var introMusic=new Audio('./art/audio/intro-atmosphere.mp3');introMusic.preload='auto';introMusic.loop=true;introMusic.volume=.14;window.__shushmorIntroMusic=introMusic;var introPausedBattleMusic=false;function stopIntroMusic(reset){introMusic.pause();if(reset)introMusic.currentTime=0}function startIntroMusic(){routeAmbient(introMusic);introMusic.play().catch(function(){})}
var scene=root.querySelector('.sd-scene'),avatar=root.querySelector('.sd-avatar'),name=root.querySelector('.sd-name'),title=root.querySelector('.sd-title'),line=root.querySelector('.sd-line'),sound=root.querySelector('.sd-btn--sound'),cta=root.querySelector('.sd-btn--primary'),audio=null,open=false,kind='intro',bypass=false,introIndex=0;var pendingNextIntro=false;window.addEventListener('shushmor:advance',function(){pendingNextIntro=true});window.addEventListener('shushmor:battle-start',function(){if(pendingNextIntro){pendingNextIntro=false;setTimeout(function(){show('intro')},20)}});
function level(){var api=window.__shushmorCampaign,n=api&&api.level||Number(sessionStorage.getItem('shushmor-level')||1);return Math.max(1,Math.min(5,n))}
function boss(){return levels[level()-1]}
var voiceContext=null,voiceSources=new WeakMap(),voiceReverbBuffer=null,sharedCombatMix=null;
function getCombatMix(){var AC=window.AudioContext||window.webkitAudioContext;if(!AC)return null;voiceContext=voiceContext||new AC();if(!sharedCombatMix){var input=voiceContext.createGain(),limiter=voiceContext.createDynamicsCompressor(),output=voiceContext.createGain();input.gain.value=.8;var fx=voiceContext.createGain();fx.gain.value=1;fx.connect(input);limiter.threshold.value=-8;limiter.knee.value=3;limiter.ratio.value=20;limiter.attack.value=.003;limiter.release.value=.18;output.gain.value=.85;input.connect(limiter);limiter.connect(output);output.connect(voiceContext.destination);sharedCombatMix={context:voiceContext,input:input,output:output,fx:fx}}return sharedCombatMix}
window.__shushmorGetCombatMix=getCombatMix;function warmVoiceContext(){try{var AC=window.AudioContext||window.webkitAudioContext;if(!AC)return;voiceContext=voiceContext||new AC();if(voiceContext.state==='suspended')voiceContext.resume().catch(function(){})}catch(e){}}document.addEventListener('pointerdown',warmVoiceContext,{capture:true,passive:true});document.addEventListener('keydown',warmVoiceContext,{capture:true});function getVoiceReverb(){if(voiceReverbBuffer)return voiceReverbBuffer;var length=Math.floor(voiceContext.sampleRate*2.7),buffer=voiceContext.createBuffer(2,length,voiceContext.sampleRate);for(var c=0;c<2;c++){var channel=buffer.getChannelData(c);for(var i=0;i<length;i++){var fade=1-i/length;channel[i]=(Math.random()*2-1)*fade*fade*fade}}voiceReverbBuffer=buffer;return buffer}var sharedVoiceReverb=null,ambientSources=new WeakSet();
function getSharedVoiceReverb(){if(!sharedVoiceReverb){var mix=getCombatMix(),convolver=mix.context.createConvolver(),tone=mix.context.createBiquadFilter(),gain=mix.context.createGain();convolver.buffer=getVoiceReverb();tone.type='lowpass';tone.frequency.value=3000;gain.gain.value=.12;convolver.connect(tone);tone.connect(gain);gain.connect(mix.fx);sharedVoiceReverb=convolver}return sharedVoiceReverb}
function routeAmbient(el){try{var mix=getCombatMix();if(!mix)return;if(!ambientSources.has(el)){var source=mix.context.createMediaElementSource(el);source.connect(mix.input);ambientSources.add(el)}if(mix.context.state==='suspended')mix.context.resume().catch(function(){})}catch(_){}}
window.__shushmorRouteAmbient=routeAmbient;
function playVoice(el,combat){var source=null;try{var AC=window.AudioContext||window.webkitAudioContext;if(!AC)return el.play();var isUr=/ur[-_]/i.test((el&& (el.currentSrc||el.src||''))+'');voiceContext=voiceContext||new AC();if(voiceContext.state!=='running'){if(voiceContext.state==='suspended')voiceContext.resume().catch(function(){});return el.play()}if(!voiceSources.has(el)){source=voiceContext.createMediaElementSource(el);var filter=voiceContext.createBiquadFilter(),dry=voiceContext.createGain(),delay=voiceContext.createDelay(.45),echo=voiceContext.createGain(),feedback=voiceContext.createGain(),damping=voiceContext.createBiquadFilter(),compressor=voiceContext.createDynamicsCompressor(),master=voiceContext.createGain();compressor.threshold.value=-14;compressor.knee.value=12;compressor.ratio.value=4;compressor.attack.value=.005;compressor.release.value=.18;master.gain.value=isUr?.95:.82;compressor.connect(master);master.connect(getCombatMix().fx);filter.type='lowpass';filter.frequency.value=(combat||isUr)?(isUr?2500:4100):(isUr?3000:5200);filter.Q.value=(combat||isUr)?(isUr?1.8:.7):(isUr?1.4:.55);dry.gain.value=(combat||isUr)?(isUr?.4:.7):(isUr?.5:.85);delay.delayTime.value=(combat||isUr)?(isUr?.45:.23):(isUr?.3:.12);echo.gain.value=(combat||isUr)?(isUr?.35:.13):(isUr?.25:.08);feedback.gain.value=(combat||isUr)?(isUr?.38:.12):(isUr?.28:.1);damping.type='lowpass';damping.frequency.value=(combat||isUr)?(isUr?1200:2500):(isUr?1800:3500);source.connect(filter);filter.connect(dry);dry.connect(compressor);filter.connect(delay);delay.connect(echo);echo.connect(compressor);delay.connect(feedback);feedback.connect(damping);damping.connect(delay);if(combat||isUr)filter.connect(getSharedVoiceReverb());if(isUr){var bass=voiceContext.createBiquadFilter();bass.type='lowshelf';bass.frequency.value=160;bass.gain.value=12;filter.connect(bass);bass.connect(compressor);var rumble=voiceContext.createOscillator();rumble.type='sine';rumble.frequency.value=52;var rumbleG=voiceContext.createGain();rumbleG.gain.value=0.07;rumble.connect(rumbleG);rumbleG.connect(compressor);rumble.start();el.addEventListener('ended',function(){try{rumble.stop()}catch(_){}}, {once:true});}voiceSources.set(el,true)}}catch(e){if(source&&voiceContext)try{source.connect(voiceContext.destination)}catch(_){}}return el.play()}
window.__shushmorPlayVoice=playVoice;
function stop(){if(audio){audio.pause();audio.currentTime=0;audio=null}}
function setLine(i){var b=boss(),n=Math.max(0,Math.min((b.dialogue||[b.intro]).length-1,i));introIndex=n;line.textContent=kind==='intro'?(b.dialogue?b.dialogue[n]:b.intro):b.defeat;line.dataset.lineIndex=String(n);line.classList.remove('sd-line-enter');void line.offsetWidth;line.classList.add('sd-line-enter');cta.textContent=kind==='intro'?(n<(b.dialogue||[]).length-1?'Далее':'В бой'):(level()===5?'Завершить сказку':'Следующий круг')}
function hide(){open=false;root.className='';stop();stopIntroMusic(true);if(kind==='intro'&&introPausedBattleMusic&&window.__shushmorBattleMusic&&!document.querySelector('.result'))window.__shushmorBattleMusic.play().catch(function(){});introPausedBattleMusic=false}
function show(k){if(window.__shushmorMenuMusic)window.__shushmorMenuMusic.pause();var b=boss();kind=k;stopIntroMusic(true);introPausedBattleMusic=false;if(k==='intro'){introPausedBattleMusic=!!(window.__shushmorBattleMusic&&!window.__shushmorBattleMusic.paused);if(introPausedBattleMusic)window.__shushmorBattleMusic.pause();startIntroMusic()}open=true;root.className='is-open sd-'+b.key;scene.src='./art/dialogue/'+b.scene;avatar.src='./art/avatars/'+b.avatar;avatar.alt=b.name;name.textContent=b.name;title.textContent=b.title;setLine(0);sound.disabled=false;sound.textContent='▶ Прослушать';sound.setAttribute('aria-label','Прослушать реплики');stop();audio=new Audio('./art/audio/'+b.key+'-'+k+'.mp3');audio.addEventListener('timeupdate',function(){if(kind!=='intro'||!open||!b.dialogue||audio.paused||audio.currentTime<.05)return;var i=0;for(var j=1;j<b.beats.length;j++)if(audio.currentTime>=b.beats[j])i=j;if(i>introIndex)setLine(i)});audio.addEventListener('ended',function(){sound.textContent='↻ Повторить';sound.setAttribute('aria-label','Прослушать реплики ещё раз')});audio.addEventListener('error',function(){sound.textContent='Звук недоступен';sound.disabled=true},{once:true});if(k==='intro'){var startPromise=playVoice(audio);if(startPromise&&startPromise.then)startPromise.then(function(){sound.textContent='Ⅱ Пауза';sound.setAttribute('aria-label','Приостановить озвучку')}).catch(function(){})}setTimeout(function(){cta.focus()},30)}
sound.addEventListener('click',function(){if(!audio||sound.disabled)return;if(audio.paused){if(kind==='intro'&&boss().beats&&audio.currentTime<boss().beats[introIndex])audio.currentTime=boss().beats[introIndex];if(audio.ended){audio.currentTime=0;setLine(0);if(kind==='intro')introMusic.currentTime=0}if(kind==='intro')startIntroMusic();playVoice(audio).then(function(){sound.textContent='Ⅱ Пауза';sound.setAttribute('aria-label','Приостановить озвучку')}).catch(function(){})}else{audio.pause();if(kind==='intro')introMusic.pause();sound.textContent='▶ Прослушать';sound.setAttribute('aria-label','Прослушать реплики')}});
cta.addEventListener('click',function(){if(!open)return;if(kind==='intro'){var b=boss();if(b.dialogue&&introIndex<b.dialogue.length-1){setLine(introIndex+1);if(audio&&b.beats&&audio.currentTime<b.beats[introIndex])audio.currentTime=b.beats[introIndex];return}hide();bypass=true;var api=window.__shushmorGame,started=!!(api&&typeof api.startBattle==='function'&&api.startBattle());if(!started){var start=[].find.call(document.querySelectorAll('button'),function(x){return !root.contains(x)&&x.textContent.trim()==='Начать бой'});if(start)setTimeout(function(){start.focus();start.click();setTimeout(function(){bypass=false},180)},0)}else setTimeout(function(){bypass=false},0)}else{hide();bypass=true;var retry=[].find.call(document.querySelectorAll('button'),function(x){return x.textContent.trim()==='Новый бой'});if(retry)retry.click();setTimeout(function(){bypass=false},0)}});
document.addEventListener('click',function(e){if(bypass||open)return;var b=e.target.closest&&e.target.closest('button');if(b&&b.id!=='shushmor-dialogue'&&b.textContent.trim()==='Начать бой'){e.preventDefault();e.stopImmediatePropagation();show('intro')}},true);window.addEventListener('beforeunload',stop);

var tip=document.createElement('div');tip.id='shushmor-live-card-tip';tip.className='shushmor-card-tooltip';tip.innerHTML='<img alt=""><span class="minion__card-preview-info"><strong></strong><span></span></span>';tip.style.cssText='position:fixed;display:none;pointer-events:none;z-index:1200';var tipStyle=document.createElement('style');tipStyle.textContent='#shushmor-live-card-tip{display:none;opacity:0;visibility:hidden;position:fixed;pointer-events:none;z-index:1200}#shushmor-live-card-tip.is-live{display:flex;opacity:1;visibility:visible}#shushmor-live-card-tip.is-live{display:flex!important;opacity:1!important;visibility:visible!important}';document.head.appendChild(tipStyle);document.body.appendChild(tip);function hideTip(){tip.classList.remove('is-live')}function move(e){var m=e.target.closest&&e.target.closest('.board--enemy .minion');if(!m){hideTip();return}var p=m.querySelector('.minion__portrait img');if(!p){hideTip();return}tip.querySelector('img').src=p.currentSrc||p.src;var a=(m.getAttribute('aria-label')||'').split(',');tip.querySelector('strong').textContent=(a[0]||'Слуга').trim();tip.querySelector('.minion__card-preview-info span').textContent=(a.slice(2).join(',')||'Слуга').replace(/^\s*\.\s*/,'').trim();tip.classList.add('is-live');tip.style.left=Math.min(innerWidth-310,Math.max(8,e.clientX+16))+'px';tip.style.top=Math.min(innerHeight-170,Math.max(8,e.clientY+16))+'px'}document.addEventListener('pointermove',move,{passive:true});document.addEventListener('pointerleave',hideTip);window.addEventListener('blur',hideTip);window.addEventListener('scroll',hideTip,{passive:true});new MutationObserver(function(){if(document.querySelector('.result'))hideTip()}).observe(document.body,{childList:true,subtree:true});
})();


(function(){
'use strict';
if(window.__shushmorGameplayUX)return;
window.__shushmorGameplayUX=true;
var suppressUntil=0,pressTimer=0,pressEl=null,startX=0,startY=0,overlay=null;
function splitLabel(el){
  var label=(el.getAttribute('aria-label')||'').replace(/\s+/g,' ').trim();
  if(!label)return {title:'Карта',text:''};
  var cut=el.className.indexOf('minion')>=0?label.indexOf(','):label.indexOf('. ');
  if(cut<0)return {title:label,text:''};
  return {title:label.slice(0,cut).trim(),text:label.slice(cut+1).replace(/^[\s,.]+/,'').trim()};
}
function artFor(el){
  var img=el.querySelector('.card__art img')||el.querySelector('.minion__portrait img')||el.querySelector('img');
  return img?(img.currentSrc||img.src||''):'';
}
function buildOverlay(){
  if(overlay)return overlay;
  overlay=document.createElement('div');
  overlay.id='gx-card-view';
  overlay.className='gx-overlay';
  overlay.hidden=true;
  overlay.innerHTML='<section class="gx-card" role="dialog" aria-modal="true" aria-label="Карта"><button type="button" class="gx-close" aria-label="Закрыть">✕</button><img class="gx-art" alt=""><h2 class="gx-title"></h2><p class="gx-text"></p><p class="gx-hint">Нажмите вне карты, чтобы закрыть</p></section>';
  document.body.appendChild(overlay);
  overlay.addEventListener('pointerdown',function(e){if(e.target===overlay||(e.target.closest&&e.target.closest('.gx-close')))closeAll()});
  document.addEventListener('keydown',function(e){if(e.key==='Escape')closeAll()});
  return overlay;
}
function openCard(el){
  var data=splitLabel(el),src=artFor(el),o=buildOverlay();
  var img=o.querySelector('.gx-art');
  if(src){img.src=src;img.hidden=false;img.alt=data.title}else{img.removeAttribute('src');img.hidden=true}
  o.querySelector('.gx-title').textContent=data.title;
  o.querySelector('.gx-text').textContent=data.text;
  o.hidden=false;
}
function ruleFor(){
  var all=window.__shushmorBossRules;if(!all)return null;
  var lvl=window.__shushmorCampaign&&Number(window.__shushmorCampaign.level);
  if(!lvl){try{lvl=Number(sessionStorage.getItem('shushmor-level')||1)}catch(_){lvl=1}}
  lvl=Math.max(1,Math.min(5,lvl||1));
  return all[lvl]||all[String(lvl)]||null;
}
function closeAll(){
  if(overlay)overlay.hidden=true;
  var b=document.getElementById('gx-rule-view');if(b)b.hidden=true;
}
function openRulePanel(){
  var rule=ruleFor();
  var o=document.getElementById('gx-rule-view');
  if(!o){
    o=document.createElement('div');
    o.id='gx-rule-view';
    o.className='gx-overlay';
    o.innerHTML='<section class="gx-rule" role="dialog" aria-modal="true" aria-label="Правило босса"><button type="button" class="gx-close" aria-label="Закрыть">✕</button><h2>Правило босса</h2><strong></strong><p class="gx-text"></p><p class="gx-hint">Нажмите вне окна, чтобы закрыть</p></section>';
    document.body.appendChild(o);
    o.addEventListener('pointerdown',function(e){if(e.target===o||(e.target.closest&&e.target.closest('.gx-close')))o.hidden=true});
  }
  o.querySelector('strong').textContent=rule&&rule.name?rule.name:'Правило';
  o.querySelector('.gx-text').textContent=rule&&rule.text?rule.text:'В этом бою особых правил нет.';
  o.hidden=false;
}
function cancelPress(){if(pressTimer){clearTimeout(pressTimer);pressTimer=0}}
function onDown(e){
  if(e.isPrimary===false)return;
  var el=e.target.closest&&e.target.closest('.hand .card, .board .minion');
  if(!el)return;
  pressEl=el;startX=e.clientX;startY=e.clientY;cancelPress();
  pressTimer=setTimeout(function(){pressTimer=0;suppressUntil=Date.now()+800;openCard(pressEl)},420);
}
function onMove(e){
  if(!pressTimer)return;
  if(Math.abs(e.clientX-startX)>10||Math.abs(e.clientY-startY)>10)cancelPress();
}
document.addEventListener('pointerdown',onDown,{passive:true});
document.addEventListener('pointermove',onMove,{passive:true});
document.addEventListener('pointerup',cancelPress,{passive:true});
document.addEventListener('pointercancel',cancelPress,{passive:true});
document.addEventListener('click',function(e){if(Date.now()<suppressUntil){e.preventDefault();e.stopImmediatePropagation()}},true);
function ensureRuleButton(){
  var actions=document.querySelector('.topbar__actions');
  if(!actions||actions.querySelector('.boss-rule-btn'))return;
  var b=document.createElement('button');
  b.type='button';b.className='icon-btn boss-rule-btn';b.title='Правило босса';b.setAttribute('aria-label','Правило босса');
  b.innerHTML='<span class="boss-rule-btn__text">Правило</span>';
  b.addEventListener('click',openRulePanel);
  actions.insertBefore(b,actions.firstChild);
}
var hadTable=false;
new MutationObserver(function(){
  var table=document.querySelector('.table');
  if(table){ensureRuleButton();hadTable=true}
  else if(hadTable){hadTable=false;closeAll()}
}).observe(document.body,{childList:true,subtree:true});
})();

(function(){
'use strict';
var threatLines={
  kikimora:[
    {text:'Потонешь, и никто не услышит!',file:'threat-kikimora-1.mp3'},
    {text:'Я уже рядом. Не оборачивайся!',file:'threat-kikimora-2.mp3'},
    {text:'Ещё удар — и топь заберёт тебя!',file:'threat-kikimora-3.mp3'},
    {text:"[whispering, ominous] Болото уже знает твоё имя. Скоро оно назовёт тебя своим.",file:'fight-threat-kikimora-1.mp3'},
    {text:"[laughing darkly] Хи-хи… твои следы ведут прямо в могилу.",file:'fight-threat-kikimora-3.mp3'},
    {text:"[menacing] Не зови на помощь. Здесь отвечаю только я.",file:'fight-threat-kikimora-4.mp3'},
    {text:"[coldly] Ещё один вздох — и тина заберёт последний.",file:'fight-threat-kikimora-5.mp3'}
  ],
  bolotnik:[
    {text:'Теперь ты знаешь вкус чёрной воды!',file:'threat-bolotnik-1.mp3'},
    {text:'Топь уже считает твои шаги!',file:'threat-bolotnik-2.mp3'},
    {text:'Скоро твоё имя исчезнет под тиной!',file:'threat-bolotnik-3.mp3'},
    {text:"[deep, threatening] Я поднимусь из этой топи и утяну тебя за собой!",file:'fight-threat-bolotnik-1.mp3'},
    {text:"[gravelly] Под каждым шагом уже хлюпает твоя могила.",file:'fight-threat-bolotnik-2.mp3'},
    {text:"[mocking] Слышишь пузыри? Это болото смеётся над тобой.",file:'fight-threat-bolotnik-3.mp3'},
    {text:"[menacing] Вода запомнит твой вкус, путник.",file:'fight-threat-bolotnik-4.mp3'}
  ],
  'baba-yaga':[
    {text:'Ещё немного — и печь будет готова!',file:'threat-baba-yaga-1.mp3'},
    {text:'Лес уже выбрал тебе могилу!',file:'threat-baba-yaga-2.mp3'},
    {text:'Я заберу твоё сердце в свою избушку!',file:'threat-baba-yaga-3.mp3'},
    {text:"[whispering] Я уже примерила к тебе крышку гроба.",file:'fight-threat-baba-yaga-3.mp3'},
    {text:"[taunting] Курьи ножки чуют: сегодня будет пир.",file:'fight-threat-baba-yaga-4.mp3'},
    {text:"[cackling] Не дёргайся! Кости сами в печь прыгнут!",file:'fight-threat-baba-yaga-5.mp3'}
  ],
  koschei:[
    {text:'Моя смерть ближе, чем твоя победа!',file:'threat-koschei-1.mp3'},
    {text:'Скоро ты ляжешь у моих ног!',file:'threat-koschei-2.mp3'},
    {text:'Тебе не пережить ещё один удар!',file:'threat-koschei-3.mp3'},
    {text:"[ominous] Ты не победишь смерть, которой я повелеваю.",file:'fight-threat-koschei-5.mp3'}
  ],
  ur:[
    {text:'Склонись перед сердцем змея!',file:'threat-ur-1.mp3'},
    {text:'Твой свет погаснет под моей чешуёй!',file:'threat-ur-2.mp3'},
    {text:'Я раздавлю последнюю искру в тебе!',file:'threat-ur-3.mp3'},
    {text:"[hissing] Чешуя моя помнит кровь тысяч богатырей.",file:'fight-threat-ur-1.mp3'},
    {text:"[menacing] В моих глазах уже гаснет твой последний рассвет.",file:'fight-threat-ur-3.mp3'},
    {text:"[deep, threatening] Земля содрогнётся, когда я сомкну кольца.",file:'fight-threat-ur-5.mp3'}
  ]
};
var levelKeys=['kikimora','bolotnik','baba-yaga','koschei','ur'];
var threatOrder={};
var threatQueue=[];
var threatTimer=0;
var activeThreatAudio=null;
var enemyTurnActive=false,enemyTurnCount=0,threatTurnCount=0,enemyTurnDelay=0;
var bubble=document.createElement('div');
bubble.id='shushmor-threat-bubble';
bubble.setAttribute('role','status');
bubble.setAttribute('aria-live','polite');
document.body.appendChild(bubble);
var battleMusic=window.__shushmorBattleMusic=new Audio();battleMusic.loop=true;battleMusic.volume=.14;var bossTracks=['battle-kikimora-rhythm1.mp3','battle-bolotnik-rhythm1.mp3','battle-baba-yaga-rhythm1.mp3','battle-koschei-rhythm1.mp3','battle-ur-rhythm1.mp3'],activeBattleTrack='',battleStarting=false;
function startBattleMusic(event){battleStarting=true;if(window.__shushmorMenuMusic)window.__shushmorMenuMusic.pause();if(window.__shushmorRouteAmbient)window.__shushmorRouteAmbient(battleMusic);var level=Number(event&&event.detail&&event.detail.level)||(window.__shushmorCampaign&&window.__shushmorCampaign.level)||1;var track=bossTracks[Math.max(1,Math.min(5,level))-1];if(activeBattleTrack!==track){activeBattleTrack=track;battleMusic.pause();battleMusic.src='./art/audio/'+track;battleMusic.load()}if(battleMusic.paused)battleMusic.play().catch(function(){})}
function stopBattleMusic(){battleMusic.pause();battleMusic.currentTime=0}
battleMusic.addEventListener('error',function(){if(activeBattleTrack==='fallback')return;activeBattleTrack='fallback';battleMusic.src='./art/audio/battle-atmosphere.mp3';if(document.querySelector('.table')&&!document.querySelector('.result')&&!document.querySelector('#shushmor-dialogue.is-open'))battleMusic.play().catch(function(){})});window.addEventListener('shushmor:battle-start',startBattleMusic);document.addEventListener('pointerdown',function(){if(document.querySelector('.table')&&!document.querySelector('.result')&&battleMusic.paused)battleMusic.play().catch(function(){})},{once:true});new MutationObserver(function(){if(document.querySelector('.result'))stopBattleMusic()}).observe(document.body,{childList:true,subtree:true});
var menuMusic=window.__shushmorMenuMusic=new Audio('./art/audio/battle-kikimora.mp3');menuMusic.loop=true;menuMusic.volume=.11;menuMusic.preload='metadata';var lastMusicScene='',menuMusicTimer=0,combatTailUntil=0;
function playMenuMusic(){if(document.hidden)return;if(window.__shushmorRouteAmbient)window.__shushmorRouteAmbient(menuMusic);var result=menuMusic.play();if(result&&result.catch)result.catch(function(){})}
/* Menu music waits for the last battle sound (voice, foley) to finish; the battle track stops at once. */
function combatTailMs(){var left=Math.max(0,combatTailUntil-performance.now());[resultVoice,activeThreatAudio].forEach(function(el){if(!el||el.paused||!isFinite(el.duration))return;var t=(el.duration-el.currentTime)*1000;if(t>left)left=t});return Math.min(12000,left)}
function queueMenuMusic(){if(menuMusicTimer){clearTimeout(menuMusicTimer);menuMusicTimer=0}var wait=combatTailMs();if(wait<120){playMenuMusic();return}menuMusicTimer=setTimeout(function(){menuMusicTimer=0;if(lastMusicScene==='menu')playMenuMusic()},wait+120)}
function syncMusicScene(){var menu=document.querySelector('.menu'),intro=document.querySelector('#shushmor-dialogue.is-open'),table=document.querySelector('.table');if(battleStarting&&!intro&&(table||menu))battleStarting=false;var scene=intro?'intro':battleStarting?'battle':menu?'menu':table?'battle':'other';if(scene==='menu'){if(!battleMusic.paused)stopBattleMusic();lastMusicScene=scene;if(menuMusic.paused&&!menuMusicTimer)queueMenuMusic();return}if(scene===lastMusicScene)return;lastMusicScene=scene;if(menuMusicTimer){clearTimeout(menuMusicTimer);menuMusicTimer=0}menuMusic.pause()}
new MutationObserver(function(records){for(var i=0;i<records.length;i++){var r=records[i];if(r.type==='attributes'){if(r.target.id==='shushmor-dialogue'){syncMusicScene();return}}else{var nodes=Array.prototype.concat.call(Array.prototype.slice.call(r.addedNodes),Array.prototype.slice.call(r.removedNodes));for(var j=0;j<nodes.length;j++){var n=nodes[j];if(n.nodeType===1&&((n.matches&&n.matches('.app,.menu,.table'))||(n.querySelector&&n.querySelector('.menu,.table')))){syncMusicScene();return}}}}}).observe(document.body,{childList:true,subtree:true,attributes:true,attributeFilter:['class']});
document.addEventListener('pointerdown',function(){if(lastMusicScene==='menu'&&!menuMusicTimer&&menuMusic.paused)playMenuMusic()},{capture:true,passive:true});
document.addEventListener('visibilitychange',function(){if(document.hidden)menuMusic.pause();else if(lastMusicScene==='menu'&&!menuMusicTimer)playMenuMusic()});syncMusicScene();
function mountMusicCredits(){var note=document.querySelector('.menu__note');if(!note||note.parentNode.querySelector('.battle-music-credits'))return;var details=document.createElement('details');details.className='battle-music-credits';details.style.cssText='font-size:10px;opacity:.8;color:#c2b697;margin-top:5px';var summary=document.createElement('summary');summary.textContent='Музыка и авторство';details.appendChild(summary);var author=document.createElement('a');author.href='https://incompetech.com/music/royalty-free/';author.target='_blank';author.rel='noopener noreferrer';author.textContent='Kevin MacLeod (incompetech.com)';details.appendChild(author);var text=document.createElement('span');text.textContent=': Night of Chaos (меню), Shamanistic, The Escalation, Witch Hunt, Rising Game, Stoneworld Battle — обработаны по громкости, добавлены плавные переходы — ';details.appendChild(text);var license=document.createElement('a');license.href='https://creativecommons.org/licenses/by/4.0/';license.target='_blank';license.rel='noopener noreferrer';license.textContent='CC BY 4.0';details.appendChild(license);var fallback=document.createElement('span');fallback.textContent='; Iwan Gabovitch: Dark Ambience Loop — CC BY 3.0.';details.appendChild(fallback);note.insertAdjacentElement('afterend',details)}
new MutationObserver(mountMusicCredits).observe(document.body,{childList:true,subtree:true});mountMusicCredits();
/* CC0 field recordings, decoded once and routed through one shared mixer. */
var foleyNames=['attack','card','card-hit','hit','damage','draw','spell','freeze','buff','heal','death'];
var foleyBuffers=Object.create(null),foleyLoading=Object.create(null),foleyLast=Object.create(null),foleyActive=0,foleyEcho=null;
function loadFoley(name){
  if(foleyBuffers[name])return Promise.resolve(foleyBuffers[name]);
  if(foleyLoading[name])return foleyLoading[name];
  var mix=window.__shushmorGetCombatMix&&window.__shushmorGetCombatMix();if(!mix)return Promise.resolve(null);
  foleyLoading[name]=fetch('./art/audio/foley-v1/'+name+'.mp3',{cache:'force-cache'}).then(function(r){if(!r.ok)throw Error('audio');return r.arrayBuffer()}).then(function(data){return mix.context.decodeAudioData(data)}).then(function(buffer){foleyBuffers[name]=buffer;return buffer}).catch(function(){return null}).finally(function(){delete foleyLoading[name]});return foleyLoading[name];
}
function prepareFoley(){var mix=window.__shushmorGetCombatMix&&window.__shushmorGetCombatMix();if(!mix)return;if(mix.context.state==='suspended')mix.context.resume().catch(function(){});foleyNames.forEach(loadFoley)}
document.addEventListener('pointerdown',prepareFoley,{capture:true,once:true,passive:true});document.addEventListener('keydown',prepareFoley,{capture:true,once:true});
function playSfx(name){
  /* No combat sound starts on the menu screen; only the tail of a running sound is heard. */
  if(document.hidden||foleyActive>=6||document.querySelector('.menu')||!document.querySelector('.table'))return;
  var now=performance.now();if(now-(foleyLast[name]||0)<90)return;foleyLast[name]=now;
  var mix=window.__shushmorGetCombatMix&&window.__shushmorGetCombatMix();if(!mix)return;
  if(mix.context.state==='suspended')mix.context.resume().catch(function(){});
  loadFoley(name).then(function(buffer){
    if(!buffer||performance.now()-now>500||document.hidden||foleyActive>=6)return;
    var ctx=mix.context,source=ctx.createBufferSource(),gain=ctx.createGain();source.buffer=buffer;source.playbackRate.value=.97+Math.random()*.06;gain.gain.value=name==='card-hit'?.50:name==='damage'?.42:.43;source.connect(gain);gain.connect(mix.fx);
    if(!foleyEcho){var delay=ctx.createDelay(.4),wet=ctx.createGain();delay.delayTime.value=.15;wet.gain.value=.11;delay.connect(wet);wet.connect(mix.fx);foleyEcho=delay}
    gain.connect(foleyEcho);foleyActive++;source.onended=function(){foleyActive=Math.max(0,foleyActive-1);source.disconnect();gain.disconnect()};source.start();if(isFinite(buffer.duration))combatTailUntil=Math.max(combatTailUntil,performance.now()+buffer.duration*1000);
  });
}
window.addEventListener('shushmor:combat',function(event){var e=event.detail||{};if(e.type==='buff')playSfx('buff');else if(e.type==='heal')playSfx('heal');else if(e.type==='death')playSfx('death');else if(e.type==='draw'&&e.side==='player')playSfx('draw');else if(e.type==='attack'&&e.target&&e.target.uid!=null)setTimeout(function(){playSfx('card-hit')},140)});
var frozenSeen=new WeakMap();
window.addEventListener('shushmor:card-play',function(e){var card=window.__shushmorCards&&window.__shushmorCards[e.detail&&e.detail.cardId];playSfx('card');if(card&&card.kind==='spell')playSfx('spell')});
function scanFrozen(){document.querySelectorAll('.minion').forEach(function(el){var frozen=el.classList.contains('is-frozen'),was=frozenSeen.get(el)||false;if(frozen&&!was)playSfx('freeze');frozenSeen.set(el,frozen)})}
function currentBossKey(){
  var api=window.__shushmorCampaign;
  var level=api&&api.level||Number(sessionStorage.getItem('shushmor-level')||1);
  return levelKeys[Math.max(1,Math.min(5,level))-1];
}
function nextThreat(key){
  var lines=threatLines[key];if(!lines||!lines.length)return null;
  var state=threatOrder[key];
  if(!state){state={start:Math.floor(Math.random()*lines.length),count:0};threatOrder[key]=state}
  var index=(state.start+state.count++)%lines.length;
  return {key:key,text:lines[index].text,file:lines[index].file};
}
function enemyPortrait(){
  return document.querySelector('.hero--enemy .hero__portrait')||document.querySelector('.hero--enemy .hero__orb');
}
function placeBubble(){
  var avatar=enemyPortrait();if(!avatar)return;
  var r=avatar.getBoundingClientRect(),width=bubble.getBoundingClientRect().width||230;
  var left=r.right+10, isLeft=false;
  if(left+width>innerWidth-10){left=r.left-width-10;isLeft=true}
  left=Math.max(8,Math.min(innerWidth-width-8,left));
  var top=Math.max(10,Math.min(innerHeight-90,r.top+r.height/2-34));
  bubble.style.left=left+'px';bubble.style.top=top+'px';
  bubble.classList.toggle('is-left',isLeft);
}
function cleanThreatLine(text){return String(text||'').replace(/\[[^\]]*\]/g,'').replace(/\s+/g,' ').trim()}
function speakFallback(line){
  line=cleanThreatLine(line);
  if(!('speechSynthesis'in window)||!window.SpeechSynthesisUtterance)return;
  try{
    window.speechSynthesis.cancel();
    var u=new SpeechSynthesisUtterance(line);u.lang='ru-RU';u.rate=.88;u.pitch=.82;
    var voices=window.speechSynthesis.getVoices();
    var ru=voices.find(function(v){return /^ru([-_]|$)/i.test(v.lang)});
    if(ru)u.voice=ru;window.speechSynthesis.speak(u);
  }catch(e){}
}
function playThreatAudio(item){
  if(activeThreatAudio){activeThreatAudio.pause();activeThreatAudio=null}
  var a=new Audio('./art/audio/'+item.file);a.volume=.82;a.preload='auto';activeThreatAudio=a;
  var fallback=false;
  function fall(){if(fallback)return;fallback=true;speakFallback(item.text)}
  a.addEventListener('error',fall,{once:true});
  a.addEventListener('loadedmetadata',function(){
    if(activeThreatAudio!==a)return;
    var ms=Math.max(3000,Math.min(12000,(a.duration||3)*1000+400));
    if(threatTimer){clearTimeout(threatTimer);threatTimer=setTimeout(showNextThreat,ms)}
  });
  var p=window.__shushmorPlayVoice?window.__shushmorPlayVoice(a,true):a.play();if(p&&p.catch)p.catch(fall);
}
function showNextThreat(){
  threatTimer=0;
  bubble.classList.remove('is-visible');
  if(!threatQueue.length)return;
  var item=threatQueue.shift();
  bubble.textContent=cleanThreatLine(item.text);placeBubble();bubble.classList.add('is-visible');
  playThreatAudio(item);
  threatTimer=setTimeout(showNextThreat,3000);
}
function threaten(){
  var item=nextThreat(currentBossKey());if(!item)return;
  threatTurnCount++;threatQueue.push(item);if(!threatTimer)showNextThreat();
}
function resetThreats(){
  threatQueue.length=0;enemyTurnActive=false;enemyTurnCount=0;threatTurnCount=0;threatOrder={};
  if(enemyTurnDelay){clearTimeout(enemyTurnDelay);enemyTurnDelay=0}
  if(threatTimer){clearTimeout(threatTimer);threatTimer=0}
  if(bubble.classList.contains('is-visible'))bubble.classList.remove('is-visible');
  if(activeThreatAudio){activeThreatAudio.pause();activeThreatAudio=null}
  if('speechSynthesis'in window)window.speechSynthesis.cancel();
}
window.addEventListener('shushmor:battle-start',function(){resetThreats();healthValues=new WeakMap();scanHealth()});
window.addEventListener('resize',function(){if(bubble.classList.contains('is-visible'))placeBubble()},{passive:true});
var healthValues=new WeakMap(),attackStates=new WeakMap();
function flashHit(el){
  var target=el.closest('.hero')?(el.closest('.hero').querySelector('.hero__orb')):el.closest('.minion');
  if(!target)return;
  target.classList.remove('is-hit');void target.offsetWidth;target.classList.add('is-hit');
  setTimeout(function(){target.classList.remove('is-hit')},460);
}
function scanHealth(){
  document.querySelectorAll('.hero__hp,.minion__hp').forEach(function(el){
    var n=parseInt(el.textContent,10);if(!Number.isFinite(n))return;
    var previous=healthValues.get(el);
    if(previous!==undefined&&n<previous){
      var delta=previous-n,hero=el.closest('.hero'),player=!!(hero&&hero.classList.contains('hero--player'));
      playSfx('hit');if(player)playSfx('damage');flashHit(el);
    }
    healthValues.set(el,n);
  });
}
function scanAttacks(){
  document.querySelectorAll('.minion,.hero__orb').forEach(function(el){
    var active=el.classList.contains('is-attacking')||el.classList.contains('is-casting');
    var was=attackStates.get(el)||false;
    if(active&&!was)playSfx('attack');
    attackStates.set(el,active);
  });
}
function scanEnemyTurn(){
  var button=document.querySelector('.end-turn');
  var enemyNow=!!(button&&button.disabled&&!document.querySelector('.result')&&document.querySelector('.hero--enemy'));
  if(!enemyNow){
    if(enemyTurnActive){enemyTurnActive=false;if(enemyTurnDelay){clearTimeout(enemyTurnDelay);enemyTurnDelay=0}}
    return;
  }
  if(enemyTurnActive)return;
  enemyTurnActive=true;enemyTurnCount++;
  var due=enemyTurnCount%2===0;
  if(!due)return;
  enemyTurnDelay=setTimeout(function(){enemyTurnDelay=0;if(enemyTurnActive&&!document.querySelector('.result'))threaten()},80+Math.random()*220);
}
var resultVoice=null,resultVoicePlayed=false;
window.addEventListener('shushmor:battle-start',function(){resultVoicePlayed=false;if(resultVoice){resultVoice.pause();resultVoice=null}});
function playBossOutcome(kind){
  if(resultVoicePlayed)return;
  resultVoicePlayed=true;
  var key=currentBossKey(),n=1+Math.floor(Math.random()*2);
  var primary='./art/audio/boss-'+key+'-'+kind+'-'+n+'.mp3';
  var fallback=kind==='defeat'?'./art/audio/'+key+'-defeat.mp3':'./art/audio/'+key+'-intro.mp3';
  resultVoice=new Audio(primary);resultVoice.volume=.92;
  resultVoice.addEventListener('error',function(){if(!resultVoice)return;resultVoice=new Audio(fallback);resultVoice.volume=.92;var fp=window.__shushmorPlayVoice?window.__shushmorPlayVoice(resultVoice,true):resultVoice.play();if(fp&&fp.catch)fp.catch(function(){})},{once:true});
  var p=window.__shushmorPlayVoice?window.__shushmorPlayVoice(resultVoice,true):resultVoice.play();if(p&&p.catch)p.catch(function(){});
}
function scanBossResult(){
  var result=document.querySelector('.result');if(!result)return;
  playBossOutcome(result.classList.contains('result--enemy')?'victory':'defeat');
}
window.addEventListener('shushmor:combat',function(event){
  var detail=event&&event.detail||event||{},state=window.__shushmorGame&&window.__shushmorGame.getState&&window.__shushmorGame.getState();
  if(detail.type==='rewardAvailable'&&state&&state.winner==='player')playBossOutcome('defeat');
});
var observer=new MutationObserver(function(){
  if(document.querySelector('.result')){resetThreats();scanBossResult()}
  scanHealth();scanAttacks();scanEnemyTurn();scanFrozen();
});
observer.observe(document.body,{subtree:true,childList:true,characterData:true,attributes:true,attributeFilter:['class','disabled']});
scanHealth();scanAttacks();scanEnemyTurn();
})();
