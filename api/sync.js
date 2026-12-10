const {Redis}=require("@upstash/redis");
const r=new Redis({url:process.env.UPSTASH_REDIS_REST_URL||process.env.KV_REST_API_URL,token:process.env.UPSTASH_REDIS_REST_TOKEN||process.env.KV_REST_API_TOKEN});
module.exports=async(req,res)=>{
 if(req.method!=="POST")return res.status(405).end();
 const{key,sub,blocks}=req.body||{};
 if(!process.env.APP_KEY||key!==process.env.APP_KEY)return res.status(401).json({error:"bad key"});
 if(!sub||!sub.endpoint||!Array.isArray(blocks))return res.status(400).json({error:"bad body"});
 await r.set("wat:data",{sub,blocks});
 res.json({ok:true,blocks:blocks.length});
};
