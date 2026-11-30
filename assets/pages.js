const page=document.body.dataset.page;
if(page==="home"||page==="shop"){
  const isShop=page==="shop";
  API.products().then(list=>{
    const el=$("#products"),f=$("#filters");
    if(!isShop){
      el.innerHTML=list.map(productCard).join("")||"<p>Chưa có sản phẩm.</p>";
      if(f){
        const grades=["Tất cả",...new Set(list.map(p=>p.grade).filter(Boolean))];
        f.innerHTML=grades.map((g,i)=>'<button class="chip" aria-pressed="'+!i+'">'+esc(g)+'</button>').join("");
        f.onclick=e=>{const b=e.target.closest(".chip");if(!b)return;
          [...f.children].forEach(x=>x.setAttribute("aria-pressed",x===b));
          el.innerHTML=list.filter(p=>b.textContent==="Tất cả"||p.grade===b.textContent).map(productCard).join("")};
      }
      return;
    }
    // Trang sản phẩm: kết hợp từ khóa tìm kiếm + bộ lọc cấp độ, lọc ngay trên dữ liệu đã tải
    const input=$("#shopQ"),form=$("#shopSearch"),clear=$("#shopClear"),count=$("#shopCount");
    let grade="Tất cả";
    if(f){
      const grades=["Tất cả",...new Set(list.map(p=>p.grade).filter(Boolean))];
      f.innerHTML=grades.map((g,i)=>'<button class="chip" aria-pressed="'+!i+'">'+esc(g)+'</button>').join("");
      f.onclick=e=>{const b=e.target.closest(".chip");if(!b)return;
        [...f.children].forEach(x=>x.setAttribute("aria-pressed",x===b));
        grade=b.textContent;render()};
    }
    function render(){
      const q=input?input.value:"";
      const out=list.filter(p=>(grade==="Tất cả"||p.grade===grade)&&SEARCH.match(p,q));
      el.innerHTML=out.length?out.map(productCard).join(""):'<p class="shop-empty">Không tìm thấy sản phẩm phù hợp.</p>';
      if(count){
        if(!q.trim()&&grade==="Tất cả")count.textContent=list.length+" sản phẩm";
        else count.textContent=out.length?"Tìm thấy "+out.length+" sản phẩm"+(q.trim()?" cho “"+q.trim()+"”":""):"";
      }
    }
    function syncUrl(){
      const q=input?input.value.trim():"";
      history.replaceState(null,"",location.pathname+(q?"?q="+encodeURIComponent(q):"")+location.hash);
    }
    if(input){
      const init=new URLSearchParams(location.search).get("q")||"";
      input.value=init;
      if(clear)clear.hidden=!init;
      input.addEventListener("input",()=>{if(clear)clear.hidden=!input.value.trim();render();syncUrl()});
    }
    if(form)form.addEventListener("submit",e=>e.preventDefault());
    if(clear)clear.onclick=()=>{if(!input)return;input.value="";clear.hidden=true;render();syncUrl();input.focus()};
    render();
  });
  settingsP.then(s=>{const n=$("#notice");if(n)n.textContent=s.notice||""});
}
if(page==="contact"){
  settingsP.then(s=>{
    // Chỉ hiện kênh đã có thông tin
    const label=x=>{const m={Instagram:/instagram\.com\/([^/?#]+)/,TikTok:/tiktok\.com\/(@[^/?#]+)/}[x.k];const h=m&&x.h.match(m);
      if(h)return h[1].startsWith("@")?h[1]:"@"+h[1];return x.k==="Facebook"?"Mở trang Facebook":x.v};
    $("#contacts").innerHTML=(socials(s).filter(x=>x.h).map(x=>'<a class="box" href="'+esc(x.h)+'" target="_blank" rel="noopener"><span>'+x.k+'</span><b>'+esc(label(x))+'</b></a>').join("")+
      (s.address?'<div class="box"><span>Địa chỉ</span><b>'+esc(s.address)+'</b></div>':""))||"<p>Thông tin liên hệ đang được cập nhật.</p>";
  });
}
if(page==="cart"){
  let list=[],settings={};
  const form=$("#order"),msg=$("#formMsg");
  const lines=()=>Object.entries(Cart.get()).map(([id,q])=>({p:list.find(x=>x.id===id),q:+q})).filter(x=>x.p&&x.q>0);
  function draw(){
    const L=lines(),el=$("#cart");
    $("#checkout").hidden=!L.length;
    if(!L.length){el.innerHTML='<p>Giỏ hàng đang trống.</p><p><a class="btn" href="/san-pham">Xem sản phẩm</a></p>';return}
    const total=L.reduce((a,x)=>a+(x.p.price||0)*x.q,0),unknown=L.some(x=>x.p.price==null);
    el.innerHTML=L.map(x=>'<div class="row" data-id="'+esc(x.p.id)+'"><div><b>'+esc(x.p.name)+'</b><small>'+money(x.p.price)+' / bộ</small></div><div class="qty"><button data-d="-1" aria-label="Giảm">−</button><span>'+x.q+'</span><button data-d="1" aria-label="Tăng">+</button></div><b class="sum">'+(x.p.price==null?"Liên hệ":money(x.p.price*x.q))+'</b><button class="del" aria-label="Xóa">✕</button></div>').join("")+
      '<div class="total"><span>Tạm tính</span><b>'+money(total)+(unknown?" + giá liên hệ":"")+'</b></div>';
  }
  $("#cart").onclick=e=>{
    const r=e.target.closest(".row"),b=e.target.closest("button");if(!r||!b)return;
    const id=r.dataset.id;Cart.set(id,b.classList.contains("del")?0:(Cart.get()[id]||0)+Number(b.dataset.d));draw();
  };
  const payNote=()=>{const t=form.payment.value==="Chuyển khoản";$("#bank").hidden=!t;$("#bank").textContent=settings.bank||"Cửa hàng sẽ gửi thông tin chuyển khoản khi xác nhận đơn. Vui lòng chưa chuyển tiền trước."};
  form.addEventListener("change",payNote);
  if(!API.ready){
    msg.innerHTML='Chức năng đặt hàng trực tuyến đang được kết nối nên <b>chưa gửi được đơn</b>. Vui lòng <a href="/lien-he">liên hệ cửa hàng</a> để đặt mua.';
    msg.className="alert";$("#send").disabled=true;
  }
  form.onsubmit=async e=>{
    e.preventDefault();
    if(!API.ready||form.website.value)return;
    const d=Object.fromEntries(new FormData(form));delete d.website;delete d.agree;
    d.items=lines().map(x=>({id:x.p.id,qty:x.q}));
    const btn=$("#send");btn.disabled=true;msg.className="";msg.textContent="Đang gửi đơn…";
    try{
      const code=await API.createOrder(d);
      Cart.clear();form.reset();draw();
      $("#done").hidden=false;$("#done").innerHTML='<h2>Đặt hàng thành công</h2><p>Mã đơn của bạn: <b>'+esc(code)+'</b>. Cửa hàng sẽ liên hệ để xác nhận.</p>';
      $("#cart").innerHTML="";$("#done").scrollIntoView();
    }catch(err){msg.className="alert";msg.textContent="Không gửi được đơn: "+err.message}
    finally{btn.disabled=false}
  };
  Promise.all([API.products(),settingsP]).then(([p,s])=>{list=p;settings=s;draw();payNote()});
}
