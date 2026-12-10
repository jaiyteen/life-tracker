module.exports=async(req,res)=>{
 let stage="start";
 try{
  if(!process.env.APP_KEY||req.query.key!==process.env.APP_KEY)return res.status(401).end();
  const E=process.env,url=E.UPSTASH_REDIS_REST_URL||E.KV_REST_API_URL,token=E.UPSTASH_REDIS_REST_TOKEN||E.KV_REST_API_TOKEN;
  const missing=[];
  if(!url||!token)missing.push("Redis storage (connect Upstash Redis to this project, then redeploy)");
  if(!E.VAPID_PUBLIC_KEY)missing.push("VAPID_PUBLIC_KEY");
  if(!E.VAPID_PRIVATE_KEY)missing.push("VAPID_PRIVATE_KEY");
  if(missing.length)return res.status(500).json({error:"Missing settings",missing});
  stage="loading libraries (if this fails, package.json is not at the top level of the repo)";
  const webpush=require("web-push"),{Redis}=require("@upstash/redis");
  const r=new Redis({url,token});
  stage="reading saved schedule from Redis";
  const d=await r.get("wat:data");
  if(!d)return res.json({sent:0,note:"nothing synced yet: open the app on your phone and tap Notifications"});
  stage="checking the notification keys (VAPID_*, VAPID_SUBJECT)";
  webpush.setVapidDetails((E.VAPID_SUBJECT||"mailto:you@example.com").trim(),E.VAPID_PUBLIC_KEY.trim(),E.VAPID_PRIVATE_KEY.trim());
  const L=new Date(Date.now()+36e5); // Lagos is UTC+1, no daylight saving
  const day=L.getUTCDay(),m=L.getUTCHours()*60+L.getUTCMinutes(),dk=L.toISOString().slice(0,10);
  const LEAD=+E.LEAD_MIN||5,WIN=15;let sent=0;
  stage="sending notifications";
  for(const b of d.blocks){
   if(b.day!==day)continue;
   const at=b.start-LEAD;if(m<at||m>=at+WIN)continue;
   if(!(await r.set("wat:sent:"+dk+":"+b.id,1,{nx:true,ex:172800})))continue;
   const left=b.start-m;
   try{await webpush.sendNotification(d.sub,JSON.stringify({title:(left>0?"In "+left+" min: ":"Now: ")+b.title,body:b.body,tag:b.id}),{TTL:600,urgency:"high"});sent++}
   catch(e){if(e.statusCode===404||e.statusCode===410)await r.del("wat:data");else throw e}
  }
  res.json({sent,at:dk+" "+m});
 }catch(e){res.status(500).json({error:String(e&&e.message||e),stage})}
};
