(function(){
 const en=FrictionI18n.language()==='en';
 document.documentElement.lang=en?'en':'he';document.documentElement.dir=en?'ltr':'rtl';
 document.title=en?'FRICTION | Administration':'FRICTION | ניהול';
 if(!en)return;
 const observer=new MutationObserver(apply);
 function apply(){
  observer.disconnect();
  const walker=document.createTreeWalker(document.body,NodeFilter.SHOW_TEXT);
  while(walker.nextNode()){
   const node=walker.currentNode;
   if(node.parentElement?.closest('script,style,textarea,[data-i18n-skip]'))continue;
   const next=FrictionI18n.translate(node.nodeValue,'en');if(next!==node.nodeValue)node.nodeValue=next;
  }
  for(const node of document.querySelectorAll('[placeholder],[aria-label],[title]'))for(const attr of ['placeholder','aria-label','title']){
   if(node.hasAttribute(attr)){const value=node.getAttribute(attr),next=FrictionI18n.translate(value,'en');if(next!==value)node.setAttribute(attr,next);}
  }
  observer.observe(document.body,{subtree:true,childList:true,characterData:true,attributes:true,attributeFilter:['placeholder','aria-label','title']});
 }
 apply();
})();
