/* DE-PMS demo: role-based access control (RBAC) prototype. State is in memory only. */
var STAGES=["Submitted","Paid","Under Review","Police Verification","Approved"];
var PERMS={
 Citizen:["app.apply","app.upload","app.pay","app.track"],
 Officer:["app.review"],
 Police:["app.verify"],
 Admin:["user.manage","app.viewall","audit.view"]
};
var TABS={
 Citizen:[["my","My Application"]],
 Officer:[["review","Review Queue"]],
 Police:[["verify","Verification"]],
 Admin:[["users","Users"],["all","Applications"],["audit","Audit Log"],["matrix","Access Matrix"]]
};
var S={user:null,tab:"",auth:"login",step:0,mine:null,notes:[],log:[],fails:{},msg:"",denied:"",otpUser:null,
 apps:[{id:"APP-2026-0412",owner:"citizen02",name:"Rahim Uddin",pages:48,delivery:"Regular",status:"Under Review",remark:""}],
 users:[
  {u:"citizen01",p:"citizen123",role:"Citizen",name:"Nusrat Jahan",active:true},
  {u:"officer01",p:"officer123",role:"Officer",name:"Officer Karim",active:true},
  {u:"police01",p:"police123",role:"Police",name:"SI Hasan",active:true},
  {u:"admin01",p:"admin123",role:"Admin",name:"System Admin",active:true}]};

function $(i){return document.getElementById(i)}
function esc(s){return String(s).replace(/[&<>"]/g,function(c){return {"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]})}
function can(p){return !!S.user&&PERMS[S.user.role].indexOf(p)>-1}
function audit(t){S.log.unshift(new Date().toLocaleTimeString()+" · "+t)}
function note(t,roles){S.notes.unshift({t:t,roles:roles||["Citizen","Officer","Police","Admin"]});audit(t);render()}
function guard(p){ if(can(p))return true; S.denied=p; audit("DENIED "+(S.user?S.user.u+" ("+S.user.role+")":"anonymous")+" -> "+p); render(); return false}
function fee(a){return (a.pages==64?6000:4025)+(a.delivery=="Express"?2300:0)}
function pill(s,c){c=c||(s=="Approved"||s=="Active"?"":s=="Rejected"||s=="Disabled"?" b":" w");return '<span class="pill'+c+'">'+esc(s)+'</span>'}
function byId(id){return S.apps.filter(function(a){return a.id==id})[0]}
function setStatus(a,s,m){a.status=s;note(a.id+": "+(m||s))}

/* ---------- authentication ---------- */
function login(){
 var u=$("l_u").value.trim(),p=$("l_p").value,usr=S.users.filter(function(x){return x.u==u})[0];
 if(S.fails[u]>=3){S.msg="Account locked after 3 failed attempts (demo: reload to reset).";return render()}
 if(!usr||usr.p!=p){S.fails[u]=(S.fails[u]||0)+1;S.msg="Invalid username or password.";audit("Failed login for "+u);return render()}
 if(!usr.active){S.msg="This account has been disabled by an administrator.";return render()}
 S.user=usr;S.msg="";S.tab=TABS[usr.role][0][0];S.denied="";S.step=0;S.mine=null;
 if(usr.role=="Citizen"){var mine=S.apps.filter(function(a){return a.owner==u});S.mine=mine[mine.length-1]||null;
  if(S.mine)S.step=S.mine.status!="Submitted"?3:(S.mine.docs&&S.mine.docs.every(Boolean)?2:1)}
 audit(u+" logged in as "+usr.role);render()}
function logout(){audit(S.user.u+" logged out");S.user=null;S.auth="login";S.denied="";render()}
function fill(u,p){S.auth="login";render();$("l_u").value=u;$("l_p").value=p}
function register(){
 var u=$("r_u").value.trim(),p=$("r_p").value,n=$("r_n").value.trim();
 if(!u||!n||p.length<6){S.msg="Fill all fields; password needs 6+ characters.";return render()}
 if(S.users.some(function(x){return x.u==u})){S.msg="Username already taken.";return render()}
 S.users.push({u:u,p:p,role:"Citizen",name:n,active:true});audit("Citizen registered: "+u);S.auth="login";S.msg="Account created. Log in below. (Self-registration always creates a Citizen.)";render()}
function sendOtp(){
 var u=$("o_u").value.trim();if(!S.users.some(function(x){return x.u==u})){S.msg="No such user.";return render()}
 S.otpUser=u;S.msg="OTP sent by SMS (demo code: 123456).";render()}
function resetPw(){
 if($("o_c").value!="123456"||$("o_p").value.length<6){S.msg="Wrong OTP or password too short.";return render()}
 S.users.filter(function(x){return x.u==S.otpUser})[0].p=$("o_p").value;S.otpUser=null;S.auth="login";S.msg="Password updated. Please log in.";audit("Password reset");render()}

function authView(){
 var h='<h2>'+({login:"Sign in",register:"Citizen registration",forgot:"Password recovery"})[S.auth]+'</h2>';
 if(S.msg)h+='<p class="msg">'+esc(S.msg)+'</p>';
 if(S.auth=="login"){
  h+='<label>Username</label><input id="l_u" autocomplete="username"><label>Password</label><input id="l_p" type="password" autocomplete="current-password">'+
  '<button class="btn" onclick="login()">Log in</button><p class="note"><a href="#" onclick="S.auth=\'register\';S.msg=\'\';render();return false">Register as citizen</a> · <a href="#" onclick="S.auth=\'forgot\';S.msg=\'\';render();return false">Forgot password?</a></p>'+
  '<h3>Demo accounts (click to fill)</h3><div class="chips">'+S.users.slice(0,4).map(function(x){return '<button class="chip" onclick="fill(\''+x.u+'\',\''+x.p+'\')">'+x.role+'</button>'}).join("")+'</div>';
 }else if(S.auth=="register"){
  h+='<label>Full name</label><input id="r_n"><label>Username</label><input id="r_u"><label>Password</label><input id="r_p" type="password"><button class="btn" onclick="register()">Create account</button> <button class="btn alt" onclick="S.auth=\'login\';S.msg=\'\';render()">Back</button>';
 }else{
  h+=S.otpUser?'<label>OTP code</label><input id="o_c"><label>New password</label><input id="o_p" type="password"><button class="btn" onclick="resetPw()">Reset password</button>':
   '<label>Username</label><input id="o_u"><button class="btn" onclick="sendOtp()">Send OTP</button>';
  h+=' <button class="btn alt" onclick="S.auth=\'login\';S.otpUser=null;S.msg=\'\';render()">Back</button>';
 }
 return h}

/* ---------- citizen ---------- */
function citizen(){
 var a=S.mine,h='<h2>Passport application</h2>',labels=["Apply","Documents","Payment","Track"];
 h+='<div class="steps">'+labels.map(function(l,i){return '<div class="'+(i<S.step?'done':i==S.step?'cur':'')+'">'+(i+1)+'. '+l+'</div>'}).join("")+'</div>';
 if(S.step==0){
  h+='<div class="row"><div><label>Full name</label><input id="f_name" value="'+esc(S.user.name)+'"></div><div><label>NID / BRN</label><input id="f_nid" value="1998123456789"></div></div>'+
  '<div class="row"><div><label>Passport pages</label><select id="f_pages"><option>48</option><option>64</option></select></div><div><label>Delivery type</label><select id="f_del"><option>Regular</option><option>Express</option></select></div></div>'+
  '<button class="btn" onclick="submitApp()">Submit application</button>';
 }else if(S.step==1){
  h+='<p class="note">Upload the mandatory documents ('+a.id+').</p>';
  ["National ID card","Passport-size photo","Birth registration"].forEach(function(d,i){
   h+='<div class="doc"><span>'+d+'</span>'+(a.docs[i]?'<span class="pill">Uploaded</span>':'<button class="btn alt" style="margin:0" onclick="upload('+i+')">Upload</button>')+'</div>'});
  h+='<button class="btn" '+(a.docs.every(Boolean)?'':'disabled')+' onclick="S.step=2;render()">Continue to payment</button>';
 }else if(S.step==2){
  h+='<h3>Fee summary</h3><p>'+a.pages+' pages · '+a.delivery+' delivery<br><strong style="font-size:22px">BDT '+fee(a).toLocaleString()+'</strong> <span class="note">(demo figures)</span></p>'+
  '<label>Payment method</label><select><option>bKash</option><option>Nagad</option><option>Card</option></select><button class="btn" onclick="pay()">Pay now</button> <button class="btn alt" onclick="failPay()">Simulate failure</button>';
 }else{
  h+='<p><strong>'+a.id+'</strong> '+pill(a.status)+'</p><ul class="tl">'+STAGES.map(function(s){var on=STAGES.indexOf(s)<=STAGES.indexOf(a.status);return '<li class="'+(on?'':'off')+'">'+s+'</li>'}).join("")+'</ul>'+
  (a.status=="Approved"?'<p class="note">Enrollment slot: 18 Jan 2027, 10:30 · Passport Office Agargaon</p>':'')+
  '<button class="btn alt" onclick="S.mine=null;S.step=0;render()">Start new application</button>';
 }
 return h}
function submitApp(){if(!guard("app.apply"))return;
 S.mine={id:"APP-2026-"+Math.floor(1000+Math.random()*8999),owner:S.user.u,name:$("f_name").value,pages:+$("f_pages").value,delivery:$("f_del").value,status:"Submitted",remark:"",docs:[false,false,false]};
 S.apps.push(S.mine);S.step=1;note(S.mine.id+" submitted")}
function upload(i){if(!guard("app.upload"))return;S.mine.docs[i]=true;render()}
function pay(){if(!guard("app.pay"))return;S.step=3;setStatus(S.mine,"Paid","payment received, receipt sent by Email & SMS");setStatus(S.mine,"Under Review","assigned to Officer queue")}
function failPay(){note("Gateway timeout: payment failed, please retry")}

/* ---------- staff ---------- */
function queue(status,btns){
 var rows=S.apps.filter(function(a){return a.status==status});
 if(!rows.length)return '<p class="empty">No applications waiting.</p>';
 return '<div class="tw"><table><tr><th>ID</th><th>Applicant</th><th>Pages</th><th>Action</th></tr>'+rows.map(function(a){return '<tr><td>'+a.id+'</td><td>'+esc(a.name)+'</td><td>'+a.pages+'</td><td>'+btns(a)+'</td></tr>'}).join("")+'</table></div>'}
function officer(){return '<h2>Officer review queue</h2>'+queue("Under Review",function(a){
 return '<button class="btn sm" onclick="act(\''+a.id+'\',\'app.review\',\'Police Verification\',\'forwarded to Police verification\')">Forward to Police</button> <button class="btn sm bad" onclick="act(\''+a.id+'\',\'app.review\',\'Rejected\',\'rejected by Officer\')">Reject</button>'})}
function police(){return '<h2>Police verification</h2>'+queue("Police Verification",function(a){
 return '<button class="btn sm" onclick="act(\''+a.id+'\',\'app.verify\',\'Approved\',\'verification clear, application approved\')">Clear &amp; approve</button> <button class="btn sm bad" onclick="act(\''+a.id+'\',\'app.verify\',\'Rejected\',\'flagged by Police\')">Flag</button>'})}
function act(id,perm,s,m){if(!guard(perm))return;setStatus(byId(id),s,m)}

/* ---------- admin ---------- */
function users(){
 return '<h2>User management</h2><div class="tw"><table><tr><th>Username</th><th>Role</th><th>State</th><th></th></tr>'+S.users.map(function(x,i){
  var self=x.u==S.user.u;return '<tr><td>'+esc(x.u)+'</td><td>'+x.role+'</td><td>'+pill(x.active?"Active":"Disabled")+'</td><td>'+(self?'<span class="note">you</span>':'<button class="btn sm alt" onclick="toggle('+i+')">'+(x.active?'Disable':'Enable')+'</button>')+'</td></tr>'}).join("")+'</table></div>'}
function toggle(i){if(!guard("user.manage"))return;S.users[i].active=!S.users[i].active;audit(S.users[i].u+(S.users[i].active?" enabled":" disabled")+" by "+S.user.u);render()}
function allApps(){return '<h2>All applications</h2>'+(S.apps.length?'<div class="tw"><table><tr><th>ID</th><th>Applicant</th><th>Status</th></tr>'+S.apps.map(function(a){return '<tr><td>'+a.id+'</td><td>'+esc(a.name)+'</td><td>'+pill(a.status)+'</td></tr>'}).join("")+'</table></div>':'<p class="empty">None yet.</p>')+'<p class="note">Read-only: Admin cannot approve or reject applications.</p>'}
function auditView(){return '<h2>Audit log</h2>'+(S.log.length?S.log.slice(0,25).map(function(l){return '<div class="note'+(l.indexOf("DENIED")>-1?' denied-l':'')+'">'+esc(l)+'</div>'}).join(""):'<p class="empty">No events yet.</p>')}
function matrix(){
 var cols=["Citizen","Officer","Police","Admin"],rows=[["app.apply","Submit application"],["app.upload","Upload documents"],["app.pay","Pay fee"],["app.track","Track own status"],["app.review","Review &amp; forward"],["app.verify","Police verification"],["app.viewall","View all applications"],["user.manage","Manage users"],["audit.view","View audit log"]];
 return '<h2>Role &amp; permission matrix</h2><div class="tw"><table><tr><th>Permission</th>'+cols.map(function(c){return '<th>'+c+'</th>'}).join("")+'</tr>'+rows.map(function(r){return '<tr><td>'+r[1]+'</td>'+cols.map(function(c){return '<td>'+(PERMS[c].indexOf(r[0])>-1?'<b style="color:var(--g)">✓</b>':'<span class="note">–</span>')+'</td>'}).join("")+'</tr>'}).join("")+'</table></div>'}

function deniedView(){return '<h2>403 · Access denied</h2><p>Your role <strong>'+S.user.role+'</strong> does not have the <code>'+esc(S.denied)+'</code> permission. The attempt was recorded in the audit log.</p><button class="btn" onclick="S.denied=\'\';render()">Back to my dashboard</button>'}
function tryRestricted(){var p=S.user.role=="Admin"?"app.review":"user.manage";guard(p)}

function render(){
 var u=S.user;
 $("who").innerHTML=u?'<span>'+esc(u.name)+' '+pill(u.role,"")+'</span> <button class="out" onclick="logout()">Log out</button>':'';
 $("tabs").innerHTML=u&&!S.denied?TABS[u.role].map(function(t){return '<button class="'+(t[0]==S.tab?'on':'')+'" onclick="S.tab=\''+t[0]+'\';render()">'+t[1]+'</button>'}).join(""):'';
 var v;
 if(!u)v=authView();
 else if(S.denied)v=deniedView();
 else{v={my:citizen,review:officer,verify:police,users:users,all:allApps,audit:auditView,matrix:matrix}[S.tab]();
  v+='<p class="note" style="margin-top:18px"><a href="#" onclick="tryRestricted();return false">Try a restricted action</a> to see access control in action.</p>'}
 $("view").innerHTML=v;
 var vis=S.notes.filter(function(n){return u&&(u.role=="Admin"||n.roles.indexOf(u.role)>-1)});
 $("notes").innerHTML=!u?'<p class="note">Log in to see alerts for your role.</p>':vis.length?vis.slice(0,8).map(function(n){return '<p>'+esc(n.t)+'</p>'}).join(""):'<p class="note">No notifications yet.</p>';
}
render();
