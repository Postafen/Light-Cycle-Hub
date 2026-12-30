var q=globalThis,X=q.ShadowRoot&&(q.ShadyCSS===void 0||q.ShadyCSS.nativeShadow)&&"adoptedStyleSheets"in Document.prototype&&"replace"in CSSStyleSheet.prototype,at=Symbol(),Tt=new WeakMap,O=class{constructor(i,t,e){if(this._$cssResult$=!0,e!==at)throw Error("CSSResult is not constructable. Use `unsafeCSS` or `css` instead.");this.cssText=i,this.t=t}get styleSheet(){let i=this.o,t=this.t;if(X&&i===void 0){let e=t!==void 0&&t.length===1;e&&(i=Tt.get(t)),i===void 0&&((this.o=i=new CSSStyleSheet).replaceSync(this.cssText),e&&Tt.set(t,i))}return i}toString(){return this.cssText}},Pt=r=>new O(typeof r=="string"?r:r+"",void 0,at),lt=(r,...i)=>{let t=r.length===1?r[0]:i.reduce((e,s,n)=>e+(o=>{if(o._$cssResult$===!0)return o.cssText;if(typeof o=="number")return o;throw Error("Value passed to 'css' function must be a 'css' function result: "+o+". Use 'unsafeCSS' to pass non-literal values, but take care to ensure page security.")})(s)+r[n+1],r[0]);return new O(t,r,at)},zt=(r,i)=>{if(X)r.adoptedStyleSheets=i.map(t=>t instanceof CSSStyleSheet?t:t.styleSheet);else for(let t of i){let e=document.createElement("style"),s=q.litNonce;s!==void 0&&e.setAttribute("nonce",s),e.textContent=t.cssText,r.appendChild(e)}},ht=X?r=>r:r=>r instanceof CSSStyleSheet?(i=>{let t="";for(let e of i.cssRules)t+=e.cssText;return Pt(t)})(r):r;var{is:te,defineProperty:ee,getOwnPropertyDescriptor:se,getOwnPropertyNames:ie,getOwnPropertySymbols:ne,getPrototypeOf:oe}=Object,J=globalThis,Lt=J.trustedTypes,re=Lt?Lt.emptyScript:"",ae=J.reactiveElementPolyfillSupport,R=(r,i)=>r,ct={toAttribute(r,i){switch(i){case Boolean:r=r?re:null;break;case Object:case Array:r=r==null?r:JSON.stringify(r)}return r},fromAttribute(r,i){let t=r;switch(i){case Boolean:t=r!==null;break;case Number:t=r===null?null:Number(r);break;case Object:case Array:try{t=JSON.parse(r)}catch{t=null}}return t}},Nt=(r,i)=>!te(r,i),Ht={attribute:!0,type:String,converter:ct,reflect:!1,useDefault:!1,hasChanged:Nt};Symbol.metadata??=Symbol("metadata"),J.litPropertyMetadata??=new WeakMap;var k=class extends HTMLElement{static addInitializer(i){this._$Ei(),(this.l??=[]).push(i)}static get observedAttributes(){return this.finalize(),this._$Eh&&[...this._$Eh.keys()]}static createProperty(i,t=Ht){if(t.state&&(t.attribute=!1),this._$Ei(),this.prototype.hasOwnProperty(i)&&((t=Object.create(t)).wrapped=!0),this.elementProperties.set(i,t),!t.noAccessor){let e=Symbol(),s=this.getPropertyDescriptor(i,e,t);s!==void 0&&ee(this.prototype,i,s)}}static getPropertyDescriptor(i,t,e){let{get:s,set:n}=se(this.prototype,i)??{get(){return this[t]},set(o){this[t]=o}};return{get:s,set(o){let a=s?.call(this);n?.call(this,o),this.requestUpdate(i,a,e)},configurable:!0,enumerable:!0}}static getPropertyOptions(i){return this.elementProperties.get(i)??Ht}static _$Ei(){if(this.hasOwnProperty(R("elementProperties")))return;let i=oe(this);i.finalize(),i.l!==void 0&&(this.l=[...i.l]),this.elementProperties=new Map(i.elementProperties)}static finalize(){if(this.hasOwnProperty(R("finalized")))return;if(this.finalized=!0,this._$Ei(),this.hasOwnProperty(R("properties"))){let t=this.properties,e=[...ie(t),...ne(t)];for(let s of e)this.createProperty(s,t[s])}let i=this[Symbol.metadata];if(i!==null){let t=litPropertyMetadata.get(i);if(t!==void 0)for(let[e,s]of t)this.elementProperties.set(e,s)}this._$Eh=new Map;for(let[t,e]of this.elementProperties){let s=this._$Eu(t,e);s!==void 0&&this._$Eh.set(s,t)}this.elementStyles=this.finalizeStyles(this.styles)}static finalizeStyles(i){let t=[];if(Array.isArray(i)){let e=new Set(i.flat(1/0).reverse());for(let s of e)t.unshift(ht(s))}else i!==void 0&&t.push(ht(i));return t}static _$Eu(i,t){let e=t.attribute;return e===!1?void 0:typeof e=="string"?e:typeof i=="string"?i.toLowerCase():void 0}constructor(){super(),this._$Ep=void 0,this.isUpdatePending=!1,this.hasUpdated=!1,this._$Em=null,this._$Ev()}_$Ev(){this._$ES=new Promise(i=>this.enableUpdating=i),this._$AL=new Map,this._$E_(),this.requestUpdate(),this.constructor.l?.forEach(i=>i(this))}addController(i){(this._$EO??=new Set).add(i),this.renderRoot!==void 0&&this.isConnected&&i.hostConnected?.()}removeController(i){this._$EO?.delete(i)}_$E_(){let i=new Map,t=this.constructor.elementProperties;for(let e of t.keys())this.hasOwnProperty(e)&&(i.set(e,this[e]),delete this[e]);i.size>0&&(this._$Ep=i)}createRenderRoot(){let i=this.shadowRoot??this.attachShadow(this.constructor.shadowRootOptions);return zt(i,this.constructor.elementStyles),i}connectedCallback(){this.renderRoot??=this.createRenderRoot(),this.enableUpdating(!0),this._$EO?.forEach(i=>i.hostConnected?.())}enableUpdating(i){}disconnectedCallback(){this._$EO?.forEach(i=>i.hostDisconnected?.())}attributeChangedCallback(i,t,e){this._$AK(i,e)}_$ET(i,t){let e=this.constructor.elementProperties.get(i),s=this.constructor._$Eu(i,e);if(s!==void 0&&e.reflect===!0){let n=(e.converter?.toAttribute!==void 0?e.converter:ct).toAttribute(t,e.type);this._$Em=i,n==null?this.removeAttribute(s):this.setAttribute(s,n),this._$Em=null}}_$AK(i,t){let e=this.constructor,s=e._$Eh.get(i);if(s!==void 0&&this._$Em!==s){let n=e.getPropertyOptions(s),o=typeof n.converter=="function"?{fromAttribute:n.converter}:n.converter?.fromAttribute!==void 0?n.converter:ct;this._$Em=s;let a=o.fromAttribute(t,n.type);this[s]=a??this._$Ej?.get(s)??a,this._$Em=null}}requestUpdate(i,t,e,s=!1,n){if(i!==void 0){let o=this.constructor;if(s===!1&&(n=this[i]),e??=o.getPropertyOptions(i),!((e.hasChanged??Nt)(n,t)||e.useDefault&&e.reflect&&n===this._$Ej?.get(i)&&!this.hasAttribute(o._$Eu(i,e))))return;this.C(i,t,e)}this.isUpdatePending===!1&&(this._$ES=this._$EP())}C(i,t,{useDefault:e,reflect:s,wrapped:n},o){e&&!(this._$Ej??=new Map).has(i)&&(this._$Ej.set(i,o??t??this[i]),n!==!0||o!==void 0)||(this._$AL.has(i)||(this.hasUpdated||e||(t=void 0),this._$AL.set(i,t)),s===!0&&this._$Em!==i&&(this._$Eq??=new Set).add(i))}async _$EP(){this.isUpdatePending=!0;try{await this._$ES}catch(t){Promise.reject(t)}let i=this.scheduleUpdate();return i!=null&&await i,!this.isUpdatePending}scheduleUpdate(){return this.performUpdate()}performUpdate(){if(!this.isUpdatePending)return;if(!this.hasUpdated){if(this.renderRoot??=this.createRenderRoot(),this._$Ep){for(let[s,n]of this._$Ep)this[s]=n;this._$Ep=void 0}let e=this.constructor.elementProperties;if(e.size>0)for(let[s,n]of e){let{wrapped:o}=n,a=this[s];o!==!0||this._$AL.has(s)||a===void 0||this.C(s,void 0,n,a)}}let i=!1,t=this._$AL;try{i=this.shouldUpdate(t),i?(this.willUpdate(t),this._$EO?.forEach(e=>e.hostUpdate?.()),this.update(t)):this._$EM()}catch(e){throw i=!1,this._$EM(),e}i&&this._$AE(t)}willUpdate(i){}_$AE(i){this._$EO?.forEach(t=>t.hostUpdated?.()),this.hasUpdated||(this.hasUpdated=!0,this.firstUpdated(i)),this.updated(i)}_$EM(){this._$AL=new Map,this.isUpdatePending=!1}get updateComplete(){return this.getUpdateComplete()}getUpdateComplete(){return this._$ES}shouldUpdate(i){return!0}update(i){this._$Eq&&=this._$Eq.forEach(t=>this._$ET(t,this[t])),this._$EM()}updated(i){}firstUpdated(i){}};k.elementStyles=[],k.shadowRootOptions={mode:"open"},k[R("elementProperties")]=new Map,k[R("finalized")]=new Map,ae?.({ReactiveElement:k}),(J.reactiveElementVersions??=[]).push("2.1.2");var _t=globalThis,Dt=r=>r,Z=_t.trustedTypes,Ot=Z?Z.createPolicy("lit-html",{createHTML:r=>r}):void 0,Kt="$lit$",C=`lit$${Math.random().toFixed(9).slice(2)}$`,Vt="?"+C,le=`<${Vt}>`,P=document,j=()=>P.createComment(""),B=r=>r===null||typeof r!="object"&&typeof r!="function",vt=Array.isArray,he=r=>vt(r)||typeof r?.[Symbol.iterator]=="function",dt=`[ 	
\f\r]`,U=/<(?:(!--|\/[^a-zA-Z])|(\/?[a-zA-Z][^>\s]*)|(\/?$))/g,Rt=/-->/g,Ut=/>/g,M=RegExp(`>|${dt}(?:([^\\s"'>=/]+)(${dt}*=${dt}*(?:[^ 	
\f\r"'\`<>=]|("|')|))|$)`,"g"),jt=/'/g,Bt=/"/g,Yt=/^(?:script|style|textarea|title)$/i,bt=r=>(i,...t)=>({_$litType$:r,strings:i,values:t}),d=bt(1),Gt=bt(2),we=bt(3),z=Symbol.for("lit-noChange"),p=Symbol.for("lit-nothing"),It=new WeakMap,T=P.createTreeWalker(P,129);function Ft(r,i){if(!vt(r)||!r.hasOwnProperty("raw"))throw Error("invalid template strings array");return Ot!==void 0?Ot.createHTML(i):i}var ce=(r,i)=>{let t=r.length-1,e=[],s,n=i===2?"<svg>":i===3?"<math>":"",o=U;for(let a=0;a<t;a++){let h=r[a],l,c,u=-1,g=0;for(;g<h.length&&(o.lastIndex=g,c=o.exec(h),c!==null);)g=o.lastIndex,o===U?c[1]==="!--"?o=Rt:c[1]!==void 0?o=Ut:c[2]!==void 0?(Yt.test(c[2])&&(s=RegExp("</"+c[2],"g")),o=M):c[3]!==void 0&&(o=M):o===M?c[0]===">"?(o=s??U,u=-1):c[1]===void 0?u=-2:(u=o.lastIndex-c[2].length,l=c[1],o=c[3]===void 0?M:c[3]==='"'?Bt:jt):o===Bt||o===jt?o=M:o===Rt||o===Ut?o=U:(o=M,s=void 0);let _=o===M&&r[a+1].startsWith("/>")?" ":"";n+=o===U?h+le:u>=0?(e.push(l),h.slice(0,u)+Kt+h.slice(u)+C+_):h+C+(u===-2?a:_)}return[Ft(r,n+(r[t]||"<?>")+(i===2?"</svg>":i===3?"</math>":"")),e]},I=class r{constructor({strings:i,_$litType$:t},e){let s;this.parts=[];let n=0,o=0,a=i.length-1,h=this.parts,[l,c]=ce(i,t);if(this.el=r.createElement(l,e),T.currentNode=this.el.content,t===2||t===3){let u=this.el.content.firstChild;u.replaceWith(...u.childNodes)}for(;(s=T.nextNode())!==null&&h.length<a;){if(s.nodeType===1){if(s.hasAttributes())for(let u of s.getAttributeNames())if(u.endsWith(Kt)){let g=c[o++],_=s.getAttribute(u).split(C),E=/([.?@])?(.*)/.exec(g);h.push({type:1,index:n,name:E[2],strings:_,ctor:E[1]==="."?ut:E[1]==="?"?gt:E[1]==="@"?mt:N}),s.removeAttribute(u)}else u.startsWith(C)&&(h.push({type:6,index:n}),s.removeAttribute(u));if(Yt.test(s.tagName)){let u=s.textContent.split(C),g=u.length-1;if(g>0){s.textContent=Z?Z.emptyScript:"";for(let _=0;_<g;_++)s.append(u[_],j()),T.nextNode(),h.push({type:2,index:++n});s.append(u[g],j())}}}else if(s.nodeType===8)if(s.data===Vt)h.push({type:2,index:n});else{let u=-1;for(;(u=s.data.indexOf(C,u+1))!==-1;)h.push({type:7,index:n}),u+=C.length-1}n++}}static createElement(i,t){let e=P.createElement("template");return e.innerHTML=i,e}};function H(r,i,t=r,e){if(i===z)return i;let s=e!==void 0?t._$Co?.[e]:t._$Cl,n=B(i)?void 0:i._$litDirective$;return s?.constructor!==n&&(s?._$AO?.(!1),n===void 0?s=void 0:(s=new n(r),s._$AT(r,t,e)),e!==void 0?(t._$Co??=[])[e]=s:t._$Cl=s),s!==void 0&&(i=H(r,s._$AS(r,i.values),s,e)),i}var pt=class{constructor(i,t){this._$AV=[],this._$AN=void 0,this._$AD=i,this._$AM=t}get parentNode(){return this._$AM.parentNode}get _$AU(){return this._$AM._$AU}u(i){let{el:{content:t},parts:e}=this._$AD,s=(i?.creationScope??P).importNode(t,!0);T.currentNode=s;let n=T.nextNode(),o=0,a=0,h=e[0];for(;h!==void 0;){if(o===h.index){let l;h.type===2?l=new K(n,n.nextSibling,this,i):h.type===1?l=new h.ctor(n,h.name,h.strings,this,i):h.type===6&&(l=new ft(n,this,i)),this._$AV.push(l),h=e[++a]}o!==h?.index&&(n=T.nextNode(),o++)}return T.currentNode=P,s}p(i){let t=0;for(let e of this._$AV)e!==void 0&&(e.strings!==void 0?(e._$AI(i,e,t),t+=e.strings.length-2):e._$AI(i[t])),t++}},K=class r{get _$AU(){return this._$AM?._$AU??this._$Cv}constructor(i,t,e,s){this.type=2,this._$AH=p,this._$AN=void 0,this._$AA=i,this._$AB=t,this._$AM=e,this.options=s,this._$Cv=s?.isConnected??!0}get parentNode(){let i=this._$AA.parentNode,t=this._$AM;return t!==void 0&&i?.nodeType===11&&(i=t.parentNode),i}get startNode(){return this._$AA}get endNode(){return this._$AB}_$AI(i,t=this){i=H(this,i,t),B(i)?i===p||i==null||i===""?(this._$AH!==p&&this._$AR(),this._$AH=p):i!==this._$AH&&i!==z&&this._(i):i._$litType$!==void 0?this.$(i):i.nodeType!==void 0?this.T(i):he(i)?this.k(i):this._(i)}O(i){return this._$AA.parentNode.insertBefore(i,this._$AB)}T(i){this._$AH!==i&&(this._$AR(),this._$AH=this.O(i))}_(i){this._$AH!==p&&B(this._$AH)?this._$AA.nextSibling.data=i:this.T(P.createTextNode(i)),this._$AH=i}$(i){let{values:t,_$litType$:e}=i,s=typeof e=="number"?this._$AC(i):(e.el===void 0&&(e.el=I.createElement(Ft(e.h,e.h[0]),this.options)),e);if(this._$AH?._$AD===s)this._$AH.p(t);else{let n=new pt(s,this),o=n.u(this.options);n.p(t),this.T(o),this._$AH=n}}_$AC(i){let t=It.get(i.strings);return t===void 0&&It.set(i.strings,t=new I(i)),t}k(i){vt(this._$AH)||(this._$AH=[],this._$AR());let t=this._$AH,e,s=0;for(let n of i)s===t.length?t.push(e=new r(this.O(j()),this.O(j()),this,this.options)):e=t[s],e._$AI(n),s++;s<t.length&&(this._$AR(e&&e._$AB.nextSibling,s),t.length=s)}_$AR(i=this._$AA.nextSibling,t){for(this._$AP?.(!1,!0,t);i!==this._$AB;){let e=Dt(i).nextSibling;Dt(i).remove(),i=e}}setConnected(i){this._$AM===void 0&&(this._$Cv=i,this._$AP?.(i))}},N=class{get tagName(){return this.element.tagName}get _$AU(){return this._$AM._$AU}constructor(i,t,e,s,n){this.type=1,this._$AH=p,this._$AN=void 0,this.element=i,this.name=t,this._$AM=s,this.options=n,e.length>2||e[0]!==""||e[1]!==""?(this._$AH=Array(e.length-1).fill(new String),this.strings=e):this._$AH=p}_$AI(i,t=this,e,s){let n=this.strings,o=!1;if(n===void 0)i=H(this,i,t,0),o=!B(i)||i!==this._$AH&&i!==z,o&&(this._$AH=i);else{let a=i,h,l;for(i=n[0],h=0;h<n.length-1;h++)l=H(this,a[e+h],t,h),l===z&&(l=this._$AH[h]),o||=!B(l)||l!==this._$AH[h],l===p?i=p:i!==p&&(i+=(l??"")+n[h+1]),this._$AH[h]=l}o&&!s&&this.j(i)}j(i){i===p?this.element.removeAttribute(this.name):this.element.setAttribute(this.name,i??"")}},ut=class extends N{constructor(){super(...arguments),this.type=3}j(i){this.element[this.name]=i===p?void 0:i}},gt=class extends N{constructor(){super(...arguments),this.type=4}j(i){this.element.toggleAttribute(this.name,!!i&&i!==p)}},mt=class extends N{constructor(i,t,e,s,n){super(i,t,e,s,n),this.type=5}_$AI(i,t=this){if((i=H(this,i,t,0)??p)===z)return;let e=this._$AH,s=i===p&&e!==p||i.capture!==e.capture||i.once!==e.once||i.passive!==e.passive,n=i!==p&&(e===p||s);s&&this.element.removeEventListener(this.name,this,e),n&&this.element.addEventListener(this.name,this,i),this._$AH=i}handleEvent(i){typeof this._$AH=="function"?this._$AH.call(this.options?.host??this.element,i):this._$AH.handleEvent(i)}},ft=class{constructor(i,t,e){this.element=i,this.type=6,this._$AN=void 0,this._$AM=t,this.options=e}get _$AU(){return this._$AM._$AU}_$AI(i){H(this,i)}};var de=_t.litHtmlPolyfillSupport;de?.(I,K),(_t.litHtmlVersions??=[]).push("3.3.3");var Wt=(r,i,t)=>{let e=t?.renderBefore??i,s=e._$litPart$;if(s===void 0){let n=t?.renderBefore??null;e._$litPart$=s=new K(i.insertBefore(j(),n),n,void 0,t??{})}return s._$AI(r),s};var xt=globalThis,y=class extends k{constructor(){super(...arguments),this.renderOptions={host:this},this._$Do=void 0}createRenderRoot(){let i=super.createRenderRoot();return this.renderOptions.renderBefore??=i.firstChild,i}update(i){let t=this.render();this.hasUpdated||(this.renderOptions.isConnected=this.isConnected),super.update(i),this._$Do=Wt(t,this.renderRoot,this.renderOptions)}connectedCallback(){super.connectedCallback(),this._$Do?.setConnected(!0)}disconnectedCallback(){super.disconnectedCallback(),this._$Do?.setConnected(!1)}render(){return z}};y._$litElement$=!0,y.finalized=!0,xt.litElementHydrateSupport?.({LitElement:y});var pe=xt.litElementPolyfillSupport;pe?.({LitElement:y});(xt.litElementVersions??=[]).push("4.2.2");var V=["Mon","Tue","Wed","Thu","Fri","Sat","Sun"],v=(r,i,t)=>Math.max(i,Math.min(t,r)),b=r=>{let i=(Math.round(r)%1440+1440)%1440;return`${String(Math.floor(i/60)).padStart(2,"0")}:${String(i%60).padStart(2,"0")}`};function $t(r){let i=[...r].sort((e,s)=>e-s);if(!i.length)return"No days yet";if(i.length===7)return"Every day";if(i.length>2&&i[i.length-1]-i[0]===i.length-1)return`${V[i[0]]} to ${V[i[i.length-1]]}`;let t=i.map(e=>V[e]);return t.length===1?t[0]:`${t.slice(0,-1).join(", ")} and ${t[t.length-1]}`}function yt(r){if(r<60)return`${r} min`;let i=Math.floor(r/60),t=r%60;return t?`${i} h ${t} min`:`${i} ${i===1?"hour":"hours"}`}function Q(r){return r.at==="time"?b(r.minutes):r.minutes?`${yt(Math.abs(r.minutes))} ${r.minutes<0?"before":"after"} ${r.at}`:r.at==="sunrise"?"Sunrise":"Sunset"}function w(r,i){let t=0;return r.map((e,s)=>{let n=e.minutes;if(e.at!=="time"){let o=(e.at==="sunrise"?i.rise:i.set)??(e.at==="sunrise"?360:1080),a=r.slice(s+1).find(h=>h.at==="time")?.minutes??1439;n=Math.min(Math.max(o+e.minutes,t),a)}return t=n,n})}function G(r,i){let t=r.slice(0,i).filter(s=>s.at==="time").pop(),e=r.slice(i+1).find(s=>s.at==="time");return[t?t.minutes+1:0,e?e.minutes-1:1439]}function tt(r,i){let t=w(r,i),e=r.map((n,o)=>({t:t[o],v:n.v,k:n.k}));if(!e.length)return[];let s=e[e.length-1];return[{...s,t:s.t-1440},...e,{...e[0],t:e[0].t+1440}]}function Y(r,i,t,e){let s=0;for(;s<r.length-1&&r[s+1].t<=i;)s++;let n=r[s],o=r[s+1];return!o||!e||i<n.t?n[t]:n[t]+(o[t]-n[t])*(i-n.t)/(o.t-n.t)}function $(r,i,t,e){if(!r.length)return"M0 0";let s=r.filter(a=>a.t>=0&&a.t<=1440),n=a=>+a.toFixed(2),o=`M0 ${n(t(Y(r,0,i,e)))}`;for(let a of s)o+=e?` L${n(a.t)} ${n(t(a[i]))}`:` H${n(a.t)} V${n(t(a[i]))}`;return e?`${o} L1440 ${n(t(Y(r,1440,i,e)))}`:`${o} H1440`}var A=r=>100-(v(r,2e3,6500)-2e3)/(4500/100),ue={dark:{night:[36,36,38],day:[44,62,76]},light:{night:[238,239,242],day:[213,233,246]}};function wt(r,i){let{night:t,day:e}=ue[i?"dark":"light"],s=o=>{let a=v((o+8)/16,0,1);return`rgb(${t.map((h,l)=>Math.round(h+(e[l]-h)*a)).join(",")})`},n=r.height.length-1;return`linear-gradient(90deg, ${r.height.map((o,a)=>`${s(o)} ${(a/n*100).toFixed(2)}%`).join(", ")})`}var kt=r=>r?"linear-gradient(#2a4258, #2c2c2e 50%, #573c1a)":"linear-gradient(#cfe4fb, #f6f4f0 50%, #fcd9ab)";var qt;function Xt(){return customElements.get("ha-form")?Promise.resolve():(qt??=(async()=>{let t=(await window.loadCardHelpers?.())?.createCardElement({type:"entities",entities:[]});t&&(await customElements.whenDefined("hui-entities-card"),await t.constructor.getConfigElement?.(),await customElements.whenDefined("ha-form"))})(),qt)}var Jt=lt`
  :host {
    --lch-fill: color-mix(in srgb, var(--primary-text-color) 6%, transparent);
    --lch-fill-2: color-mix(in srgb, var(--primary-text-color) 10%, transparent);
    --lch-outline: color-mix(in srgb, var(--primary-text-color) 24%, transparent);
    --lch-grid: color-mix(in srgb, var(--primary-text-color) 13%, transparent);
    --lch-on-primary: var(--text-primary-color, #fff);
    --lch-soft: color-mix(in srgb, var(--primary-color) 16%, transparent);
    --lch-warn: var(--warning-color, #ffa600);
    --lch-card: var(--ha-card-background, var(--card-background-color, #fff));
  }
  ha-card { padding: 16px; display: flex; flex-direction: column; gap: 14px; }
  .msg { padding: 24px 8px; text-align: center; color: var(--secondary-text-color); }
  button { font: inherit; color: inherit; cursor: pointer; }
  button:disabled { opacity: 0.45; cursor: default; }
  button:focus-visible, input:focus-visible { outline: 2px solid var(--primary-color); outline-offset: 2px; }
  .grow { flex: 1; min-width: 0; }
  .header { display: flex; align-items: center; gap: 10px; }
  .icon { width: 44px; height: 44px; border-radius: 50%; background: var(--lch-soft); color: var(--primary-color); display: flex; align-items: center; justify-content: center; flex-shrink: 0; }
  .name { font-size: 17px; font-weight: 500; }
  .sub { font-size: 13px; color: var(--secondary-text-color); margin-top: 2px; }
  .square { width: 44px; height: 44px; border-radius: 10px; border: 0; background: var(--lch-fill); display: flex; align-items: center; justify-content: center; flex-shrink: 0; --mdc-icon-size: 20px; }
  .square:hover { background: var(--lch-fill-2); }
  .auto { display: flex; align-items: center; gap: 12px; background: var(--lch-fill); border: 1px solid transparent; border-radius: 10px; padding: 4px 12px; min-height: 44px; box-sizing: border-box; }
  .auto.off { background: color-mix(in srgb, var(--lch-warn) 12%, transparent); border-color: color-mix(in srgb, var(--lch-warn) 60%, transparent); }
  .row-title { font-size: 14px; font-weight: 500; }
  .row-sub { font-size: 12px; color: var(--secondary-text-color); }
  .chips { display: flex; flex-wrap: wrap; gap: 6px; align-items: center; }
  .chip { min-height: 40px; padding: 0 13px; border-radius: 999px; border: 1px solid var(--lch-outline); background: transparent; font-size: 13px; display: inline-flex; align-items: center; gap: 7px; box-sizing: border-box; }
  .chip.on { background: var(--lch-soft); border-color: var(--primary-color); }
  .dot { width: 9px; height: 9px; border-radius: 50%; flex: none; }
  .dot.big { width: 12px; height: 12px; }
  .view { display: flex; flex-direction: column; gap: 14px; transition: opacity 0.2s; }
  .dim { opacity: 0.55; }
  .now { background: var(--lch-fill); border-radius: 10px; padding: 12px; display: flex; align-items: flex-end; gap: 20px; }
  .now .label { font-size: 12px; color: var(--secondary-text-color); }
  .now .big { font-size: 24px; font-weight: 500; line-height: 30px; white-space: nowrap; }
  .now .next { flex: 1; min-width: 0; text-align: right; font-size: 12px; line-height: 17px; color: var(--secondary-text-color); }
  .now .next b { font-weight: 400; color: var(--primary-text-color); }

  .graph-head { display: flex; align-items: center; min-height: 20px; font-size: 13px; font-weight: 500; }
  .graph-head span { font-size: 12px; font-weight: 400; color: var(--secondary-text-color); }
  .plot { position: relative; margin: 10px 10px 0 52px; }
  .plot.v { height: 200px; }
  .plot.k { height: 124px; }
  .plot.with-now { margin-top: 32px; }
  .plot.k.with-now { margin-top: 10px; }
  .bg { position: absolute; inset: 0; border-radius: 6px; }
  .tick { position: absolute; left: 0; right: 0; border-top: 1px solid var(--lch-grid); }
  .tick span { position: absolute; right: 100%; top: -8px; margin-right: 10px; font-size: 11px; line-height: 16px; color: var(--secondary-text-color); white-space: nowrap; }
  .plot svg { position: absolute; inset: 0; width: 100%; height: 100%; overflow: visible; pointer-events: none; }
  .plot path { fill: none; stroke-linejoin: round; vector-effect: non-scaling-stroke; }
  .now-line { position: absolute; top: 0; bottom: 0; border-left: 2px solid var(--primary-text-color); margin-left: -1px; }
  .plot.v .now-line { top: -13px; }
  .now-line span { position: absolute; bottom: 100%; transform: translateX(-50%); font-size: 11px; line-height: 16px; font-weight: 500; white-space: nowrap; }
  .now-dot { position: absolute; width: 16px; height: 16px; margin: -8px 0 0 -8px; box-sizing: border-box; border-radius: 50%; border: 3px solid var(--lch-card); box-shadow: 0 0 0 2px var(--primary-text-color); }
  .hours { position: relative; height: 16px; margin: 8px 10px 0 52px; }
  .hours span { position: absolute; transform: translateX(-50%); font-size: 11px; line-height: 16px; color: var(--secondary-text-color); }
  .add-here { position: absolute; inset: 0; width: 100%; height: 100%; border: 0; padding: 0; background: transparent; cursor: copy; }
  .point { position: absolute; width: 36px; height: 36px; margin: -18px 0 0 -18px; border: 0; padding: 0; background: transparent; display: flex; align-items: center; justify-content: center; cursor: grab; touch-action: none; z-index: 2; }
  .point:active { cursor: grabbing; }
  .locked .point, .locked .point:active { cursor: ns-resize; }
  .point span { width: 14px; height: 14px; box-sizing: border-box; border-radius: 50%; border: 3px solid var(--c); background: var(--lch-card); }
  .point.sun span { border-radius: 4px; transform: rotate(45deg); }
  .point.on { z-index: 3; }
  .point.on span { width: 20px; height: 20px; background: var(--c); box-shadow: 0 0 0 4px color-mix(in srgb, var(--c) 35%, transparent); }

  .cycles { display: flex; flex-direction: column; gap: 8px; }
  .cycle { background: var(--lch-fill); border-radius: 12px; padding: 8px 10px 8px 12px; display: flex; align-items: center; gap: 12px; }
  .cycle-main { flex: 1; min-width: 0; border: 0; background: none; text-align: left; padding: 2px 0; }
  .cycle-main div { white-space: nowrap; overflow: hidden; text-overflow: ellipsis; font-size: 12px; margin-top: 3px; }
  .cycle-main .cycle-name { font-size: 14px; font-weight: 500; margin: 0; }
  .cycle-main .status { white-space: normal; line-height: 1.35; }
  .muted { color: var(--secondary-text-color); }
  .warn { color: var(--lch-warn-text, var(--lch-warn)); }
  .small { min-height: 40px; padding: 0 12px; border-radius: 8px; border: 1px solid var(--lch-outline); background: transparent; font-size: 12px; white-space: nowrap; }
  .empty { border: 1px dashed var(--lch-outline); border-radius: 12px; background: transparent; min-height: 64px; display: flex; align-items: center; justify-content: center; gap: 8px; color: var(--secondary-text-color); }

  dialog { border: 0; padding: 0; overflow: hidden; width: min(600px, calc(100vw - 32px)); max-height: calc(100vh - 64px); border-radius: var(--ha-dialog-border-radius, 24px); background: var(--ha-dialog-surface-background, var(--card-background-color, #fff)); color: var(--primary-text-color); box-shadow: 0 8px 32px rgba(0, 0, 0, 0.35); --lch-card: var(--ha-dialog-surface-background, var(--card-background-color, #fff)); }
  dialog[open] { display: flex; flex-direction: column; animation: dialog-in 0.25s cubic-bezier(0.2, 0, 0, 1); }
  dialog::backdrop { background: rgba(0, 0, 0, 0.45); }
  @keyframes dialog-in { from { opacity: 0; transform: translateY(24px) scale(0.96); } }
  .body { flex: 1; min-height: 0; overflow-y: auto; overscroll-behavior: contain; padding: 12px 20px 24px; display: flex; flex-direction: column; gap: 22px; }
  .dlg-header { display: flex; align-items: center; gap: 8px; margin-left: -8px; }
  .dlg-title { font-size: 20px; font-weight: 500; }
  .dlg-sub { font-size: 12px; color: var(--secondary-text-color); margin-top: 2px; }
  .err { color: var(--error-color, #db4437); }
  .err { font-size: 13px; }
  .close { width: 44px; height: 44px; border: 0; border-radius: 50%; background: transparent; display: flex; align-items: center; justify-content: center; }
  .close:hover { background: var(--lch-fill); }
  section { display: flex; flex-direction: column; gap: 10px; }
  h2 { margin: 0; font-size: 13px; font-weight: 500; color: var(--primary-color); }
  .hint { margin: 0; font-size: 12px; color: var(--secondary-text-color); line-height: 1.45; }
  .field { display: flex; flex-direction: column; gap: 4px; font-size: 12px; color: var(--secondary-text-color); }
  input { font: inherit; font-size: 14px; min-height: 44px; box-sizing: border-box; border-radius: 8px; border: 1px solid var(--lch-outline); background: var(--lch-fill); color: var(--primary-text-color); padding: 0 12px; min-width: 0; }
  .seg { display: flex; gap: 3px; padding: 3px; border-radius: 10px; background: var(--lch-fill); }
  .seg button { flex: 1; min-height: 40px; border: 0; border-radius: 8px; background: transparent; font-size: 13px; font-weight: 500; color: var(--secondary-text-color); padding: 0 8px; }
  .seg button.on, .days button.on { background: var(--primary-color); color: var(--lch-on-primary); }
  .days { display: grid; grid-template-columns: repeat(7, minmax(0, 1fr)); gap: 6px; }
  .days button { min-height: 44px; border-radius: 10px; border: 0; background: var(--lch-fill); font-size: 13px; font-weight: 500; color: var(--secondary-text-color); padding: 0; }
  .days button:disabled { opacity: 1; }
  .tab { min-height: 44px; padding: 0 16px; border-radius: 10px; border: 1px solid var(--lch-outline); background: transparent; font-size: 14px; font-weight: 500; display: inline-flex; align-items: center; gap: 6px; --mdc-icon-size: 16px; }
  .tab.on { border-color: var(--primary-color); background: var(--lch-soft); }
  .tab.add { border-style: dashed; font-size: 13px; font-weight: 400; padding: 0 14px 0 10px; }
  .line { display: flex; align-items: center; gap: 12px; }
  label.line { cursor: pointer; margin-top: 12px; }
  .link { border: 0; background: none; min-height: 40px; padding: 0 4px; font-size: 12px; color: var(--secondary-text-color); white-space: nowrap; }
  .panel { background: var(--lch-fill); border-radius: 10px; padding: 4px 12px 12px; display: flex; flex-direction: column; gap: 10px; }
  .panel .line { min-height: 40px; font-size: 13px; font-weight: 500; }
  .panel .seg button { min-height: 36px; }
  .steppers { display: grid; grid-template-columns: repeat(auto-fit, minmax(140px, 1fr)); gap: 8px; }
  .stepper { display: flex; flex-direction: column; gap: 4px; font-size: 12px; color: var(--secondary-text-color); }
  .stepper > div { display: flex; align-items: center; border: 1px solid var(--lch-outline); border-radius: 10px; color: var(--primary-text-color); }
  .stepper button { width: 42px; height: 44px; border: 0; background: none; font-size: 18px; flex: none; }
  .stepper output { flex: 1; text-align: center; font-size: 13px; font-weight: 500; }
  .soft { min-height: 44px; padding: 0 18px 0 12px; border: 0; border-radius: 10px; background: var(--lch-soft); font-size: 13px; font-weight: 500; display: inline-flex; align-items: center; gap: 8px; --mdc-icon-size: 18px; }
  .outline { min-height: 44px; padding: 0 16px; border-radius: 10px; border: 1px solid var(--lch-outline); background: transparent; font-size: 13px; }
  .wrap { display: flex; flex-wrap: wrap; gap: 8px; }
  .bulbs { border: 1px solid var(--lch-outline); border-radius: 12px; padding: 2px 14px; }
  .bulb { display: flex; align-items: center; gap: 8px; min-height: 58px; font-size: 13px; }
  .bulb + .bulb { border-top: 1px solid var(--lch-grid); }
  .bulb small { display: block; font-size: 12px; color: var(--secondary-text-color); margin-top: 2px; }
  .bulb small.warn { color: var(--lch-warn-text, var(--lch-warn)); }
  .bulb.paused { padding: 10px 0; min-height: 0; }
  .bulb.paused small { line-height: 1.4; }
  .bulb input { width: 86px; padding: 0 8px; font-size: 13px; }
  .switch-row { display: flex; align-items: center; gap: 12px; min-height: 44px; font-size: 14px; cursor: pointer; }
  .switch-row small { display: block; font-size: 12px; color: var(--secondary-text-color); margin-top: 2px; line-height: 1.4; }
  .radio { display: flex; gap: 10px; align-items: flex-start; text-align: left; padding: 10px 12px; border-radius: 10px; border: 1px solid var(--lch-outline); background: transparent; }
  .radio.on { border-color: var(--primary-color); background: var(--lch-soft); }
  .radio b { display: block; font-size: 13px; font-weight: 500; }
  .radio small { display: block; font-size: 12px; color: var(--secondary-text-color); line-height: 1.4; margin-top: 2px; }
  .ring { width: 16px; height: 16px; border-radius: 50%; border: 2px solid var(--secondary-text-color); box-sizing: border-box; flex: none; margin-top: 1px; }
  .radio.on .ring { border: 5px solid var(--primary-color); }
  .body > * { flex-shrink: 0; }
  .actions { flex: none; padding: 10px 20px; border-top: 1px solid var(--lch-grid); display: flex; flex-direction: column; gap: 8px; }
  .actions .line { gap: 8px; min-height: 44px; }
  .actions .outline, .actions .primary { white-space: nowrap; }
  .discard { color: var(--error-color, #db4437); border-color: currentColor; }
  .undo { display: inline-flex; align-items: center; gap: 6px; color: var(--primary-text-color); --mdc-icon-size: 16px; }
  .ghost { color: var(--primary-text-color); opacity: 0.65; }
  .plot .ghost path { stroke-dasharray: 1 6; stroke-linecap: round; }
  .danger { border: 0; background: transparent; color: var(--error-color, #db4437); min-height: 44px; padding: 0 8px; font-size: 14px; }
  .primary { border: 0; border-radius: 10px; min-height: 44px; background: var(--primary-color); color: var(--lch-on-primary); font-weight: 700; padding: 0 24px; font-size: 14px; }
  @media (max-width: 600px) {
    dialog { width: 100vw; max-width: 100vw; height: 100%; max-height: 100%; margin: 0; border-radius: 0; }
    .body { padding: max(12px, env(safe-area-inset-top)) 16px 24px; }
    .actions { padding: 10px 16px max(10px, env(safe-area-inset-bottom)); }
    .now { gap: 14px; }
    .now .big { font-size: 20px; }
  }
  @media (prefers-reduced-motion: reduce) { dialog[open] { animation: none; } }
`;var ge={dark:["#ffb74d","#81d4fa","#e1a7ec","#a5d6a7","#ff8a80","#80cbc4","#fff176","#b0bec5"],light:["#b45309","#01579b","#7b1fa2","#2e7d32","#c62828","#00695c","#827717","#455a64"]},st=[5,10,15,20,30,45,60,90,120,180,240,360,480,720],me=[0,6,12,18,24],Qt="light-cycle-hub-lock-times",D=r=>JSON.parse(JSON.stringify(r)),At=r=>Object.entries(r).some(([i,t])=>i!=="exclude"&&t?.length>0),fe=[["next_point","Leave it until the next point","The cycle takes over at the next point on the graph, at least 15 minutes later"],["tomorrow","Leave it until tomorrow","The cycle takes over again at 04:00"],["after","Put it back after a set time","Counted from the last change. Changing the light again starts the time over."]],it=class extends y{constructor(){super(...arguments);this._active="";this._open=!1;this._group=0;this._sel=0;this._save="";this._fresh="";this._savedTop=100;this._saveErr="";this._confirm="";this._formReady=!1;this._lock=_e()}static{this.styles=Jt}static{this.properties={hass:{attribute:!1},_config:{state:!0},_data:{state:!0},_error:{state:!0},_active:{state:!0},_draft:{state:!0},_open:{state:!0},_group:{state:!0},_sel:{state:!0},_bulbs:{state:!0},_save:{state:!0},_saveErr:{state:!0},_confirm:{state:!0},_saved:{state:!0},_formReady:{state:!0},_lock:{state:!0}}}static getConfigElement(){return document.createElement("light-cycles-card-editor")}static getStubConfig(){return{}}setConfig(t){this._config=t}getCardSize(){return 10}getGridOptions(){return{columns:12,min_columns:6}}connectedCallback(){super.connectedCallback(),this.hass&&!this._unsub&&this._subscribe()}disconnectedCallback(){super.disconnectedCallback(),this._unsub?.then(t=>t()).catch(()=>{}),this._unsub=void 0}willUpdate(t){t.has("hass")&&this.hass&&!this._unsub&&this.isConnected&&this._subscribe()}updated(){let t=this.renderRoot.querySelector("dialog");t&&this._open&&!t.open&&t.showModal()}_subscribe(){this._unsub=this.hass.connection.subscribeMessage(t=>{this._data=t,this._error=void 0},{type:"light_cycle_hub/subscribe"}),this._unsub.catch(t=>{this._error=t?.message??String(t),window.setTimeout(()=>{this._unsub=void 0,this.isConnected&&this._subscribe()},5e3)})}async _ws(t,e={}){try{return await this.hass.callWS({...e,type:`light_cycle_hub/${t}`})}catch(s){let n=s.message??String(s);this.dispatchEvent(new CustomEvent("hass-notification",{detail:{message:n},bubbles:!0,composed:!0}));return}}get _dark(){return this.hass?.themes?.darkMode??!1}_color(t){let e=ge[this._dark?"dark":"light"],s=this._data?.cycles.findIndex(n=>n.id===t)??0;return e[(s<0?this._data?.cycles.length??0:s)%e.length]}_show(t,e){return t<.05?"Off":e==="lumen"?`${t<20?Math.round(t):Math.round(t/10)*10} lm`:`${t<1?t.toFixed(1):Math.round(t)}%`}_clock(t){let e={timeZone:this.hass.config.time_zone},s=new Date(t*1e3),n=new Intl.DateTimeFormat("en-GB",{...e,hour:"2-digit",minute:"2-digit"}).format(s),o=new Intl.DateTimeFormat("en-CA",e),a=o.format(new Date);return o.format(s)===a?n:o.format(s)===o.format(new Date(Date.now()+864e5))?`${n} tomorrow`:`${new Intl.DateTimeFormat("en-GB",{...e,weekday:"short"}).format(s)} ${n}`}render(){if(!this._config||!this.hass)return p;if(this._error)return d`<ha-card><div class="msg">Couldn't load the light cycles: ${this._error}<br />Is Light Cycle Hub added under Settings → Devices & services?</div></ha-card>`;let t=this._data;if(!t)return d`<ha-card><div class="msg">Loading…</div></ha-card>`;let e=t.cycles.filter(n=>n.enabled).length,s=t.cycles.find(n=>n.id===this._active)??t.cycles[0];return d`
      <ha-card style="--lch-warn-text:${this._dark?"#ffb74d":"#9a5200"}">
        <div class="header">
          <div class="icon"><ha-icon icon="mdi:lightbulb-auto-outline"></ha-icon></div>
          <div class="grow">
            <div class="name">${this._config.title||"Light cycles"}</div>
            <div class="sub">
              ${t.cycles.length?`${e} of ${t.cycles.length} cycle${t.cycles.length===1?"":"s"} on`:"No cycles yet"}
            </div>
          </div>
          <button class="square" aria-label="New light cycle" title="New light cycle" @click=${()=>this._edit()}>
            <ha-icon icon="mdi:plus"></ha-icon>
          </button>
        </div>
        <div class="auto ${t.auto?"":"off"}">
          <div class="grow">
            <span class="row-title">Auto lighting</span>
            <span class="row-sub">· ${t.auto?"On":"Off, lights stay as they are"}</span>
          </div>
          <ha-switch
            aria-label="Auto lighting"
            .checked=${t.auto}
            @change=${n=>this._ws("auto",{on:n.target.checked})}
          ></ha-switch>
        </div>
        ${s?d`${this._renderView(t,s)}
              <div class="cycles">${t.cycles.map(n=>this._renderRow(t,n))}</div>`:d`<button class="empty" @click=${()=>this._edit()}>
              <ha-icon icon="mdi:lightbulb-plus-outline"></ha-icon><span>Add your first light cycle</span>
            </button>`}
      </ha-card>
      ${this._open?this._renderDialog(t):p}
    `}_renderView(t,e){let s=this._color(e.id),n=`${t.minute/1440*100}%`,o=l=>100-l/e.top*100,a=t.cycles.filter(l=>l.id!==e.id),h=t.cycles.some(l=>l.use_color);return d`<div class="view ${t.auto?"":"dim"}">
      ${t.cycles.length>1?d`<div class="chips">
            ${t.cycles.map(l=>d`<button class="chip ${l===e?"on":""}" aria-pressed=${l===e} @click=${()=>this._active=l.id}>
                <span class="dot" style="background:${this._color(l.id)}"></span>${l.name}
              </button>`)}
          </div>`:p}
      <div class="now">
        <div>
          <div class="label">Now, ${b(t.minute)} · ${$t(e.days)}</div>
          <div class="big">${e.now?this._show(e.now.v,e.unit):"\u2013"}</div>
        </div>
        ${e.use_color&&e.now&&e.now.v>=.05?d`<div class="big">${Math.round(e.now.k/50)*50} K</div>`:p}
        ${e.next?d`<div class="next">
              ${e.now&&Math.abs(e.next.v-e.now.v)<.5?"Until":"Next,"} ${this._clock(e.next.at)}<br /><b
                >${this._show(e.next.v,e.unit)}${e.use_color&&e.next.v>=.05?`, ${Math.round(e.next.k)} K`:""}</b
              >
            </div>`:p}
      </div>
      <div>
        <div class="graph-head">
          <div class="grow">Brightness</div>
          ${t.sun.rise!=null&&t.sun.set!=null?d`<span>Sun up ${b(t.sun.rise)}, down ${b(t.sun.set)}</span>`:p}
        </div>
        <div class="plot v with-now" role="img" aria-label="Brightness of ${e.name} through the day">
          <div class="bg" style="background:${wt(t.sun,this._dark)}"></div>
          ${this._ticksV(e.top,e.unit)}
          ${a.map(l=>this._line($(l.curve,"v",c=>100-c/l.top*100,l.fade),this._color(l.id),1.5,l.enabled?.5:.15))}
          ${this._line($(e.curve,"v",o,e.fade),s,3)}
          <div class="now-line" style="left:${n}"><span>Now ${b(t.minute)}</span></div>
          ${e.now?d`<div class="now-dot" style="left:${n};top:${o(e.now.v)}%;background:${s}"></div>`:p}
        </div>
        ${h?p:this._hours()}
      </div>
      ${h?d`<div>
            <div class="graph-head">Colour temperature</div>
            <div class="plot k with-now" role="img" aria-label="Colour temperature of ${e.name} through the day">
              <div class="bg" style="background:${kt(this._dark)}"></div>
              ${this._ticksK()}
              ${a.filter(l=>l.use_color).map(l=>this._line($(l.curve,"k",A,l.fade),this._color(l.id),1.5,l.enabled?.5:.15))}
              ${e.use_color?this._line($(e.curve,"k",A,e.fade),s,3):p}
              <div class="now-line" style="left:${n}"></div>
              ${e.use_color&&e.now?d`<div class="now-dot" style="left:${n};top:${A(e.now.k)}%;background:${s}"></div>`:p}
            </div>
            ${this._hours()}
          </div>`:p}
    </div>`}_line(t,e,s,n=1){return d`<svg aria-hidden="true" viewBox="0 0 1440 100" preserveAspectRatio="none" style="opacity:${n}">
      ${Gt`<path d=${t} stroke=${e} stroke-width=${s}></path>`}
    </svg>`}_ticksV(t,e){return[0,25,50,75,100].map(s=>d`<div class="tick" style="top:${100-s}%">
        <span>${e==="lumen"?`${Math.round(t*s/1e3)*10} lm`:`${s}%`}</span>
      </div>`)}_ticksK(){return[2e3,8500/2,6500].map(t=>d`<div class="tick" style="top:${A(t)}%"><span>${t} K</span></div>`)}_hours(){return d`<div class="hours">
      ${me.map(t=>d`<span style="left:${t/24*100}%">${String(t).padStart(2,"0")}:00</span>`)}
    </div>`}_status(t,e){if(!e.enabled)return{text:"Off"};if(!t.auto)return{text:"Auto lighting is off"};if(!e.lights)return{text:"No lights found",warn:!0};if(e.paused.length){let a=Math.min(...e.paused.map(l=>l.until));return{text:`${e.paused.length===e.lights?"Paused":e.paused.length===1?`${e.paused[0].name} paused`:`${e.paused.length} of ${e.lights} paused`} until ${this._clock(a)}`,warn:!0,title:`Changed by hand: ${e.paused.map(l=>l.name).join(", ")}`}}if(e.shared_with.length)return{text:`Some lights already follow ${e.shared_with.join(" and ")}`,warn:!0};if(!e.now)return{text:"Nothing planned today"};let s=this._show(e.now.v,e.unit);if(!e.next)return{text:`Now ${s.toLowerCase()}`};let n=this._show(e.next.v,e.unit),o=this._clock(e.next.at);return{text:n===s?`Now ${s.toLowerCase()} until ${o}`:`Now ${s.toLowerCase()}, then ${n.toLowerCase()} at ${o}`}}_renderRow(t,e){let s=this._status(t,e);return d`<div class="cycle ${e.enabled&&t.auto?"":"dim"}">
      <span class="dot big" style="background:${this._color(e.id)}"></span>
      <button class="cycle-main" aria-label="Edit ${e.name}" @click=${()=>this._edit(e)}>
        <div class="cycle-name">${e.name}</div>
        <div class="muted">${e.target_names.join(", ")||"No lights picked"}</div>
        <div class="status ${s.warn?"warn":""}" title=${s.title??p}>${s.text}</div>
      </button>
      ${e.enabled&&t.auto&&e.paused.length?d`<button class="small" @click=${()=>this._ws("resume",{cycle_id:e.id})}>Resume</button>`:p}
      <ha-switch
        aria-label="${e.name} on"
        .checked=${e.enabled}
        @change=${n=>this._ws("enable",{cycle_id:e.id,enabled:n.target.checked})}
      ></ha-switch>
    </div>`}_edit(t){let e=t??this._data.new_cycle,s=Object.keys(this._data.new_cycle),n=Object.fromEntries(s.map(o=>[o,e[o]]));this._saved=t?D(n):void 0,this._savedTop=t?.top??100,this._draft=Zt(n),this._fresh=t?"":Et(n),this._group=t?Math.max(0,this._draft.groups.findIndex(o=>o.days.join()===t.days.join())):0,this._sel=0,this._save="",this._saveErr="",this._confirm="",this._open=!0,this._bulbs=void 0,t&&(this._active=t.id),this._loadBulbs(),Xt().then(()=>this._formReady=!0)}async _loadBulbs(){let t=this._draft?.target??{},e=At(t)?await this._ws("bulbs",{target:t,bulbs:this._draft.bulbs}):[];e&&(this._bulbs=e)}_set(t){let e=D(this._draft);t(e),this._draft=e,this._save="",this._confirm=""}get _dirty(){return this._draft?Et(this._draft)!==(this._saved?Et(this._saved):this._fresh):!1}_problem(){let t=this._draft;return t.name.trim()?At(t.target)?"":"Pick at least one light or room":"Give the cycle a name"}async _store(){let t=this._problem();if(t){this._save="error",this._saveErr=t;return}this._save="saving",this._confirm="";let e=this._top,s=Ct(this._draft);s.enabled=this._data.cycles.find(n=>n.id===s.id)?.enabled??s.enabled;try{let n=await this.hass.callWS({type:"light_cycle_hub/save",cycle:s}),o=this._g.days.join();this._saved=D(n),this._savedTop=e,this._draft=Zt(n),this._group=Math.max(0,n.groups.findIndex(a=>a.days.join()===o)),this._active=n.id,this._save="saved",this._saveErr=""}catch(n){this._save="error",this._saveErr=n.message??String(n)}}_close(){if(this._dirty&&this._confirm!=="discard"){this._confirm="discard";return}this._shut()}_shut(){this.renderRoot.querySelector("dialog")?.close(),this._open=!1}async _delete(){if(this._confirm!=="delete"){this._confirm="delete";return}await this._ws("delete",{cycle_id:this._draft.id}),this._shut()}get _savedGroup(){let t=this._g.from;return t===void 0?void 0:this._saved?.groups[t]}_fromSaved(t){return this._saved.unit===this._draft.unit?t:this._round(t/this._savedTop*this._top)}_original(t){let e=t.from===void 0?void 0:this._savedGroup?.points[t.from];if(!e)return;let s=e.at===t.at&&e.minutes===t.minutes&&e.k===t.k,n=t.alt?.unit===this._saved.unit&&t.alt.now===t.v&&t.alt.v===e.v;if(!(s&&(this._fromSaved(e.v)===t.v||n)))return{...e,v:this._fromSaved(e.v),from:t.from}}_undoPoint(t){let e=this._original(this._g.points[t]);if(!e)return;let s=this._data.sun,n=this._g.points.filter((l,c)=>c!==t),[o]=w([e],s),a=w(n,s).filter(l=>l<o).length,h=[...n.slice(0,a),e,...n.slice(a)];if(e.at==="time"){let[l,c]=G(h,a);if(l>c)return;h[a]={...e,minutes:v(e.minutes,l,c)}}this._points(()=>h),this._sel=a}get _g(){return this._draft.groups[Math.min(this._group,this._draft.groups.length-1)]}_points(t){let e=this._draft.groups.indexOf(this._g);this._set(s=>{let n=s.groups[e];n.points=t(n.points)??n.points})}get _top(){let t=this._draft;if(t.unit!=="lumen")return 100;let e=Math.max(0,...(this._bulbs??[]).map(n=>n.max_lm)),s=t.groups.flatMap(n=>n.points.map(o=>o.v));return Math.max(100,Math.floor((e||800)/100)*100,...s)}_moveTo(t,e,s={}){let n=this._data.sun,o=this._g.points,a=w(o,n),h=o[t],l=h.minutes;if(h.at==="time"){let[c,u]=G(o,t),g=Math.max(c,t?Math.ceil(a[t-1]):0),_=Math.min(u,t<o.length-1?Math.floor(a[t+1]):1439);l=v(Math.round(e/5)*5,g,Math.max(g,_))}else{let c=(h.at==="sunrise"?n.rise:n.set)??(h.at==="sunrise"?360:1080),u=t?a[t-1]:0,g=t<o.length-1?a[t+1]:1439;l=v(Math.round((v(e,u,g)-c)/5)*5,-720,720)}this._points(c=>{c[t]={...c[t],...s,minutes:l}})}_setAnchor(t,e){let s=this._data.sun,n=this._g.points;if(n[t].at===e)return;let o=w(n,s)[t],a;if(e==="time"){let[h,l]=G(n,t);if(h>l)return;a=v(Math.round(o),h,l)}else{let h=(e==="sunrise"?s.rise:s.set)??(e==="sunrise"?360:1080),l=Math.round((o-h)/5)*5;a=Math.abs(l)<=180?l:0}this._points(h=>{h[t]={...h[t],at:e,minutes:a}})}_round(t){return this._draft.unit==="percent"?v(Math.round(t),0,100):v(t<20?Math.round(t):Math.round(t/10)*10,0,2e4)}_stepV(t,e){let s=this._g.points[t].v,n=this._draft.unit==="lumen",o=n?20:10,a=e>0?s<o:s<=o,h=n?a?2:s<200||s===200&&e<0?10:50:a?1:5;this._points(l=>{l[t].v=v(this._round(s+e*h),0,n?this._top:100)})}_stepK(t,e){this._points(s=>{s[t].k=v(Math.round(s[t].k/100)*100+e*100,2e3,6500)})}_setLock(t){this._lock=t;try{localStorage.setItem(Qt,t?"1":"")}catch{}}_down(t,e,s){let n=t.currentTarget,o=n.closest(".plot"),a=1/0;o.querySelectorAll(".point").forEach((h,l)=>{let c=h.getBoundingClientRect(),u=Math.hypot(t.clientX-c.left-c.width/2,t.clientY-c.top-c.height/2);u<a-.5&&([a,e]=[u,l])}),this._drag={i:e,key:s,plot:o},n.setPointerCapture(t.pointerId),this._sel=e}_move(t){let e=this._drag;if(!e)return;let s=e.plot.getBoundingClientRect(),n=v(1-(t.clientY-s.top)/s.height,0,1),o=e.key==="v"?{v:this._round(n*this._top)}:{k:Math.round((2e3+n*4500)/50)*50};this._lock?this._points(a=>void Object.assign(a[e.i],o)):this._moveTo(e.i,(t.clientX-s.left)/s.width*1440,o)}_key(t,e,s){let n={ArrowLeft:-5,ArrowRight:5}[t.key],o={ArrowUp:1,ArrowDown:-1}[t.key];if(t.key==="Delete")this._remove(e);else{if(n&&this._lock)return;if(n)this._moveTo(e,w(this._g.points,this._data.sun)[e]+n);else if(o)s==="v"?this._stepV(e,o):this._stepK(e,o);else return}t.preventDefault(),t.key!=="Delete"&&(this._sel=e)}_insert(t,e){let s=this._g.points;if(s.length>=48)return;let n=tt(s,this._data.sun),a=w(s,this._data.sun).filter(g=>g<=t).length,h=[...s.slice(0,a),s[0],...s.slice(a)],[l,c]=G(h,a);if(l>c)return;let u={at:"time",minutes:v(Math.round(t/5)*5,l,c),v:this._round(e??Y(n,t,"v",!0)),k:Math.round(Y(n,t,"k",!0)/50)*50};this._points(g=>[...g.slice(0,a),u,...g.slice(a)]),this._sel=a}_addPoint(){let t=[...w(this._g.points,this._data.sun),1440],e=n=>t[n+1]-t[n],s=Math.min(this._sel,t.length-2);if(e(s)<20)for(let n=0;n<t.length-1;n++)e(n)>e(s)&&(s=n);this._insert(t[s]+e(s)/2)}_remove(t){this._g.points.length<2||(this._points(e=>e.filter((s,n)=>n!==t)),this._sel=Math.max(0,t-1))}_ready(t){let e=this._draft.unit==="lumen"?this._top/100:1;return D(t).map(s=>({...s,v:this._round(s.v*e)}))}_setUnit(t){if(t===this._draft.unit)return;let e=this._top;this._draft={...this._draft,unit:t};let s=Math.max(0,...(this._bulbs??[]).map(a=>a.max_lm))||800,n=t==="lumen"?Math.max(100,Math.floor(s/100)*100):100,o=t==="lumen"?"percent":"lumen";this._set(a=>a.groups.forEach(h=>h.points.forEach(l=>{let c=l.v;l.v=l.alt?.unit===t&&l.alt.now===l.v?l.alt.v:this._round(l.v/e*n),l.alt={unit:o,v:c,now:l.v}})))}_held(t,e){let s=this._g.points[t],n=this._data.sun,o=s.at==="sunrise"?n.rise:s.at==="sunset"?n.set:null;if(o==null||Math.abs(o+s.minutes-e[t])<1)return p;let a=o+s.minutes<e[t];return d`<p class="hint warn">
      ${a?`Today that would be ${b(o+s.minutes)}, before point ${t}, so it waits for that point.`:`Today that would be ${b(o+s.minutes)}, after the next point with a clock time, so it happens at ${b(e[t])}.`}
    </p>`}_addGroup(){let t=this._draft.groups.indexOf(this._g);this._set(e=>{let s=e.groups[t],o=[5,6].every(a=>s.days.includes(a))&&s.days.length>2?[5,6]:s.days.length>1?s.days.slice(-1):[];s.days=s.days.filter(a=>!o.includes(a)),e.groups.push({days:o,points:D(s.points),from:s.from})}),this._group=this._draft.groups.length-1}_removeGroup(){let t=this._draft.groups.indexOf(this._g);this._set(e=>{let[s]=e.groups.splice(t,1);e.groups[0].days=[...e.groups[0].days,...s.days].sort((n,o)=>n-o)}),this._group=0,this._sel=0}_takeDay(t){let e=this._draft.groups.indexOf(this._g);this._set(s=>s.groups.forEach((n,o)=>{let a=n.days.filter(h=>h!==t);n.days=o===e?[...a,t].sort((h,l)=>h-l):a}))}_seg(t,e,s){return d`<div class="seg">
      ${t.map(([n,o])=>d`<button class=${n===e?"on":""} aria-pressed=${n===e} @click=${()=>s(n)}>${o}</button>`)}
    </div>`}_stepper(t,e,s,n,o){return d`<div class="stepper"><span>${t}</span>
      <div><button aria-label=${o[0]} @click=${s}>−</button><output>${e}</output><button aria-label=${o[1]} @click=${n}>+</button></div>
    </div>`}_switchRow(t,e,s,n){return d`<label class="switch-row"><span class="grow">${t}<small>${e}</small></span>
      <ha-switch .checked=${s} @change=${o=>n(o.target.checked)}></ha-switch></label>`}_saveText(){return this._save==="saving"?"Saving\u2026":this._dirty?this._saved?"Changed, not saved yet":"Not saved yet":this._save==="saved"?"Saved":this._saved?"No changes":"Fill in a name and pick lights"}_renderActions(){let t=this._draft,e=this._dirty,s=this._save==="saving";return d`<div class="actions">
      ${this._save==="error"?d`<div class="err" role="alert">Not saved: ${this._saveErr}</div>`:p}
      <div class="line">
        ${t.id?d`<button class="danger" ?disabled=${s} @click=${()=>this._delete()}>${this._confirm==="delete"?"Tap again to delete":"Delete"}</button>`:p}
        <span class="grow"></span>
        <button class="outline ${this._confirm==="discard"?"discard":""}" ?disabled=${s} @click=${()=>this._close()}>
          ${this._confirm==="discard"?"Discard changes?":"Close"}
        </button>
        ${e||s?d`<button class="primary" ?disabled=${s} @click=${()=>this._store()}>${s?"Saving\u2026":"Save"}</button>`:p}
      </div>
    </div>`}_renderDialog(t){let e=this._draft,s=At(e.target);return d`<dialog
      style="--c:${this._color(e.id)};--lch-warn-text:${this._dark?"#ffb74d":"#9a5200"}"
      aria-label=${e.id?"Edit light cycle":"New light cycle"}
      @cancel=${n=>{n.target===n.currentTarget&&(n.preventDefault(),this._close())}}
    >
      <div class="body" ?inert=${this._save==="saving"}>
        <div class="dlg-header">
          <button class="close" aria-label="Close" @click=${()=>this._close()}><ha-icon icon="mdi:close"></ha-icon></button>
          <div class="grow">
            <div class="dlg-title">${e.id?"Edit light cycle":"New light cycle"}</div>
            <div class="dlg-sub" role="status">${this._saveText()}</div>
          </div>
        </div>

        ${this._renderPaused(t,e)}

        <label class="field">Name
          <input .value=${e.name} maxlength="100" placeholder="For example: Evening lights"
            @input=${n=>this._set(o=>o.name=n.target.value)} />
        </label>

        <section>
          <h2>Lights and rooms</h2>
          ${this._formReady?d`<ha-form
                .hass=${this.hass}
                .data=${{target:e.target}}
                .schema=${ve}
                .computeLabel=${()=>""}
                @value-changed=${n=>{n.stopPropagation(),this._set(o=>o.target=n.detail.value.target??{}),this._loadBulbs()}}
              ></ha-form>`:d`<p class="hint">Loading…</p>`}
          ${s&&this._bulbs?d`<p class="hint">${this._bulbs.length===1?"1 light follows":`${this._bulbs.length} lights follow`} this cycle.</p>`:p}
        </section>

        ${s?this._renderSettings(t,e):p}

      </div>
      ${this._renderActions()}
    </dialog>`}_renderPaused(t,e){let s=t.cycles.find(n=>n.id===e.id);return!s?.paused.length||!s.enabled||!t.auto?p:d`<section>
      <h2>Paused now</h2>
      <div class="bulbs">
        ${s.paused.map(n=>d`<div class="bulb paused">
            <div class="grow">${n.name}<small class="warn">Until ${this._clock(n.until)}</small><small>${this._why(n)}</small></div>
            <button class="small" aria-label="Resume ${n.name}" @click=${()=>this._ws("resume",{cycle_id:e.id,entity_id:n.entity_id})}>Resume</button>
          </div>`)}
      </div>
      ${s.paused.some(n=>n.why==="settle"||n.why==="report")?d`<p class="hint">Does this keep happening when nobody touches the light? Then it doesn't do quite what it's asked, and the numbers above show how.</p>`:p}
    </section>`}_why(t){let e=this._clock(t.since),s=n=>{if(!n)return"something else";if(!n.on)return"off";let o=[];return n.brightness!=null&&o.push(`${Math.round(n.brightness/255*1e3)/10}%`),n.kelvin!=null&&o.push(`${n.kelvin} K`),n.color&&o.push("a colour"),o.join(", ")||"on"};switch(t.why){case"person":return`Changed in Home Assistant at ${e}.`;case"automation":return`Changed by an automation or script at ${e}.`;case"other":return`Changed by Apple Home or another integration at ${e}.`;case"settle":return`At ${e} the cycle asked for ${s(t.sent)}, but the light ended up at ${s(t.got)}.`;case"report":return`At ${e} the light reported ${s(t.got)}. The cycle had set it to ${s(t.sent)}.`;case"away":return`Changed while Home Assistant was off: from ${s(t.sent)} to ${s(t.got)}.`;default:return`Changed at ${e}.`}}_renderSettings(t,e){let s=this._g,n=e.groups.length>1,o=st.reduce((h,l,c)=>Math.abs(l-e.manual_minutes)<Math.abs(st[h]-e.manual_minutes)?c:h,0),a=h=>this._set(l=>l.manual_minutes=st[v(h,0,st.length-1)]);return d`
      <section>
        <h2>Control brightness by</h2>
        ${this._seg([["percent","Percentage"],["lumen","Lumen"]],e.unit,h=>this._setUnit(h))}
        <p class="hint">
          ${e.unit==="lumen"?"Each bulb is dimmed to give the lumen on the graph, so different bulbs look about equally bright. A bulb that can't go that high or low stays at its limit.":"Every bulb gets the percentage on the graph, whatever its size."}
        </p>
        ${e.unit==="lumen"&&this._bulbs?.length?this._renderBulbs():p}
      </section>

      <section>
        <h2>Days</h2>
        <div class="chips">
          ${e.groups.map((h,l)=>{let c=h===s;return d`<button class="tab ${c?"on":""}" aria-pressed=${c} @click=${()=>{this._group=l,this._sel=0}}>${$t(h.days)}</button>`})}
          ${e.groups.length<7?d`<button class="tab add" @click=${()=>this._addGroup()}><ha-icon icon="mdi:plus"></ha-icon>Add day group</button>`:p}
        </div>
        <div class="days">
          ${V.map((h,l)=>{let c=s.days.includes(l);return d`<button class=${c?"on":""} aria-pressed=${c} ?disabled=${!n} @click=${()=>!c&&this._takeDay(l)}>${h}</button>`})}
        </div>
        <div class="line">
          <p class="hint grow">
            ${n?"Each group has its own curves. Tap a day to move it to this group.":"Add a group to give some days their own curves, like the weekend."}
          </p>
          ${n?d`<button class="link" @click=${()=>this._removeGroup()}>Remove group</button>`:p}
        </div>
      </section>

      ${this._renderGraphs(t,e,s)}

      <section>
        <h2>Turning on and off</h2>
        ${this._switchRow("Turn lights on and off",e.turn_on?"They go on when the curve leaves 0, and off at 0.":"Only lights that are already on are adjusted. They still go off at 0.",e.turn_on,h=>this._set(l=>l.turn_on=h))}
      </section>

      <section>
        <h2>If someone changes a light by hand</h2>
        ${fe.map(([h,l,c])=>{let u=e.on_manual===h;return d`<button class="radio ${u?"on":""}" aria-pressed=${u} @click=${()=>this._set(g=>g.on_manual=h)}>
            <span class="ring"></span><span class="grow"><b>${l}</b><small>${c}</small></span>
          </button>`})}
        ${e.on_manual==="after"?d`<div class="steppers">${this._stepper("Put it back after",yt(e.manual_minutes),()=>a(o-1),()=>a(o+1),["Shorter","Longer"])}</div>`:p}
      </section>
    `}_renderBulbs(){let t=this._draft.bulbs,e=(s,n,o)=>{let a=Number(o);if(!(a>=(n==="max_lm"?1:0)))return;let h={...t[s.entity_id]??{min_lm:s.min_lm,max_lm:s.max_lm},[n]:a};n==="max_lm"&&!t[s.entity_id]&&(h.min_lm=Math.max(.1,Math.round(a*.2)/10)),this._set(l=>l.bulbs[s.entity_id]=h),this._loadBulbs()};return d`<div class="bulbs">
      ${this._bulbs.map(s=>{let n=s.source==="list"||s.source==="name",o=s.source==="you",a=this.hass.states[s.entity_id]?.attributes.friendly_name??s.entity_id;return d`<div class="bulb">
          <div class="grow">${a}
            <small class=${s.source==="unknown"?"warn":""}>${n?s.model:o?"Filled in by you":"Not in the bulb list. Look on the bulb or its box."}</small>
          </div>
          ${n?d`<span>${s.min_lm<10?s.min_lm:Math.round(s.min_lm)} to ${s.max_lm} lm</span>`:d`<input type="number" inputmode="decimal" min="0" aria-label="Lowest lumen of ${a}" placeholder="Lowest" .value=${o?String(s.min_lm):""} @change=${h=>e(s,"min_lm",h.target.value)} />
                <input type="number" inputmode="decimal" min="1" aria-label="Highest lumen of ${a}" placeholder="Highest" .value=${o?String(s.max_lm):""} @change=${h=>e(s,"max_lm",h.target.value)} />
                <span class="muted">lm</span>`}
        </div>`})}
    </div>`}_renderGraphs(t,e,s){let n=this._top,o=tt(s.points,t.sun),a=w(s.points,t.sun),h=this._color(e.id),l=m=>100-m/n*100,c=Math.min(this._sel,s.points.length-1),u=s.points[c],g=this._savedGroup,_=this._saved,E=g&&tt(g.points,t.sun),St=m=>{if(!_||!E)return p;let f=_.unit===e.unit?n:this._savedTop,x=m==="v"?$(E,"v",S=>100-S/f*100,_.fade):$(E,"k",A,_.fade),rt=m==="v"?$(o,"v",l,e.fade):$(o,"k",A,e.fade);return x===rt||m==="k"&&!_.use_color?p:d`<div class="ghost">${this._line(x,"currentColor",2)}</div>`},W=this._original(u),Mt=m=>s.points.map((f,x)=>{let rt=m==="v"?this._show(f.v,e.unit):`${f.k} K`;return d`<button
          class="point ${x===c?"on":""} ${f.at==="time"?"":"sun"}"
          style="left:${a[x]/1440*100}%;top:${m==="v"?l(f.v):A(f.k)}%"
          aria-label="Point ${x+1}, ${Q(f)}, ${rt}"
          @pointerdown=${S=>this._down(S,x,m)}
          @pointermove=${S=>this._move(S)}
          @pointerup=${()=>this._drag=void 0}
          @pointercancel=${()=>this._drag=void 0}
          @focus=${()=>{this._drag||(this._sel=x)}}
          @keydown=${S=>this._key(S,x,m)}
        ><span></span></button>`});return d`<section>
      ${this._switchRow("Lock times",this._lock?"Dragging a point only moves it up and down.":"Turn on to drag points up and down without moving them in time.",this._lock,m=>this._setLock(m))}
      <div class="line"><h2 class="grow">Brightness</h2>
        ${t.sun.rise!=null&&t.sun.set!=null?d`<span class="row-sub">Sun up ${b(t.sun.rise)}, down ${b(t.sun.set)}</span>`:p}
      </div>
      <div class="plot v ${this._lock?"locked":""}">
        <div class="bg" style="background:${wt(t.sun,this._dark)}"></div>
        ${this._ticksV(n,e.unit)} ${St("v")} ${this._line($(o,"v",l,e.fade),h,3)}
        ${this._lock?p:d`<button class="add-here" tabindex="-1" aria-hidden="true"
          @click=${m=>{let f=m.currentTarget.getBoundingClientRect();this._insert((m.clientX-f.left)/f.width*1440,(1-(m.clientY-f.top)/f.height)*n)}}></button>`}
        ${Mt("v")}
      </div>
      ${e.use_color?p:this._hours()}
      <label class="line"><h2 class="grow">Colour temperature</h2>
        <ha-switch aria-label="Follow colour temperature" .checked=${e.use_color}
          @change=${m=>{let f=m.target.checked;this._set(x=>x.use_color=f)}}></ha-switch>
      </label>
      ${e.use_color?d`<div class="plot k ${this._lock?"locked":""}">
              <div class="bg" style="background:${kt(this._dark)}"></div>
              ${this._ticksK()} ${St("k")} ${this._line($(o,"k",A,e.fade),h,3)} ${Mt("k")}
            </div>
            ${this._hours()}`:p}

      <div class="panel">
        <div class="line"><span class="grow">Point ${c+1} of ${s.points.length}</span>
          ${W?d`<button class="link undo" title="Back to ${Q(W)}, ${this._show(W.v,e.unit)}${e.use_color?`, ${W.k} K`:""}" @click=${()=>this._undoPoint(c)}>
                <ha-icon icon="mdi:undo"></ha-icon>Undo changes
              </button>`:p}
          <button class="link" ?disabled=${s.points.length<2} @click=${()=>this._remove(c)}>Remove point</button>
        </div>
        ${this._seg([["time","Clock time"],["sunrise","Sunrise"],["sunset","Sunset"]],u.at,m=>this._setAnchor(c,m))}
        <div class="steppers">
          ${this._stepper(u.at==="time"?"Time":`Time, today ${b(a[c])}`,Q(u),()=>this._moveTo(c,a[c]-5),()=>this._moveTo(c,a[c]+5),["Earlier","Later"])}
          ${this._stepper("Brightness",this._show(u.v,e.unit),()=>this._stepV(c,-1),()=>this._stepV(c,1),["Dimmer","Brighter"])}
          ${e.use_color?this._stepper("Colour temperature",`${u.k} K`,()=>this._stepK(c,-1),()=>this._stepK(c,1),["Warmer","Cooler"]):p}
        </div>
        ${this._held(c,a)}
      </div>
      <div class="wrap">
        <button class="soft" @click=${()=>this._addPoint()}><ha-icon icon="mdi:plus"></ha-icon>Add point</button>
        <button class="outline" @click=${()=>{this._points(()=>this._ready(t.recommended)),this._sel=0}}>Use recommended curve</button>
        <button class="outline" @click=${()=>{this._points(()=>this._ready(t.outdoor)),this._sel=0}}>Use outdoor curve</button>
      </div>
      <p class="hint">
        ${this._lock?"Drag a point up or down. To change its time, use \u2212 and + under the graphs.":"You can also tap the brightness graph to add a point. Drag a point to move it."}
        Points that follow the sun are diamonds. The dotted line is the curve as it was last saved.
      </p>
      <div class="row-title">Between points</div>
      ${this._seg([["fade","Fade gradually"],["hold","Hold until next point"]],e.fade?"fade":"hold",m=>this._set(f=>f.fade=m==="fade"))}
    </section>`}};function Ct(r){return{...D(r),groups:r.groups.map(i=>({days:[...i.days],points:i.points.map(({at:t,minutes:e,v:s,k:n})=>({at:t,minutes:e,v:s,k:n}))}))}}function Zt(r){let i=Ct(r);return i.groups.forEach((t,e)=>{t.from=e,t.points.forEach((s,n)=>s.from=n)}),i}function Et(r){let i=t=>Array.isArray(t)?t.map(i):t&&typeof t=="object"?Object.fromEntries(Object.entries(t).sort(([e],[s])=>e<s?-1:1).map(([e,s])=>[e,i(s)])):t;return JSON.stringify(i({...Ct(r),enabled:!0}))}function _e(){try{return localStorage.getItem(Qt)==="1"}catch{return!1}}var ve=[{name:"target",selector:{target:{entity:[{domain:"light"}]}}}];var nt=class extends y{static{this.properties={hass:{attribute:!1},_config:{state:!0}}}setConfig(i){this._config=i}render(){return!this.hass||!this._config?d``:d`<ha-form
      .hass=${this.hass}
      .data=${this._config}
      .schema=${[{name:"title",selector:{text:{}}}]}
      .computeLabel=${()=>"Title (optional)"}
      @value-changed=${i=>{let t={...this._config,...i.detail.value};t.title||delete t.title,this.dispatchEvent(new CustomEvent("config-changed",{detail:{config:t},bubbles:!0,composed:!0}))}}
    ></ha-form>`}};customElements.get("light-cycles-card")||customElements.define("light-cycles-card",it);customElements.get("light-cycles-card-editor")||customElements.define("light-cycles-card-editor",nt);var ot=window;ot.customCards=ot.customCards||[];ot.customCards.some(r=>r.type==="light-cycles-card")||ot.customCards.push({type:"light-cycles-card",name:"Light cycles",description:"Lights that follow a brightness and colour curve through the day.",preview:!1,documentationURL:"https://github.com/Postafen/Light-Cycle-Hub"});
/*! Bundled license information:

@lit/reactive-element/css-tag.js:
  (**
   * @license
   * Copyright 2019 Google LLC
   * SPDX-License-Identifier: BSD-3-Clause
   *)

@lit/reactive-element/reactive-element.js:
  (**
   * @license
   * Copyright 2017 Google LLC
   * SPDX-License-Identifier: BSD-3-Clause
   *)

lit-html/lit-html.js:
  (**
   * @license
   * Copyright 2017 Google LLC
   * SPDX-License-Identifier: BSD-3-Clause
   *)

lit-element/lit-element.js:
  (**
   * @license
   * Copyright 2017 Google LLC
   * SPDX-License-Identifier: BSD-3-Clause
   *)

lit-html/is-server.js:
  (**
   * @license
   * Copyright 2022 Google LLC
   * SPDX-License-Identifier: BSD-3-Clause
   *)
*/
