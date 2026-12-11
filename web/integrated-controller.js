(function(){'use strict';if(window.__shushmorIntegratedController)return;window.__shushmorIntegratedController=true;
window.__SHUSHMOR_TEST__=location.hostname==='127.0.0.1'||location.hostname==='localhost';
window.__SHUSHMOR_PREVIEW__=window.__SHUSHMOR_TEST__;
function resolve(ref){if(!ref)return null;if(ref.nodeType)return ref;if(typeof ref==='string'){try{return document.querySelector(ref)||document.getElementById(ref)}catch(e){return null}}if(ref.side&&ref.uid!=null){var side=ref.side==='player'?'player':'enemy',root=document.querySelector('.hero--'+side);if(!root)return null;return root.querySelector('[data-uid="'+CSS.escape(String(ref.uid))+'"]')||root.querySelector('[data-minion-uid="'+CSS.escape(String(ref.uid))+'"]')||Array.from(root.querySelectorAll('.minion')).find(function(n){return n.getAttribute('data-uid')===String(ref.uid)||n.getAttribute('aria-label')&&n.getAttribute('aria-label').indexOf(String(ref.uid))>=0})||root.querySelector('.hero__orb')}}
window.__shushmorResolveTarget=resolve;
if(window.__SHUSHMOR_PREVIEW__)window.__shushmorPreview={advance:function(){var b=document.querySelector('.sd-btn--primary');if(b)b.click()},victory:function(){return window.__shushmorGame&&window.__shushmorGame.resolveVictoryForTest&&window.__shushmorGame.resolveVictoryForTest()},loss:function(){return window.__shushmorGame&&window.__shushmorGame.resolveLossForTest&&window.__shushmorGame.resolveLossForTest()},state:function(){return window.__shushmorGame&&window.__shushmorGame.getState&&window.__shushmorGame.getState()}};
var ev=window.__shushmorEvents;if(ev&&typeof ev.emit==='function'){var emit=ev.emit;ev.emit=function(e){if(e&&e.type==='heroPower')e.type='hero-power';if(e&&e.type==='bossPhase')e.type='boss-phase';return emit.call(this,e)}}
var PENDING_KEY='shushmor-pending-rewards';
function queueRewardSave(payload){
  try{var list=JSON.parse(localStorage.getItem(PENDING_KEY)||'[]');list.push(payload);localStorage.setItem(PENDING_KEY,JSON.stringify(list.slice(-20)))}catch(_){}
}
async function saveReward(payload,requeue){
  try{
    var headers={'Content-Type':'application/json'};
    var saved=await fetch('/api/economy/boss-reward',{method:'POST',credentials:'same-origin',headers:headers,body:JSON.stringify(payload)});
    if(!saved.ok)throw Error('reward');
    return true;
  }catch(err){if(requeue!==false)queueRewardSave(payload);return false}
}
async function flushRewardSaves(){
  var list=[];try{list=JSON.parse(localStorage.getItem(PENDING_KEY)||'[]')}catch(_){return}
  if(!list.length)return;
  var keep=[];
  for(var i=0;i<list.length;i++){if(!(await saveReward(list[i],false)))keep.push(list[i])}
  try{localStorage.setItem(PENDING_KEY,JSON.stringify(keep))}catch(_){}
}
function showGameToast(text){
  var el=document.getElementById('boss-rule-toast');
  if(!el){el=document.createElement('div');el.id='boss-rule-toast';el.setAttribute('role','status');document.body.appendChild(el)}
  el.textContent=text;
  el.classList.add('is-visible');
  clearTimeout(el._t);
  el._t=setTimeout(function(){el.classList.remove('is-visible')},7000);
}
function currentDifficulty(){
  if(window.__shushmorDifficulty==='chthon')return 'chthon';
  try{return localStorage.getItem('shushmor-difficulty')==='chthon'?'chthon':'normal'}catch(_){return 'normal'}
}
function activateChthon(){
  try{
    if(typeof window.__shushmorSetDifficulty==='function')window.__shushmorSetDifficulty('chthon');
    else if(typeof window.__setShushmorDifficulty==='function')window.__setShushmorDifficulty('chthon');
    else{window.__shushmorDifficulty='chthon';try{localStorage.setItem('shushmor-difficulty','chthon')}catch(_){}}
  }catch(_){}
  try{window.dispatchEvent(new CustomEvent('shushmor:difficulty',{detail:{difficulty:'chthon'}}))}catch(_){}
}

function helpModal(){
  var old=document.getElementById('shushmor-help');
  if(old){old.hidden=false;old.style.display='flex';var ob=old.querySelector('.sheet__close');if(ob)ob.focus();return}
  var ov=document.createElement('div');
  ov.id='shushmor-help';
  ov.className='overlay shushmor-help';
  ov.setAttribute('role','dialog');
  ov.setAttribute('aria-modal','true');
  ov.setAttribute('aria-label','Справка');
  ov.innerHTML='<div class="sheet shushmor-help__sheet"><header class="sheet__head"><h2 class="sheet__title">Справка</h2><button type="button" class="sheet__close" aria-label="Закрыть справку">✕</button></header><div class="sheet__body shushmor-help__body"><iframe class="shushmor-help__frame" src="./help.html?embed=1&v=20261211-h2" title="Справка по игре"></iframe></div></div>';
  document.body.appendChild(ov);
  var frame=ov.querySelector('.shushmor-help__frame');
  if(frame)frame.addEventListener('load',function(){
    try{
      var doc=frame.contentDocument;
      if(!doc||doc.getElementById('shushmor-help-embed'))return;
      var st=doc.createElement('style');
      st.id='shushmor-help-embed';
      st.textContent='.back-link,.help-sub,.help-title{display:none!important}html,body{background:transparent!important}.help-wrap{padding-top:0!important}.help-section:first-of-type{margin-top:0!important}';
      doc.head.appendChild(st);
    }catch(_){}
  });
  function close(){ov.hidden=true;ov.style.display='none';document.removeEventListener('keydown',onKey)}
  function onKey(e){if(e.key==='Escape')close()}
  ov.addEventListener('click',function(e){if(e.target===ov||e.target.closest('.sheet__close'))close()});
  document.addEventListener('keydown',onKey);
  var closeBtn=ov.querySelector('.sheet__close');
  if(closeBtn)closeBtn.focus();
}
window.__shushmorOpenHelp=helpModal;
window.addEventListener('online',flushRewardSaves);
setTimeout(flushRewardSaves,2500);

var rewardCardRoots=[];
function rewards(e){
  var d=e&&e.detail||e||{};
  var offers=d.offers||(window.__shushmorGame&&window.__shushmorGame.rewardOffers&&window.__shushmorGame.rewardOffers())||[];
  var relics=d.relics||(window.__shushmorGameState&&window.__shushmorGameState.relicOffers)||[];
  if(!offers.length)return;
  var o=document.getElementById('shushmor-rewards');
  if(!o){o=document.createElement('div');o.id='shushmor-rewards';o.hidden=true;o.innerHTML='<section class="sr-panel"><h2>Награда</h2><p class="sr-lead">Выберите дар болота и реликвию похода</p><div class="sr-block"><h3 class="sr-block__title">Дар болота</h3><div class="sr-options sr-options--cards"></div></div><div class="sr-block sr-block--relics"><h3 class="sr-block__title">Реликвия</h3><p class="sr-block__hint">Реликвия остаётся до конца похода.</p><div class="sr-options sr-options--relics"></div></div><p class="sr-save-status" role="status"></p><button class="btn btn--primary sr-next" type="button" disabled>Следующий круг</button></section>';document.body.appendChild(o)}
  rewardCardRoots.forEach(function(root){root.unmount()});rewardCardRoots=[];
  var cardBox=o.querySelector('.sr-options--cards'), relicBox=o.querySelector('.sr-options--relics'), relicBlock=o.querySelector('.sr-block--relics');
  cardBox.textContent='';relicBox.textContent='';
  var chosen={card:false,relic:!relics.length};
  var nextBtn=o.querySelector('.sr-next');
  function refreshNext(){nextBtn.disabled=!(chosen.card&&chosen.relic)}
  function lock(box,item){Array.prototype.forEach.call(box.querySelectorAll('.sr-option'),function(y){y.setAttribute('aria-disabled','true');y.tabIndex=-1});item.classList.add('is-chosen')}
  offers.forEach(function(offer){
    var item=document.createElement('div');item.className='sr-option';item.setAttribute('role','button');item.tabIndex=0;
    var label=document.createElement('span');label.className='sr-kind';label.textContent=offer.kind==='newCard'?'Новая карта':'Разовый дар';item.appendChild(label);
    if(offer.kind==='newCard'){
      var slot=document.createElement('div');slot.className='sr-card';item.appendChild(slot);
      var root=window.__shushmorRenderRewardCard&&window.__shushmorRenderRewardCard(slot,offer.id);if(root)rewardCardRoots.push(root);
    }else{
      var art=document.createElement('img');art.className='sr-art';art.src='./art/cards/'+encodeURIComponent(offer.id)+'.webp';art.alt='';item.appendChild(art);
      var title=document.createElement('strong');title.textContent=offer.id==='zhivaya'?'Живая вода':offer.id==='sanctuary'?'Святилище':offer.id;item.appendChild(title);
      var text=document.createElement('span');text.className='sr-description';text.textContent=offer.kind==='heal'?'Восстановить '+offer.value+' здоровья герою':'Увеличить ману на '+offer.value;item.appendChild(text);
    }
    async function choose(){var api=window.__shushmorGame;if(!api||!api.claimReward||item.getAttribute('aria-disabled')==='true'||cardBox.dataset.busy==='1')return;cardBox.dataset.busy='1';var note=o.querySelector('.sr-save-status');note.textContent='';var payload=null;if(offer.kind==='newCard'){var player=window.__shushmorCampPlayerId&&window.__shushmorCampPlayerId();var level=window.__shushmorCampaign&&window.__shushmorCampaign.level;if(player&&level)payload={playerId:player,level:level,cardId:offer.id,difficulty:window.__shushmorDifficulty==='chthon'?'chthon':'normal'}}try{api.claimReward(offer.id)}catch(_){}
  var st0=window.__shushmorGameState;
  if(st0&&st0.rewardOffers&&st0.rewardOffers.some(function(x){return x.id===offer.id})){cardBox.dataset.busy='0';note.textContent='Карта не применилась. Выберите другую.';item.removeAttribute('aria-disabled');item.tabIndex=0;return}
  lock(cardBox,item);chosen.card=true;refreshNext();cardBox.dataset.busy='0';if(payload){note.textContent='Сохраняем карту в рюкзаке…';var ok=await saveReward(payload);note.textContent=ok?'Карта сохранена в рюкзаке.':'Награда получена. Сервер сохранит её позже.'}}
    item.addEventListener('click',choose);item.addEventListener('keydown',function(ev){if(ev.target!==item)return;if(ev.key==='Enter'||ev.key===' '){ev.preventDefault();choose()}});cardBox.appendChild(item);
  });
  relicBlock.hidden=!relics.length;
  relics.forEach(function(relic){
    var item=document.createElement('div');item.className='sr-option sr-option--relic';item.setAttribute('role','button');item.tabIndex=0;
    var img=document.createElement('img');img.className='sr-relic-art';img.src='./art/relics/'+encodeURIComponent(relic.id)+'.webp';img.alt='';item.appendChild(img);
    var name=document.createElement('strong');name.textContent=relic.name;item.appendChild(name);
    var text=document.createElement('span');text.className='sr-description';text.textContent=relic.text;item.appendChild(text);
    function chooseRelic(){var api=window.__shushmorGame;if(!api||!api.claimReward||item.getAttribute('aria-disabled')==='true')return;try{api.claimReward(relic.id)}catch(_){}
  var st=window.__shushmorGameState;
  if(st&&st.relicOffers&&st.relicOffers.length){
    st.relicOffers=st.relicOffers.filter(function(x){return x.id!==relic.id});
    if(st.relicOffers.length){item.remove();return}
    relicBlock.hidden=true;
  }
  lock(relicBox,item);chosen.relic=true;refreshNext()}
    item.addEventListener('click',chooseRelic);item.addEventListener('keydown',function(ev){if(ev.target!==item)return;if(ev.key==='Enter'||ev.key===' '){ev.preventDefault();chooseRelic()}});relicBox.appendChild(item);
  });
  var camp=window.__shushmorCampaign;
  var isFinal=!!(camp&&Number(camp.level)>=5);
  nextBtn.textContent=isFinal?'В меню':'Следующий круг';
  nextBtn.disabled=true;
  refreshNext();
  nextBtn.onclick=function(){
    var api=window.__shushmorGame;
    if(isFinal){
      var wasChthon=currentDifficulty()==='chthon';
      if(api&&api.resetRun)api.resetRun();
      if(camp&&typeof camp.setLevel==='function')camp.setLevel(1);
      if(!wasChthon)activateChthon();
      if(typeof window.__shushmorGoMenu==='function'){
        o.hidden=true;
        window.__shushmorGoMenu();
        showGameToast(wasChthon?'Круг Ур! пройден. Поход завершён.':'Победа над Ур! Открыт режим «Хтонь».');
        return;
      }
      var back=Array.prototype.find.call(document.querySelectorAll('.result button'),function(b){return b.textContent.trim()==='В меню'});
      if(back){o.hidden=true;back.click();return}
      return;
    }
    var note=o.querySelector('.sr-save-status');
    if(nextBtn.disabled)return;
    function startOnce(){try{return !!(api&&api.startNext&&api.startNext())}catch(_){return false}}
    /* Advance the circle ourselves: the game skips its own advance when a match is already marked as won. */
    function startNextCircle(){
      var st=window.__shushmorGameState,camp=window.__shushmorCampaign;
      if(!camp||typeof camp.startBattle!=='function'||typeof camp.setLevel!=='function')return false;
      var lvl=Number(camp.level)||1,next=Math.min(5,lvl+1);
      if(st)st.winner='enemy';
      try{camp.setLevel(next)}catch(_){return false}
      try{sessionStorage.setItem('shushmor-level',String(next))}catch(_){}
      try{window.dispatchEvent(new CustomEvent('shushmor:advance',{detail:{level:next,boss:camp.boss}}))}catch(_){}
      try{return !!camp.startBattle()}catch(_){return false}
    }
    nextBtn.disabled=true;
    var started=startNextCircle();
    if(!started)started=startOnce();
    if(!started){
      var st=window.__shushmorGameState;
      if(st&&st.winner==='player'){st.rewardOffers=[];st.relicOffers=[];st.nextStarted=false;started=startOnce()}
    }
    if(!started){
      var retry=Array.prototype.find.call(document.querySelectorAll('.result button'),function(b){return b.textContent.trim()==='Новый бой'});
      if(retry){retry.click();started=true}
    }
    if(started){o.hidden=true;return}
    nextBtn.disabled=false;
    if(note)note.textContent='Не удалось начать следующий круг. Нажмите ещё раз.';
  };
  o.hidden=false;
}
window.addEventListener('shushmor:combat',function(e){var d=e.detail||e;if(d.type==='rewardAvailable')rewards(d)});var resultSeen=false;new MutationObserver(function(){var r=document.querySelector('.result');if(r&&!resultSeen){resultSeen=true;var retry=[].find.call(r.querySelectorAll('button'),function(x){return x.textContent.trim()==='Новый бой'});if(retry)retry.addEventListener('click',function(){resultSeen=false})}if(!r)resultSeen=false}).observe(document.body,{childList:true,subtree:true});var last='';new MutationObserver(function(){var s=window.__shushmorGame&&window.__shushmorGame.getState&&window.__shushmorGame.getState();var panel=document.getElementById('shushmor-rewards');if(panel&&!panel.hidden)return;if(s&&s.rewardOffers&&JSON.stringify([s.rewardOffers,s.relicOffers])!==last){last=JSON.stringify([s.rewardOffers,s.relicOffers]);rewards({offers:s.rewardOffers,relics:s.relicOffers})}}).observe(document.body,{childList:true,subtree:true});

window.addEventListener('shushmor:battle-start',function(){
  setTimeout(function(){
    var rules=window.__shushmorBossRules;var camp=window.__shushmorCampaign;
    var lvl=camp&&Number(camp.level);if(!rules||!lvl||!rules[lvl])return;
    var el=document.getElementById('boss-rule-toast');
    if(!el){el=document.createElement('div');el.id='boss-rule-toast';el.setAttribute('role','status');document.body.appendChild(el)}
    el.innerHTML='<b>'+rules[lvl].name+'</b><span>'+rules[lvl].text+'</span>';
    el.classList.add('is-visible');
    clearTimeout(el._t);el._t=setTimeout(function(){el.classList.remove('is-visible')},7000);
  },500);
});

})();
