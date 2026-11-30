/* Gọi Supabase qua REST, không cần thư viện ngoài */
const API=(()=>{
  const C=window.HB_CONFIG||{},url=(C.supabaseUrl||"").replace(/\/+$/,""),key=C.supabaseKey||"";
  const ready=!!(url&&key);
  async function req(path,{method="GET",body,token,prefer}={}){
    const h={apikey:key};
    if(token)h.Authorization="Bearer "+token;else if(key.startsWith("eyJ"))h.Authorization="Bearer "+key;
    if(body!==undefined)h["Content-Type"]="application/json";
    if(prefer)h.Prefer=prefer;
    const r=await fetch(url+path,{method,headers:h,body:body===undefined?undefined:JSON.stringify(body)});
    const text=await r.text();let data=null;try{data=text?JSON.parse(text):null}catch(e){}
    if(!r.ok){const err=new Error((data&&(data.message||data.msg||data.error_description))||("Lỗi "+r.status));err.status=r.status;throw err}
    return data;
  }
  let productsP=null;
  async function products(){
    if(productsP)return productsP;
    return productsP=(async()=>{
      if(ready)try{return await req("/rest/v1/products?select=*&active=eq.true&order=sort.asc")}catch(e){console.warn(e)}
      return HB_DEFAULTS.products;
    })();
  }
  async function settings(){
    if(ready)try{const r=await req("/rest/v1/settings?select=data&id=eq.1");if(r&&r[0])return{...HB_DEFAULTS.settings,...r[0].data}}catch(e){console.warn(e)}
    return HB_DEFAULTS.settings;
  }
  return{ready,req,products,settings,createOrder:p=>req("/rest/v1/rpc/create_order",{method:"POST",body:{payload:p}})};
})();
