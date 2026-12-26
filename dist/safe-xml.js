// Small bounded, non-validating XML reader for OpenXML data only. No DTD, entities,
// XInclude, scripts, network or DOM insertion. Reject unsupported markup.
import {LIMITS} from './security.js?v=2.1.2';
const XML='http://www.w3.org/XML/1998/namespace';
function entities(t){return t.replace(/&([^;\s<]{1,24});|&/g,(whole,name)=>{if(!name)throw Error('Malformed XML entity.');if(Object.hasOwn({amp:1,lt:1,gt:1,quot:1,apos:1},name))return {amp:'&',lt:'<',gt:'>',quot:'"',apos:"'"}[name];if(/^#(?:[0-9]{1,8}|x[0-9a-fA-F]{1,8})$/.test(name)){const n=name[1]==='x'?parseInt(name.slice(2),16):Number(name.slice(1));if(n===9||n===10||n===13||n>=32&&n<=0x10ffff&&!(n>=0xd800&&n<=0xdfff))return String.fromCodePoint(n);}throw Error('Custom or invalid XML entity is not supported.');});}
class XNode{
 constructor(name='',ns='',attrs=new Map(),children=[]){this.name=name;this.localName=name.split(':').pop();this.ns=ns;this.attrs=attrs;this.children=children;}
 getAttribute(n){return this.attrs.get(n)?.value??null;}
 getAttributeNS(ns,n){for(const [key,a] of this.attrs)if(a.ns===ns&&key.split(':').pop()===n)return a.value;return null;}
 getElementsByTagNameNS(ns,name){const out=[],stack=[...this.children].reverse();while(stack.length){const x=stack.pop();if(typeof x==='string')continue;if(x.ns===ns&&x.localName===name)out.push(x);for(let i=x.children.length-1;i>=0;i--)stack.push(x.children[i]);}return out;}
 get textContent(){const a=[],stack=[...this.children].reverse();while(stack.length){const x=stack.pop();if(typeof x==='string')a.push(x);else for(let i=x.children.length-1;i>=0;i--)stack.push(x.children[i]);}return a.join('');}
}
const namePattern=/^[A-Za-z_][\w.-]*(?::[A-Za-z_][\w.-]*)?/;
export function parseSafeXML(text){if(typeof text!=='string'||text.length>LIMITS.xmlBytes||/\u0000|<!\s*(?:DOCTYPE|ENTITY)/i.test(text))throw Error('XML too large or contains prohibited declarations.');const doc=new XNode(),stack=[{node:doc,ns:new Map([['xml',XML],['','']])}];let p=0,count=0,root=false;
 const current=()=>stack.at(-1);const addText=t=>{if(!t)return;if(stack.length===1&&t.trim())throw Error('Text outside XML root.');if(stack.length>1)current().node.children.push(t);};
 while(p<text.length){if(text[p]!=='<'){const end=text.indexOf('<',p);const q=end<0?text.length:end;addText(entities(text.slice(p,q)));p=q;continue;}
 if(text.startsWith('<!--',p)){const q=text.indexOf('-->',p+4);if(q<0)throw Error('Malformed XML comment.');p=q+3;continue;}
 if(text.startsWith('<?xml ',p)&&!root&&stack.length===1){const q=text.indexOf('?>',p+6);if(q<0)throw Error('Malformed XML declaration.');p=q+2;continue;}
 if(text.startsWith('<![CDATA[',p)){const q=text.indexOf(']]>',p+9);if(q<0)throw Error('Malformed CDATA.');addText(text.slice(p+9,q));p=q+3;continue;}
 if(text[p+1]==='!'||text[p+1]==='?')throw Error('Unsupported XML markup.');
 if(text[p+1]==='/'){const q=text.indexOf('>',p+2);if(q<0||stack.length<2||text.slice(p+2,q).trim()!==current().node.name)throw Error('Mismatched XML element.');stack.pop();p=q+1;continue;}
 p++;const m=text.slice(p,p+256).match(namePattern);if(!m)throw Error('Invalid XML element.');const name=m[0];p+=name.length;const raw=new Map();let self=false;
 while(p<text.length){while(/\s/.test(text[p]||'')&&p<text.length)p++;if(text.startsWith('/>',p)){p+=2;self=true;break;}if(text[p]==='>'){p++;break;}const a=text.slice(p,p+256).match(namePattern);if(!a||raw.size>=64||raw.has(a[0]))throw Error('Invalid XML attribute.');const key=a[0];p+=key.length;while(/\s/.test(text[p]||'')&&p<text.length)p++;if(text[p++]!=='=')throw Error('Malformed XML attribute.');while(/\s/.test(text[p]||'')&&p<text.length)p++;const quote=text[p++];if(quote!=='"'&&quote!=="'")throw Error('Malformed XML attribute.');const end=text.indexOf(quote,p);if(end<0||end-p>65536||text.slice(p,end).includes('<'))throw Error('Invalid XML attribute value.');raw.set(key,entities(text.slice(p,end)));p=end+1;}
 if(++count>100000||stack.length>48)throw Error('XML structure exceeds safety limit.');if(stack.length===1){if(root)throw Error('Multiple XML roots.');root=true;}
 const ns=new Map(current().ns);for(const [k,v] of raw)if(k==='xmlns'||k.startsWith('xmlns:'))ns.set(k==='xmlns'?'':k.slice(6),v);
 const prefix=name.includes(':')?name.split(':')[0]:'';if(!ns.has(prefix))throw Error('Undeclared XML namespace.');const attrs=new Map();for(const [k,v] of raw){if(k==='xmlns'||k.startsWith('xmlns:'))continue;const prefix=k.includes(':')?k.split(':')[0]:'';if(prefix&&!ns.has(prefix))throw Error('Undeclared XML attribute namespace.');attrs.set(k,{value:v,ns:prefix?ns.get(prefix):''});}
 const node=new XNode(name,ns.get(prefix),attrs);current().node.children.push(node);if(!self)stack.push({node,ns});
 }
 if(stack.length!==1||!root)throw Error('Incomplete XML document.');return doc;}
