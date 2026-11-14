import { getChatGPTUser } from '../../chatgpt-auth';
import { getDb } from '../../../db';
import { learningState } from '../../../db/schema';
import { and, eq } from 'drizzle-orm';
import { validateMutation } from '../../../lib/validation.mjs';

export const dynamic = 'force-dynamic';
const headers = { 'Cache-Control': 'private, no-store', 'Vary':'Cookie', 'X-Content-Type-Options':'nosniff' };
const json = (body: unknown, status=200) => Response.json(body,{status,headers});
function record(row: typeof learningState.$inferSelect) {
  return { key: row.itemKey, value: JSON.parse(row.value), revision: row.revision, updatedAt: row.updatedAt };
}

export async function GET() {
  const user = await getChatGPTUser();
  if (!user) return json({error:'请先登录 ChatGPT 账号'},401);
  try {
    const rows = await getDb().select().from(learningState).where(eq(learningState.userId,user.userId));
    return json({user:{id:user.userId,name:user.displayName},records:rows.map(record)});
  } catch {
    return json({error:'云端学习记录暂时不可用，浏览器副本会保留。'},503);
  }
}

export async function PUT(request: Request) {
  const user = await getChatGPTUser();
  if (!user) return json({error:'请先登录 ChatGPT 账号'},401);
  const origin=request.headers.get('origin');
  if ((origin && origin!==new URL(request.url).origin) || request.headers.get('sec-fetch-site')==='cross-site') return json({error:'不允许跨站修改'},403);
  if (!request.headers.get('content-type')?.startsWith('application/json')) return json({error:'需要 JSON 请求'},415);
  if (Number(request.headers.get('content-length') || 0)>100000) return json({error:'记录过大'},413);
  let body: any;
  try { const text=await request.text(); if(text.length>100000)return json({error:'记录过大'},413);body=JSON.parse(text); } catch {return json({error:'JSON 无效'},400);}
  if(!validateMutation(body)) return json({error:'记录格式无效'},400);
  try {
    const db=getDb();
    const scope=and(eq(learningState.userId,user.userId),eq(learningState.itemKey,body.key));
    const current=(await db.select().from(learningState).where(scope))[0];
    const serialized=JSON.stringify(body.value);
    if(current?.mutationId===body.mutationId && current.value===serialized) return json({record:record(current)});
    const updatedAt=new Date().toISOString();
    let changed: (typeof learningState.$inferSelect)[];
    if(body.baseRevision===0) {
      changed=await db.insert(learningState).values({userId:user.userId,itemKey:body.key,value:serialized,revision:1,mutationId:body.mutationId,updatedAt}).onConflictDoNothing().returning();
    } else {
      changed=await db.update(learningState).set({value:serialized,revision:body.baseRevision+1,mutationId:body.mutationId,updatedAt}).where(and(scope,eq(learningState.revision,body.baseRevision))).returning();
    }
    if(changed[0]) return json({record:record(changed[0])});
    const latest=(await db.select().from(learningState).where(scope))[0];
    return json({error:'另一台设备已修改这条记录，请选择保留的版本。',record:latest?record(latest):null},409);
  } catch {return json({error:'暂时无法同步，当前设备副本已保留。'},503);}
}
