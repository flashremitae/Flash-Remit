import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
const cors={"Access-Control-Allow-Origin":"*","Access-Control-Allow-Headers":"authorization, x-client-info, apikey, content-type","Access-Control-Allow-Methods":"POST, OPTIONS"};
const json=(status:number,body:unknown)=>new Response(JSON.stringify(body),{status,headers:{...cors,"Content-Type":"application/json"}});
const esc=(v:unknown)=>String(v??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]!));
Deno.serve(async(req:Request)=>{
 if(req.method==="OPTIONS")return new Response("ok",{headers:cors});
 if(req.method!=="POST")return json(405,{error:"Method not allowed"});
 try{
  const url=Deno.env.get("SUPABASE_URL")!,anon=Deno.env.get("SUPABASE_ANON_KEY")!,service=Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
  const resend=Deno.env.get("RESEND_API_KEY"),from=Deno.env.get("MAIL_FROM");
  if(!resend||!from)return json(503,{error:"Email provider is not configured."});
  const auth=req.headers.get("Authorization")||"";
  const userClient=createClient(url,anon,{global:{headers:{Authorization:auth}}});
  const token=auth.replace(/^Bearer\s+/i,"");
  const {data:{user},error:authError}=await userClient.auth.getUser(token);
  if(authError||!user)return json(401,{error:"Sign in required."});
  const admin=createClient(url,service);
  const {data:roles}=await admin.from("user_roles").select("role").eq("user_id",user.id);
  if(!roles?.some((r:any)=>["super_admin","admin","operations","finance"].includes(r.role)))return json(403,{error:"Not authorized."});
  const body=await req.json();const id=String(body.request_id||"");
  if(!/^[0-9a-f-]{36}$/i.test(id))return json(400,{error:"Invalid remittance request."});
  const {data:r,error}=await admin.from("remittance_requests").select("id,user_id,amount_aed,fee_aed,total_payable_aed,payout_currency,exchange_rate,recipient_amount,status,remittance_reference,completed_at,created_at,beneficiaries(recipient_name,country_name)").eq("id",id).maybeSingle();
  if(error||!r)return json(404,{error:"Remittance request not found."});
  const {data:customer}=await admin.auth.admin.getUserById(r.user_id);
  const to=customer?.user?.email;if(!to)return json(422,{error:"Customer email address not found."});
  const recipient=Array.isArray(r.beneficiaries)?r.beneficiaries[0]:r.beneficiaries;
  const subject=`Flash Remit remittance update: ${r.status.toUpperCase()}`;
  const details=`<p><b>Amount requested:</b> AED ${Number(r.amount_aed).toFixed(2)}</p><p><b>Status:</b> ${esc(r.status.toUpperCase())}</p><p><b>Recipient:</b> ${esc(recipient?.recipient_name)} · ${esc(recipient?.country_name)}</p>${r.status==="processing"?`<p><b>Fee:</b> AED ${Number(r.fee_aed).toFixed(2)}<br><b>Total deducted:</b> AED ${Number(r.total_payable_aed).toFixed(2)}</p>`: ""}${r.status==="completed"?`<p><b>Recipient receives:</b> ${Number(r.recipient_amount).toFixed(2)} ${esc(r.payout_currency)}<br><b>Exchange rate:</b> ${esc(r.exchange_rate)}<br><b>Remitly reference:</b> ${esc(r.remittance_reference)}</p><p>Your Flash Remit PDF receipt is available in your Remittance history.</p>`: ""}${r.status==="failed"?"<p>The payout was marked as failed. A refund is not complete until it appears as Refunded in your account.</p>":""}${r.status==="refunded"?"<p>The AED amount has been returned to your Flash Remit wallet.</p>":""}`;
  const response=await fetch("https://api.resend.com/emails",{method:"POST",headers:{"Authorization":`Bearer ${resend}`,"Content-Type":"application/json"},body:JSON.stringify({from,to,subject,html:`<div style="font-family:Arial,sans-serif;max-width:600px;margin:auto;color:#263746"><div style="background:#064568;color:white;padding:24px;text-align:center;font-weight:bold">FLASH REMIT</div><div style="padding:24px"><h2>Remittance status update</h2>${details}<p style="color:#71808b;font-size:12px">Flash Remit uses manual Remitly processing. This message is a status notification from Flash Remit.</p></div></div>`})});
  const result=await response.json();
  if(!response.ok)return json(502,{error:"Email provider rejected the notification.",details:result});
  return json(200,{success:true,id:result.id});
 }catch(e){return json(500,{error:e instanceof Error?e.message:"Unexpected error."});}
});
