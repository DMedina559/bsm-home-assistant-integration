var M="bedrock_server_manager",A=i=>!i||["unavailable","unknown"].includes(i.state);function y(i){return typeof globalThis.structuredClone=="function"?globalThis.structuredClone(i):Array.isArray(i)?i.map(y):i!==null&&typeof i=="object"?Object.fromEntries(Object.entries(i).map(([t,e])=>[t,y(e)])):i}var Q=(i,t)=>JSON.stringify(i)===JSON.stringify(t),g=i=>i.replace(/[_-]/g," ").replace(/^./,t=>t.toUpperCase()),L=class{constructor(){this.reset({})}reset(t){this.base=y(t),this.live=y(t),this.changes={}}update(t){this.live=y(t),this.dirty||(this.base=y(t))}set(t,e){Q(e,this.base[t])?delete this.changes[t]:this.changes[t]=e}get dirty(){return Object.keys(this.changes).length>0}get conflicts(){return Object.keys(this.changes).filter(t=>!Q(this.live[t],this.base[t])&&!Q(this.live[t],this.changes[t]))}get value(){return{...this.live,...this.changes}}};function Z(i,t){return i?.states?.[t]?.attributes?.bsm_key}function tt(i,t){return i?.entities?.[t]?.device_id||i?.states?.[t]?.attributes?.device_id}function N(i,t,e){let s=Object.entries(i?.states||{}).filter(([,r])=>r.attributes?.bsm_role===t);if(t==="manager"&&e==="bsm_version"){let r=new Map;for(let n of s){let o=tt(i,n[0])||n[1].attributes.bsm_manager_url;o&&(!r.has(o)||Z(i,n[0])===e)&&r.set(o,n)}return[...r.values()].sort(([n],[o])=>n.localeCompare(o))}return s.filter(([r])=>!e||Z(i,r)===e).sort(([r],[n])=>r.localeCompare(n))}function O(i,t,e){let s=tt(i,t);return Object.entries(i?.states||{}).find(([r])=>Z(i,r)===e&&s&&tt(i,r)===s)?.[0]}function _t(i){return i.error?.message||i.error?.detail||i.message||"The operation failed."}function ie(i){return typeof i=="string"?i:i.filename||i.name}var Wt=18446744073709551615n;function re(i){let t=String(i??"").trim();if(!/^\d{1,20}$/.test(t))return!1;try{return BigInt(t)<=Wt}catch{return!1}}function ne(i,t){if(t.enum)return t.enum.find(e=>String(e)===String(i));if(["number","integer"].includes(t.type)){if(i===""||i===null||i===void 0||!Number.isFinite(Number(i)))throw Error("Enter a valid number.");let e=Number(i);if(t.type==="integer"&&!Number.isInteger(e))throw Error("Enter a whole number.");if(t.minimum!=null&&e<t.minimum)throw Error(`Minimum is ${t.minimum}.`);if(t.maximum!=null&&e>t.maximum)throw Error(`Maximum is ${t.maximum}.`);if(t.exclusiveMinimum!=null&&e<=t.exclusiveMinimum)throw Error(`Must exceed ${t.exclusiveMinimum}.`);if(t.exclusiveMaximum!=null&&e>=t.exclusiveMaximum)throw Error(`Must be less than ${t.exclusiveMaximum}.`);return e}return["object","array"].includes(t.type)&&typeof i=="string"?JSON.parse(i):i}var st=globalThis,gt=i=>i,I=st.trustedTypes,bt=I?I.createPolicy("lit-html",{createHTML:i=>i}):void 0,it="$lit$",b=`lit$${Math.random().toFixed(9).slice(2)}$`,rt="?"+b,Vt=`<${rt}>`,S=document,R=()=>S.createComment(""),H=i=>i===null||typeof i!="object"&&typeof i!="function",nt=Array.isArray,xt=i=>nt(i)||typeof i?.[Symbol.iterator]=="function",et=`[ 	
\f\r]`,P=/<(?:(!--|\/[^a-zA-Z])|(\/?[a-zA-Z][^>\s]*)|(\/?$))/g,$t=/-->/g,yt=/>/g,w=RegExp(`>|${et}(?:([^\\s"'>=/]+)(${et}*=${et}*(?:[^ 	
\f\r"'\`<>=]|("|')|))|$)`,"g"),vt=/'/g,At=/"/g,St=/^(?:script|style|textarea|title)$/i,ot=i=>(t,...e)=>({_$litType$:i,strings:t,values:e}),h=ot(1),ae=ot(2),le=ot(3),_=Symbol.for("lit-noChange"),u=Symbol.for("lit-nothing"),wt=new WeakMap,x=S.createTreeWalker(S,129);function Et(i,t){if(!nt(i)||!i.hasOwnProperty("raw"))throw Error("invalid template strings array");return bt!==void 0?bt.createHTML(t):t}var kt=(i,t)=>{let e=i.length-1,s=[],r,n=t===2?"<svg>":t===3?"<math>":"",o=P;for(let l=0;l<e;l++){let a=i[l],p,c,d=-1,f=0;for(;f<a.length&&(o.lastIndex=f,c=o.exec(a),c!==null);)f=o.lastIndex,o===P?c[1]==="!--"?o=$t:c[1]!==void 0?o=yt:c[2]!==void 0?(St.test(c[2])&&(r=RegExp("</"+c[2],"g")),o=w):c[3]!==void 0&&(o=w):o===w?c[0]===">"?(o=r??P,d=-1):c[1]===void 0?d=-2:(d=o.lastIndex-c[2].length,p=c[1],o=c[3]===void 0?w:c[3]==='"'?At:vt):o===At||o===vt?o=w:o===$t||o===yt?o=P:(o=w,r=void 0);let m=o===w&&i[l+1].startsWith("/>")?" ":"";n+=o===P?a+Vt:d>=0?(s.push(p),a.slice(0,d)+it+a.slice(d)+b+m):a+b+(d===-2?l:m)}return[Et(i,n+(i[e]||"<?>")+(t===2?"</svg>":t===3?"</math>":"")),s]},B=class i{constructor({strings:t,_$litType$:e},s){let r;this.parts=[];let n=0,o=0,l=t.length-1,a=this.parts,[p,c]=kt(t,e);if(this.el=i.createElement(p,s),x.currentNode=this.el.content,e===2||e===3){let d=this.el.content.firstChild;d.replaceWith(...d.childNodes)}for(;(r=x.nextNode())!==null&&a.length<l;){if(r.nodeType===1){if(r.hasAttributes())for(let d of r.getAttributeNames())if(d.endsWith(it)){let f=c[o++],m=r.getAttribute(d).split(b),T=/([.?@])?(.*)/.exec(f);a.push({type:1,index:n,name:T[2],strings:m,ctor:T[1]==="."?z:T[1]==="?"?W:T[1]==="@"?V:k}),r.removeAttribute(d)}else d.startsWith(b)&&(a.push({type:6,index:n}),r.removeAttribute(d));if(St.test(r.tagName)){let d=r.textContent.split(b),f=d.length-1;if(f>0){r.textContent=I?I.emptyScript:"";for(let m=0;m<f;m++)r.append(d[m],R()),x.nextNode(),a.push({type:2,index:++n});r.append(d[f],R())}}}else if(r.nodeType===8)if(r.data===rt)a.push({type:2,index:n});else{let d=-1;for(;(d=r.data.indexOf(b,d+1))!==-1;)a.push({type:7,index:n}),d+=b.length-1}n++}}static createElement(t,e){let s=S.createElement("template");return s.innerHTML=t,s}};function E(i,t,e=i,s){if(t===_)return t;let r=s!==void 0?e._$Co?.[s]:e._$Cl,n=H(t)?void 0:t._$litDirective$;return r?.constructor!==n&&(r?._$AO?.(!1),n===void 0?r=void 0:(r=new n(i),r._$AT(i,e,s)),s!==void 0?(e._$Co??=[])[s]=r:e._$Cl=r),r!==void 0&&(t=E(i,r._$AS(i,t.values),r,s)),t}var q=class{constructor(t,e){this._$AV=[],this._$AN=void 0,this._$AD=t,this._$AM=e}get parentNode(){return this._$AM.parentNode}get _$AU(){return this._$AM._$AU}u(t){let{el:{content:e},parts:s}=this._$AD,r=(t?.creationScope??S).importNode(e,!0);x.currentNode=r;let n=x.nextNode(),o=0,l=0,a=s[0];for(;a!==void 0;){if(o===a.index){let p;a.type===2?p=new U(n,n.nextSibling,this,t):a.type===1?p=new a.ctor(n,a.name,a.strings,this,t):a.type===6&&(p=new F(n,this,t)),this._$AV.push(p),a=s[++l]}o!==a?.index&&(n=x.nextNode(),o++)}return x.currentNode=S,r}p(t){let e=0;for(let s of this._$AV)s!==void 0&&(s.strings!==void 0?(s._$AI(t,s,e),e+=s.strings.length-2):s._$AI(t[e])),e++}},U=class i{get _$AU(){return this._$AM?._$AU??this._$Cv}constructor(t,e,s,r){this.type=2,this._$AH=u,this._$AN=void 0,this._$AA=t,this._$AB=e,this._$AM=s,this.options=r,this._$Cv=r?.isConnected??!0}get parentNode(){let t=this._$AA.parentNode,e=this._$AM;return e!==void 0&&t?.nodeType===11&&(t=e.parentNode),t}get startNode(){return this._$AA}get endNode(){return this._$AB}_$AI(t,e=this){t=E(this,t,e),H(t)?t===u||t==null||t===""?(this._$AH!==u&&this._$AR(),this._$AH=u):t!==this._$AH&&t!==_&&this._(t):t._$litType$!==void 0?this.$(t):t.nodeType!==void 0?this.T(t):xt(t)?this.k(t):this._(t)}O(t){return this._$AA.parentNode.insertBefore(t,this._$AB)}T(t){this._$AH!==t&&(this._$AR(),this._$AH=this.O(t))}_(t){this._$AH!==u&&H(this._$AH)?this._$AA.nextSibling.data=t:this.T(S.createTextNode(t)),this._$AH=t}$(t){let{values:e,_$litType$:s}=t,r=typeof s=="number"?this._$AC(t):(s.el===void 0&&(s.el=B.createElement(Et(s.h,s.h[0]),this.options)),s);if(this._$AH?._$AD===r)this._$AH.p(e);else{let n=new q(r,this),o=n.u(this.options);n.p(e),this.T(o),this._$AH=n}}_$AC(t){let e=wt.get(t.strings);return e===void 0&&wt.set(t.strings,e=new B(t)),e}k(t){nt(this._$AH)||(this._$AH=[],this._$AR());let e=this._$AH,s,r=0;for(let n of t)r===e.length?e.push(s=new i(this.O(R()),this.O(R()),this,this.options)):s=e[r],s._$AI(n),r++;r<e.length&&(this._$AR(s&&s._$AB.nextSibling,r),e.length=r)}_$AR(t=this._$AA.nextSibling,e){for(this._$AP?.(!1,!0,e);t!==this._$AB;){let s=gt(t).nextSibling;gt(t).remove(),t=s}}setConnected(t){this._$AM===void 0&&(this._$Cv=t,this._$AP?.(t))}},k=class{get tagName(){return this.element.tagName}get _$AU(){return this._$AM._$AU}constructor(t,e,s,r,n){this.type=1,this._$AH=u,this._$AN=void 0,this.element=t,this.name=e,this._$AM=r,this.options=n,s.length>2||s[0]!==""||s[1]!==""?(this._$AH=Array(s.length-1).fill(new String),this.strings=s):this._$AH=u}_$AI(t,e=this,s,r){let n=this.strings,o=!1;if(n===void 0)t=E(this,t,e,0),o=!H(t)||t!==this._$AH&&t!==_,o&&(this._$AH=t);else{let l=t,a,p;for(t=n[0],a=0;a<n.length-1;a++)p=E(this,l[s+a],e,a),p===_&&(p=this._$AH[a]),o||=!H(p)||p!==this._$AH[a],p===u?t=u:t!==u&&(t+=(p??"")+n[a+1]),this._$AH[a]=p}o&&!r&&this.j(t)}j(t){t===u?this.element.removeAttribute(this.name):this.element.setAttribute(this.name,t??"")}},z=class extends k{constructor(){super(...arguments),this.type=3}j(t){this.element[this.name]=t===u?void 0:t}},W=class extends k{constructor(){super(...arguments),this.type=4}j(t){this.element.toggleAttribute(this.name,!!t&&t!==u)}},V=class extends k{constructor(t,e,s,r,n){super(t,e,s,r,n),this.type=5}_$AI(t,e=this){if((t=E(this,t,e,0)??u)===_)return;let s=this._$AH,r=t===u&&s!==u||t.capture!==s.capture||t.once!==s.once||t.passive!==s.passive,n=t!==u&&(s===u||r);r&&this.element.removeEventListener(this.name,this,s),n&&this.element.addEventListener(this.name,this,t),this._$AH=t}handleEvent(t){typeof this._$AH=="function"?this._$AH.call(this.options?.host??this.element,t):this._$AH.handleEvent(t)}},F=class{constructor(t,e,s){this.element=t,this.type=6,this._$AN=void 0,this._$AM=e,this.options=s}get _$AU(){return this._$AM._$AU}_$AI(t){E(this,t)}},Ct={M:it,P:b,A:rt,C:1,L:kt,R:q,D:xt,V:E,I:U,H:k,N:W,U:V,B:z,F},Ft=st.litHtmlPolyfillSupport;Ft?.(B,U),(st.litHtmlVersions??=[]).push("3.3.3");var Tt=(i,t,e)=>{let s=e?.renderBefore??t,r=s._$litPart$;if(r===void 0){let n=e?.renderBefore??null;s._$litPart$=r=new U(t.insertBefore(R(),n),n,void 0,e??{})}return r._$AI(i),r};var J=globalThis,G=J.ShadowRoot&&(J.ShadyCSS===void 0||J.ShadyCSS.nativeShadow)&&"adoptedStyleSheets"in Document.prototype&&"replace"in CSSStyleSheet.prototype,at=Symbol(),Mt=new WeakMap,D=class{constructor(t,e,s){if(this._$cssResult$=!0,s!==at)throw Error("CSSResult is not constructable. Use `unsafeCSS` or `css` instead.");this.cssText=t,this.t=e}get styleSheet(){let t=this.o,e=this.t;if(G&&t===void 0){let s=e!==void 0&&e.length===1;s&&(t=Mt.get(e)),t===void 0&&((this.o=t=new CSSStyleSheet).replaceSync(this.cssText),s&&Mt.set(e,t))}return t}toString(){return this.cssText}},Ot=i=>new D(typeof i=="string"?i:i+"",void 0,at),lt=(i,...t)=>{let e=i.length===1?i[0]:t.reduce((s,r,n)=>s+(o=>{if(o._$cssResult$===!0)return o.cssText;if(typeof o=="number")return o;throw Error("Value passed to 'css' function must be a 'css' function result: "+o+". Use 'unsafeCSS' to pass non-literal values, but take care to ensure page security.")})(r)+i[n+1],i[0]);return new D(e,i,at)},Ut=(i,t)=>{if(G)i.adoptedStyleSheets=t.map(e=>e instanceof CSSStyleSheet?e:e.styleSheet);else for(let e of t){let s=document.createElement("style"),r=J.litNonce;r!==void 0&&s.setAttribute("nonce",r),s.textContent=e.cssText,i.appendChild(s)}},ct=G?i=>i:i=>i instanceof CSSStyleSheet?(t=>{let e="";for(let s of t.cssRules)e+=s.cssText;return Ot(e)})(i):i;var{is:Jt,defineProperty:Gt,getOwnPropertyDescriptor:Kt,getOwnPropertyNames:Xt,getOwnPropertySymbols:Yt,getPrototypeOf:Qt}=Object,K=globalThis,Nt=K.trustedTypes,Zt=Nt?Nt.emptyScript:"",te=K.reactiveElementPolyfillSupport,j=(i,t)=>i,ht={toAttribute(i,t){switch(t){case Boolean:i=i?Zt:null;break;case Object:case Array:i=i==null?i:JSON.stringify(i)}return i},fromAttribute(i,t){let e=i;switch(t){case Boolean:e=i!==null;break;case Number:e=i===null?null:Number(i);break;case Object:case Array:try{e=JSON.parse(i)}catch{e=null}}return e}},Rt=(i,t)=>!Jt(i,t),Pt={attribute:!0,type:String,converter:ht,reflect:!1,useDefault:!1,hasChanged:Rt};Symbol.metadata??=Symbol("metadata"),K.litPropertyMetadata??=new WeakMap;var $=class extends HTMLElement{static addInitializer(t){this._$Ei(),(this.l??=[]).push(t)}static get observedAttributes(){return this.finalize(),this._$Eh&&[...this._$Eh.keys()]}static createProperty(t,e=Pt){if(e.state&&(e.attribute=!1),this._$Ei(),this.prototype.hasOwnProperty(t)&&((e=Object.create(e)).wrapped=!0),this.elementProperties.set(t,e),!e.noAccessor){let s=Symbol(),r=this.getPropertyDescriptor(t,s,e);r!==void 0&&Gt(this.prototype,t,r)}}static getPropertyDescriptor(t,e,s){let{get:r,set:n}=Kt(this.prototype,t)??{get(){return this[e]},set(o){this[e]=o}};return{get:r,set(o){let l=r?.call(this);n?.call(this,o),this.requestUpdate(t,l,s)},configurable:!0,enumerable:!0}}static getPropertyOptions(t){return this.elementProperties.get(t)??Pt}static _$Ei(){if(this.hasOwnProperty(j("elementProperties")))return;let t=Qt(this);t.finalize(),t.l!==void 0&&(this.l=[...t.l]),this.elementProperties=new Map(t.elementProperties)}static finalize(){if(this.hasOwnProperty(j("finalized")))return;if(this.finalized=!0,this._$Ei(),this.hasOwnProperty(j("properties"))){let e=this.properties,s=[...Xt(e),...Yt(e)];for(let r of s)this.createProperty(r,e[r])}let t=this[Symbol.metadata];if(t!==null){let e=litPropertyMetadata.get(t);if(e!==void 0)for(let[s,r]of e)this.elementProperties.set(s,r)}this._$Eh=new Map;for(let[e,s]of this.elementProperties){let r=this._$Eu(e,s);r!==void 0&&this._$Eh.set(r,e)}this.elementStyles=this.finalizeStyles(this.styles)}static finalizeStyles(t){let e=[];if(Array.isArray(t)){let s=new Set(t.flat(1/0).reverse());for(let r of s)e.unshift(ct(r))}else t!==void 0&&e.push(ct(t));return e}static _$Eu(t,e){let s=e.attribute;return s===!1?void 0:typeof s=="string"?s:typeof t=="string"?t.toLowerCase():void 0}constructor(){super(),this._$Ep=void 0,this.isUpdatePending=!1,this.hasUpdated=!1,this._$Em=null,this._$Ev()}_$Ev(){this._$ES=new Promise(t=>this.enableUpdating=t),this._$AL=new Map,this._$E_(),this.requestUpdate(),this.constructor.l?.forEach(t=>t(this))}addController(t){(this._$EO??=new Set).add(t),this.renderRoot!==void 0&&this.isConnected&&t.hostConnected?.()}removeController(t){this._$EO?.delete(t)}_$E_(){let t=new Map,e=this.constructor.elementProperties;for(let s of e.keys())this.hasOwnProperty(s)&&(t.set(s,this[s]),delete this[s]);t.size>0&&(this._$Ep=t)}createRenderRoot(){let t=this.shadowRoot??this.attachShadow(this.constructor.shadowRootOptions);return Ut(t,this.constructor.elementStyles),t}connectedCallback(){this.renderRoot??=this.createRenderRoot(),this.enableUpdating(!0),this._$EO?.forEach(t=>t.hostConnected?.())}enableUpdating(t){}disconnectedCallback(){this._$EO?.forEach(t=>t.hostDisconnected?.())}attributeChangedCallback(t,e,s){this._$AK(t,s)}_$ET(t,e){let s=this.constructor.elementProperties.get(t),r=this.constructor._$Eu(t,s);if(r!==void 0&&s.reflect===!0){let n=(s.converter?.toAttribute!==void 0?s.converter:ht).toAttribute(e,s.type);this._$Em=t,n==null?this.removeAttribute(r):this.setAttribute(r,n),this._$Em=null}}_$AK(t,e){let s=this.constructor,r=s._$Eh.get(t);if(r!==void 0&&this._$Em!==r){let n=s.getPropertyOptions(r),o=typeof n.converter=="function"?{fromAttribute:n.converter}:n.converter?.fromAttribute!==void 0?n.converter:ht;this._$Em=r;let l=o.fromAttribute(e,n.type);this[r]=l??this._$Ej?.get(r)??l,this._$Em=null}}requestUpdate(t,e,s,r=!1,n){if(t!==void 0){let o=this.constructor;if(r===!1&&(n=this[t]),s??=o.getPropertyOptions(t),!((s.hasChanged??Rt)(n,e)||s.useDefault&&s.reflect&&n===this._$Ej?.get(t)&&!this.hasAttribute(o._$Eu(t,s))))return;this.C(t,e,s)}this.isUpdatePending===!1&&(this._$ES=this._$EP())}C(t,e,{useDefault:s,reflect:r,wrapped:n},o){s&&!(this._$Ej??=new Map).has(t)&&(this._$Ej.set(t,o??e??this[t]),n!==!0||o!==void 0)||(this._$AL.has(t)||(this.hasUpdated||s||(e=void 0),this._$AL.set(t,e)),r===!0&&this._$Em!==t&&(this._$Eq??=new Set).add(t))}async _$EP(){this.isUpdatePending=!0;try{await this._$ES}catch(e){Promise.reject(e)}let t=this.scheduleUpdate();return t!=null&&await t,!this.isUpdatePending}scheduleUpdate(){return this.performUpdate()}performUpdate(){if(!this.isUpdatePending)return;if(!this.hasUpdated){if(this.renderRoot??=this.createRenderRoot(),this._$Ep){for(let[r,n]of this._$Ep)this[r]=n;this._$Ep=void 0}let s=this.constructor.elementProperties;if(s.size>0)for(let[r,n]of s){let{wrapped:o}=n,l=this[r];o!==!0||this._$AL.has(r)||l===void 0||this.C(r,void 0,n,l)}}let t=!1,e=this._$AL;try{t=this.shouldUpdate(e),t?(this.willUpdate(e),this._$EO?.forEach(s=>s.hostUpdate?.()),this.update(e)):this._$EM()}catch(s){throw t=!1,this._$EM(),s}t&&this._$AE(e)}willUpdate(t){}_$AE(t){this._$EO?.forEach(e=>e.hostUpdated?.()),this.hasUpdated||(this.hasUpdated=!0,this.firstUpdated(t)),this.updated(t)}_$EM(){this._$AL=new Map,this.isUpdatePending=!1}get updateComplete(){return this.getUpdateComplete()}getUpdateComplete(){return this._$ES}shouldUpdate(t){return!0}update(t){this._$Eq&&=this._$Eq.forEach(e=>this._$ET(e,this[e])),this._$EM()}updated(t){}firstUpdated(t){}};$.elementStyles=[],$.shadowRootOptions={mode:"open"},$[j("elementProperties")]=new Map,$[j("finalized")]=new Map,te?.({ReactiveElement:$}),(K.reactiveElementVersions??=[]).push("2.1.2");var ut=globalThis,v=class extends ${constructor(){super(...arguments),this.renderOptions={host:this},this._$Do=void 0}createRenderRoot(){let t=super.createRenderRoot();return this.renderOptions.renderBefore??=t.firstChild,t}update(t){let e=this.render();this.hasUpdated||(this.renderOptions.isConnected=this.isConnected),super.update(t),this._$Do=Tt(e,this.renderRoot,this.renderOptions)}connectedCallback(){super.connectedCallback(),this._$Do?.setConnected(!0)}disconnectedCallback(){super.disconnectedCallback(),this._$Do?.setConnected(!1)}render(){return _}};v._$litElement$=!0,v.finalized=!0,ut.litElementHydrateSupport?.({LitElement:v});var ee=ut.litElementPolyfillSupport;ee?.({LitElement:v});(ut.litElementVersions??=[]).push("4.2.2");function X(i){return i==null?h`<span class="muted">None</span>`:Array.isArray(i)?h`<ul>
      ${i.map(t=>h`<li>${X(t)}</li>`)}
    </ul>`:typeof i=="object"?h`<dl>
      ${Object.entries(i).map(([t,e])=>h`<dt>${g(t)}</dt>
            <dd style="margin:0 0 8px;overflow-wrap:anywhere">
              ${X(e)}
            </dd>`)}
    </dl>`:h`<span style="overflow-wrap:anywhere">${String(i)}</span>`}function dt(i){let t=i.result?.status;return h`${t==="partial"?h`<p class="notice" role="status">Operation partially completed. Review the results before retrying.</p>`:t==="skipped"?h`<p class="notice" role="status">Operation skipped.</p>`:u}${i.error?h`<div class="error" role="alert">${X(i.error)}</div>`:u}${i.result!=null?h`<h4>Outcome</h4>
            ${X(i.result)}`:u}
    <details>
      <summary>Raw response</summary>
      <pre style="white-space:pre-wrap;overflow-wrap:anywhere">
${JSON.stringify(i,null,2)}</pre>
    </details>`}var pt=new WeakMap,ft=i=>["completed","failed","cancelled"].includes(i.status),Ht=i=>JSON.stringify(i,(t,e)=>e&&typeof e=="object"&&!Array.isArray(e)?Object.fromEntries(Object.entries(e).sort(([s],[r])=>s.localeCompare(r))):e);function Bt(i){let t=i.connection;return pt.has(t)||pt.set(t,new mt(t)),pt.get(t)}var mt=class{constructor(t){this.connection=t,this.owners=new Set,this.tasks=new Map,this.retired=new Map,this.inflight=new Map,this.groups=new Map,this.generation=0,this.requestGeneration=0,this.ready=()=>{this.requestGeneration++,this.inflight.clear(),this.emit("reconnect",{});for(let e of this.groups.values())this.poll(e)},this.visible=()=>{for(let e of this.groups.values())clearTimeout(e.timer),document.hidden||this.poll(e)}}acquire(t){return this.owners.add(t),this.owners.size===1&&this.start(),()=>{this.owners.delete(t),this.owners.size||this.stop()}}start(){let t=++this.generation;this.unsubscribers=[];let e=0;for(let[s,r]of[["task",`${M}_task_update`],["event",`${M}_event`]])this.connection.subscribeEvents(n=>{t===this.generation&&(s==="task"?this.accept(n.data):this.emit(s,n.data))},r).then(n=>{t!==this.generation?n():(this.unsubscribers.push(n),++e===2&&this.emit("subscription_ok",{}))}).catch(()=>{t===this.generation&&this.emit("subscription_error",{})});this.connection.addEventListener?.("ready",this.ready),document.addEventListener("visibilitychange",this.visible)}stop(){this.generation++,this.requestGeneration++;for(let t of this.unsubscribers||[])t();this.unsubscribers=[],this.connection.removeEventListener?.("ready",this.ready),document.removeEventListener("visibilitychange",this.visible);for(let t of this.groups.values())clearTimeout(t.timer);this.groups.clear(),this.inflight.clear()}emit(t,e){for(let s of this.owners)try{s(t,e)}catch(r){console.error("BSM card update failed",r)}}accept(t){if(!t||typeof t.id!="string"||typeof t.manager_url!="string"||!["queued","running","cancelling","completed","failed","cancelled"].includes(t.status))return;let e=`${t.manager_url}:${t.id}`,s=this.tasks.get(e),r=t.epoch!=null||t.revision!=null;if(r&&(typeof t.epoch!="string"||!t.epoch.trim()||!Number.isSafeInteger(t.revision)||t.revision<1)||s?.epoch&&!r)return;let n=this.retired.get(e)||new Set;if(!(n.has(t.epoch)||s?.epoch===t.epoch&&s?.revision>=t.revision)&&(s?.epoch&&t.epoch&&s.epoch!==t.epoch&&n.add(s.epoch),!(!r&&s&&ft(s)&&!ft(t)))){if(this.retired.set(e,n),this.tasks.delete(e),this.tasks.set(e,t),this.tasks.size>500){let o=this.tasks.keys().next().value;this.tasks.delete(o),this.retired.delete(o)}this.emit("task",t)}}async request(t,e,s,r){let n=e.startsWith("get_")||e.startsWith("list_")||e==="discover_operations",o=new Set(["get_application_settings","get_plugin_settings","get_task","list_tasks","discover_operations","get_application_diagnostics","get_subsystem_diagnostics","get_diagnostic_history","get_diagnostic_activity","list_schedules","list_host_credentials","get_diagnostic_runs","get_diagnostic_trace","get_diagnostic_report","get_event_activity","list_application_events","get_web_runtime","list_audit_logs"]),l=typeof r.entity_id=="string"?t.states?.[r.entity_id]?.attributes?.bsm_manager_url:null,a=Ht([e,s,o.has(e)&&l?l:r]);if(n&&this.inflight.has(a))return this.inflight.get(a);let p=this.requestGeneration,c=t.callWS({type:"call_service",domain:M,service:e,service_data:s,target:r,return_response:!0}).then(d=>{if(p!==this.requestGeneration)throw Error("Connection changed; current data is being reloaded.");let f=d.response||{};if(e==="list_tasks"||e==="get_task")for(let m of f.managers||[])for(let T of m.task?[m.task]:m.tasks||[])this.accept({...T,manager_url:m.manager_url});return f});n&&this.inflight.set(a,c);try{return await c}finally{this.inflight.get(a)===c&&this.inflight.delete(a)}}watch(t,e,{managerUrl:s,taskId:r,all:n=!1}={}){let o=s||Ht(e),l=this.groups.get(o);l||(l={key:o,hass:t,target:e,watches:new Set,loading:!1},this.groups.set(o,l));let a={taskId:r,all:n};return l.watches.add(a),l.hass=t,!l.timer&&!l.loading&&(l.timer=setTimeout(()=>this.poll(l),1e3)),()=>{l.watches.delete(a)&&(l.watches.size||(clearTimeout(l.timer),this.groups.get(o)===l&&this.groups.delete(o)))}}async poll(t){if(!(t.loading||document.hidden||this.groups.get(t.key)!==t)){clearTimeout(t.timer),t.loading=!0;try{[...t.watches].some(s=>s.all)&&await this.request(t.hass,"list_tasks",{},t.target);let e=new Set([...t.watches].map(s=>s.taskId).filter(Boolean));for(let s of e){let r=this.tasks.get(`${t.key}:${s}`);(!r||!ft(r))&&await this.request(t.hass,"get_task",{task_id:s},t.target)}this.emit("poll_ok",{manager_url:t.key})}catch(e){this.emit("poll_error",{manager_url:t.key,message:e.message||String(e)})}finally{t.loading=!1,this.groups.get(t.key)===t&&!document.hidden&&(t.timer=setTimeout(()=>this.poll(t),5e3))}}}};var C={ATTRIBUTE:1,CHILD:2,PROPERTY:3,BOOLEAN_ATTRIBUTE:4,EVENT:5,ELEMENT:6},Dt=i=>(...t)=>({_$litDirective$:i,values:t}),Y=class{constructor(t){}get _$AU(){return this._$AM._$AU}_$AT(t,e,s){this._$Ct=t,this._$AM=e,this._$Ci=s}_$AS(t,e){return this.update(t,e)}update(t,e){return this.render(...e)}};var{I:Ue}=Ct;var jt=i=>i.strings===void 0;var se={},Lt=(i,t=se)=>i._$AH=t;var It=Dt(class extends Y{constructor(i){if(super(i),i.type!==C.PROPERTY&&i.type!==C.ATTRIBUTE&&i.type!==C.BOOLEAN_ATTRIBUTE)throw Error("The `live` directive is not allowed on child or event bindings");if(!jt(i))throw Error("`live` bindings can only contain a single expression")}render(i){return i}update(i,[t]){if(t===_||t===u)return t;let e=i.element,s=i.name;if(i.type===C.PROPERTY){if(t===e[s])return _}else if(i.type===C.BOOLEAN_ATTRIBUTE){if(!!t===e.hasAttribute(s))return _}else if(i.type===C.ATTRIBUTE&&e.getAttribute(s)===t+"")return _;return Lt(i),t}});var qt=lt`
  :host {
    display: block;
    min-width: 0;
    color: var(--primary-text-color);
  }
  ha-card {
    min-width: 0;
    box-sizing: border-box;
    overflow: hidden;
  }
  .body {
    padding: 16px;
    display: grid;
    gap: 12px;
    min-width: 0;
    grid-template-columns: minmax(0, 1fr);
  }
  h2 {
    font-size: 1.1rem;
    font-weight: 500;
    margin: 0;
  }
  h3 {
    font-size: 0.95rem;
    margin: 4px 0;
  }
  .row,
  .actions,
  .heading {
    display: flex;
    align-items: center;
    gap: 8px;
    flex-wrap: wrap;
  }
  .heading {
    justify-content: space-between;
  }
  .grid {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(min(160px, 100%), 1fr));
    gap: 12px;
  }
  .tile {
    border: 1px solid var(--divider-color);
    border-radius: var(--ha-card-border-radius, 12px);
    padding: 12px;
    min-width: 0;
    overflow-wrap: anywhere;
  }
  .muted,
  small {
    color: var(--secondary-text-color);
  }
  .error {
    color: var(--error-color, #db4437);
  }
  .notice {
    padding: 10px;
    border-radius: 8px;
    background: var(--secondary-background-color);
  }
  .value {
    font-size: 1.25rem;
    font-weight: 500;
  }
  label {
    display: grid;
    gap: 5px;
    font-size: 0.9rem;
  }
  input,
  textarea,
  select,
  button {
    font: inherit;
    color: inherit;
    box-sizing: border-box;
  }
  input,
  textarea,
  select {
    width: 100%;
    min-width: 0;
    max-width: 100%;
    background: var(--card-background-color);
    border: 1px solid var(--divider-color);
    border-radius: 6px;
    padding: 10px;
  }
  textarea {
    min-height: 85px;
    resize: vertical;
  }
  button {
    background: var(--secondary-background-color);
    border: 1px solid var(--divider-color);
    border-radius: 8px;
    min-height: 40px;
    padding: 8px 12px;
    cursor: pointer;
  }
  button.primary {
    background: var(--primary-color);
    color: var(--text-primary-color, #fff);
    border-color: transparent;
  }
  button:disabled {
    opacity: 0.5;
    cursor: default;
  }
  button:focus-visible,
  input:focus-visible,
  textarea:focus-visible,
  select:focus-visible {
    outline: 2px solid var(--primary-color);
    outline-offset: 2px;
  }
  .scroll {
    overflow-x: auto;
  }
  table {
    width: 100%;
    border-collapse: collapse;
    text-align: left;
  }
  th,
  td {
    padding: 8px;
    border-bottom: 1px solid var(--divider-color);
  }
  th {
    font-size: 0.85rem;
    color: var(--secondary-text-color);
  }
  fieldset {
    border: 1px solid var(--divider-color);
    border-radius: 8px;
    margin: 0;
    padding: 8px 12px;
  }
  legend {
    padding: 0 4px;
  }
  ha-selector {
    display: block;
  }
  .tabs button[aria-selected="true"] {
    border-color: var(--primary-color);
    color: var(--primary-color);
  }
  .confirm {
    border: 1px solid var(--error-color);
    padding: 12px;
    border-radius: 8px;
  }
  @media (max-width: 450px) {
    .body {
      padding: 12px;
    }
    .grid {
      grid-template-columns: 1fr;
    }
  }
`;function Ke(i,t,e,s){customElements.get(i)||customElements.define(i,t),window.customCards||=[],window.customCards.some(r=>r.type===i)||window.customCards.push({type:i,name:e,description:s,preview:!0})}var zt=class extends v{static properties={hass:{attribute:!1},config:{state:!0},selection:{state:!0},busy:{state:!0},error:{state:!0},feedback:{state:!0},confirmation:{state:!0},revision:{state:!0},liveNotice:{state:!0}};static styles=qt;static role="server";static key="status";static title="Bedrock Server Manager";static getConfigForm(){return{schema:[{name:"title",selector:{text:{}}},{name:"entity",selector:{entity:{integration:M}}},{name:"debug",selector:{boolean:{}}}],computeLabel:t=>t.name==="entity"?`Default ${this.role}`:g(t.name)}}static getStubConfig(t){return{entity:N(t,this.role,this.key)[0]?.[0]}}constructor(){super(),this.draft=new L,this.selection="",this.busy=!1,this.error="",this.feedback="",this.revision=0,this._generation=0,this._taskCache=new Map,this._tasks=new Map}setConfig(t){if(!t||typeof t!="object")throw Error("A card configuration is required.");if(t.history_hours!=null&&(!Number.isInteger(t.history_hours)||t.history_hours<1||t.history_hours>168))throw Error("History hours must be a whole number from 1 to 168.");this.config={...t};let e=t.entity||t.manager_entity||t.target_server_sensor_entity||t.target_device||"";e!==this.selection&&this.select(e)}getCardSize(){return 4}getGridOptions(){return{columns:12,min_columns:6,rows:"auto"}}get state(){return this.hass?.states?.[this.selection]}get available(){return this.hass?.connected!==!1&&!A(this.state)}get target(){return this.selection.includes(".")?{entity_id:this.selection}:{device_id:this.selection}}stateFor(t){let e=O(this.hass,this.selection,t);return this.hass?.states?.[e]}select(t){this._generation++,this.selection=t||"",this.error="",this.feedback="",this.busy=!1,this.confirmation=null,this.draft.reset({}),this._tasks.clear(),this._releaseTaskWatchers(),this.selectedChanged()}selectedChanged(){}connectedCallback(){super.connectedCallback(),this._subscribeTasks()}disconnectedCallback(){super.disconnectedCallback(),this._generation++,this._releaseRuntime?.(),this._releaseRuntime=null,this._connection=null,this._releaseTaskWatchers(),this._tasks.clear()}updated(t){t.has("hass")&&(this.normalizeSelection(),this._subscribeTasks(),this.syncState())}normalizeSelection(){if(!this.selection)return;let t;if(this.selection.includes(".")){if(this.state?.attributes.bsm_key===this.constructor.key)return;t=O(this.hass,this.selection,this.constructor.key)}else t=N(this.hass,this.constructor.role,this.constructor.key).find(([e])=>this.hass.entities?.[e]?.device_id===this.selection)?.[0];t&&t!==this.selection&&this.select(t)}knownPlayers(){let t=this.hass?.entities?.[this.selection]?.device_id,e=this.hass?.devices?.[t]?.via_device_id,s=this.config.global_players_entity||this.config.global_players_sensor_entity||this.config.global_player_sensor_entity;return s?this.hass.states[s]?.attributes.global_players_list||[]:N(this.hass,"manager","global_players_count").find(([n])=>this.hass.entities?.[n]?.device_id===e)?.[1].attributes.global_players_list||[]}taskOutcomes(){return h`${[...this._tasks.values()].filter(({task:t})=>["completed","failed","cancelled"].includes(t.status)&&(t.result!=null||t.error)).map(({task:t})=>h`<details class="tile">
            <summary>${g(t.status)} outcome · ${t.id}</summary>
            ${dt(t)}
          </details>`)}`}syncState(){}_releaseTaskWatchers(){for(let t of this._taskWatchers||[])t();this._taskWatchers=[]}_subscribeTasks(){let t=this.hass?.connection;if(!(!this.isConnected||!t||this._connection===t)){if(this._connection&&this._connection!==t){this._generation++;for(let e of this._tasks.values())e.generation=this._generation}this._releaseRuntime?.(),this._releaseTaskWatchers(),this._connection=t,this.runtime=Bt(this.hass),this._taskCache=this.runtime.tasks,this._releaseRuntime=this.runtime.acquire((e,s)=>{if(e==="task")this._taskUpdate(s);else if(e==="subscription_error")this.liveNotice="Live event subscription unavailable. Task polling and Home Assistant entity updates remain active.";else if(e==="subscription_ok")this.liveNotice="";else if(e==="event")this._eventUpdate(s);else if(e==="reconnect"){this._generation++,this._releaseTaskWatchers();for(let r of this._tasks.values())r.generation=this._generation;this.reconnected()}else e==="poll_error"?this.pollFailed(s):e==="poll_ok"&&this.pollRecovered(s)}),this.reconnected()}}_eventUpdate(){}reconnected(){this.busy&&![...this._tasks.values()].some(({task:t})=>!["completed","failed","cancelled"].includes(t.status))&&(this.busy=!1,this.feedback="Connection changed during the request. Check current server or task state before retrying.");for(let t of this._tasks.values()){let e=this.runtime.tasks.get(`${t.task.manager_url}:${t.task.id}`);e&&this._taskUpdate(e),["completed","failed","cancelled"].includes(t.task.status)||this._watchTask(t)}}pollFailed(){}pollRecovered(){}_watchTask(t){this._taskWatchers||=[],this._taskWatchers.push(this.runtime.watch(this.hass,t.target,{managerUrl:t.task.manager_url,taskId:t.task.id}))}_taskUpdate(t){let e=this._tasks.get(`${t.manager_url}:${t.id}`);!e||e.generation!==this._generation||(e.task=t,this._showTasks())}_showTasks(){let t=[...this._tasks.values()].map(s=>s.task),e=t.find(s=>["failed","cancelled"].includes(s.status)||s.result?.status==="partial");this.error=[this._targetErrors,e?_t(e):""].filter(Boolean).join(" \xB7 "),this.busy=t.some(s=>!["completed","failed","cancelled"].includes(s.status)),this.feedback=t.map(s=>`${g(s.result?.status==="partial"?"partial":s.result?.status==="skipped"?"skipped":s.status)}: ${s.result?.message||s.message||s.id}`).join(" \xB7 "),this.busy||this._releaseTaskWatchers(),this.requestUpdate()}async responseService(t,e,s=this.target){return this._subscribeTasks(),this.runtime.request(this.hass,t,e,s)}capability(t){return(this.state||this.hass?.states?.[O(this.hass,this.selection,"status")])?.attributes?.bsm_access?.actions?.[t]||"unknown"}actionDenied(t){return["denied","unsupported"].includes(this.capability(t))}async action(t,e={},s="Changes saved.",r={}){if(this.actionDenied(t))return this.error=this.capability(t)==="unsupported"?"This BSM instance does not support this action.":"The BSM credential does not grant this action for the selected target.",!1;if(this.busy||!r.allowUnavailable&&!this.available)return!1;if(r.confirm&&!r.confirmed)return this.confirmation={service:t,data:y(e),message:s,options:r,target:this.selection},!1;let n=this._generation,o={...this.target};this.busy=!0,this._targetErrors="",this.error="",this.feedback="Sending request\u2026",this._tasks.clear(),this._releaseTaskWatchers();try{let l=await this.responseService(t,e,o);if(n!==this._generation)return!1;this._lastResponse=l;let a=(l.results||[]).flatMap(c=>c.warnings||[]),p=(l.results||[]).filter(c=>c.error);this.error=this._targetErrors=p.map(c=>`${c.server_name||c.manager_url}: ${c.error.message}`).join(" \xB7 ");for(let c of l.results||[]){let d=c.result?.task_id;if(!d)continue;let f=`${c.manager_url}:${d}`;this._tasks.set(f,{generation:n,target:o,task:this._taskCache.get(f)||{id:d,manager_url:c.manager_url,status:"queued",message:"Waiting for task outcome"}})}if(this._tasks.size){if(this._showTasks(),this.busy)for(let c of this._tasks.values())this._watchTask(c)}else this.busy=!1,this.feedback=(l.results||[]).map(({result:c})=>c?.status==="skipped"?`Skipped: ${c.message||"No change required."}`:c?.message).filter(Boolean).join(" \xB7 ")||s,a.length&&(this.feedback+=` \xB7 ${a.map(c=>c.message).join(" \xB7 ")}`);return this.config.debug&&console.debug("BSM action",t,"acknowledged"),p.length===0}catch(l){return n!==this._generation||(this.error=l.message||String(l),this.feedback="",this.busy=!1),!1}}moreInfo(t){this.dispatchEvent(new CustomEvent("hass-more-info",{detail:{entityId:t},bubbles:!0,composed:!0}))}async nativeAction(t,e,s,r={}){if(this.busy||A(this.hass?.states?.[s]))return!1;let n=this._generation;this.busy=!0,this._targetErrors="",this.error="";try{return await this.hass.callService(t,e,r,{entity_id:s}),n!==this._generation?!1:(this.feedback="Request sent. State updates when confirmed by the server.",!0)}catch(o){return n===this._generation&&(this.error=o.message||String(o)),!1}finally{n===this._generation&&(this.busy=!1)}}resourceNotice(t=this.state){let e=t?.attributes.bsm_resource_state;return e==="forbidden"?h`<small class="muted"
        >The BSM account does not have permission to access this
        resource.</small
      >`:e==="unsupported"?h`<small class="muted"
        >This backend does not support this resource.</small
      >`:e==="stale"?h`<small class="muted"
        >Retained data may be
        stale${t.attributes.bsm_updated_at?` \xB7 last received ${new Date(t.attributes.bsm_updated_at*1e3).toLocaleString()}`:""}.</small
      >`:e==="unavailable"?h`<small class="muted"
        >No current data is available for this resource.</small
      >`:u}metric(t){if(!t)return u;let e=t.entity_id,s=t.attributes.friendly_name||e,r=t.state;return t.attributes.device_class==="connectivity"&&(r=t.state==="on"?"Connected":"Unavailable"),t.attributes.device_class==="problem"&&(r=t.state==="on"?"Problem":"Healthy"),t.attributes.bsm_key==="websocket"&&(r=t.state==="on"?"Live":"Offline"),h`<button
      class="tile"
      style="text-align:left"
      @click=${()=>this.moreInfo(e)}
    >
      <small>${s}</small>
      <div class="value">
        ${A(t)?"Unavailable":r}
        ${t.attributes.unit_of_measurement||""}
      </div>
      ${this.resourceNotice(t)}
      ${t.attributes.message?h`<small>${t.attributes.message}</small>`:u}
    </button>`}entityControl(t){let e=O(this.hass,this.selection,t),s=this.hass?.states?.[e];return s?e.startsWith("switch.")?h`<div class="heading">
        <span>${s.attributes.friendly_name}</span
        ><button
          ?disabled=${this.busy||A(s)}
          @click=${()=>this.nativeAction("switch",s.state==="on"?"turn_off":"turn_on",e)}
        >
          ${s.state==="on"?"Disable":"Enable"}
        </button>
      </div>`:h`<label
      >${s.attributes.friendly_name}<input
        aria-label=${s.attributes.friendly_name}
        .value=${A(s)?"":s.state}
        ?disabled=${this.busy||A(s)}
        @change=${r=>this.nativeAction("text","set_value",e,{value:r.target.value})}
    /></label>`:u}history(t){let e=t.map(r=>O(this.hass,this.selection,r)).filter(Boolean),s=JSON.stringify([e,this.config.history_hours||6]);s!==this._historySignature&&(this._historySignature=s,this._graphs=[],this._createHistory(e,s));for(let r of this._graphs||[])r.hass=this.hass;return h`${this._graphs||[]}`}async _createHistory(t,e){if(!(!t.length||!window.loadCardHelpers))try{let s=await window.loadCardHelpers();if(e!==this._historySignature||!this.isConnected)return;this._graphs=t.map(r=>s.createCardElement({type:"history-graph",entities:[r],hours_to_show:this.config.history_hours||6})),this.requestUpdate()}catch{this.error="History cards could not load. Live metrics remain available."}}pick(){let t=N(this.hass,this.constructor.role,this.constructor.key);return h`<label
      >${g(this.constructor.role)}<select
        aria-label=${g(this.constructor.role)}
        .value=${this.selection}
        ?disabled=${this.busy}
        @change=${e=>this.select(e.target.value)}
      >
        <option value="">Select ${this.constructor.role}</option>
        ${t.map(([e,s])=>h`<option value=${e} .selected=${e===this.selection}>${s.attributes.friendly_name||e}</option>`)}
      </select></label
    >`}button(t,e,s={},r={}){return h`<button
      ?disabled=${this.busy||this.actionDenied(e)||!this.available&&!r.allowUnavailable}
      title=${this.actionDenied(e)?"Unavailable with the current BSM capabilities":""}
      @click=${()=>this.action(e,s,r.message||"Changes saved.",r)}
    >
      ${t}
    </button>`}input(t,e,s,r="text"){return h`<label
      >${t}<input
        aria-label=${t}
        type=${r}
        .value=${String(e??"")}
        ?disabled=${this.busy}
        @input=${n=>s(n.target.value)}
    /></label>`}selectInput(t,e,s,r){return h`<label
      >${t}<select
        aria-label=${t}
        .value=${It(String(e??""))}
        ?disabled=${this.busy}
        @change=${n=>r(n.target.value)}
      >
        ${s.map(n=>h`<option value=${n.value??n} .selected=${String(n.value??n)===String(e??"")}>${n.label??n}</option>`)}
      </select></label
    >`}editNotice(){return this.draft.dirty?h`<div class="notice" role="status">
          Unsaved
          changes.${this.draft.conflicts.length?h`<span class="error"> Changed elsewhere: ${this.draft.conflicts.map(g).join(", ")}. Reload before saving.</span>`:u}<button
            @click=${()=>{this.draft.reset(this.draft.live),this.requestUpdate()}}
          >
            Discard edits and reload
          </button>
        </div>`:u}frame(t,{picker:e=!0,confirmationControls:s=!0}={}){return h`<ha-card
      ><div class="body">
        <h2>${this.config?.title||this.constructor.title}</h2>
        ${e?this.pick():u}
        ${this.selection&&!this.available?h`<p class="notice" role="status">${this.state?"This resource is unavailable. Controls are disabled until it recovers.":"The configured entity is missing. Choose another resource."}</p>`:u}
        ${this.liveNotice?h`<small role="status">${this.liveNotice}</small>`:u}
        ${Array.isArray(this.state?.attributes.bsm_truncated_attributes)&&this.state.attributes.bsm_truncated_attributes.length?h`<p class="notice" role="status">Entity details are limited (${this.state.attributes.bsm_truncated_attributes.join(", ")}). Use BSM data services or a diagnostics download for complete data.</p>`:u}
        ${this.resourceNotice()} ${t}
        <div aria-live="polite" role="status" ?hidden=${!this.feedback}>
          ${this.feedback}
        </div>
        ${this.taskOutcomes()}
        ${(this._lastResponse?.results||[]).filter(({result:r,error:n})=>r?.status==="partial"||n?.details).map(({result:r,error:n})=>dt({result:r,error:n}))}
        ${this.error?h`<div class="error" role="alert">${this.error}</div>`:u}
        ${s&&this.confirmation?h`<section class="confirm" aria-label="Confirm action">
                <p>${this.confirmation.options.confirm}</p>
                <div class="actions">
                  <button
                    @click=${()=>{let r=this.confirmation;this.confirmation=null,r.target===this.selection&&this.action(r.service,r.data,r.message,{...r.options,confirmed:!0})}}
                  >
                    Confirm</button
                  ><button
                    @click=${()=>{this.confirmation=null}}
                  >
                    Cancel
                  </button>
                </div>
              </section>`:u}
      </div></ha-card
    >`}};export{A as a,y as b,g as c,N as d,O as e,ie as f,re as g,ne as h,h as i,X as j,dt as k,Ke as l,zt as m};
/*! For license information please see shared-5XY5SSVD.js.LEGAL.txt */
