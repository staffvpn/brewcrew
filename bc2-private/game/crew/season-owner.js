// Private-site owner grant. Only the digest is shipped, and the local save
// holds the entitlements, not a balance that can be repeatedly redeemed.
const ownerSeasonHash='56ca6de9b70d3670141faa0eefd96f7488d2b692ac3d5e65c461555d0c4e3a3c'
let ownerSeasonBusy=false
function ownerSeasonToken(){try{return new URLSearchParams(location.hash.slice(1)).get('owner-season')}catch{return null}}
function clearOwnerSeasonLink(){try{const u=new URL(location.href),p=new URLSearchParams(u.hash.slice(1));p.delete('owner-season');u.hash=p.toString();history.replaceState(null,'',u.href)}catch{}}
async function ownerSeasonValid(token){
 if(typeof token!=='string'||!/^[-_A-Za-z0-9]{43}$/.test(token)||!globalThis.crypto?.subtle)return false
 const digest=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(token))
 return Array.from(new Uint8Array(digest),n=>n.toString(16).padStart(2,'0')).join('')===ownerSeasonHash
}
function writeOwnerSeason(storage){
 const old=JSON.parse(storage.getItem(key)||'null')
 if(!old||old.v!==2||!s.city.property)return 'no-save'
 if(old.city?.season?.owner&&Object.keys(old.city.season.claimed||{}).length===60)return 'used'
 const before=JSON.stringify(s)
 try{
  seasonGrantOwner()
  if(Object.keys(seasonState().claimed).length!==60)throw Error('Incomplete grant')
  storage.setItem(key,JSON.stringify({...s,last:Date.now(),pause}))
  return 'granted'
 }catch(e){s=JSON.parse(before);initFloor();throw e}
}
async function redeemOwnerSeason(){
 const token=ownerSeasonToken(),known=s.ownerTestCredit===ownerCreditKey
 if(ownerSeasonBusy||!gameInitialized||!token&&!known||!ownerCreditEligible)return
 ownerSeasonBusy=true
 try{
  if(!known&&!await ownerSeasonValid(token)){clearOwnerSeasonLink();notify('Недействительный ключ сезонного доступа');return}
  if(!s.city.property){notify('Сначала выбери помещение');return}
  const action=()=>writeOwnerSeason(localStorage)
  // Already-authorized owner credit resumes automatically. The direct link
  // additionally opens the actual reward screen.
  const result=globalThis.navigator?.locks?.request?await navigator.locks.request(('bc2.closed.'+String(globalThis.BC2_TEST_UID||'guest')+'.'+'bc2.owner.season.nord'),action):action()
  if(result==='granted'||result==='used'){
   if(token){clearOwnerSeasonLink();route('season')}
   else if(result==='granted'&&active)render()
   topBar()
   if(result==='granted')notify('Сезон: 30/30, получено 60/60 наград')
  }else if(token)notify('Требуется существующее сохранение')
 }catch{notify('Не удалось сохранить награды. Открой ссылку повторно.')}
 finally{ownerSeasonBusy=false}
}
window.addEventListener('hashchange',()=>redeemOwnerSeason())
