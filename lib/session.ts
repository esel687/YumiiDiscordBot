import { SignJWT, jwtVerify } from "jose";
import { cookies } from "next/headers";
export const SESSION_COOKIE = "moonbot_session";
export type DiscordGuild = { id:string; name:string; icon:string|null; permissions:string; owner:boolean };
export type SessionUser = { id:string; username:string; global_name:string|null; avatar:string|null; accessToken:string; refreshToken?:string };
function key(){const secret=process.env.SESSION_SECRET;if(!secret||secret.length<32)throw new Error("SESSION_SECRET fehlt oder ist zu kurz.");return new TextEncoder().encode(secret);}
export async function createSession(user:SessionUser){return new SignJWT(user).setProtectedHeader({alg:"HS256"}).setIssuedAt().setExpirationTime("7d").sign(key());}
export async function readSession(){const token=(await cookies()).get(SESSION_COOKIE)?.value;if(!token)return null;try{return (await jwtVerify(token,key())).payload as unknown as SessionUser;}catch{return null;}}
export async function clearSession(){(await cookies()).delete(SESSION_COOKIE);}
export function randomState(){const bytes=crypto.getRandomValues(new Uint8Array(24));return Array.from(bytes,b=>b.toString(16).padStart(2,"0")).join("");}
