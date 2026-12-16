const types = new Set(['notice','departure','bankruptcy','franchise','error','staff_admin','event']);
const variants = new Set(['main','bc2']);
export const staffRoles = ['Бариста','Кассир','Официант','Мойщица','Повар'];
const short = (value, length) => typeof value === 'string' ? value.slice(0,length) : '';
const integer = (value,min,max) => Number.isInteger(value) && value>=min && value<=max;

export function staffChange(body) {
  if (!variants.has(body.variant)) return null;
  const target = short(body.staffId,64);
  if (body.kind !== 'staff_give' && !/^[\w-]{1,64}$/.test(target)) return null;
  if (body.kind === 'staff_remove') return {variant:body.variant,target};
  if (!staffRoles.includes(body.role) || !['m','f'].includes(body.sex) ||
      !integer(body.level,1,50) || typeof body.legendary!=='boolean') return null;
  return {variant:body.variant,target,role:body.role,sex:body.sex,level:body.level,legendary:body.legendary,name:short(body.name,28).trim()};
}

export async function collectDiagnostics(env,id,stats,now) {
  const variant = stats.variant;
  if (stats.adminProtocol!==4 || !variants.has(variant)) return [];
  const events = (Array.isArray(stats.diagnostics)?stats.diagnostics:[]).slice(0,12)
    .filter(x=>x && /^[a-f0-9-]{36}$/.test(x.id) && types.has(x.type));
  const team=(Array.isArray(stats.team)?stats.team:[]).slice(0,80)
    .filter(s=>s && /^[\w-]{1,64}$/.test(s.id) && staffRoles.includes(s.role))
    .map(s=>({id:s.id,name:short(s.name,28),role:s.role,sex:s.sex==='f'?'f':'m',level:integer(s.level,1,50)?s.level:1,legendary:s.legendary===true}));
  const prefix='custom_event_'+id+':';
  const sql=events.map(e=>env.DB.prepare('INSERT OR IGNORE INTO cache(key,val,at) VALUES (?1,?2,?3)')
    .bind(prefix+e.id,JSON.stringify({variant,type:e.type,day:integer(e.day,1,100000)?e.day:null,detail:short(e.detail,180),at:integer(e.at,now-30*86400000,now+60000)?e.at:now}),now));
  sql.push(env.DB.prepare('INSERT INTO cache(key,val,at) VALUES (?1,?2,?3) ON CONFLICT(key) DO UPDATE SET val=excluded.val,at=excluded.at')
    .bind('custom_team_'+id+':'+variant,JSON.stringify(team),now));
  if(events.length)sql.push(env.DB.prepare('DELETE FROM cache WHERE key IN (SELECT key FROM cache WHERE key>=?1 AND key<?2 ORDER BY at DESC,key DESC LIMIT -1 OFFSET 250)')
    .bind(prefix,prefix.slice(0,-1)+';'));
  await env.DB.batch(sql);
  return events.map(e=>e.id);
}

export async function diagnostics(env,id) {
  const prefix='custom_event_'+id+':';
  const [history,teams,cash,saves]=await Promise.all([
    env.DB.prepare('SELECT val FROM cache WHERE key>=?1 AND key<?2 ORDER BY at DESC,key DESC LIMIT 100')
      .bind(prefix,prefix.slice(0,-1)+';').all(),
    env.DB.prepare("SELECT substr(key,instr(key,':')+1) variant,val,at FROM cache WHERE key IN (?1,?2) ORDER BY at DESC")
      .bind('custom_team_'+id+':main','custom_team_'+id+':bc2').all(),
    env.DB.prepare('SELECT day,delta,at,substr(search,1,150) reason FROM cash_ledger WHERE tg_id=?1 ORDER BY id DESC LIMIT 30').bind(id).all(),
    env.DB.prepare(`SELECT substr(key,length('full_save_')+1) slot,at,json_extract(val,'$.data.level') level,
      json_extract(val,'$.data.day') day,json_extract(val,'$.data.money') money
      FROM cache WHERE key IN (?1,?2) AND json_valid(val)`).bind('full_save_'+id+'_current','full_save_'+id+'_previous').all(),
  ]);
  return {events:history.results.map(r=>JSON.parse(r.val)).sort((a,b)=>b.at-a.at),
    teams:teams.results.map(r=>({variant:r.variant,at:r.at,staff:JSON.parse(r.val)})),cash:cash.results,saves:saves.results};
}
