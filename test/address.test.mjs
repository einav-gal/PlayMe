import test from 'node:test';
import assert from 'node:assert/strict';
import '../public/address.js';
import {selectMission} from '../engine.mjs';
import {publicState} from '../game.mjs';
const address=globalThis.frictionAddress;
test('role affects singular address and unknown role uses combined form',()=>{
 const text='בחרו אזור בגוף שבו תרצו לקבל מסאז׳.';
 assert.equal(address(text,'male'),'בחר אזור בגוף שבו תרצה לקבל מסאז׳.');
 assert.equal(address(text,'female'),'בחרי אזור בגוף שבו תרצי לקבל מסאז׳.');
 assert.equal(address(text,'any'),'בחר/י אזור בגוף שבו תרצה/י לקבל מסאז׳.');
 assert.equal(address('הקוקטייל שלכם: תנו לו שם.','female','female'),'הקוקטייל שלך: תני לו שם.');
 assert.equal(address('כל אחד יעסה אזור אחר.','female','female'),'כל אחד יעסה אזור אחר.');
});
test('male female and unspecified players can all draw formerly gender-filtered tasks',()=>{
 for(const role of ['male','female','any']){
 const s={mode:'couple',players:['א','ב'],roles:[role,role],equipment:{},phase:1,round:1,turn:0};
 const m={id:'test',touchAction:'בחרו מקום.',audience:'female',partnerGender:'male',requiresOtherMan:true,equipmentExplicit:true};
 assert.equal(selectMission(s,{pools:{1:{'♥':[m]}},pictures:{}},'♥','2').id,'test');
 }
});
test('display adapts each role and partner independently without changing stored card or English',()=>{
 const text='הניחו את ידו של הפרטנר בין כפות ידיכם.';
 const s={mode:'couple',players:['א','ב'],roles:['female','male'],turn:0,card:{suit:'♥',mission:{touchAction:text}},cardTranslations:{[text]:'Place your partner’s hand between your hands.'}};
 const shown=publicState(s,{});
 assert.equal(shown.card.mission.touchAction,'הניחי את ידו של הפרטנר בין כפות ידייך.');
 assert.equal(shown.translations[shown.card.mission.touchAction],s.cardTranslations[text]);
 assert.equal(s.card.mission.touchAction,text);
});
