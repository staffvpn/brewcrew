// Queue keys sort by deadline. The receipt stays available even when Telegram
// is disabled or delivery fails. Multiple pollers can race to claim a notice.
export async function dispatchHelp(env,now,send){
  const h=new Date(now+10800000).getUTCHours();
  if(!env.DB||!env.BOT_TOKEN||h<10||h>=22)return;
  const db=env.DB;
  const {results}=await db.prepare(`SELECT q.key,q.at,r.val,p.tg_id
    FROM cache q LEFT JOIN cache r ON r.key=q.val
    LEFT JOIN players p ON p.tg_id=CAST(substr(q.key,24) AS INTEGER) AND p.write_ok=1 AND p.banned=0
    WHERE q.key>='crewPing:' AND q.key<=?1 AND q.at<=?2 ORDER BY q.key LIMIT 12`)
    .bind('crewPing:'+now+':~',now).all();
  for(const row of results){
    const lease=now+120000;
    const claim=await db.prepare('UPDATE cache SET at=?1 WHERE key=?2 AND at=?3').bind(lease,row.key,row.at).run();
    if(!claim.meta.changes)continue;
    const v=JSON.parse(row.val);
    if(row.tg_id&&v?.orders>0&&now-v.end<86400000){
      const text='☕ Тебе помогли с запарой!\nБариста '+v.name+' из «'+v.cafe+'» за стойкой '+(v.end-v.start)/60000+' мин.\n'+
        'Заказов навынос — '+v.orders+' на '+v.gross+' ₽. За помощь — '+v.fee+' ₽ (15%).\nВ твою кассу +'+(v.gross-v.fee)+' ₽.';
      try{
        const result=await send(env,'sendMessage',{chat_id:row.tg_id,text,link_preview_options:{is_disabled:true},
          reply_markup:{inline_keyboard:[[{text:'Открыть кофейню',web_app:{url:env.APP_URL||'https://brewcrew.pages.dev'}}]]}});
        if(!result?.ok&&![400,403].includes(result?.error_code))continue;
      }catch{continue;}
    }
    await db.prepare('DELETE FROM cache WHERE key=?1 AND at=?2').bind(row.key,lease).run();
  }
}
