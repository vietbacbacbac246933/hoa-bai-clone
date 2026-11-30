const $=(s,r=document)=>r.querySelector(s);
const esc=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const money=n=>Number(n||0).toLocaleString("vi-VN")+"đ";
const STATUS=["Mới","Đã xác nhận","Đang giao","Hoàn thành","Đã hủy"];
let token="",orders=[];
const say=(t,bad)=>{const m=$("#msg");m.textContent=t||"";m.className=bad?"alert":""};
const call=(path,o={})=>API.req(path,{...o,token}).catch(e=>{if(e.status===401){signOut();say("Phiên đăng nhập đã hết hạn, vui lòng đăng nhập lại.",true)}else say(e.message,true);throw e});
function signOut(){token="";try{sessionStorage.removeItem("hb_admin")}catch(e){}$("#panel").hidden=true;$("#logout").hidden=true;$("#login").hidden=false;$("#orders").innerHTML="";orders=[]}
async function enter(){
  const ok=await call("/rest/v1/rpc/is_admin",{method:"POST",body:{}});
  if(ok!==true){signOut();say("Tài khoản này không có quyền quản trị.",true);return}
  $("#login").hidden=true;$("#panel").hidden=false;$("#logout").hidden=false;say("");
  loadOrders();loadProducts();loadSettings();
}
async function loadOrders(){
  orders=await call("/rest/v1/orders?select=*&order=created_at.desc&limit=500");
  $("#orders").innerHTML=orders.map(o=>'<article class="box order" data-id="'+o.id+'"><div class="prod-f"><b>'+esc(o.code)+' · '+money(o.total)+(o.has_unpriced?' + giá liên hệ':'')+'</b><span>'+new Date(o.created_at).toLocaleString("vi-VN")+'</span></div><span>'+esc(o.name)+' · <a href="tel:'+esc(o.phone)+'">'+esc(o.phone)+'</a>'+(o.email?' · '+esc(o.email):'')+'</span><span>Địa chỉ: '+esc(o.address)+'</span><span>Liên lạc qua '+esc(o.contact_method)+' · Thanh toán: '+esc(o.payment_method)+'</span><ul>'+o.items.map(i=>'<li>'+esc(i.name)+' × '+esc(i.qty)+'</li>').join("")+'</ul>'+(o.note?'<span>Ghi chú: '+esc(o.note)+'</span>':'')+'<div class="prod-f"><select aria-label="Trạng thái">'+STATUS.map(s=>'<option'+(s===o.status?' selected':'')+'>'+s+'</option>').join("")+'</select><button class="btn line" data-del>Xóa đơn</button></div></article>').join("")||"<p>Chưa có đơn hàng.</p>";
}
$("#orders").onchange=async e=>{const a=e.target.closest(".order");await call("/rest/v1/orders?id=eq."+Number(a.dataset.id),{method:"PATCH",body:{status:e.target.value}});say("Đã cập nhật trạng thái.")};
$("#orders").onclick=async e=>{if(!e.target.matches("[data-del]"))return;if(!confirm("Xóa hẳn đơn này? Không khôi phục được."))return;await call("/rest/v1/orders?id=eq."+Number(e.target.closest(".order").dataset.id),{method:"DELETE"});loadOrders()};
$("#reload").onclick=loadOrders;
$("#csv").onclick=()=>{
  // Dấu ' đứng đầu chặn công thức độc hại khi mở bằng Excel
  const cell=v=>{let s=String(v??"");if(/^[=+\-@\t\r]/.test(s))s="'"+s;return '"'+s.replace(/"/g,'""')+'"'};
  const rows=[["Mã","Ngày","Họ tên","Điện thoại","Email","Địa chỉ","Liên lạc","Thanh toán","Sản phẩm","Tổng","Trạng thái","Ghi chú"],...orders.map(o=>[o.code,new Date(o.created_at).toLocaleString("vi-VN"),o.name,o.phone,o.email,o.address,o.contact_method,o.payment_method,o.items.map(i=>i.name+" x"+i.qty).join("; "),o.total,o.status,o.note])];
  const a=document.createElement("a");a.href=URL.createObjectURL(new Blob(["﻿"+rows.map(r=>r.map(cell).join(",")).join("\r\n")],{type:"text/csv"}));a.download="don-hang.csv";a.click();URL.revokeObjectURL(a.href);
};
function pform(p){
  const f=(n,l,v,x="")=>'<label>'+l+'<input name="'+n+'" value="'+esc(v)+'" '+x+'></label>';
  return '<form class="box pf" data-new="'+(!p.id)+'">'+f("id","Mã (chữ thường, số, gạch ngang)",p.id,p.id?"readonly":'required pattern="[a-z0-9\\-]{1,40}"')+f("name","Tên",p.name,"required maxlength=120")+f("grade","Khối lớp",p.grade)+f("price","Giá (đồng, để trống = Liên hệ)",p.price,'type="number" min="0" step="1000"')+f("status","Nhãn trạng thái",p.status)+f("image","Ảnh (liên kết https://, để trống dùng hình mặc định)",p.image,'type="url" pattern="https://.*"')+f("sort","Thứ tự",p.sort,'type="number"')+'<label>Mô tả<textarea name="description" rows="3">'+esc(p.description)+'</textarea></label><label class="ck"><input type="checkbox" name="active"'+(p.active!==false?' checked':'')+'> Đang hiển thị</label><div class="prod-f"><button class="btn">Lưu</button><button type="button" class="btn line" data-del>Xóa</button></div></form>';
}
async function loadProducts(){const l=await call("/rest/v1/products?select=*&order=sort.asc");$("#plist").innerHTML=l.map(pform).join("")}
$("#add").onclick=()=>$("#plist").insertAdjacentHTML("afterbegin",pform({sort:0}));
$("#plist").addEventListener("submit",async e=>{
  e.preventDefault();const f=e.target,d=Object.fromEntries(new FormData(f));
  d.price=d.price===""?null:Number(d.price);d.sort=Number(d.sort||0);d.active=f.elements.active.checked;
  if(f.dataset.new==="true")await call("/rest/v1/products",{method:"POST",body:d});
  else await call("/rest/v1/products?id=eq."+encodeURIComponent(d.id),{method:"PATCH",body:d});
  say("Đã lưu sản phẩm "+d.name+".");loadProducts();
});
$("#plist").addEventListener("click",async e=>{
  if(!e.target.matches("[data-del]"))return;const f=e.target.closest("form");
  if(f.dataset.new==="true"){f.remove();return}
  if(!confirm("Xóa hẳn sản phẩm này? (Có thể bỏ chọn 'Đang hiển thị' để ẩn thay vì xóa.)"))return;
  await call("/rest/v1/products?id=eq."+encodeURIComponent(f.elements.id.value),{method:"DELETE"});loadProducts();
});
async function loadSettings(){const r=await call("/rest/v1/settings?select=data&id=eq.1");const d=(r[0]&&r[0].data)||{};for(const el of $("#sform").elements)if(el.name)el.value=d[el.name]||""}
$("#sform").onsubmit=async e=>{e.preventDefault();await call("/rest/v1/settings",{method:"POST",prefer:"resolution=merge-duplicates",body:{id:1,data:Object.fromEntries(new FormData(e.target))}});say("Đã lưu thông tin cửa hàng.")};
$("#pw").onsubmit=async e=>{e.preventDefault();await call("/auth/v1/user",{method:"PUT",body:{password:e.target.password.value}});e.target.reset();say("Đã đổi mật khẩu.")};
$("#tabs").onclick=e=>{const b=e.target.closest(".chip");if(!b)return;say("");[...$("#tabs").children].forEach(x=>x.setAttribute("aria-pressed",x===b));document.querySelectorAll("[data-s]").forEach(s=>s.hidden=s.dataset.s!==b.dataset.t)};
$("#loginForm").onsubmit=async e=>{
  e.preventDefault();say("Đang đăng nhập…");
  try{const r=await API.req("/auth/v1/token?grant_type=password",{method:"POST",body:Object.fromEntries(new FormData(e.target))});
    token=r.access_token;try{sessionStorage.setItem("hb_admin",token)}catch(x){}e.target.reset();await enter();
  }catch(err){say("Không đăng nhập được: "+err.message,true)}
};
$("#logout").onclick=e=>{e.preventDefault();API.req("/auth/v1/logout",{method:"POST",token}).catch(()=>{});signOut();say("Đã đăng xuất.")};
if(!API.ready)$("#setup").hidden=false;
else{try{token=sessionStorage.getItem("hb_admin")||""}catch(e){}if(token)enter().catch(()=>{});else $("#login").hidden=false}
