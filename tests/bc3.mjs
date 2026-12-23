import assert from 'node:assert/strict'
import {onRequestPost} from '../functions/tg/webhook.js'
const replies=[]
const realFetch=global.fetch
try {
  global.fetch=async(url,o)=>{
    assert.ok(url.endsWith('/sendMessage'))
    replies.push(JSON.parse(o.body))
    return Response.json({ok:true})
  }
  for(const [text,type] of [['/bc3','private'],['/bc3@test_bot','private'],['/bc2','private'],['/bc30','private'],['/bc3','group']]){
    const body=JSON.stringify({message:{chat:{id:1,type},text}})
    const request=new Request('https://example.org/tg/webhook',{method:'POST',body})
    await onRequestPost({env:{},request})
  }
  const urls=replies.map(r=>new URL(r.reply_markup.inline_keyboard[0][0].web_app.url))
  assert.deepEqual(urls.map(u=>u.pathname),['/bc3/','/bc3/','/bc2/'])
  assert.equal(urls[0].origin,'https://brewcrew.pages.dev')
} finally {
  global.fetch=realFetch
}
