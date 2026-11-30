/* Phần dùng chung: đầu trang, chân trang, giỏ hàng, tiện ích */
const $=(s,r=document)=>r.querySelector(s);
const esc=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const money=n=>n==null?"Liên hệ":Number(n).toLocaleString("vi-VN")+"đ";
const safeUrl=u=>/^https:\/\//i.test(u||"")?u:"";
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
  $("#hdr").innerHTML='<div class="w hdr"><a href="/" class="logo"><img class="mark" src="/assets/img/logo-chemplay-192.png" alt="" width="48" height="48"><img src="/assets/img/logo-white.svg" alt="HÓA BÀI – ChemPlay" width="100" height="40"></a><nav>'+nav.map(n=>'<a href="'+n[1]+'"'+(n[0]===page?' aria-current="page"':'')+'>'+n[2]+'</a>').join("")+'</nav><a href="/gio-hang" class="cart" aria-label="Giỏ hàng"'+(page==="cart"?' aria-current="page"':'')+'><svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 4h2.2l2.3 11h10.8l2.2-8H6.2"/><circle cx="9.5" cy="19.5" r="1.4"/><circle cx="17" cy="19.5" r="1.4"/></svg><span class="cart-t">Giỏ hàng</span><span id="cartN" hidden></span></a><button class="menu" aria-label="Mở menu" aria-expanded="false">☰</button></div>';
  const m=$(".menu");m.onclick=()=>{const o=$("#hdr nav").classList.toggle("open");m.setAttribute("aria-expanded",o)};
  $("#ftr").innerHTML='<div class="w ftr"><div><b>HÓA BÀI – ChemPlay</b><p>Chơi hay – Học giỏi</p></div><div><a href="/san-pham">Sản phẩm</a><a href="/lien-he">Liên hệ</a><a href="/gio-hang">Giỏ hàng</a></div><div id="fsoc"></div></div>';
  badge();
  window.settingsP=API.settings();
  settingsP.then(s=>{$("#fsoc").innerHTML=socials(s).filter(x=>x.h).map(x=>'<a href="'+esc(x.h)+'" target="_blank" rel="noopener">'+x.k+'</a>').join("")});
})();
window.addEventListener("storage",badge);
