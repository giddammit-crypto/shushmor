(function(){
  'use strict';
  if(window.__shushmorCombatArtFx)return;
  window.__shushmorCombatArtFx=true;
  var reduced=window.matchMedia&&window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var base='./art/ui/combat-fx/',urls={swords:base+'survivor-swords.webp',arcane:base+'spell-arcane.webp',frost:base+'spell-frost.webp',life:base+'spell-life.webp'};
  var icons={},layer=null,swordsActive=new Map(),projectiles=0;
  Object.keys(urls).forEach(function(key){var img=new Image();img.decoding='async';img.src=urls[key];icons[key]=img});
  function root(){if(!layer||!layer.isConnected){layer=document.createElement('div');layer.className='combat-art-layer';layer.setAttribute('aria-hidden','true');document.body.appendChild(layer)}return layer}
  function visibleOr(node,fallback){if(node){var r=node.getBoundingClientRect();if(r.width&&r.height)return node}return fallback||null}
  function targetNode(target){
    if(!target||!target.side)return null;
    var side=target.side==='player'?'player':'enemy';
    if(target.area==='hand')return visibleOr(document.querySelector(side==='player'?'.hand':'.foe-hand'),document.querySelector('.hero--'+side+' .hero__orb'));
    if(target.area==='deck')return visibleOr(document.querySelector('.side--'+side+' .deck'),document.querySelector('.hero--'+side+' .hero__orb'));
    if(target.area==='board')return document.querySelector('.board--'+side);
    if(target.uid!=null){var board=document.querySelector('.board--'+side);if(!board)return null;return Array.prototype.find.call(board.querySelectorAll('.minion[data-uid]'),function(node){return node.getAttribute('data-uid')===String(target.uid)})||null}
    return document.querySelector('.hero--'+side+' .hero__orb');
  }
  function center(node){if(!node)return null;var r=node.getBoundingClientRect();return r.width&&r.height?{x:r.left+r.width/2,y:r.top+r.height/2,w:r.width,h:r.height}:null}
  function sourceNode(e){
    if(e.side==='player'){var hand=document.querySelectorAll('.hand .card');return visibleOr(hand[e.cardIndex],document.querySelector('.hero--player .hero__orb'))}
    return visibleOr(document.querySelector('.foe-hand__card'),document.querySelector('.hero--enemy .hero__orb'));
  }
  function spellStyle(effect){if(/freeze/i.test(effect))return 'frost';if(/heal|buff|shield|draw|random/i.test(effect))return 'life';return 'arcane'}
  function launchSpell(e){
    if(document.hidden)return;
    var origin=e.effect==='draw'?targetNode({side:e.side,area:'deck'}):sourceNode(e);var start=center(origin),targets=(e.targets||[]).map(targetNode).map(center).filter(Boolean).slice(0,7);if(!start||!targets.length)return;
    var style=spellStyle(e.effect||'');
    targets.forEach(function(end,i){
      if(projectiles>=12)return;
      var dx=end.x-start.x,dy=end.y-start.y,distance=Math.sqrt(dx*dx+dy*dy),angle=Math.atan2(dy,dx)*180/Math.PI;
      var bolt=document.createElement('img');bolt.className='combat-art-spell combat-art-spell--'+style;bolt.alt='';bolt.src=urls[style];bolt.draggable=false;
      var width=Math.max(100,Math.min(220,distance*.50));bolt.style.width=width+'px';bolt.style.left=start.x+'px';bolt.style.top=start.y+'px';bolt.style.transform='translate(-50%, -50%) rotate('+angle+'deg)';root().appendChild(bolt);projectiles++;
      var delay=reduced?0:Math.min(i*35,180),duration=reduced?260:Math.max(300,Math.min(620,300+distance*.4));
      if(bolt.animate){function transformAt(t){return 'translate3d(-50%,-50%,0) translate3d('+(dx*t)+'px,'+(dy*t)+'px,0) rotate('+angle+'deg)'}var anim=bolt.animate(reduced?[{transform:transformAt(1),opacity:0},{transform:transformAt(1),opacity:.8,offset:.35},{transform:transformAt(1),opacity:0}]:[{transform:transformAt(0),opacity:0},{transform:transformAt(.16),opacity:.9,offset:.18},{transform:transformAt(.85),opacity:.9,offset:.8},{transform:transformAt(1),opacity:0}],{duration:duration,delay:delay,easing:'ease-out',fill:'both'});var ended=false;function finish(){if(ended)return;ended=true;bolt.remove();projectiles=Math.max(0,projectiles-1)}anim.onfinish=finish;anim.oncancel=finish;setTimeout(finish,duration+delay+500)}else setTimeout(function(){bolt.remove();projectiles=Math.max(0,projectiles-1)},duration+delay);
    });
  }
  function samplePixels(img){
    try{var c=document.createElement('canvas');c.width=30;c.height=20;var ctx=c.getContext('2d',{willReadFrequently:true});ctx.drawImage(img,0,0,30,20);var data=ctx.getImageData(0,0,30,20).data,all=[];for(var y=0;y<20;y++)for(var x=0;x<30;x++){var i=(y*30+x)*4;if(data[i+3]>125&&((x+y*3)%4===0))all.push({x:x/30,y:y/20,color:'rgb('+data[i]+','+data[i+1]+','+data[i+2]+')'})}return all.slice(0,100)}catch(_){return []}
  }
  var swordPixels=null;
  function showSwords(target){
    if(document.hidden)return;
    var node=targetNode(target),image=icons.swords;if(!node)return;
    var key=target.side+':'+target.uid,old=swordsActive.get(key);if(old)old.remove();if(swordsActive.size>=4)return;
    function begin(){
      if(!node.isConnected||document.hidden)return;
      if(!swordPixels)swordPixels=samplePixels(image);
      var rect=node.getBoundingClientRect(),width=Math.max(42,Math.min(82,rect.width*1.1)),height=width*2/3;
      var holder=document.createElement('div');holder.className='combat-art-swords';holder.style.width=width+'px';holder.style.height=height+'px';
      var img=document.createElement('img');img.src=urls.swords;img.alt='';img.draggable=false;holder.appendChild(img);root().appendChild(holder);
      var timer=0,raf=0,follow=0,done=false;
      function cleanup(){if(done)return;done=true;clearTimeout(timer);clearInterval(follow);cancelAnimationFrame(raf);window.removeEventListener('resize',place);window.removeEventListener('scroll',place,true);holder.remove();if(swordsActive.get(key)===entry)swordsActive.delete(key)}
      var entry={remove:cleanup};swordsActive.set(key,entry);
      function place(){if(!node.isConnected||document.hidden){cleanup();return}var r=node.getBoundingClientRect(),left=Math.max(2,Math.min(innerWidth-width-2,r.left+r.width/2-width/2));holder.style.left=left+'px';var shield=node.querySelector('.minion__shield'),shieldRect=shield&&shield.getBoundingClientRect(),top=shieldRect&&shieldRect.height?Math.min(r.top,shieldRect.top):r.top;holder.style.top=Math.max(2,top-height*.8)+'px'}
      window.addEventListener('resize',place,{passive:true});window.addEventListener('scroll',place,true);place();follow=setInterval(place,160);
      timer=setTimeout(function(){
        if(done)return;place();img.classList.add('is-dissolving');
        if(reduced||!swordPixels.length){timer=setTimeout(cleanup,350);return}
        var c=document.createElement('canvas'),scale=Math.min(devicePixelRatio||1,2);c.width=Math.round(width*1.6*scale);c.height=Math.round(height*1.6*scale);c.style.width='160%';c.style.height='160%';c.style.left='-30%';c.style.top='-30%';holder.appendChild(c);var ctx=c.getContext('2d');ctx.scale(scale,scale);
        var dots=swordPixels.map(function(pt){return{x:(pt.x+.3)*width,y:(pt.y+.3)*height,vx:(pt.x-.5)*width*(.32+Math.random()*.55)+(Math.random()-.5)*10,vy:(pt.y-.5)*height*.5-6-Math.random()*12,color:pt.color,size:1+Math.random()*1.7}}),started=performance.now();
        function render(now){if(done)return;place();var t=Math.min(1,(now-started)/760);ctx.clearRect(0,0,width*1.6,height*1.6);ctx.globalAlpha=(1-t)*Math.min(1,t*5);dots.forEach(function(d){ctx.fillStyle=d.color;ctx.fillRect(d.x+d.vx*t,d.y+d.vy*t,d.size*(1-t*.5),d.size*(1-t*.5))});if(t<1)raf=requestAnimationFrame(render);else cleanup()}
        raf=requestAnimationFrame(render);
      },2000);
    }
    if(image.complete&&image.naturalWidth)begin();else image.addEventListener('load',begin,{once:true});
  }
  window.addEventListener('shushmor:combat',function(event){var e=event.detail||{};if(e.type==='spellVisual')launchSpell(e);else if(e.type==='survivedAttack'&&e.target)requestAnimationFrame(function(){requestAnimationFrame(function(){showSwords(e.target)})})});
})();
