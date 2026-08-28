const {db,enc,json}=require("./_lib");
module.exports=async(req,res)=>{try{if(req.method!=="POST"&&req.method!=="GET")return res.status(405).end();const s=db();
if(req.method==="GET"){const {data,error}=await s.from("studio_secrets").select("provider,enabled,updated_at").order("provider");if(error)throw error;return res.json(data||[])}
const b=await json(req);if(!b.provider||!b.key)return res.status(400).json({error:"provider and key required"});const {error}=await s.from("studio_secrets").upsert({provider:b.provider,secret_ciphertext:enc(b.key),enabled:true,updated_at:new Date().toISOString()},{onConflict:"provider"});if(error)throw error;res.json({ok:true})}catch(e){res.status(500).json({error:e.message})}};
