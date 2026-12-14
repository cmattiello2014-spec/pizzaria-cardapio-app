'use strict';
const pizzaMoney = amount => new Intl.NumberFormat('pt-BR',{style:'currency',currency:'BRL'}).format(amount);
const pizzaBuild = {sizeIndex:null,filter:'salgadas',ids:[]};
function preparePizzaStart(filterName='salgadas'){
 pizzaBuild.filter=filterName;
 document.getElementById('sizeHeading').scrollIntoView({behavior:'smooth',block:'start'});
 document.getElementById('sizeHeading').focus({preventScroll:true});
}
function renderPizzaSizes(){
 document.getElementById('sizeCards').innerHTML=sizes.map((s,i)=>`
  <button type="button" class="pizza-size-card" onclick="choosePizzaSize(${i})">
   <span class="pizza-size-dial" style="--slice:${360/s.pieces}deg" aria-hidden="true">${s.pieces}</span>
   <span class="pizza-size-text"><strong>${s.name}</strong><small>${s.pieces} pedaços · até ${s.maxFlavors} ${s.maxFlavors===1?'sabor':'sabores'}</small></span>
   <span class="pizza-size-price">${pizzaMoney(s.price)}<small>Escolher</small></span>
  </button>`).join('');
}
function pizzaFlavorType(p){return p.cat.startsWith('Doces')?'doces':'salgadas'}
function choosePizzaSize(index){
 const size=sizes[index];if(!size)return;
 pizzaBuild.sizeIndex=index;pizzaBuild.ids=[];
 openModal(`<div class="pizza-builder"><p class="pizza-step">${size.name} · ${size.pieces} pedaços</p>
  <h2 id="pizzaBuilderTitle" tabindex="-1">Monte sua pizza</h2>
  <p class="builder-note">Ao escolher dois sabores, a pizza vai direto para a sacola. Para pedir só um, use o botão abaixo. O preço do tamanho não muda.</p>
  <div id="pizzaFilters" class="pizza-filters" aria-label="Tipos de sabor"></div>
  <p class="builder-note">Fotos ilustrativas</p>
  <div id="pizzaFlavors" class="pizza-flavors"></div>
  <details class="pizza-observation"><summary>Adicionar observação antes de concluir</summary><label for="pizzaNote">Observação sobre a pizza</label><textarea id="pizzaNote" rows="2" maxlength="220" placeholder="Ex.: sem cebola"></textarea></details>
  <div class="pizza-builder-footer">
   <div><strong id="pizzaLiveTotal">${pizzaMoney(size.price)}</strong><small id="pizzaFlavorCount"></small></div>
   <button type="button" class="primary" id="pizzaAddButton" onclick="addBuiltPizza()" disabled>Adicionar à sacola</button>
   <button type="button" class="pizza-back" onclick="closeModal();preparePizzaStart(pizzaBuild.filter)">Trocar tamanho</button>
   <p id="pizzaSelection" class="pizza-selection" aria-live="polite"></p>
  </div></div>`);
 document.getElementById('panel').classList.add('pizza-builder-panel');
 renderPizzaFilters();renderPizzaFlavors();updatePizzaSelection();
 document.getElementById('pizzaBuilderTitle').focus({preventScroll:true});
}
function renderPizzaFilters(){
 document.getElementById('pizzaFilters').innerHTML=[['salgadas','Salgadas'],['doces','Doces'],['favoritos','Favoritos']].map(([id,label])=>`<button type="button" data-filter="${id}" aria-pressed="${id===pizzaBuild.filter}" onclick="setPizzaFlavorFilter('${id}')">${label}</button>`).join('');
}
function setPizzaFlavorFilter(kind){
 if(!['salgadas','doces','favoritos'].includes(kind))return;
 pizzaBuild.filter=kind;
 document.querySelectorAll('#pizzaFilters button').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.filter===kind)));
 renderPizzaFlavors();updatePizzaSelection();
}
function renderPizzaFlavors(){
 const list=items.filter(p=>pizzaBuild.filter==='favoritos'?favorites.includes(p.id):pizzaFlavorType(p)===pizzaBuild.filter);
 document.getElementById('pizzaFlavors').innerHTML=list.map(p=>`
  <article class="pizza-flavor-row" data-flavor-row="${p.id}">
   <button type="button" class="pizza-flavor-pick" data-flavor-pick="${p.id}" aria-pressed="false" onclick="togglePizzaFlavor(${p.id})">
    <img src="${esc(p.pic)}" alt="" loading="lazy" decoding="async">
    <span><strong>${esc(p.name)}</strong><small>${esc(p.desc)}</small></span>
    <span class="pizza-flavor-mark" aria-hidden="true">+</span>
   </button>
   <button type="button" class="pizza-save-flavor" aria-label="Favoritar ${esc(p.name)}" aria-pressed="${favorites.includes(p.id)}" onclick="togglePizzaFavorite(${p.id},this)">${favorites.includes(p.id)?'♥':'♡'}</button>
  </article>`).join('')||'<p class="empty">Ainda não há favoritos. Toque no coração de um sabor para guardar aqui.</p>';
}
function togglePizzaFavorite(id,button){
 if(!items[id])return;
 favorites=favorites.includes(id)?favorites.filter(x=>x!==id):[...favorites,id];save();
 if(pizzaBuild.filter==='favoritos'){renderPizzaFlavors();updatePizzaSelection();document.querySelector('#pizzaFilters [aria-pressed="true"]')?.focus()}
 else{const active=favorites.includes(id);button.setAttribute('aria-pressed',String(active));button.textContent=active?'♥':'♡'}
}
function togglePizzaFlavor(id){
 const size=sizes[pizzaBuild.sizeIndex];
 if(!size||!items[id])return;
 if(pizzaBuild.ids.includes(id))pizzaBuild.ids=pizzaBuild.ids.filter(x=>x!==id);
 else if(size.maxFlavors===1)pizzaBuild.ids=[id];
 else if(pizzaBuild.ids.length<size.maxFlavors){
  pizzaBuild.ids.push(id);
  if(size.maxFlavors===2&&pizzaBuild.ids.length===2){addBuiltPizza();return}
 }
 updatePizzaSelection();
}
function updatePizzaSelection(){
 const size=sizes[pizzaBuild.sizeIndex],count=pizzaBuild.ids.length;
 document.querySelectorAll('[data-flavor-pick]').forEach(btn=>{
  const selected=pizzaBuild.ids.includes(Number(btn.dataset.flavorPick));
  btn.setAttribute('aria-pressed',String(selected));
  btn.disabled=!selected&&size.maxFlavors>1&&count>=size.maxFlavors;
  btn.querySelector('.pizza-flavor-mark').textContent=selected?'✓':'+';
 });
 document.getElementById('pizzaFlavorCount').textContent=`${count} de até ${size.maxFlavors} ${size.maxFlavors===1?'sabor':'sabores'}`;
 document.getElementById('pizzaSelection').textContent=pizzaBuild.ids.map(id=>items[id].name).join(' / ');
 document.getElementById('pizzaAddButton').disabled=count===0;
}
function addBuiltPizza(){
 const s=sizes[pizzaBuild.sizeIndex],flavors=pizzaBuild.ids.map(id=>items[id]?.name);
 if(!s||!flavors.length||flavors.length>s.maxFlavors||flavors.some(p=>!p))return;
 cart.push({name:`Pizza ${s.name} (${s.pieces} pedaços) — ${flavors.join(' / ')}`,qty:1,note:document.getElementById('pizzaNote').value.trim(),price:s.price,size:s.name,pieces:s.pieces});
 pizzaBuild.ids=[];pizzaBuild.sizeIndex=null;save();showCart();
}
