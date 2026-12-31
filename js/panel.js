/* Settings panel behaviour: collapsible sections (one open at a time, remembered),
   "Reset section" buttons, and the Streamer.bot connection dot on the Chat redeems heading.
   Part of the cucumber avatar. Plain scripts share one global scope,
   so the load order in index.html matters. */

(function(){
 var pn=document.getElementById('panel');
 var secs=[].slice.call(pn.querySelectorAll('details.sec'));

 /* only one section open at a time; the open one is remembered for next launch */
 var want=null;try{want=localStorage.getItem('cukeOpen')}catch(e){}
 if(want===null)want='sec-movement';
 secs.forEach(function(d){
  d.open=d.id===want;
  d.addEventListener('toggle',function(){
   if(d.open)secs.forEach(function(o){if(o!==d)o.open=false});
   var cur=secs.filter(function(o){return o.open})[0];
   try{localStorage.setItem('cukeOpen',cur?cur.id:'')}catch(e){}
  });
 });

 /* Reset section: the first click asks, a second click within 3 seconds does it */
 var armed=null,armT=0;
 function disarm(){if(armed){armed.textContent='Reset section';armed=null}clearTimeout(armT)}
 function resetSection(d){
  [].slice.call(d.querySelectorAll('[data-s]')).forEach(function(el){
   if(el.type==='checkbox')el.checked=el.defaultChecked;
   else if(el.tagName==='SELECT'){var k=0;for(var i=0;i<el.options.length;i++)if(el.options[i].defaultSelected){k=i;break}el.selectedIndex=k}
   else el.value=el.defaultValue;
   el.dispatchEvent(new Event('input',{bubbles:true}));
  });
 }
 pn.addEventListener('click',function(e){
  var b=e.target.closest&&e.target.closest('[data-reset]');
  if(!b)return;
  if(armed===b){disarm();resetSection(b.closest('details'));return}
  disarm();armed=b;b.textContent='Click again to reset';armT=setTimeout(disarm,3000);
 });

 /* a coloured dot on the Chat redeems heading, so a lost connection shows even when it is closed */
 var st=document.getElementById('sbStatus'),dot=document.getElementById('sbBadge');
 function badge(){var t=st.textContent;dot.className='dot '+(/connected, waiting/.test(t)?'ok':/: off/.test(t)?'off':'warn')}
 new MutationObserver(badge).observe(st,{childList:true,characterData:true,subtree:true});badge();
})();
