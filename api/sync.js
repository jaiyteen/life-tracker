module.exports=async(req,res)=>{
 let stage="start";
 try{
  if(req.method!=="POST")return res.status(405).end();
  const{key,sub,blocks}=req.body||{};
  if(!process.env.APP_KEY||key!==process.env.APP_KEY)return res.status(401).json({error:"bad key"});
  if(!sub||!sub.endpoint||!Array.isArray(blocks))return res.status(400).json({error:"bad body"});
  const E=process.env,url=E.UPSTASH_REDIS_REST_URL||E.KV_REST_API_URL,token=E.UPSTASH_REDIS_REST_TOKEN||E.KV_REST_API_TOKEN;
  if(!url||!token)return res.status(500).json({error:"Redis storage is not connected to this project"});
  stage="loading libraries";
  const{Redis}=require("@upstash/redis"),r=new Redis({url,token});
  stage="saving to Redis";
  await r.set("wat:data",{sub,blocks});
  res.json({ok:true,blocks:blocks.length});
 }catch(e){res.status(500).json({error:String(e&&e.message||e),stage})}
};
