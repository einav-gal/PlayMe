import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
const source=readFileSync(new URL('../public/setup-viewport.js',import.meta.url),'utf8');
test('setup follows the visible viewport through keyboard opening and closing',()=>{
 const styles={},events={},viewportEvents={};
 const visualViewport={height:740,offsetTop:0,scale:1,addEventListener:(event,fn)=>viewportEvents[event]=fn};
 runInNewContext(source,{document:{documentElement:{style:{setProperty:(key,value)=>styles[key]=value}}},window:{innerHeight:800,visualViewport,addEventListener:(event,fn)=>events[event]=fn}});
 assert.equal(styles['--setup-viewport-height'],'740px');
 visualViewport.height=390;visualViewport.offsetTop=30;viewportEvents.resize();
 assert.equal(styles['--setup-viewport-height'],'390px');assert.equal(styles['--setup-viewport-top'],'30px');
 visualViewport.scale=2;visualViewport.height=200;viewportEvents.resize();assert.equal(styles['--setup-viewport-height'],'390px');
 visualViewport.scale=1;visualViewport.height=740;visualViewport.offsetTop=0;events.pageshow();
 assert.equal(styles['--setup-viewport-height'],'740px');assert.equal(styles['--setup-viewport-top'],'0px');
});
test('setup falls back to window height without the visual viewport API',()=>{
 const styles={},window={innerHeight:600,addEventListener(){}};
 runInNewContext(source,{document:{documentElement:{style:{setProperty:(k,v)=>styles[k]=v}}},window});
 assert.equal(styles['--setup-viewport-height'],'600px');
});
