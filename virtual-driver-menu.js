(()=>{'use strict';
function init(){
const hub=document.getElementById('hub'),box=document.getElementById('virtualDrive');if(!hub||!box)return;
const controls=document.getElementById('vdControls');
const lessons=['02 – Grundläggande körning','03 – Högerregeln','04 – Trafikljus','05 – Körfältsbyte','06 – Landsvägskörning','07 – Stadskörning'];
new MutationObserver(()=>{if(!hub.querySelector('[data-go="virtualDrive"]')||hub.querySelector('.vd-future'))return;const grid=hub.querySelector('.hub-cards');if(!grid)return;for(const name of lessons){const el=document.createElement('div');el.className='dash-card vd-future';el.style.opacity='.65';const title=document.createElement('strong');title.textContent=name;const sub=document.createElement('span');sub.className='dash-card-sub';sub.textContent='Planerad övning – inte tillgänglig ännu';el.append(title,sub);grid.append(el)}}).observe(hub,{childList:true,subtree:true});
const map={w:'ArrowUp',a:'ArrowLeft',s:'ArrowDown',d:'ArrowRight'};
for(const type of ['keydown','keyup'])window.addEventListener(type,e=>{if(box.hidden||e.ctrlKey||e.metaKey||e.altKey)return;const key=map[e.key.toLowerCase()];if(!key)return;e.preventDefault();window.dispatchEvent(new KeyboardEvent(type,{key,repeat:e.repeat}))});
const p=controls.nextElementSibling;if(p)p.textContent='W gas · S broms · A/D körfält · Q/E blinkers · mellanslag avfart. Piltangenter fungerar också.';
const back=document.createElement('button');back.textContent='← Till Virtual Driver';back.style.marginBottom='12px';box.prepend(back);back.onclick=()=>{document.getElementById('practiceNav').click();hub.querySelector('[data-go="virtualDriverMenu"]')?.click()};
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init,{once:true});else init();
})();