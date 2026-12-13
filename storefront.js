const $ = id => document.getElementById(id);
const KEY = {cart:"ss_cart_v2",wishlist:"ss_wishlist_v2",recent:"ss_recent_v2",localProducts:"ss_local_products_v1",localDrop:"ss_local_drop_v1"};
let supabase=null,currentUser=null,products=[],activeCategory="All",activeFilters={},selectedProduct=null,selectedSize="";
let cart=read(KEY.cart,[]),wishlist=read(KEY.wishlist,[]),recent=read(KEY.recent,[]);
function read(k,d){try{return JSON.parse(localStorage.getItem(k)||"null")??d}catch{return d}}
function write(k,v){localStorage.setItem(k,JSON.stringify(v))}
function esc(v){return String(v==null?"":v).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]))}
function money(v){return new Intl.NumberFormat("en-US",{style:"currency",currency:window.STORE_CONFIG?.currency||"USD"}).format(Number(v)||0)}
function toast(s){$("toast").textContent=s;$("toast").classList.add("show");setTimeout(()=>$("toast").classList.remove("show"),2300)}
function modalOpen(id){$(id).classList.add("open")}
function modalClose(id){$(id).classList.remove("open")}
function panelOpen(id){document.querySelectorAll(".side-panel.open").forEach(x=>x.classList.remove("open"));$("globalOverlay").classList.add("open");$(id).classList.add("open")}
function panelClose(){document.querySelectorAll(".side-panel.open").forEach(x=>x.classList.remove("open"));$("globalOverlay").classList.remove("open")}
async function connect(){
 const c=window.STORE_CONFIG||{};
 if(!c.supabaseUrl||!c.supabaseAnonKey)return;
 try{const m=await import("https://esm.sh/@supabase/supabase-js@2");supabase=m.createClient(c.supabaseUrl,c.supabaseAnonKey);const s=await supabase.auth.getSession();currentUser=s.data.session?.user||null;supabase.auth.onAuthStateChange((event,session)=>{currentUser=session?.user||null;renderAccount()});}
 catch(e){console.error(e);toast("Online services unavailable.")}
}
function productPrice(p){return money(p.price)}
function filteredProducts(){
 let list=products.filter(p=>p.available!==false&&Number(p.stock||0)>0);
 list=list.filter(p=>(activeCategory==="All"||p.category===activeCategory)&&(!activeFilters.brand||p.brand===activeFilters.brand)&&(!activeFilters.type||p.type===activeFilters.type)&&(!activeFilters.size||(p.sizes||[]).includes(activeFilters.size))&&(!activeFilters.color||p.color===activeFilters.color)&&(!activeFilters.max||Number(p.price)<=Number(activeFilters.max)));
 if(activeFilters.search){const q=activeFilters.search.toLowerCase();list=list.filter(p=>[p.name,p.brand,p.category,p.type,p.color].join(" ").toLowerCase().includes(q))}
 if(activeFilters.sort==="low")list.sort((a,b)=>a.price-b.price);
 if(activeFilters.sort==="high")list.sort((a,b)=>b.price-a.price);
 if(activeFilters.sort==="recent")list.sort((a,b)=>new Date(b.created_at||0)-new Date(a.created_at||0));
 if(activeFilters.sort==="featured")list.sort((a,b)=>Number(Boolean(b.featured))-Number(Boolean(a.featured)));
 return list;
}
function cardHtml(p){
 const saved=wishlist.includes(String(p.id));
 return '<article class="product-card"><div class="product-image" data-product="'+esc(p.id)+'">'+(p.image_url?'<img src="'+esc(p.image_url)+'" alt="'+esc(p.name)+'" loading="lazy">':'<div class="product-placeholder">PRODUCT IMAGE</div>')+'<span class="product-tag">'+(String(p.description||"").startsWith("DEMO PRODUCT —")?"TEST SAMPLE":esc(p.category||"NEW"))+'</span><button class="save-heart '+(saved?"saved":"")+'" data-wish="'+esc(p.id)+'" aria-label="Save item">'+(saved?"♥":"♡")+'</button></div><div class="product-meta"><span class="product-brand">'+esc(p.brand||p.category||"809")+'</span><h3 class="product-name">'+esc(p.name)+'</h3><span class="product-price">'+productPrice(p)+'</span><div class="product-actions"><button data-view="'+esc(p.id)+'">View details</button><button class="secondary" data-add="'+esc(p.id)+'">Quick add +</button></div></div></article>';
}
function renderProducts(){
 const list=filteredProducts();
 $("resultCount").textContent=list.length+" "+(list.length===1?"piece":"pieces");
 $("emptyState").classList.toggle("hide",list.length>0);$("productGrid").classList.toggle("hide",list.length===0);
 $("catalogIntro").textContent=products.length?"Explore the current selection. Refine the edit with filters.":"The first pieces are being prepared. Real products will appear here when the collection is ready.";
 $("productGrid").innerHTML=list.map(cardHtml).join("");
 $("productGrid").querySelectorAll("[data-product],[data-view]").forEach(b=>b.onclick=()=>openProduct(b.dataset.product||b.dataset.view));
 $("productGrid").querySelectorAll("[data-wish]").forEach(b=>b.onclick=e=>{e.stopPropagation();toggleWishlist(b.dataset.wish)});
 $("productGrid").querySelectorAll("[data-add]").forEach(b=>b.onclick=e=>{e.stopPropagation();const p=products.find(x=>String(x.id)===b.dataset.add);if(p)(p.sizes||[]).length?openProduct(p.id):addToCart(p,"One size")});
}
function setCategory(c){
 activeCategory=c;document.querySelectorAll(".tab").forEach(b=>b.classList.toggle("active",b.dataset.category===c));
 $("catalogHeading").textContent=c==="All"?"New arrivals.":c+".";
 renderProducts();$("new-arrivals").scrollIntoView({behavior:"smooth"});
}
function fillFilters(){
 [["filterBrand","brand"],["filterType","type"],["filterColor","color"]].forEach(pair=>{
  const el=$(pair[0]),current=el.value;el.innerHTML='<option value="">All '+pair[1]+'s</option>';
  [...new Set(products.map(p=>p[pair[1]]).filter(Boolean))].sort().forEach(v=>el.add(new Option(v,v)));el.value=current;
 });
}
function openProduct(id){
 const p=products.find(x=>String(x.id)===String(id));if(!p)return;
 selectedProduct=p;selectedSize="";
 recent=[String(id),...recent.filter(x=>x!==String(id))].slice(0,8);write(KEY.recent,recent);renderRecently();
 const sizes=p.sizes||[],sold=p.available===false||Number(p.stock||0)<=0;
 let html='<div class="product-detail"><div class="product-detail-image">'+(p.image_url?'<img src="'+esc(p.image_url)+'" alt="'+esc(p.name)+'">':'<div class="product-placeholder">PRODUCT IMAGE</div>')+'</div><div class="product-detail-copy"><span class="product-brand">'+esc(p.brand||p.category)+'</span><h2>'+esc(p.name)+'</h2><div class="detail-price">'+productPrice(p)+'</div><p>'+esc(p.description||"Product details and condition notes will be added by the store.")+'</p><span class="detail-label">Available sizes</span><div class="size-options">'+(sizes.length?sizes.map(s=>'<button class="size-option" data-size="'+esc(s)+'">'+esc(s)+'</button>').join(""):'<span class="product-brand">One size / size not specified</span>')+'</div><span class="detail-label">Availability</span><p>'+(sold?"Currently unavailable":Number(p.stock)+" in stock")+'</p><button class="button button-dark" id="detailAdd" '+(sold?"disabled":"")+'>'+(sold?"Currently unavailable":"Add to bag ↗")+'</button>'+(sold?'<button class="button button-outline" id="notifyStock">Notify me when available</button>':'')+(p.category==="Sneakers / Shoes"?'<p class="detail-help">Sizes shown use US men’s sizing. These are demo size options only; confirm real stock by size before listing for sale.</p>':'<a class="detail-help" href="#fit-guide" id="detailSizeGuide">Need help with sizing? Open the Size Finder.</a>')+'</div></div>';
 $("productDetails").innerHTML=html;
 $("productDetails").querySelectorAll("[data-size]").forEach(b=>b.onclick=()=>{$("productDetails").querySelectorAll("[data-size]").forEach(x=>x.classList.remove("selected"));b.classList.add("selected");selectedSize=b.dataset.size});
 $("detailAdd").onclick=()=>{if(sizes.length&&!selectedSize){toast("Choose a size first.");return}addToCart(p,selectedSize||"One size");modalClose("productModal")};
 const sizeGuide=$("detailSizeGuide");if(sizeGuide)sizeGuide.onclick=()=>{modalClose("productModal");$("sizeProduct").value=String(p.id);$("sizeCategory").value=p.type||"T-Shirts";modalOpen("sizeModal")};
 if(sold)$("notifyStock").onclick=()=>notifyStock(p,selectedSize||"Any size");
 modalOpen("productModal");
}
function renderRecently(){
 const list=recent.map(id=>products.find(p=>String(p.id)===id)).filter(Boolean).slice(0,4);
 $("recentSection").classList.toggle("hide",!list.length);
 $("recentGrid").innerHTML=list.map(p=>'<div class="mini-product" data-mini="'+esc(p.id)+'">'+(p.image_url?'<img src="'+esc(p.image_url)+'" alt="'+esc(p.name)+'" loading="lazy">':'<div class="product-placeholder" style="aspect-ratio:1/1.2;background:#eee">PRODUCT</div>')+'<p>'+esc(p.name)+' · '+productPrice(p)+'</p></div>').join("");
 $("recentGrid").querySelectorAll("[data-mini]").forEach(x=>x.onclick=()=>openProduct(x.dataset.mini));
}
function addToCart(p,size){
 const key=String(p.id)+"|"+size,found=cart.find(x=>x.key===key);
 if(found)found.qty++;else cart.push({key:key,id:String(p.id),name:p.name,brand:p.brand,price:Number(p.price),qty:1,size:size,image_url:p.image_url||""});
 write(KEY.cart,cart);renderCart();toast("Added to your bag.");panelOpen("bagPanel");
}
function changeQty(key,qty){const item=cart.find(x=>x.key===key);if(!item)return;item.qty=qty;if(qty<=0)cart=cart.filter(x=>x.key!==key);write(KEY.cart,cart);renderCart()}
function renderCart(){
 const qty=cart.reduce((n,x)=>n+x.qty,0),subtotal=cart.reduce((n,x)=>n+x.price*x.qty,0);
 $("bagCount").textContent=qty;$("bagPanelCount").textContent="("+qty+")";
 if(!cart.length){$("bagContent").innerHTML='<div class="empty-panel"><h4>Your bag is empty.</h4><p>The collection is being prepared. Your next favourite piece will have a place here.</p><button class="button button-dark" id="continueShopping">Continue exploring ↗</button></div>';$("continueShopping").onclick=panelClose;return}
 let html=cart.map(i=>'<div class="cart-row"><div class="cart-thumb">'+(i.image_url?'<img src="'+esc(i.image_url)+'" alt="">':"ITEM")+'</div><div><h4>'+esc(i.name)+'</h4><small>'+esc(i.size)+' · '+money(i.price)+'</small><div class="qty-control"><button data-minus="'+esc(i.key)+'">−</button><span>'+i.qty+'</span><button data-plus="'+esc(i.key)+'">+</button><button data-remove="'+esc(i.key)+'">×</button></div></div><strong>'+money(i.price*i.qty)+'</strong></div>').join("");
 html+='<div class="cart-summary"><div><span>Subtotal</span><b>'+money(subtotal)+'</b></div><button class="button button-dark" disabled style="opacity:.55;cursor:not-allowed">Checkout — coming soon</button><p>Payments are not enabled yet. No order or payment can be placed from this preview.</p></div>';$("bagContent").innerHTML=html;
 $("bagContent").querySelectorAll("[data-minus]").forEach(b=>b.onclick=()=>changeQty(b.dataset.minus,(cart.find(x=>x.key===b.dataset.minus)?.qty||1)-1));
 $("bagContent").querySelectorAll("[data-plus]").forEach(b=>b.onclick=()=>changeQty(b.dataset.plus,(cart.find(x=>x.key===b.dataset.plus)?.qty||0)+1));
 $("bagContent").querySelectorAll("[data-remove]").forEach(b=>b.onclick=()=>changeQty(b.dataset.remove,0));
}
async function toggleWishlist(id){
 const k=String(id);wishlist=wishlist.includes(k)?wishlist.filter(x=>x!==k):[k,...wishlist];write(KEY.wishlist,wishlist);$("wishlistCount").textContent=wishlist.length;renderProducts();renderWishlist();
 if(supabase&&currentUser){if(wishlist.includes(k))await supabase.from("wishlists").upsert({user_id:currentUser.id,product_id:k});else await supabase.from("wishlists").delete().eq("user_id",currentUser.id).eq("product_id",k);}
}
function renderWishlist(){
 const list=wishlist.map(id=>products.find(p=>String(p.id)===id)).filter(Boolean);
 $("wishlistContent").innerHTML=list.length?list.map(p=>'<div class="saved-row">'+(p.image_url?'<img src="'+esc(p.image_url)+'" alt="">':'<div class="cart-thumb">ITEM</div>')+'<div><b>'+esc(p.name)+'</b><small>'+productPrice(p)+'</small><button class="text-link" data-open-saved="'+esc(p.id)+'">View piece</button></div><button data-unsave="'+esc(p.id)+'">×</button></div>').join(""):'<div class="empty-panel"><h4>No saved pieces yet.</h4><p>Tap the heart on any item to keep it close.</p></div>';
 $("wishlistContent").querySelectorAll("[data-open-saved]").forEach(b=>b.onclick=()=>openProduct(b.dataset.openSaved));$("wishlistContent").querySelectorAll("[data-unsave]").forEach(b=>b.onclick=()=>toggleWishlist(b.dataset.unsave));
}
async function notifyStock(p,size){
 const email=prompt("Enter your email for a back-in-stock notification:");if(!email||!email.includes("@"))return;
 if(!supabase){toast("Stock alerts activate after online services are connected.");return}
 const r=await supabase.from("back_in_stock_requests").insert({product_id:p.id,email:email.trim().toLowerCase(),size:size});
 toast(r.error?"Could not save your request.":"Request saved for this item.");
}
async function sendWelcomeEmail(user){
 if(!supabase||!user?.id||!user.email_confirmed_at)return {status:"confirmation_required"};
 const {data,error}=await supabase.functions.invoke("send-welcome-email",{body:{user_id:user.id}});
 if(error)throw error;
 if(data?.status==="email_sent")toast("Your 809 welcome ticket is on its way.");
 return data;
}
function showAuth(mode){
 const signup=mode==="signup";
 const identityFields=signup
  ? "<div class='auth-fields-pair'><label class='auth-field'><span>First name</span><input id='authFirstName' name='given-name' maxlength='50' required autocomplete='given-name' placeholder='Your first name'></label><label class='auth-field'><span>Last name</span><input id='authLastName' name='family-name' maxlength='50' required autocomplete='family-name' placeholder='Your last name'></label></div><label class='auth-field'><span>Phone number</span><input id='authPhone' name='tel' type='tel' inputmode='tel' minlength='7' maxlength='24' pattern='[+0-9(). -]{7,24}' required autocomplete='tel' placeholder='+1 (555) 000-0000'></label>"
  : "";
 const passwordFields=signup
  ? "<div class='auth-fields-pair'><label class='auth-field'><span>Password</span><input id='authPassword' type='password' minlength='8' required autocomplete='new-password' placeholder='At least 8 characters'></label><label class='auth-field'><span>Confirm password</span><input id='authPasswordConfirm' type='password' minlength='8' required autocomplete='new-password' placeholder='Enter it again'></label></div>"
  : "<label class='auth-field'><span>Password</span><input id='authPassword' type='password' required autocomplete='current-password' placeholder='Your password'></label>";
 $("accountContent").innerHTML=
  "<section class='auth-shell'>"+
   "<div class='auth-intro'><p class='eyebrow'>809 MEMBERSHIP</p><h4>"+(signup?"Create your account.":"Welcome back.")+"</h4><p>"+(signup?"A place to keep your saved pieces, preferences and order updates together.":"Sign in to see your saved pieces and account details.")+"</p></div>"+
   "<div class='auth-tabs' aria-label='Account options'><button type='button' data-auth='signin' class='"+(mode==="signin"?"active":"")+"'>Sign in</button><button type='button' data-auth='signup' class='"+(signup?"active":"")+"'>Create account</button></div>"+
   "<form id='authForm' class='auth-form' novalidate>"+
    identityFields+
    "<label class='auth-field'><span>Email address</span><input id='authEmail' name='email' type='email' required autocomplete='email' placeholder='you@example.com'></label>"+
    passwordFields+
    (signup?"<p class='auth-footnote'>Your details help us keep your account and order updates together. Shipping address can be added when checkout is available.</p>":"")+
    "<button class='button button-dark auth-submit' id='authSubmit' type='submit'>"+(signup?"Create 809 account":"Sign in to 809")+"</button>"+
   "</form><p class='auth-message' id='authMessage' role='status' aria-live='polite'></p>"+
   "<p class='auth-legal'>By creating an account, you agree to use accurate contact details for account-related updates.</p>"+
  "</section>";
 $("accountContent").querySelectorAll("[data-auth]").forEach(b=>b.onclick=()=>showAuth(b.dataset.auth));
 $("authForm").onsubmit=async e=>{
  e.preventDefault();
  if(!supabase){$("authMessage").textContent="Account services are temporarily unavailable. Please try again later.";return}
  const email=$("authEmail").value.trim().toLowerCase();
  const password=$("authPassword").value;
  const submit=$("authSubmit");
  const message=$("authMessage");
  if(signup){
   const firstName=$("authFirstName").value.trim();
   const lastName=$("authLastName").value.trim();
   const phone=$("authPhone").value.trim();
   const confirmPassword=$("authPasswordConfirm").value;
   if(!firstName||!lastName||!phone){message.textContent="Please complete your name and phone number.";return}
   if(password!==confirmPassword){message.textContent="The passwords do not match. Please check them and try again.";return}
   if(password.length<8){message.textContent="Choose a password with at least 8 characters.";return}
   const fullName=firstName+" "+lastName;
   submit.disabled=true;submit.textContent="Creating account…";
   try{
    const r=await supabase.auth.signUp({email,password,options:{data:{full_name:fullName,first_name:firstName,last_name:lastName,phone}}});
    if(r.error){message.textContent=r.error.message;return}
    currentUser=r.data.session?(r.data.user||null):null;
    if(r.data.session&&currentUser){
     toast("Your 809 account is ready.");
     await renderAccount();
    }else{
     message.textContent="Your account has been created. Check your inbox for the verification email, then return here to sign in. The 10% welcome email will be configured separately.";
    }
   }catch(err){
    console.error("809 signup:",err);
    if($("authMessage"))$("authMessage").textContent="We could not create the account right now. Please try again.";
   }finally{
    if($("authSubmit")){$("authSubmit").disabled=false;$("authSubmit").textContent="Create 809 account";}
   }
  }else{
   submit.disabled=true;submit.textContent="Signing in…";
   try{
    const r=await supabase.auth.signInWithPassword({email,password});
    if(r.error){message.textContent=r.error.message;return}
    currentUser=r.data.user||null;
    toast("Welcome back to 809.");
    await renderAccount();
   }catch(err){
    console.error("809 sign in:",err);
    if($("authMessage"))$("authMessage").textContent="We could not sign you in right now. Please try again.";
   }finally{
    if($("authSubmit")){$("authSubmit").disabled=false;$("authSubmit").textContent="Sign in to 809";}
   }
  }
 };
}
async function renderAccount(){
 if(!supabase){$("accountContent").innerHTML="<div class='empty-panel'><h4>Account access is unavailable.</h4><p>Please try again in a moment.</p></div>";return}
 if(!currentUser){showAuth("signin");return}
 const meta=currentUser.user_metadata||{};
 const displayName=esc(meta.full_name||currentUser.email||"809 member");
 const email=esc(currentUser.email||"");
 const phone=esc(meta.phone||"Not provided");
 const r=await supabase.from("orders").select("order_number,amount,status,tracking_number,created_at").eq("user_id",currentUser.id).order("created_at",{ascending:false});
 const list=r.error?[]:(r.data||[]);
 const orders=list.length?list.map(o=>"<div class='saved-row'><div><b>"+esc(o.order_number||"Order")+"</b><small>"+esc(o.status||"Processing")+" · "+new Date(o.created_at).toLocaleDateString()+"</small><small>"+esc(o.tracking_number||"Tracking not assigned")+"</small></div><strong>"+money(o.amount)+"</strong></div>").join(""):"<p class='search-hint'>Your order history will appear here when 809 begins processing orders.</p>";
 $("accountContent").innerHTML=
  "<section class='account-member'>"+
   "<div class='account-member-heading'><div><p class='eyebrow'>809 MEMBER ACCOUNT</p><h4>Good to see you, "+displayName+".</h4></div><span class='member-mark'>809</span></div>"+
   "<div class='account-profile-grid'><div><span>EMAIL ADDRESS</span><b>"+email+"</b></div><div><span>PHONE NUMBER</span><b>"+phone+"</b></div></div>"+
   "<div class='account-orders'><div class='account-section-heading'><p class='eyebrow'>YOUR ACTIVITY</p><h5>Order history</h5></div>"+orders+"</div>"+
   "<button class='button button-outline account-signout' id='signOut'>Sign out</button>"+
  "</section>";
 $("signOut").onclick=async()=>{await supabase.auth.signOut();currentUser=null;renderAccount()};
}
async function renderOrders(){
 if(!supabase||!currentUser){$("orderContent").innerHTML='<div class="empty-panel"><h4>Sign in to track orders.</h4><p>Order details are private to your customer account. Sign in to see order status and tracking information.</p><button class="button button-dark" id="orderSignIn">Open account</button></div>';$("orderSignIn").onclick=()=>{modalClose("orderModal");modalOpen("accountModal");renderAccount()};return}
 const r=await supabase.from("orders").select("order_number,status,tracking_number,created_at,amount").eq("user_id",currentUser.id).order("created_at",{ascending:false});
 $("orderContent").innerHTML=r.error?'<p class="search-hint">Order status is unavailable.</p>':(r.data||[]).length?r.data.map(o=>'<div class="saved-row"><div><b>'+esc(o.order_number)+'</b><small>'+esc(o.status)+' · '+new Date(o.created_at).toLocaleDateString()+'</small><small>'+esc(o.tracking_number||"Tracking not assigned")+'</small></div><strong>'+money(o.amount)+'</strong></div>').join(""):'<div class="empty-panel"><h4>No orders yet.</h4><p>Your order updates will appear here.</p></div>';
}
function searchResults(q){
 const query=q.trim().toLowerCase(),list=query?products.filter(p=>[p.name,p.brand,p.category,p.type,p.color].join(" ").toLowerCase().includes(query)).slice(0,8):[];
 $("searchResults").innerHTML=list.length?list.map(p=>'<button class="search-result" data-search-product="'+esc(p.id)+'"><span>'+esc(p.brand||p.category)+' — '+esc(p.name)+'</span><b>'+productPrice(p)+'</b></button>').join(""):'<p class="search-hint">'+(query?"No products found.":"Start typing to search the collection.")+'</p>';
 $("searchResults").querySelectorAll("[data-search-product]").forEach(b=>b.onclick=()=>{modalClose("searchModal");openProduct(b.dataset.searchProduct)});
}
function calculateSize(){
 const h=Number($("sizeHeight").value),w=Number($("sizeWeight").value),units=$("sizeUnits").value,cm=v=>units==="in"?v*2.54:v;
 const chest=cm(Number($("sizeChest").value)||0),waist=cm(Number($("sizeWaist").value)||0),hips=cm(Number($("sizeHips").value)||0),fit=$("sizeFit").value,cat=$("sizeCategory").value,p=products.find(x=>String(x.id)===$("sizeProduct").value);
 let heading="One more thing",message="";
 if(!h||!w||h<80||h>240||w<20||w>300)message="Please enter a valid height and weight.";
 else if(!p||!Array.isArray(p.size_chart)||!p.size_chart.length)message="We can’t recommend a specific size without a selected product and its verified size chart.";
 else{
  const field=cat==="Pants"?(waist?"waist":"hips"):(chest?"chest":"hips"),measure=field==="waist"?waist:field==="hips"?hips:chest;
  if(!measure)message="Add your "+(cat==="Pants"?"waist or hip":"chest")+" measurement to compare with this product’s chart.";
  else{
   const chart=p.size_chart.filter(x=>x.size&&Number(x[field+"_min"])>0&&Number(x[field+"_max"])>0),match=chart.find(x=>measure>=Number(x[field+"_min"])&&measure<=Number(x[field+"_max"]));
   if(!chart.length)message="This product’s size chart does not include the measurement needed for this category.";
   else if(!match)message="Your measurement falls outside this product’s listed size ranges. Contact the store before choosing a size.";
   else{let idx=chart.indexOf(match),chosen=match;if(fit==="Oversized"&&idx<chart.length-1)chosen=chart[idx+1];if(fit==="Slim"&&idx>0)chosen=chart[idx-1];heading="Your fit suggestion";message="Suggested size: "+chosen.size+". This uses the "+field+" range published for "+p.name+" and adjusts one size for your "+fit.toLowerCase()+" preference.";}
  }
 }
 $("sizeResult").classList.remove("hide");$("sizeResult").innerHTML="<b>"+esc(heading)+"</b><p>"+esc(message)+"</p><p class='search-hint'>Height ("+h+" cm) and weight ("+w+" kg) are contextual only. Body measurements and the product’s chart drive this comparison; no recommendation is guaranteed.</p>";
}
async function loadProducts(){
 if(supabase){const r=await supabase.from("products").select("*").eq("available",true).order("created_at",{ascending:false});if(!r.error)products=r.data||[];else console.warn(r.error);}
 else products=read(KEY.localProducts,[]);
 fillFilters();renderProducts();renderCart();renderWishlist();renderRecently();
 const sp=$("sizeProduct");sp.innerHTML='<option value="">General fit guidance</option>';products.forEach(p=>sp.add(new Option(p.name,p.id)));
 if(supabase&&currentUser){const r=await supabase.from("wishlists").select("product_id").eq("user_id",currentUser.id);if(r.data?.length){wishlist=[...new Set([...wishlist,...r.data.map(x=>String(x.product_id))])];write(KEY.wishlist,wishlist);$("wishlistCount").textContent=wishlist.length;renderProducts();renderWishlist();}}
}
async function loadDrop(){
 let d=null;if(supabase){const r=await supabase.from("drops").select("*").eq("published",true).order("release_at",{ascending:true}).limit(1).maybeSingle();d=r.data;}else d=read(KEY.localDrop,null);
 if(!d)return;$("dropTitle").textContent=d.title||"Next drop."; $("dropDescription").textContent=d.description||"A new edit is on its way.";
 const date=new Date(d.release_at);if(!isNaN(date))$("dropDate").innerHTML="<span>DROP DATE</span><strong>"+date.toLocaleDateString("en-US",{month:"short",day:"numeric"})+"</strong><small>"+date.getFullYear()+"</small>";
}
function wireNewsletter(){
 $("newsletterForm").onsubmit=async e=>{e.preventDefault();const email=$("newsletterEmail").value.trim().toLowerCase();if(!supabase){$("newsletterMessage").textContent="The mailing list is not connected yet. Your email has not been submitted.";return}
 const r=await supabase.from("newsletter_signups").insert({email});$("newsletterMessage").textContent=r.error?(r.error.code==="23505"?"This email is already on the list.":"Could not save your signup."):"You’re on the list. Thanks for joining.";if(!r.error)$("newsletterEmail").value="";
 };
}
function wireFilters(){
 $("applyFilters").onclick=()=>{activeFilters={brand:$("filterBrand").value,type:$("filterType").value,size:$("filterSize").value,color:$("filterColor").value,max:$("filterMax").value,sort:$("filterSort").value};panelClose();renderProducts()};
 $("clearFilters").onclick=()=>{["filterBrand","filterType","filterSize","filterColor","filterMax"].forEach(id=>$(id).value="");$("filterSort").value="featured";activeFilters={};renderProducts()};
}
function setup(){
 $("year").textContent=new Date().getFullYear();$("mobileMenu").onclick=()=>$("mainNav").classList.toggle("open");$("mainNav").querySelectorAll("a").forEach(a=>a.onclick=()=>$("mainNav").classList.remove("open"));
 $("categoryTabs").querySelectorAll("[data-category]").forEach(b=>b.onclick=()=>setCategory(b.dataset.category));document.querySelectorAll(".department-card[data-category]").forEach(a=>a.onclick=()=>setCategory(a.dataset.category));
 $("bagOpen").onclick=()=>panelOpen("bagPanel");$("wishlistOpen").onclick=()=>panelOpen("wishlistPanel");$("filterOpen").onclick=()=>panelOpen("filterPanel");$("globalOverlay").onclick=panelClose;
 document.querySelectorAll("[data-close]").forEach(b=>b.onclick=()=>{const id=b.dataset.close;if($(id)?.classList.contains("side-panel"))panelClose();else modalClose(id)});
 document.querySelectorAll("[data-open]").forEach(b=>b.onclick=()=>{const id=b.dataset.open;modalOpen(id);if(id==="accountModal")renderAccount();if(id==="orderModal")renderOrders()});
 $("accountOpen").onclick=()=>{modalOpen("accountModal");renderAccount()};$("searchOpen").onclick=()=>{modalOpen("searchModal");$("searchInput").focus()};$("searchInput").oninput=e=>searchResults(e.target.value);
 $("sizeOpen").onclick=()=>modalOpen("sizeModal");$("calculateSize").onclick=calculateSize;
 document.querySelectorAll(".modal-wrap").forEach(m=>m.addEventListener("click",e=>{if(e.target===m)modalClose(m.id)}));
 wireFilters();wireNewsletter();
 const obs=new IntersectionObserver(es=>es.forEach(e=>{if(e.isIntersecting){e.target.classList.add("visible");obs.unobserve(e.target)}}),{threshold:.1});document.querySelectorAll(".reveal").forEach(el=>obs.observe(el));
}
async function init(){setup();await connect();await loadProducts();await loadDrop();$("wishlistCount").textContent=wishlist.length;}
init();
