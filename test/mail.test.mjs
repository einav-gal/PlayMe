import {test} from 'node:test';import assert from 'node:assert/strict';import {resendMailer} from '../mail.mjs';
test('email API uses configured sender and only the requested recipient; failures reject',async()=>{
 let body;const send=resendMailer({apiKey:'test-key',from:'FRICTION <login@example.com>',fetchImpl:async(url,options)=>{assert.equal(url,'https://api.resend.com/emails');assert.equal(options.headers.Authorization,'Bearer test-key');body=JSON.parse(options.body);return {ok:true};}});
 await send({to:'buyer@example.com',code:'12345678'});assert.deepEqual(body.to,['buyer@example.com']);assert.match(body.text,/12345678/);assert.equal(body.from,'FRICTION <login@example.com>');
 await assert.rejects(resendMailer({apiKey:'test',from:'test@example.com',fetchImpl:async()=>({ok:false})})({to:'buyer@example.com',code:'12345678'}));
});
