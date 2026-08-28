const crypto=require("crypto"); const {createClient}=require("@supabase/supabase-js");
let _mockStore=null;
function getMock(){
  if(_mockStore) return _mockStore;
  _mockStore={ projects:[{id:"demo-1",name:"DEMO: Dark Psychological Film",status:"planning",master_command:"Demo project",updated_at:new Date().toISOString()}], jobs:[{agent:"director",provider:"router",status:"queued"},{agent:"story",provider:"router",status:"waiting"}], secrets:[], usage:[{provider:"openai",used:12,limit_value:100,unit:"credits"},{provider:"google",used:4,limit_value:100,unit:"credits"},{provider:"replicate",used:2,limit_value:100,unit:"credits"}], activity:[{level:"info",message:"Demo: System ready - connect Supabase for persistence",project_id:null,created_at:new Date().toISOString()}] };
  return _mockStore;
}
function isMock(){return !process.env.SUPABASE_URL || !process.env.SUPABASE_SERVICE_ROLE_KEY || String(process.env.SUPABASE_URL).includes("example")};
function mockDb(){
  const store=getMock();
  const getTable = (t)=> {
    if(store[t]) return store[t];
    const short=t.replace("studio_","");
    if(store[short]) return store[short];
    // map plural quirks
    if(t==="studio_secrets" && store.secrets) return store.secrets;
    if(t==="studio_projects" && store.projects) return store.projects;
    if(t==="studio_jobs" && store.jobs) return store.jobs;
    if(t==="studio_usage" && store.usage) return store.usage;
    if(t==="studio_activity" && store.activity) return store.activity;
    return [];
  };
  const setTable = (t, val)=>{
    if(store[t]) store[t]=val;
    else {
      const short=t.replace("studio_","");
      store[short]=val;
      if(t==="studio_secrets") store.secrets=val;
      if(t==="studio_projects") store.projects=val;
      if(t==="studio_jobs") store.jobs=val;
      if(t==="studio_usage") store.usage=val;
      if(t==="studio_activity") store.activity=val;
    }
  };
  return {
    from(table){
      return {
        select(cols){
          const raw=getTable(table);
          const data=JSON.parse(JSON.stringify(raw));
          const makeOrder = (arr)=>{
            return {
              limit(n){ return Promise.resolve({data: arr.slice(0,n), error:null}) },
              eq(c,v){ const f=arr.filter(r=>String(r[c])===String(v)); return { limit(n){return Promise.resolve({data:f.slice(0,n),error:null})}, order(){return Promise.resolve({data:f,error:null})}, then(r){r({data:f,error:null})} } },
              then(resolve){ resolve({data: arr, error:null}) }
            }
          };
          const builder={
            order(col,opts){
              if(col && data.length && data[0][col]!==undefined){
                const asc = opts && opts.ascending===false ? -1 : 1;
                data.sort((a,b)=>{
                  const va=a[col]||"", vb=b[col]||"";
                  if(va<vb) return -1*asc;
                  if(va>vb) return 1*asc;
                  return 0;
                });
              }
              return makeOrder(data);
            },
            limit(n){ return Promise.resolve({data: data.slice(0,n), error:null}) },
            eq(col,val){
              const filtered=data.filter(r=>String(r[col])===String(val));
              return {
                order(col2,opts){
                  if(col2 && filtered.length && filtered[0][col2]!==undefined){
                    const asc2 = opts && opts.ascending===false ? -1 : 1;
                    filtered.sort((a,b)=>{
                      const va=a[col2]||"", vb=b[col2]||"";
                      if(va<vb) return -1*asc2;
                      if(va>vb) return 1*asc2;
                      return 0;
                    });
                  }
                  return { limit(n){return Promise.resolve({data:filtered.slice(0,n),error:null})}, then(r){r({data:filtered,error:null})} };
                },
                limit(n){ return Promise.resolve({data: filtered.slice(0,n), error:null}) },
                then(resolve){ resolve({data: filtered, error:null}) }
              };
            },
            single(){ return Promise.resolve({data: data[0]||null, error:null}) },
            then(resolve){ resolve({data, error:null}) }
          };
          return builder;
        },
        insert(rows){
          const arr=Array.isArray(rows)?rows:[rows];
          const cur=getTable(table);
          const updated=[...cur];
          arr.forEach(r=>{
            const id=r.id||Math.random().toString(36).slice(2,10);
            const obj={...r,id,created_at:r.created_at||new Date().toISOString(),updated_at:new Date().toISOString()};
            updated.push(obj);
            // keep reference sync
            if(table==="studio_projects") store.projects=updated;
            else if(table==="studio_jobs") store.jobs=updated;
            else if(table==="studio_activity") store.activity=updated;
            else setTable(table, updated);
          });
          setTable(table, updated);
          return {
            select(){ return { single(){ return Promise.resolve({data: arr[0]&&{...arr[0],id:arr[0].id||updated[updated.length-1].id}, error:null}) } } },
            then(resolve){ resolve({data: arr, error:null}) }
          };
        },
        update(vals){
          return {
            eq(col,val){
              const cur=getTable(table);
              const filtered=cur.filter(r=>String(r[col])===String(val));
              filtered.forEach(r=>Object.assign(r, vals, {updated_at:new Date().toISOString()}));
              return Promise.resolve({error:null})
            }
          }
        },
        upsert(row, opts){
          const cur=getTable(table);
          const copy=[...cur];
          const idx=copy.findIndex(x=> x.provider===row.provider || x.id===row.id );
          if(idx>=0) copy[idx]={...copy[idx], ...row, updated_at:new Date().toISOString()};
          else copy.push({...row, updated_at:new Date().toISOString()});
          setTable(table, copy);
          return Promise.resolve({error:null})
        }
      }
    }
  }
}
function db(){ if(isMock()) return mockDb(); return createClient(process.env.SUPABASE_URL,process.env.SUPABASE_SERVICE_ROLE_KEY,{auth:{persistSession:false}})}
function enc(s){const key=crypto.createHash("sha256").update(process.env.ENCRYPTION_KEY||"dev-only-change-me").digest();const iv=crypto.randomBytes(12);const c=crypto.createCipheriv("aes-256-gcm",key,iv);const x=Buffer.concat([c.update(s,"utf8"),c.final()]);return [iv.toString("base64"),c.getAuthTag().toString("base64"),x.toString("base64")].join(".")}
function dec(v){const [i,t,x]=v.split(".");const key=crypto.createHash("sha256").update(process.env.ENCRYPTION_KEY||"dev-only-change-me").digest();const c=crypto.createDecipheriv("aes-256-gcm",key,Buffer.from(i,"base64"));c.setAuthTag(Buffer.from(t,"base64"));return Buffer.concat([c.update(Buffer.from(x,"base64")),c.final()]).toString()}
function json(req){return new Promise((resolve,reject)=>{let b="";req.on("data",c=>b+=c);req.on("end",()=>{try{resolve(b?JSON.parse(b):{})}catch(e){reject(e)}})})}
module.exports={db,enc,dec,json,isMock};
