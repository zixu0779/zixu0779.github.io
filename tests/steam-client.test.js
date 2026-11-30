const assert=require('node:assert/strict');
const {download,schema,collectClient}=require('../lib/steam-auth/client.cjs');
(async()=>{
 const SteamUser=require('../lib/steam-auth/node_modules/steam-user');
 const {steamid}=require('../lib/steam-auth/state.cjs');
 const {failureMessage}=require('../lib/steam-auth/refresh.cjs');
 const logOn=SteamUser.prototype.logOn,logOff=SteamUser.prototype.logOff;
 SteamUser.prototype.logOn=function(){this.emit('error',Object.assign(Error('secret-token'),{eresult:5,code:'ECONNRESET'}))};
 SteamUser.prototype.logOff=function(){};
 try {
  const token='test.'+Buffer.from(JSON.stringify({sub:steamid,aud:['client','derive'],exp:Date.now()/1000+3600})).toString('base64url')+'.test';
  await assert.rejects(collectClient(token),error=>error.source==='cm-login' && error.eresult===5 && failureMessage(error).includes('source=cm-login') && failureMessage(error).includes('code=ECONNRESET; Steam EResult=5') && !failureMessage(error).includes('secret-token'));
 } finally {SteamUser.prototype.logOn=logOn;SteamUser.prototype.logOff=logOff}
 const reply={data:[{enamespace:1,version:3,entries:[{key:'user-collections.test',value:JSON.stringify({added:[10,20],removed:[20]})},{key:'user-collections.hidden',value:JSON.stringify({added:[]})}]}]};
 const client={_send(header,body,callback){assert.equal(header.proto.target_job_name,'CloudConfigStore.Download#1');assert.equal(schema.lookupType('Request').decode(body).versions[0].enamespace,1);callback(Buffer.from(schema.lookupType('Response').encode(reply).finish()),{proto:{eresult:1}})}};
 assert.deepEqual(await download(client),[10]);
 assert.deepEqual(await download({_send(_,__,cb){cb({toBuffer:()=>Buffer.from(schema.lookupType('Response').encode(reply).finish())},{proto:{eresult:1}})}}),[10]);
 await assert.rejects(download({_send(_,__,cb){cb(Buffer.alloc(0),{proto:{eresult:15}})}}),error=>error.source==='cloud-download' && error.eresult===15 && failureMessage(error).includes('source=cloud-download'));
 await assert.rejects(download({_send(_,__,cb){cb(Buffer.from(schema.lookupType('Response').encode({data:[]}).finish()),{proto:{eresult:1}})}}));
 console.log('Cloud protocol encoding, collection parsing and failure preservation passed');
})().catch(e=>{console.error(e);process.exitCode=1});
