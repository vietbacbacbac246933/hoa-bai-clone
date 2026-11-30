/* Phần dùng chung: đầu trang, chân trang, giỏ hàng, tiện ích */
const $=(s,r=document)=>r.querySelector(s);
const esc=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const money=n=>n==null?"Liên hệ":Number(n).toLocaleString("vi-VN")+"đ";
const safeUrl=u=>/^https:\/\//i.test(u||"")?u:"";
/* Tìm kiếm dùng chung cho header và trang sản phẩm.
   Chuẩn hóa tiếng Việt: chữ thường, bỏ dấu, đ → d, gộp khoảng trắng. */
const SEARCH=(()=>{
  const norm=s=>String(s??"").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g,"").replace(/đ/g,"d").replace(/\s+/g," ").trim();
  const terms=q=>norm(q).split(" ").filter(Boolean);
  function match(p,q){
    const t=terms(q);if(!t.length)return true;
    const hay=norm([p&&p.name,p&&p.description,p&&p.grade,p&&p.status].filter(Boolean).join(" "));
    return t.every(x=>hay.includes(x));
  }
  const filter=(list,q)=>(Array.isArray(list)?list:[]).filter(p=>match(p,q));
  return{norm,terms,match,filter};
})();
const Cart={
  get(){try{const c=JSON.parse(localStorage.getItem("hb_cart")||"{}");return c&&typeof c==="object"?c:{}}catch(e){return this.mem||{}}},
  save(c){this.mem=c;try{localStorage.setItem("hb_cart",JSON.stringify(c))}catch(e){}badge()},
  add(id,n=1){const c=this.get();c[id]=Math.min(99,(c[id]||0)+n);this.save(c)},
  set(id,n){const c=this.get();if(n<1)delete c[id];else c[id]=Math.min(99,n);this.save(c)},
  count(){return Object.values(this.get()).reduce((a,b)=>a+(+b||0),0)},
  clear(){this.save({})}
};
function badge(){const b=$("#cartN");if(b){const n=Cart.count();b.textContent=n;b.hidden=!n}}
const ART=Object.assign(Object.create(null),{"combo-4-bo":"/assets/img/bo-bai.webp",
  ...Object.fromEntries(["cap-nhan-biet","cap-hieu","cap-van-dung","cap-tong-hop"].map(i=>[i,"/assets/img/sp-"+i+".webp"]))});
function art(p){
  if(safeUrl(p.image))return '<img src="'+esc(p.image)+'" alt="'+esc(p.name)+'" loading="lazy">';
  // Ảnh có sẵn theo mã sản phẩm; ảnh nhập trong trang quản trị được ưu tiên
  const src=ART[p.id]||"/assets/img/box.svg";
  return '<img src="'+src+'" alt="'+esc(p.name)+'" loading="lazy" width="800" height="600">';
}
function productCard(p){
  return '<article class="prod">'+art(p)+'<div class="prod-b"><div class="tags"><span>'+esc(p.grade)+'</span>'+(p.status?'<span class="st">'+esc(p.status)+'</span>':'')+'</div><h3>'+esc(p.name)+'</h3><p>'+esc(p.description)+'</p><div class="prod-f"><b>'+money(p.price)+'</b><button class="btn" data-add="'+esc(p.id)+'">Thêm vào giỏ</button></div></div></article>';
}
document.addEventListener("click",e=>{
  const b=e.target.closest("[data-add]");if(!b)return;
  Cart.add(b.dataset.add);const t=b.textContent;b.textContent="Đã thêm ✓";b.disabled=true;
  setTimeout(()=>{b.textContent=t;b.disabled=false},900);
});
function socials(s){
  const zalo=s.zalo?(safeUrl(s.zalo)||("https://zalo.me/"+s.zalo.replace(/\D/g,""))):"";
  return[
    {k:"Điện thoại",v:s.phone,h:s.phone?"tel:"+s.phone.replace(/[^\d+]/g,""):""},
    {k:"Zalo",v:s.zalo,h:zalo},
    {k:"Facebook",v:s.facebook,h:safeUrl(s.facebook)},
    {k:"Instagram",v:s.instagram,h:safeUrl(s.instagram)},
    {k:"TikTok",v:s.tiktok,h:safeUrl(s.tiktok)},
    {k:"Email",v:s.email,h:s.email?"mailto:"+s.email:""}
  ];
}
(function layout(){
  const page=document.body.dataset.page;
  const nav=[["home","/","Trang chủ"],["about","/gioi-thieu","Giới thiệu"],["shop","/san-pham","Sản phẩm"],["contact","/lien-he","Liên hệ"]];
  const mag='<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.6-3.6"/></svg>';
  const closeIco='<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"/></svg>';
  const arrow='<svg class="arrow" viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m9 6 6 6-6 6"/></svg>';
  $("#hdr").innerHTML='<div class="w hdr"><a href="/" class="logo"><img class="mark" src="/assets/img/logo-chemplay-192.png" alt="" width="48" height="48"><img src="/assets/img/logo-white.svg" alt="HÓA BÀI – ChemPlay" width="100" height="40"></a><nav>'+nav.map(n=>'<a href="'+n[1]+'"'+(n[0]===page?' aria-current="page"':'')+'>'+n[2]+'</a>').join("")+'</nav><button type="button" class="search-btn" id="searchBtn" aria-label="Tìm kiếm sản phẩm" aria-expanded="false" aria-controls="searchPop">'+mag+'</button><a href="/gio-hang" class="cart" aria-label="Giỏ hàng"'+(page==="cart"?' aria-current="page"':'')+'><svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 4h2.2l2.3 11h10.8l2.2-8H6.2"/><circle cx="9.5" cy="19.5" r="1.4"/><circle cx="17" cy="19.5" r="1.4"/></svg><span class="cart-t">Giỏ hàng</span><span id="cartN" hidden></span></a><button class="menu" aria-label="Mở menu" aria-expanded="false">☰</button></div>'+
    '<div class="search-pop" id="searchPop" hidden><div class="w search-wrap"><form class="search-form" id="searchForm" role="search"><span class="search-ico" aria-hidden="true">'+mag+'</span><input id="searchInput" type="search" placeholder="Tìm kiếm sản phẩm bạn quan tâm..." aria-label="Tìm kiếm sản phẩm" autocomplete="off"><button type="button" class="search-close" id="searchClose" aria-label="Đóng tìm kiếm">'+closeIco+'</button></form><div class="search-results" id="searchResults" aria-live="polite"></div></div></div>';
  const m=$(".menu");m.onclick=()=>{const o=$("#hdr nav").classList.toggle("open");m.setAttribute("aria-expanded",o)};
  (function searchBar(){
    const sBtn=$("#searchBtn"),sPop=$("#searchPop"),sForm=$("#searchForm"),sInput=$("#searchInput"),sRes=$("#searchResults"),sClose=$("#searchClose");
    if(!sBtn||!sPop)return;
    let all=null,loading=null;
    // Dùng chung promise API.products() đã memoize – không gọi Supabase theo từng ký tự
    const load=()=>{
      if(all)return Promise.resolve(all);
      if(!loading)loading=API.products().then(l=>{all=Array.isArray(l)?l:[];return all}).catch(()=>{all=[];return all});
      return loading;
    };
    const thumb=p=>safeUrl(p.image)||ART[p.id]||"/assets/img/box.svg";
    const hitHTML=p=>'<a class="search-hit" href="/san-pham?q='+encodeURIComponent(p.name)+'"><img src="'+esc(thumb(p))+'" alt="" width="48" height="48" loading="lazy"><span class="search-hit-t"><b>'+esc(p.name)+'</b><small>'+esc([p.grade,p.status].filter(Boolean).join(" · ")||"Sản phẩm")+' · '+money(p.price)+'</small></span>'+arrow+'</a>';
    function draw(){
      const q=sInput.value.trim();
      if(!q){sRes.innerHTML='<p class="search-hint">Nhập tên sản phẩm hoặc từ khóa để tìm nhanh.</p>';return}
      if(!all){sRes.innerHTML='<p class="search-hint">Đang tải sản phẩm…</p>';return}
      const found=SEARCH.filter(all,q);
      if(!found.length){sRes.innerHTML='<p class="search-empty">Không tìm thấy sản phẩm phù hợp.</p>';return}
      const show=found.slice(0,5);
      sRes.innerHTML=show.map(hitHTML).join("")+(found.length>show.length?'<a class="search-more" href="/san-pham?q='+encodeURIComponent(q)+'">Xem tất cả '+found.length+' kết quả '+arrow+'</a>':"");
    }
    const open=()=>{sPop.hidden=false;sBtn.setAttribute("aria-expanded","true");sInput.focus();load().then(draw)};
    const close=()=>{sPop.hidden=true;sBtn.setAttribute("aria-expanded","false")};
    sBtn.onclick=e=>{e.stopPropagation();sPop.hidden?open():close()};
    sClose.onclick=()=>{close();sBtn.focus()};
    sForm.onsubmit=e=>{e.preventDefault();const q=sInput.value.trim();location.href="/san-pham"+(q?"?q="+encodeURIComponent(q):"")};
    sInput.addEventListener("input",()=>load().then(draw));
    document.addEventListener("keydown",e=>{if(e.key==="Escape"&&!sPop.hidden){close();sBtn.focus()}});
    document.addEventListener("click",e=>{if(sPop.hidden)return;if(e.target.closest("#searchPop")||e.target.closest("#searchBtn"))return;close()});
  })();
  $("#ftr").innerHTML='<div class="w ftr"><div><b>HÓA BÀI – ChemPlay</b><p>Chơi hay – Học giỏi</p></div><div><a href="/san-pham">Sản phẩm</a><a href="/lien-he">Liên hệ</a><a href="/gio-hang">Giỏ hàng</a></div><div id="fsoc"></div></div>';
  badge();
  window.settingsP=API.settings();
  settingsP.then(s=>{$("#fsoc").innerHTML=socials(s).filter(x=>x.h).map(x=>'<a href="'+esc(x.h)+'" target="_blank" rel="noopener">'+x.k+'</a>').join("")});
})();
window.addEventListener("storage",badge);
