const {test}=require('node:test');
const assert=require('node:assert/strict');
const vm=require('node:vm');
const fs=require('node:fs');
const html=fs.readFileSync('index.html','utf8'), builder=fs.readFileSync('pizza-builder.js','utf8');
const init=html.match(/<script>\s*(const pics=[\s\S]*?)<\/script>/)[1];
function freshCart(){
 const els=new Map(), mk=()=>({value:'',textContent:'',innerHTML:'',style:{},classList:{add(){},remove(){},contains(){return false}},focus(){},scrollIntoView(){}});
 const dom={getElementById(id){if(!els.has(id))els.set(id,mk());return els.get(id)},querySelectorAll(){return []}};
 const ctx=vm.createContext({Intl,document:dom,localStorage:{},window:{addEventListener(){}},navigator:{}});
 vm.runInContext(builder+'\n'+init,ctx);
 return {ctx,dom,run:s=>vm.runInContext(s,ctx)};
}
test('sizes follow the printed menu and come before flavor selection',()=>{
 const {dom}=freshCart();
 const sizes=dom.getElementById('sizeCards').innerHTML;
 assert.match(sizes,/Média.*4 pedaços/s);assert.match(sizes,/39,90/);
 assert.match(sizes,/Grande.*8 pedaços/s);assert.match(sizes,/74,90/);
 assert.match(sizes,/Família.*12 pedaços/s);assert.match(sizes,/94,90/);
 assert.doesNotMatch(html,/id="cats"|onclick="filter\('/);
});
test('filters show savory and sweet photos and ingredients; one confirmed flavor per pizza',()=>{
 const {dom,run,ctx}=freshCart();
 run('choosePizzaSize(1)');
 assert.match(dom.getElementById('pizzaFlavors').innerHTML,/Calabresa/);
 assert.match(dom.getElementById('pizzaFlavors').innerHTML,/Alcatra com Catupiry/);
 assert.match(dom.getElementById('pizzaFlavors').innerHTML,/Calabresa, cebola/);
 assert.doesNotMatch(dom.getElementById('pizzaFlavors').innerHTML,/Brigadeiro|Premium|Clássicas/);
 run('togglePizzaFlavor(2);togglePizzaFlavor(0)');
 assert.equal(run('pizzaBuild.ids.join(",")'),'0');
 assert.equal(dom.getElementById('pizzaFlavorCount').textContent,'1 de até 1 sabor');
 run("setPizzaFlavorFilter('doces')");
 assert.match(dom.getElementById('pizzaFlavors').innerHTML,/Brigadeiro/);
 assert.doesNotMatch(dom.getElementById('pizzaFlavors').innerHTML,/Calabresa/);
 dom.getElementById('pizzaNote').value='Sem tomate';
 run('addBuiltPizza()');
 const [p]=JSON.parse(ctx.localStorage.imperioPizzaCart);
 assert.equal(p.name,'Pizza Grande (8 pedaços) — Mussarela');
 assert.equal(p.price,74.90);
 assert.equal(p.note,'Sem tomate');
});
test('summary remains a draft; previously stored carts are not rewritten by choosing another size',()=>{
 assert.match(html,/O envio de pedidos será ativado na configuração final/);
 const {run,ctx}=freshCart();
 run('choosePizzaSize(0);togglePizzaFlavor(2);addBuiltPizza();choosePizzaSize(2)');
 const [p]=JSON.parse(ctx.localStorage.imperioPizzaCart);
 assert.equal(p.price,39.90);
 assert.equal(p.pieces,4);
 assert.equal(run('pizzaBuild.ids.length'),0);
});
