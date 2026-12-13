const $=id=>document.getElementById(id),KEY="ss_local_products_v1",DROP="ss_local_drop_v1";
let db=null,user=null,localMode=true,items=[];
function esc(v){return String(v==null?"":v).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]))}
function money(n){return new Intl.NumberFormat("en-US",{style:"currency",currency:"USD"}).format(Number(n)||0)}
function localRead(k,d){try{return JSON.parse(localStorage.getItem(k)||"null")??d}catch{return d}}
function message(id,s){$(id).textContent=s}
function render(){
 $("statProducts").textContent=items.length;$("statUnits").textContent=items.reduce((n,p)=>n+Number(p.stock||0),0);$("statValue").textContent=money(items.reduce((n,p)=>n+Number(p.price||0)*Number(p.stock||0),0));$("statMargin").textContent=money(items.reduce((n,p)=>n+Math.max(0,Number(p.price||0)-Number(p.cost||0))*Number(p.stock||0),0));
 $("inventoryBody").innerHTML=items.length?items.map(p=>'<tr><td>'+esc(p.name)+'<br><small>'+esc(p.brand)+'</small></td><td>'+esc(p.category)+'</td><td>'+money(p.price)+'</td><td>'+Number(p.stock||0)+'</td><td><button data-edit="'+esc(p.id)+'">Edit</button><button data-delete="'+esc(p.id)+'">Delete</button></td></tr>').join(""):'<tr><td colspan="5">No products yet. Add your first real item.</td></tr>';
 $("inventoryBody").querySelectorAll("[data-edit]").forEach(b=>b.onclick=()=>edit(b.dataset.edit));$("inventoryBody").querySelectorAll("[data-delete]").forEach(b=>b.onclick=()=>remove(b.dataset.delete));
}
async function remoteLoad(){
 const pr=await db.from("products").select("*").order("created_at",{ascending:false});if(pr.error){message("healthMessage","Could not load inventory: "+pr.error.message);return}
 items=pr.data||[];render();
 const o=await db.from("orders").select("order_number,status,amount,created_at").order("created_at",{ascending:false}).limit(100);const orders=o.data||[];$("statOrders").textContent=orders.length;const paid=orders.filter(x=>["paid","shipped","delivered","completed"].includes(String(x.status||"").toLowerCase()));$("statSales").textContent=money(paid.reduce((n,x)=>n+Number(x.amount||0),0));
 $("ordersBody").innerHTML=orders.length?o.data.map(x=>'<tr><td>'+esc(x.order_number)+'</td><td>'+esc(x.status)+'</td><td>'+money(x.amount)+'</td></tr>').join(""):'<tr><td colspan="3">No orders yet.</td></tr>';
 const d=await db.from("drops").select("*").order("release_at",{ascending:false}).limit(1).maybeSingle();if(d.data){$("dropTitle").value=d.data.title||"";$("dropDescription").value=d.data.description||"";$("dropDate").value=d.data.release_at?new Date(d.data.release_at).toISOString().slice(0,16):"";$("dropPublished").checked=!!d.data.published}
}
async function access(){
 if(!db)return;
 if(!user){$("adminApp").classList.add("hidden");$("loginCard").classList.remove("hidden");$("denied").classList.add("hidden");$("adminSignOut").classList.add("hidden");return}
 const r=await db.from("profiles").select("role").eq("id",user.id).maybeSingle();
 if(r.error||r.data?.role!=="admin"){$("adminApp").classList.add("hidden");$("loginCard").classList.add("hidden");$("denied").classList.remove("hidden");$("adminSignOut").classList.remove("hidden");return}
 $("loginCard").classList.add("hidden");$("denied").classList.add("hidden");$("adminApp").classList.remove("hidden");$("adminSignOut").classList.remove("hidden");await remoteLoad();message("healthMessage","Database connected. Admin permission verified. Checkout and payments remain disabled.");
}
function edit(id){
 const p=items.find(x=>String(x.id)===String(id));if(!p)return;
 $("productId").value=p.id;$("pName").value=p.name||"";$("pBrand").value=p.brand||"";$("pCategory").value=p.category||"Streetwear";$("pType").value=p.type||"";$("pColor").value=p.color||"";$("pSizes").value=(p.sizes||[]).join(", ");$("pPrice").value=p.price||0;$("pCost").value=p.cost||"";$("pStock").value=p.stock||0;$("pImage").value=p.image_url||"";$("pDescription").value=p.description||"";$("pChart").value=JSON.stringify(p.size_chart||[],null,2);$("pFeatured").checked=!!p.featured;$("pAvailable").checked=p.available!==false;$("pImageFile").value="";$("formTitle").textContent="Edit product.";window.scrollTo({top:250,behavior:"smooth"});
}
function resetForm(){$("productForm").reset();$("productId").value="";$("pStock").value=1;$("pAvailable").checked=true;$("formTitle").textContent="Add a product."}
async function saveProduct(e){
 e.preventDefault();let chart=[];try{chart=$("pChart").value.trim()?JSON.parse($("pChart").value):[];if(!Array.isArray(chart))throw Error("Size chart must be a JSON array.");}catch(err){message("productMessage","Size chart error: "+err.message);return}
 let imageUrl=$("pImage").value.trim()||null;const file=$("pImageFile").files[0];if(file){if(!file.type.startsWith("image/")||file.size>5*1024*1024){message("productMessage","Choose an image under 5 MB.");return}if(localMode){imageUrl=await new Promise((resolve,reject)=>{const reader=new FileReader();reader.onload=()=>resolve(reader.result);reader.onerror=()=>reject(Error("Could not read image."));reader.readAsDataURL(file)});}else{const safe=file.name.replace(/[^a-zA-Z0-9._-]/g,"-");const path="products/"+Date.now()+"-"+safe;const uploaded=await db.storage.from("product-images").upload(path,file,{upsert:true,contentType:file.type});if(uploaded.error){message("productMessage","Photo upload failed: "+uploaded.error.message);return}imageUrl=db.storage.from("product-images").getPublicUrl(path).data.publicUrl;}}
 const data={name:$("pName").value.trim(),brand:$("pBrand").value.trim(),category:$("pCategory").value,type:$("pType").value.trim(),color:$("pColor").value.trim(),sizes:$("pSizes").value.split(",").map(x=>x.trim()).filter(Boolean),price:Number($("pPrice").value),cost:$("pCost").value?Number($("pCost").value):null,stock:Number($("pStock").value),image_url:imageUrl,description:$("pDescription").value.trim(),size_chart:chart,featured:$("pFeatured").checked,available:$("pAvailable").checked};
 if(data.price<0||data.stock<0){message("productMessage","Price and stock cannot be negative.");return}
 const id=$("productId").value;
 if(localMode){
  if(id){items=items.map(p=>String(p.id)===id?{...p,...data}:p)}else items.unshift({id:"local-"+Date.now(),...data,created_at:new Date().toISOString()});
  localStorage.setItem(KEY,JSON.stringify(items));message("productMessage","Saved in this browser only. It will appear in this browser’s storefront preview, not to other visitors.");render();resetForm();return;
 }
 const res=id?await db.from("products").update(data).eq("id",id):await db.from("products").insert(data);
 if(res.error){message("productMessage","Save failed: "+res.error.message);return}
 message("productMessage","Product saved to the shared store.");resetForm();await remoteLoad();
}
async function remove(id){
 if(!confirm("Delete this product?"))return;
 if(localMode){items=items.filter(p=>String(p.id)!==String(id));localStorage.setItem(KEY,JSON.stringify(items));render();return}
 const r=await db.from("products").delete().eq("id",id);if(r.error){message("productMessage","Delete failed: "+r.error.message);return}await remoteLoad();
}
async function saveDrop(e){
 e.preventDefault();const row={title:$("dropTitle").value.trim()||"Next drop",description:$("dropDescription").value.trim(),release_at:$("dropDate").value?new Date($("dropDate").value).toISOString():null,published:$("dropPublished").checked};
 if(localMode){localStorage.setItem(DROP,JSON.stringify(row));message("dropMessage","Drop saved in this browser only; it won’t update the public site until the shared database is connected.");return}
 const old=await db.from("drops").select("id").limit(1).maybeSingle();const r=old.data?await db.from("drops").update(row).eq("id",old.data.id):await db.from("drops").insert(row);
 message("dropMessage",r.error?"Could not save drop: "+r.error.message:"Drop calendar updated."); 
}
async function init(){
 $("productForm").onsubmit=saveProduct;$("resetForm").onclick=resetForm;$("dropForm").onsubmit=saveDrop;
 const c=window.STORE_CONFIG||{};
 if(!c.supabaseUrl||!c.supabaseAnonKey){items=localRead(KEY,[]);render();$("statOrders").textContent="—";$("statSales").textContent=money(0);message("healthMessage","Local preview only. Shared inventory, secure accounts, order data, drop publishing and customer signups need a connected Supabase project.");return}
 localMode=false;$("modeNotice").classList.remove("warning");$("modeNotice").textContent="Shared database mode is configured. Sign in with an account that has the admin role.";
 try{const m=await import("https://esm.sh/@supabase/supabase-js@2");db=m.createClient(c.supabaseUrl,c.supabaseAnonKey);const s=await db.auth.getSession();user=s.data.session?.user||null;db.auth.onAuthStateChange((_e,sess)=>{user=sess?.user||null;access()});$("adminLoginForm");await access();}
 catch(e){$("adminApp").classList.add("hidden");$("loginCard").classList.remove("hidden");message("loginMessage","Could not connect. Check config.js and the Supabase setup.");}
 $("adminSignOut").onclick=async()=>{if(db)await db.auth.signOut();user=null;access()};
 $("loginForm").onsubmit=async e=>{e.preventDefault();if(!db)return;const r=await db.auth.signInWithPassword({email:$("adminEmail").value,password:$("adminPassword").value});message("loginMessage",r.error?r.error.message:"Signed in.");if(!r.error){user=r.data.user;await access()}};
}
init();
