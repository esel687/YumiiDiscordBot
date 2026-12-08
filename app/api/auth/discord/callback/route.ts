import { NextRequest, NextResponse } from "next/server";
import { createSession, SESSION_COOKIE } from "@/lib/session";
export async function GET(request:NextRequest){
 const code=request.nextUrl.searchParams.get("code"),state=request.nextUrl.searchParams.get("state"),saved=request.cookies.get("moonbot_oauth_state")?.value;
 if(!code||!state||!saved||state!==saved)return NextResponse.redirect(new URL("/?error=oauth",request.url));
 const clientId=process.env.DISCORD_CLIENT_ID,clientSecret=process.env.DISCORD_CLIENT_SECRET,redirectUri=process.env.DISCORD_REDIRECT_URI;
 if(!clientId||!clientSecret||!redirectUri)return NextResponse.redirect(new URL("/?error=config",request.url));
 try{
  const tr=await fetch("https://discord.com/api/oauth2/token",{method:"POST",headers:{"Content-Type":"application/x-www-form-urlencoded"},body:new URLSearchParams({client_id:clientId,client_secret:clientSecret,grant_type:"authorization_code",code,redirect_uri:redirectUri}),cache:"no-store"});
  if(!tr.ok)return NextResponse.redirect(new URL("/?error=token",request.url));
  const token=await tr.json() as {access_token:string;refresh_token?:string;token_type:string};
  const ur=await fetch("https://discord.com/api/users/@me",{headers:{Authorization:`${token.token_type} ${token.access_token}`},cache:"no-store"});
  if(!ur.ok)return NextResponse.redirect(new URL("/?error=user",request.url));
  const user=await ur.json() as {id:string;username:string;global_name:string|null;avatar:string|null};
  const signed=await createSession({id:user.id,username:user.username,global_name:user.global_name,avatar:user.avatar,accessToken:token.access_token,refreshToken:token.refresh_token});
  const response=NextResponse.redirect(new URL("/",request.url));
  response.cookies.set(SESSION_COOKIE,signed,{httpOnly:true,secure:process.env.NODE_ENV==="production",sameSite:"lax",path:"/",maxAge:604800});
  response.cookies.delete("moonbot_oauth_state");return response;
 }catch{return NextResponse.redirect(new URL("/?error=session",request.url));}
}
