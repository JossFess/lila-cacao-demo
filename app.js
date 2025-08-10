// Lila Cacao demo platform — client-side simulation
(() => {
  const $ = sel => document.querySelector(sel);
  const $$ = sel => Array.from(document.querySelectorAll(sel));
  const store = {
    key: 'lila_demo_v1',
    data: {
      products: [
        {id:'brick1', name:'Ceremonial Cacao Brick — 1 lb', price:32, img:'assets/brick.svg', desc:'Stone-ground Trinitario, 20–25 servings.'},
        {id:'brick2', name:'Ceremonial Cacao Brick — 2 lb', price:58, img:'assets/brick.svg', desc:'Best value for regular ritualists and facilitators.'},
        {id:'kit', name:'Ritual Kit (Brick + Spices + Guide)', price:74, img:'assets/kit.svg', desc:'Everything you need for a home ceremony.'}
      ],
      inventory: { brick1: 40, brick2: 25, kit: 15 },
      cart: [], orders: [], wholesale: [],
      shipping: { flat: 6.95, freeAt: 75 },
      settings: { announce: 'New harvest arriving September 2025 ✨' }
    },
    load(){ const raw = localStorage.getItem(this.key); if(!raw){ localStorage.setItem(this.key, JSON.stringify(this.data)); return this.data; } try{ this.data = JSON.parse(raw);}catch(e){ localStorage.removeItem(this.key);} return this.data; },
    save(){ localStorage.setItem(this.key, JSON.stringify(this.data)); }
  };
  store.load();
  const money = n => `$${n.toFixed(2)}`;
  const yearEl = $('#year'); if(yearEl) yearEl.textContent = new Date().getFullYear();

  // Announcement bar
  if(store.data.settings.announce && !$('.announce')){
    const bar = document.createElement('div'); bar.className='announce';
    bar.style.cssText='background:#1b1b1b;border-bottom:1px solid #262626;padding:10px;text-align:center;color:#caa173';
    bar.textContent=store.data.settings.announce; document.body.prepend(bar);
  }

  // Products
  const productGrid = $('#productGrid');
  function renderProducts(){
    if(!productGrid) return;
    productGrid.innerHTML = store.data.products.map(p=>{
      const stock = store.data.inventory[p.id]??0;
      return `<div class="card">
        <img src="${p.img}" alt="${p.name}" class="card-img" loading="lazy">
        <h3>${p.name}</h3><p class="subtle">${p.desc}</p>
        <div class="flex between center">
          <strong>${money(p.price)}</strong>
          <button class="btn" data-add="${p.id}" ${stock<=0?'disabled':''}>${stock>0?'Add to Cart':'Sold Out'}</button>
        </div>
        <p class="tiny">In stock: ${stock}</p>
      </div>`;
    }).join('');
  }
  renderProducts();
  productGrid?.addEventListener('click', e=>{ const id=e.target?.dataset?.add; if(!id) return; addToCart(id,1); });

  // Cart
  const cartBtn=$('#cartBtn'), cartPanel=$('#cartPanel'), closeCart=$('#closeCart'), cartCount=$('#cartCount');
  const cartItems=$('#cartItems'), subtotalEl=$('#cartSubtotal'), checkoutBtn=$('#checkoutBtn'), checkoutMsg=$('#checkoutMsg');
  function openCart(){ cartPanel.classList.add('open'); cartPanel.setAttribute('aria-hidden','false'); }
  function closeCart(){ cartPanel.classList.remove('open'); cartPanel.setAttribute('aria-hidden','true'); }
  cartBtn?.addEventListener('click', openCart); closeCart?.addEventListener('click', closeCart);

  function renderCart(){
    const cart=store.data.cart; cartCount.textContent=cart.reduce((s,i)=>s+i.qty,0);
    if(!cartItems) return;
    if(cart.length===0){ cartItems.innerHTML='<p class="subtle">Your cart is empty.</p>'; subtotalEl.textContent=money(0); return; }
    let subtotal=0;
    cartItems.innerHTML=cart.map(line=>{
      const p=store.data.products.find(pp=>pp.id===line.id); const lineTotal=p.price*line.qty; subtotal+=lineTotal;
      return `<div class="item">
        <img src="${p.img}" alt="${p.name}" width="64" height="64">
        <div><strong>${p.name}</strong><div class="tiny subtle">${money(p.price)} each</div></div>
        <div class="qty">
          <button class="icon-btn" data-dec="${line.id}">−</button><span>${line.qty}</span><button class="icon-btn" data-inc="${line.id}">+</button>
          <button class="icon-btn" data-rem="${line.id}" aria-label="Remove">✕</button>
        </div></div>`;
    }).join('');
    subtotalEl.textContent=money(subtotal);
  }
  function addToCart(id, qty){ const stock=store.data.inventory[id]??0; if(stock<=0) return alert('Out of stock for now.'); const item=store.data.cart.find(i=>i.id===id); if(item){ item.qty+=qty; } else { store.data.cart.push({id, qty}); } store.save(); renderCart(); }
  function updateQty(id, delta){ const item=store.data.cart.find(i=>i.id===id); if(!item) return; item.qty+=delta; if(item.qty<=0) store.data.cart=store.data.cart.filter(i=>i.id!==id); store.save(); renderCart(); }
  function removeLine(id){ store.data.cart=store.data.cart.filter(i=>i.id!==id); store.save(); renderCart(); }
  cartItems?.addEventListener('click', e=>{ const t=e.target; if(t.dataset.inc) updateQty(t.dataset.inc,+1); if(t.dataset.dec) updateQty(t.dataset.dec,-1); if(t.dataset.rem) removeLine(t.dataset.rem); });
  renderCart();

  checkoutBtn?.addEventListener('click', ()=>{
    if(store.data.cart.length===0) return;
    for(const line of store.data.cart){ store.data.inventory[line.id]=Math.max(0,(store.data.inventory[line.id]??0)-line.qty); }
    const total=store.data.cart.reduce((s,l)=> s + (store.data.products.find(p=>p.id===l.id).price*l.qty), 0);
    store.data.orders.unshift({ id:'ORD-'+Math.random().toString(36).slice(2,8).toUpperCase(), items:store.data.cart.map(l=>({...l})), total, when:new Date().toISOString(), channel:'Online' });
    store.data.cart=[]; store.save(); renderCart(); checkoutMsg.hidden=false; setTimeout(()=> checkoutMsg.hidden=true, 3000); renderProducts();
  });

  // Wholesale form
  const whForm=document.getElementById('whForm'), whMsg=document.getElementById('whMsg');
  whForm?.addEventListener('submit', e=>{
    e.preventDefault();
    const fd=new FormData(whForm); const lead=Object.fromEntries(fd.entries());
    if(!lead.business||!lead.name||!lead.email||!lead.location||!lead.volume) return alert('Please complete required fields.');
    lead.when=new Date().toISOString(); store.data.wholesale.unshift(lead); store.save(); whMsg.hidden=false; whForm.reset(); setTimeout(()=> whMsg.hidden=true, 4000);
  });

  // Contact form
  const cForm=document.getElementById('contactForm'), cMsg=document.getElementById('cMsg');
  cForm?.addEventListener('submit', e=>{ e.preventDefault(); const fd=new FormData(cForm); if(!fd.get('name')||!fd.get('email')||!fd.get('message')) return alert('Please complete required fields.'); cMsg.hidden=false; cForm.reset(); setTimeout(()=> cMsg.hidden=true, 3000); });

  // ADMIN
  if(document.body.classList.contains('admin')){
    const authBox=$('#authBox'), adminPanels=$('#adminPanels');
    const pass=$('#adminPass'), loginBtn=$('#loginBtn'), authMsg=$('#authMsg');
    const ordersList=$('#ordersList'), seedOrders=$('#seedOrders');
    const inv1=$('#inv_brick1'), inv2=$('#inv_brick2'), invk=$('#inv_kit'), saveInv=$('#saveInv');
    const whList=$('#wholesaleList'), exportLeads=$('#exportLeads');
    const shipFlat=$('#shipFlat'), shipFree=$('#shipFree'), saveShip=$('#saveShip');
    const announce=$('#announce'), saveSettings=$('#saveSettings'), resetDemo=$('#resetDemo');

    const refreshOrders=()=>{
      if(!ordersList) return;
      if(store.data.orders.length===0){ ordersList.innerHTML='<p class="subtle">No orders yet.</p>'; return; }
      ordersList.innerHTML=store.data.orders.map(o=>{
        const lines=o.items.map(l=> `${l.qty}× ${store.data.products.find(p=>p.id===l.id).name}`).join('<br>');
        return `<div class="card"><div class="flex between"><strong>${o.id}</strong><span class="tiny subtle">${new Date(o.when).toLocaleString()}</span></div>
          <div class="tiny subtle">${o.channel}</div>
          <div class="tiny">${lines}</div>
          <div class="flex between"><span>Total</span><strong>$${o.total.toFixed(2)}</strong></div></div>`;
      }).join('');
    };

    const refreshInv=()=>{ inv1.value=store.data.inventory.brick1??0; inv2.value=store.data.inventory.brick2??0; invk.value=store.data.inventory.kit??0; };
    const refreshLeads=()=>{
      if(store.data.wholesale.length===0){ whList.innerHTML='<p class="subtle">No leads yet.</p>'; return; }
      whList.innerHTML=store.data.wholesale.map(l=> `<div class="card"><div class="flex between"><strong>${l.business}</strong><span class="tiny subtle">${new Date(l.when).toLocaleString()}</span></div>
      <div class="tiny">${l.name} — ${l.email}${l.phone? ' — '+l.phone:''}</div><div class="tiny">Location: ${l.location} • Volume: ${l.volume}</div>${l.notes? `<div class="tiny subtle">${l.notes}</div>`:''}</div>`).join('');
    };
    const refreshShip=()=>{ shipFlat.value=store.data.shipping.flat; shipFree.value=store.data.shipping.freeAt; };
    const refreshSettings=()=>{ announce.value=store.data.settings.announce||''; };

    loginBtn?.addEventListener('click', ()=>{
      if((pass.value||'').trim()==='lila'){
        authBox.hidden=true; adminPanels.hidden=false;
        refreshOrders(); refreshInv(); refreshLeads(); refreshShip(); refreshSettings();
      } else { authMsg.hidden=false; setTimeout(()=> authMsg.hidden=true, 2500); }
    });

    seedOrders?.addEventListener('click', ()=>{
      const samples=[
        { id:'ORD-SUN123', items:[{id:'brick1',qty:2},{id:'kit',qty:1}], total:32*2+74, when:new Date(Date.now()-86400000*2).toISOString(), channel:'Wholesale Sample' },
        { id:'ORD-MOON88', items:[{id:'brick2',qty:1}], total:58, when:new Date(Date.now()-86400000*1.2).toISOString(), channel:'Online' }
      ];
      store.data.orders = samples.concat(store.data.orders);
      store.save(); refreshOrders();
    });

    saveInv?.addEventListener('click', ()=>{
      store.data.inventory.brick1=parseInt(inv1.value||'0',10);
      store.data.inventory.brick2=parseInt(inv2.value||'0',10);
      store.data.inventory.kit=parseInt(invk.value||'0',10);
      store.save(); alert('Inventory saved.');
    });

    exportLeads?.addEventListener('click', ()=>{
      const leads=store.data.wholesale;
      const header=['when','business','name','email','phone','location','volume','notes'];
      const rows=[header.join(',')].concat(leads.map(l=> header.map(h=> `"${(l[h]||'').replace(/"/g,'""')}"`).join(',')));
      const blob=new Blob([rows.join('\n')],{type:'text/csv'});
      const url=URL.createObjectURL(blob);
      const a=document.createElement('a'); a.href=url; a.download='lila_wholesale_leads.csv'; a.click();
      setTimeout(()=> URL.revokeObjectURL(url), 1000);
    });

    saveShip?.addEventListener('click', ()=>{
      store.data.shipping.flat=parseFloat(shipFlat.value||'0');
      store.data.shipping.freeAt=parseFloat(shipFree.value||'0');
      store.save(); alert('Shipping settings saved.');
    });

    saveSettings?.addEventListener('click', ()=>{
      store.data.settings.announce=announce.value;
      store.save(); alert('Settings saved.');
    });

    resetDemo?.addEventListener('click', ()=>{
      if(confirm('Reset all demo data?')){
        localStorage.removeItem(store.key); location.reload();
      }
    });
  }
})();