const crypto=require("crypto"); const {createClient}=require("@supabase/supabase-js");
function db(){return createClient(process.env.SUPABASE_URL,process.env.SUPABASE_SERVICE_ROLE_KEY,{auth:{persistSession:false}})}
function enc(s){const key=crypto.createHash("sha256").update(process.env.ENCRYPTION_KEY||"dev-only-change-me").digest();const iv=crypto.randomBytes(12);const c=crypto.createCipheriv("aes-256-gcm",key,iv);const x=Buffer.concat([c.update(s,"utf8"),c.final()]);return [iv.toString("base64"),c.getAuthTag().toString("base64"),x.toString("base64")].join(".")}
function dec(v){const [i,t,x]=v.split(".");const key=crypto.createHash("sha256").update(process.env.ENCRYPTION_KEY||"dev-only-change-me").digest();const c=crypto.createDecipheriv("aes-256-gcm",key,Buffer.from(i,"base64"));c.setAuthTag(Buffer.from(t,"base64"));return Buffer.concat([c.update(Buffer.from(x,"base64")),c.final()]).toString()}
function json(req){return new Promise((resolve,reject)=>{let b="";req.on("data",c=>b+=c);req.on("end",()=>{try{resolve(b?JSON.parse(b):{})}catch(e){reject(e)}})})}
module.exports={db,enc,dec,json};
