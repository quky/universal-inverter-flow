const e=globalThis,t=e.ShadowRoot&&(void 0===e.ShadyCSS||e.ShadyCSS.nativeShadow)&&"adoptedStyleSheets"in Document.prototype&&"replace"in CSSStyleSheet.prototype,i=Symbol(),r=new WeakMap;let a=class{constructor(e,t,r){if(this._$cssResult$=!0,r!==i)throw Error("CSSResult is not constructable. Use `unsafeCSS` or `css` instead.");this.cssText=e,this.t=t}get styleSheet(){let e=this.o;const i=this.t;if(t&&void 0===e){const t=void 0!==i&&1===i.length;t&&(e=r.get(i)),void 0===e&&((this.o=e=new CSSStyleSheet).replaceSync(this.cssText),t&&r.set(i,e))}return e}toString(){return this.cssText}};const o=(e,...t)=>{const r=1===e.length?e[0]:t.reduce((t,i,r)=>t+(e=>{if(!0===e._$cssResult$)return e.cssText;if("number"==typeof e)return e;throw Error("Value passed to 'css' function must be a 'css' function result: "+e+". Use 'unsafeCSS' to pass non-literal values, but take care to ensure page security.")})(i)+e[r+1],e[0]);return new a(r,e,i)},n=t?e=>e:e=>e instanceof CSSStyleSheet?(e=>{let t="";for(const i of e.cssRules)t+=i.cssText;return(e=>new a("string"==typeof e?e:e+"",void 0,i))(t)})(e):e,{is:s,defineProperty:d,getOwnPropertyDescriptor:l,getOwnPropertyNames:p,getOwnPropertySymbols:c,getPrototypeOf:_}=Object,u=globalThis,g=u.trustedTypes,m=g?g.emptyScript:"",h=u.reactiveElementPolyfillSupport,v=(e,t)=>e,y={toAttribute(e,t){switch(t){case Boolean:e=e?m:null;break;case Object:case Array:e=null==e?e:JSON.stringify(e)}return e},fromAttribute(e,t){let i=e;switch(t){case Boolean:i=null!==e;break;case Number:i=null===e?null:Number(e);break;case Object:case Array:try{i=JSON.parse(e)}catch(e){i=null}}return i}},f=(e,t)=>!s(e,t),b={attribute:!0,type:String,converter:y,reflect:!1,useDefault:!1,hasChanged:f};Symbol.metadata??=Symbol("metadata"),u.litPropertyMetadata??=new WeakMap;let w=class extends HTMLElement{static addInitializer(e){this._$Ei(),(this.l??=[]).push(e)}static get observedAttributes(){return this.finalize(),this._$Eh&&[...this._$Eh.keys()]}static createProperty(e,t=b){if(t.state&&(t.attribute=!1),this._$Ei(),this.prototype.hasOwnProperty(e)&&((t=Object.create(t)).wrapped=!0),this.elementProperties.set(e,t),!t.noAccessor){const i=Symbol(),r=this.getPropertyDescriptor(e,i,t);void 0!==r&&d(this.prototype,e,r)}}static getPropertyDescriptor(e,t,i){const{get:r,set:a}=l(this.prototype,e)??{get(){return this[t]},set(e){this[t]=e}};return{get:r,set(t){const o=r?.call(this);a?.call(this,t),this.requestUpdate(e,o,i)},configurable:!0,enumerable:!0}}static getPropertyOptions(e){return this.elementProperties.get(e)??b}static _$Ei(){if(this.hasOwnProperty(v("elementProperties")))return;const e=_(this);e.finalize(),void 0!==e.l&&(this.l=[...e.l]),this.elementProperties=new Map(e.elementProperties)}static finalize(){if(this.hasOwnProperty(v("finalized")))return;if(this.finalized=!0,this._$Ei(),this.hasOwnProperty(v("properties"))){const e=this.properties,t=[...p(e),...c(e)];for(const i of t)this.createProperty(i,e[i])}const e=this[Symbol.metadata];if(null!==e){const t=litPropertyMetadata.get(e);if(void 0!==t)for(const[e,i]of t)this.elementProperties.set(e,i)}this._$Eh=new Map;for(const[e,t]of this.elementProperties){const i=this._$Eu(e,t);void 0!==i&&this._$Eh.set(i,e)}this.elementStyles=this.finalizeStyles(this.styles)}static finalizeStyles(e){const t=[];if(Array.isArray(e)){const i=new Set(e.flat(1/0).reverse());for(const e of i)t.unshift(n(e))}else void 0!==e&&t.push(n(e));return t}static _$Eu(e,t){const i=t.attribute;return!1===i?void 0:"string"==typeof i?i:"string"==typeof e?e.toLowerCase():void 0}constructor(){super(),this._$Ep=void 0,this.isUpdatePending=!1,this.hasUpdated=!1,this._$Em=null,this._$Ev()}_$Ev(){this._$ES=new Promise(e=>this.enableUpdating=e),this._$AL=new Map,this._$E_(),this.requestUpdate(),this.constructor.l?.forEach(e=>e(this))}addController(e){(this._$EO??=new Set).add(e),void 0!==this.renderRoot&&this.isConnected&&e.hostConnected?.()}removeController(e){this._$EO?.delete(e)}_$E_(){const e=new Map,t=this.constructor.elementProperties;for(const i of t.keys())this.hasOwnProperty(i)&&(e.set(i,this[i]),delete this[i]);e.size>0&&(this._$Ep=e)}createRenderRoot(){const i=this.shadowRoot??this.attachShadow(this.constructor.shadowRootOptions);return((i,r)=>{if(t)i.adoptedStyleSheets=r.map(e=>e instanceof CSSStyleSheet?e:e.styleSheet);else for(const t of r){const r=document.createElement("style"),a=e.litNonce;void 0!==a&&r.setAttribute("nonce",a),r.textContent=t.cssText,i.appendChild(r)}})(i,this.constructor.elementStyles),i}connectedCallback(){this.renderRoot??=this.createRenderRoot(),this.enableUpdating(!0),this._$EO?.forEach(e=>e.hostConnected?.())}enableUpdating(e){}disconnectedCallback(){this._$EO?.forEach(e=>e.hostDisconnected?.())}attributeChangedCallback(e,t,i){this._$AK(e,i)}_$ET(e,t){const i=this.constructor.elementProperties.get(e),r=this.constructor._$Eu(e,i);if(void 0!==r&&!0===i.reflect){const a=(void 0!==i.converter?.toAttribute?i.converter:y).toAttribute(t,i.type);this._$Em=e,null==a?this.removeAttribute(r):this.setAttribute(r,a),this._$Em=null}}_$AK(e,t){const i=this.constructor,r=i._$Eh.get(e);if(void 0!==r&&this._$Em!==r){const e=i.getPropertyOptions(r),a="function"==typeof e.converter?{fromAttribute:e.converter}:void 0!==e.converter?.fromAttribute?e.converter:y;this._$Em=r;const o=a.fromAttribute(t,e.type);this[r]=o??this._$Ej?.get(r)??o,this._$Em=null}}requestUpdate(e,t,i,r=!1,a){if(void 0!==e){const o=this.constructor;if(!1===r&&(a=this[e]),i??=o.getPropertyOptions(e),!((i.hasChanged??f)(a,t)||i.useDefault&&i.reflect&&a===this._$Ej?.get(e)&&!this.hasAttribute(o._$Eu(e,i))))return;this.C(e,t,i)}!1===this.isUpdatePending&&(this._$ES=this._$EP())}C(e,t,{useDefault:i,reflect:r,wrapped:a},o){i&&!(this._$Ej??=new Map).has(e)&&(this._$Ej.set(e,o??t??this[e]),!0!==a||void 0!==o)||(this._$AL.has(e)||(this.hasUpdated||i||(t=void 0),this._$AL.set(e,t)),!0===r&&this._$Em!==e&&(this._$Eq??=new Set).add(e))}async _$EP(){this.isUpdatePending=!0;try{await this._$ES}catch(e){Promise.reject(e)}const e=this.scheduleUpdate();return null!=e&&await e,!this.isUpdatePending}scheduleUpdate(){return this.performUpdate()}performUpdate(){if(!this.isUpdatePending)return;if(!this.hasUpdated){if(this.renderRoot??=this.createRenderRoot(),this._$Ep){for(const[e,t]of this._$Ep)this[e]=t;this._$Ep=void 0}const e=this.constructor.elementProperties;if(e.size>0)for(const[t,i]of e){const{wrapped:e}=i,r=this[t];!0!==e||this._$AL.has(t)||void 0===r||this.C(t,void 0,i,r)}}let e=!1;const t=this._$AL;try{e=this.shouldUpdate(t),e?(this.willUpdate(t),this._$EO?.forEach(e=>e.hostUpdate?.()),this.update(t)):this._$EM()}catch(t){throw e=!1,this._$EM(),t}e&&this._$AE(t)}willUpdate(e){}_$AE(e){this._$EO?.forEach(e=>e.hostUpdated?.()),this.hasUpdated||(this.hasUpdated=!0,this.firstUpdated(e)),this.updated(e)}_$EM(){this._$AL=new Map,this.isUpdatePending=!1}get updateComplete(){return this.getUpdateComplete()}getUpdateComplete(){return this._$ES}shouldUpdate(e){return!0}update(e){this._$Eq&&=this._$Eq.forEach(e=>this._$ET(e,this[e])),this._$EM()}updated(e){}firstUpdated(e){}};w.elementStyles=[],w.shadowRootOptions={mode:"open"},w[v("elementProperties")]=new Map,w[v("finalized")]=new Map,h?.({ReactiveElement:w}),(u.reactiveElementVersions??=[]).push("2.1.2");const E=globalThis,x=e=>e,$=E.trustedTypes,A=$?$.createPolicy("lit-html",{createHTML:e=>e}):void 0,S="$lit$",C=`lit$${Math.random().toFixed(9).slice(2)}$`,k="?"+C,I=`<${k}>`,P=document,T=()=>P.createComment(""),M=e=>null===e||"object"!=typeof e&&"function"!=typeof e,N=Array.isArray,R="[ \t\n\f\r]",L=/<(?:(!--|\/[^a-zA-Z])|(\/?[a-zA-Z][^>\s]*)|(\/?$))/g,F=/-->/g,D=/>/g,V=RegExp(`>|${R}(?:([^\\s"'>=/]+)(${R}*=${R}*(?:[^ \t\n\f\r"'\`<>=]|("|')|))|$)`,"g"),O=/'/g,W=/"/g,B=/^(?:script|style|textarea|title)$/i,U=(e=>(t,...i)=>({_$litType$:e,strings:t,values:i}))(1),H=Symbol.for("lit-noChange"),G=Symbol.for("lit-nothing"),j=new WeakMap,z=P.createTreeWalker(P,129);function Y(e,t){if(!N(e)||!e.hasOwnProperty("raw"))throw Error("invalid template strings array");return void 0!==A?A.createHTML(t):t}const q=(e,t)=>{const i=e.length-1,r=[];let a,o=2===t?"<svg>":3===t?"<math>":"",n=L;for(let t=0;t<i;t++){const i=e[t];let s,d,l=-1,p=0;for(;p<i.length&&(n.lastIndex=p,d=n.exec(i),null!==d);)p=n.lastIndex,n===L?"!--"===d[1]?n=F:void 0!==d[1]?n=D:void 0!==d[2]?(B.test(d[2])&&(a=RegExp("</"+d[2],"g")),n=V):void 0!==d[3]&&(n=V):n===V?">"===d[0]?(n=a??L,l=-1):void 0===d[1]?l=-2:(l=n.lastIndex-d[2].length,s=d[1],n=void 0===d[3]?V:'"'===d[3]?W:O):n===W||n===O?n=V:n===F||n===D?n=L:(n=V,a=void 0);const c=n===V&&e[t+1].startsWith("/>")?" ":"";o+=n===L?i+I:l>=0?(r.push(s),i.slice(0,l)+S+i.slice(l)+C+c):i+C+(-2===l?t:c)}return[Y(e,o+(e[i]||"<?>")+(2===t?"</svg>":3===t?"</math>":"")),r]};class K{constructor({strings:e,_$litType$:t},i){let r;this.parts=[];let a=0,o=0;const n=e.length-1,s=this.parts,[d,l]=q(e,t);if(this.el=K.createElement(d,i),z.currentNode=this.el.content,2===t||3===t){const e=this.el.content.firstChild;e.replaceWith(...e.childNodes)}for(;null!==(r=z.nextNode())&&s.length<n;){if(1===r.nodeType){if(r.hasAttributes())for(const e of r.getAttributeNames())if(e.endsWith(S)){const t=l[o++],i=r.getAttribute(e).split(C),n=/([.?@])?(.*)/.exec(t);s.push({type:1,index:a,name:n[2],strings:i,ctor:"."===n[1]?ee:"?"===n[1]?te:"@"===n[1]?ie:Z}),r.removeAttribute(e)}else e.startsWith(C)&&(s.push({type:6,index:a}),r.removeAttribute(e));if(B.test(r.tagName)){const e=r.textContent.split(C),t=e.length-1;if(t>0){r.textContent=$?$.emptyScript:"";for(let i=0;i<t;i++)r.append(e[i],T()),z.nextNode(),s.push({type:2,index:++a});r.append(e[t],T())}}}else if(8===r.nodeType)if(r.data===k)s.push({type:2,index:a});else{let e=-1;for(;-1!==(e=r.data.indexOf(C,e+1));)s.push({type:7,index:a}),e+=C.length-1}a++}}static createElement(e,t){const i=P.createElement("template");return i.innerHTML=e,i}}function X(e,t,i=e,r){if(t===H)return t;let a=void 0!==r?i._$Co?.[r]:i._$Cl;const o=M(t)?void 0:t._$litDirective$;return a?.constructor!==o&&(a?._$AO?.(!1),void 0===o?a=void 0:(a=new o(e),a._$AT(e,i,r)),void 0!==r?(i._$Co??=[])[r]=a:i._$Cl=a),void 0!==a&&(t=X(e,a._$AS(e,t.values),a,r)),t}class J{constructor(e,t){this._$AV=[],this._$AN=void 0,this._$AD=e,this._$AM=t}get parentNode(){return this._$AM.parentNode}get _$AU(){return this._$AM._$AU}u(e){const{el:{content:t},parts:i}=this._$AD,r=(e?.creationScope??P).importNode(t,!0);z.currentNode=r;let a=z.nextNode(),o=0,n=0,s=i[0];for(;void 0!==s;){if(o===s.index){let t;2===s.type?t=new Q(a,a.nextSibling,this,e):1===s.type?t=new s.ctor(a,s.name,s.strings,this,e):6===s.type&&(t=new re(a,this,e)),this._$AV.push(t),s=i[++n]}o!==s?.index&&(a=z.nextNode(),o++)}return z.currentNode=P,r}p(e){let t=0;for(const i of this._$AV)void 0!==i&&(void 0!==i.strings?(i._$AI(e,i,t),t+=i.strings.length-2):i._$AI(e[t])),t++}}class Q{get _$AU(){return this._$AM?._$AU??this._$Cv}constructor(e,t,i,r){this.type=2,this._$AH=G,this._$AN=void 0,this._$AA=e,this._$AB=t,this._$AM=i,this.options=r,this._$Cv=r?.isConnected??!0}get parentNode(){let e=this._$AA.parentNode;const t=this._$AM;return void 0!==t&&11===e?.nodeType&&(e=t.parentNode),e}get startNode(){return this._$AA}get endNode(){return this._$AB}_$AI(e,t=this){e=X(this,e,t),M(e)?e===G||null==e||""===e?(this._$AH!==G&&this._$AR(),this._$AH=G):e!==this._$AH&&e!==H&&this._(e):void 0!==e._$litType$?this.$(e):void 0!==e.nodeType?this.T(e):(e=>N(e)||"function"==typeof e?.[Symbol.iterator])(e)?this.k(e):this._(e)}O(e){return this._$AA.parentNode.insertBefore(e,this._$AB)}T(e){this._$AH!==e&&(this._$AR(),this._$AH=this.O(e))}_(e){this._$AH!==G&&M(this._$AH)?this._$AA.nextSibling.data=e:this.T(P.createTextNode(e)),this._$AH=e}$(e){const{values:t,_$litType$:i}=e,r="number"==typeof i?this._$AC(e):(void 0===i.el&&(i.el=K.createElement(Y(i.h,i.h[0]),this.options)),i);if(this._$AH?._$AD===r)this._$AH.p(t);else{const e=new J(r,this),i=e.u(this.options);e.p(t),this.T(i),this._$AH=e}}_$AC(e){let t=j.get(e.strings);return void 0===t&&j.set(e.strings,t=new K(e)),t}k(e){N(this._$AH)||(this._$AH=[],this._$AR());const t=this._$AH;let i,r=0;for(const a of e)r===t.length?t.push(i=new Q(this.O(T()),this.O(T()),this,this.options)):i=t[r],i._$AI(a),r++;r<t.length&&(this._$AR(i&&i._$AB.nextSibling,r),t.length=r)}_$AR(e=this._$AA.nextSibling,t){for(this._$AP?.(!1,!0,t);e!==this._$AB;){const t=x(e).nextSibling;x(e).remove(),e=t}}setConnected(e){void 0===this._$AM&&(this._$Cv=e,this._$AP?.(e))}}class Z{get tagName(){return this.element.tagName}get _$AU(){return this._$AM._$AU}constructor(e,t,i,r,a){this.type=1,this._$AH=G,this._$AN=void 0,this.element=e,this.name=t,this._$AM=r,this.options=a,i.length>2||""!==i[0]||""!==i[1]?(this._$AH=Array(i.length-1).fill(new String),this.strings=i):this._$AH=G}_$AI(e,t=this,i,r){const a=this.strings;let o=!1;if(void 0===a)e=X(this,e,t,0),o=!M(e)||e!==this._$AH&&e!==H,o&&(this._$AH=e);else{const r=e;let n,s;for(e=a[0],n=0;n<a.length-1;n++)s=X(this,r[i+n],t,n),s===H&&(s=this._$AH[n]),o||=!M(s)||s!==this._$AH[n],s===G?e=G:e!==G&&(e+=(s??"")+a[n+1]),this._$AH[n]=s}o&&!r&&this.j(e)}j(e){e===G?this.element.removeAttribute(this.name):this.element.setAttribute(this.name,e??"")}}class ee extends Z{constructor(){super(...arguments),this.type=3}j(e){this.element[this.name]=e===G?void 0:e}}class te extends Z{constructor(){super(...arguments),this.type=4}j(e){this.element.toggleAttribute(this.name,!!e&&e!==G)}}class ie extends Z{constructor(e,t,i,r,a){super(e,t,i,r,a),this.type=5}_$AI(e,t=this){if((e=X(this,e,t,0)??G)===H)return;const i=this._$AH,r=e===G&&i!==G||e.capture!==i.capture||e.once!==i.once||e.passive!==i.passive,a=e!==G&&(i===G||r);r&&this.element.removeEventListener(this.name,this,i),a&&this.element.addEventListener(this.name,this,e),this._$AH=e}handleEvent(e){"function"==typeof this._$AH?this._$AH.call(this.options?.host??this.element,e):this._$AH.handleEvent(e)}}class re{constructor(e,t,i){this.element=e,this.type=6,this._$AN=void 0,this._$AM=t,this.options=i}get _$AU(){return this._$AM._$AU}_$AI(e){X(this,e)}}const ae=E.litHtmlPolyfillSupport;ae?.(K,Q),(E.litHtmlVersions??=[]).push("3.3.3");const oe=globalThis;class ne extends w{constructor(){super(...arguments),this.renderOptions={host:this},this._$Do=void 0}createRenderRoot(){const e=super.createRenderRoot();return this.renderOptions.renderBefore??=e.firstChild,e}update(e){const t=this.render();this.hasUpdated||(this.renderOptions.isConnected=this.isConnected),super.update(e),this._$Do=((e,t,i)=>{const r=i?.renderBefore??t;let a=r._$litPart$;if(void 0===a){const e=i?.renderBefore??null;r._$litPart$=a=new Q(t.insertBefore(T(),e),e,void 0,i??{})}return a._$AI(e),a})(t,this.renderRoot,this.renderOptions)}connectedCallback(){super.connectedCallback(),this._$Do?.setConnected(!0)}disconnectedCallback(){super.disconnectedCallback(),this._$Do?.setConnected(!1)}render(){return H}}ne._$litElement$=!0,ne.finalized=!0,oe.litElementHydrateSupport?.({LitElement:ne});const se=oe.litElementPolyfillSupport;se?.({LitElement:ne}),(oe.litElementVersions??=[]).push("4.2.2");const de="custom:universal-inverter-flow",le="universal-inverter-flow",pe="universal-inverter-flow",ce="0.1.0-alpha.1",_e=/^uf_[a-z][a-z0-9_]{1,23}$/,ue=/^[a-z][a-z0-9_]{1,23}$/,ge=/^sensor\.uf_([a-z][a-z0-9_]{1,23})_pv_power$/,me=!1,he=!1,ve="builtin",ye="native_dialog",fe=3200,be=40,we=6e3,Ee=25,xe=.72,$e=650,Ae=.6,Se=.4,Ce=1,ke=120,Ie=60,Pe=4,Te=24,Me="frontend_hysteresis",Ne=new Set(["signed_positive_discharge","signed_positive_charge","split_charge_discharge"]),Re=new Set(["signed_negative_import","signed_positive_import","split_import_export","backend_confirmed"]),Le=new Set(["none","frontend_hysteresis","backend_entity"]);function Fe(e){if("string"!=typeof e)return;const t=e.trim();return t.length>0?t:void 0}function De(e){if("string"!=typeof e)return;const t=e.trim().toLowerCase();return t?_e.test(t)?t:ue.test(t)?`uf_${t}`:void 0:void 0}function Ve(e){return"number"==typeof e&&Number.isFinite(e)&&e>0}function Oe(e){return"number"==typeof e&&Number.isFinite(e)&&e>=0}function We(e){const t=[],i=[];if(!e||"object"!=typeof e||Array.isArray(e))return t.push({code:"INVALID_CONFIG_OBJECT",path:"",message:"Configuration must be a non-null mapping object."}),{valid:!1,partial:!1,errors:t,warnings:i,normalized:Be("adapter")};const r=e,a=r.mode;let o="adapter";void 0!==a?"adapter"===a||"manual"===a?o=a:t.push({code:"INVALID_MODE",path:"mode",message:`Unsupported mode "${String(a)}". Expected "adapter" or "manual".`}):(r.solar||r.battery||r.grid||r.home)&&(o="manual");const n=Be(o);"string"==typeof r.type&&r.type.trim()&&(n.type=r.type.trim()),"string"==typeof r.title&&r.title.trim()&&(n.title=r.title.trim()),"auto"!==r.language&&"en"!==r.language&&"es"!==r.language||(n.language=r.language);const s=r.appearance??{},d="number"==typeof s.chevron_width_scale&&Number.isFinite(s.chevron_width_scale)&&s.chevron_width_scale>=Se&&s.chevron_width_scale<=1;void 0===s.chevron_width_scale||d||t.push({code:"INVALID_APPEARANCE_NUMBER",path:"appearance.chevron_width_scale",message:`appearance.chevron_width_scale must be between ${Se.toFixed(2)} and ${1..toFixed(2)}.`}),n.appearance={show_flow_centerline:"boolean"==typeof s.show_flow_centerline?s.show_flow_centerline:me,chevron_width_scale:d?s.chevron_width_scale:.6,popup_mode:"builtin"===s.popup_mode||"more_info"===s.popup_mode||"none"===s.popup_mode?s.popup_mode:ve,max_power_w:Ve(s.max_power_w)?s.max_power_w:fe,throughput_max_w:Ve(s.throughput_max_w)?s.throughput_max_w:we,idle_threshold_w:Oe(s.idle_threshold_w)?s.idle_threshold_w:25,temperature_unit:"C"===s.temperature_unit||"F"===s.temperature_unit||"auto"===s.temperature_unit?s.temperature_unit:"auto"},void 0===s.max_power_w||Ve(s.max_power_w)||t.push({code:"INVALID_APPEARANCE_NUMBER",path:"appearance.max_power_w",message:"appearance.max_power_w must be a positive finite number."}),void 0===s.idle_threshold_w||Oe(s.idle_threshold_w)||t.push({code:"INVALID_APPEARANCE_NUMBER",path:"appearance.idle_threshold_w",message:"appearance.idle_threshold_w must be zero or positive."});const l=r.advanced??{};n.advanced={flow_smooth_tau_ms:Oe(l.flow_smooth_tau_ms)?l.flow_smooth_tau_ms:650,flow_speed_curve:Ve(l.flow_speed_curve)?l.flow_speed_curve:xe,debug_hit:!0===l.debug_hit,show_advanced_diagnostics:!0===l.show_advanced_diagnostics},"adapter"===o?function(e,t,i,r){if(void 0===e.adapter_instance||""===e.adapter_instance)r.push({code:"ADAPTER_INSTANCE_MISSING",path:"adapter_instance",message:"No adapter_instance selected yet (preview mode)."});else{const r=De(e.adapter_instance);r?t.adapter_instance=r:i.push({code:"INVALID_ADAPTER_INSTANCE",path:"adapter_instance",message:`Invalid adapter_instance "${String(e.adapter_instance)}". Expected lowercase identifier such as "uf_anenji_main".`})}e.grid&&"object"==typeof e.grid&&("single_phase"!==e.grid.topology&&"split_phase"!==e.grid.topology&&"three_phase"!==e.grid.topology||(t.grid.topology=e.grid.topology),"l_n"!==e.grid.ac_voltage_reference&&"l_l"!==e.grid.ac_voltage_reference||(t.grid.ac_voltage_reference=e.grid.ac_voltage_reference),"boolean"==typeof e.grid.export_supported&&(t.grid.export_supported=e.grid.export_supported));!e.solar||"object"!=typeof e.solar||"primary_mppt"!==e.solar.voltage_strategy&&"max_active_mppt"!==e.solar.voltage_strategy||(t.solar.voltage_strategy=e.solar.voltage_strategy);void 0!==e.grid?.confirmation_mode&&"backend_entity"!==e.grid.confirmation_mode&&i.push({code:"ADAPTER_FORBIDS_FRONTEND_CONFIRMATION",path:"grid.confirmation_mode",message:"Adapter Mode consumes backend-confirmed grid flow directly and prohibits duplicate frontend grid confirmation."});const a={};if(e.overrides&&"object"==typeof e.overrides)for(const[t,r]of Object.entries(e.overrides)){const e=Fe(r);e?a[t]=e:void 0!==r&&""!==r&&i.push({code:"INVALID_OVERRIDE_ENTITY",path:`overrides.${t}`,message:`Override for "${t}" must be a valid entity_id string.`})}t.overrides=a;const o=Boolean(a.grid_flow_direction),n=Boolean(a.grid_flow_power);o!==n&&i.push({code:"INCONSISTENT_ADAPTER_GRID_OVERRIDE",path:"overrides",message:"Adapter overrides for grid_flow_direction and grid_flow_power must be specified together to prevent mismatched grid direction and power sources."});!Boolean(a.grid_import_power)&&!Boolean(a.grid_export_power)||o||n||i.push({code:"INCONSISTENT_ADAPTER_RAW_GRID_OVERRIDE",path:"overrides",message:"Overriding grid_import_power or grid_export_power without overriding grid_flow_direction and grid_flow_power causes state-machine mismatch."})}(r,n,t,i):function(e,t,i,r){const a={...e.solar??{}},o={...e.battery??{}},n=e.grid??{},s={...e.home??{}},d={...e.inverter??{}};t.solar=a,t.battery=o,t.home=s,t.inverter=d;const l=n.hysteresis??{},p={enter_w:"number"==typeof l.enter_w?l.enter_w:ke,exit_w:"number"==typeof l.exit_w?l.exit_w:60,import_confirm_s:"number"==typeof l.import_confirm_s?l.import_confirm_s:4,export_confirm_s:"number"==typeof l.export_confirm_s?l.export_confirm_s:24};(!Number.isFinite(p.enter_w)||!Number.isFinite(p.exit_w)||p.enter_w<=0||p.exit_w<0||p.enter_w<=p.exit_w)&&i.push({code:"INVALID_HYSTERESIS_THRESHOLDS",path:"grid.hysteresis",message:"Hysteresis thresholds require enter_w > exit_w >= 0."});(!Number.isFinite(p.import_confirm_s)||!Number.isFinite(p.export_confirm_s)||p.import_confirm_s<0||p.export_confirm_s<0)&&i.push({code:"INVALID_HYSTERESIS_TIMERS",path:"grid.hysteresis",message:"Hysteresis confirmation delays must be >= 0 seconds."});Fe(a.power_entity)||r.push({code:"MISSING_SOLAR_POWER_ENTITY",path:"solar.power_entity",message:"solar.power_entity is not configured yet."});if(void 0===o.power_mode||Ne.has(o.power_mode))if("split_charge_discharge"===o.power_mode){const e=Boolean(Fe(o.charge_power_entity)),t=Boolean(Fe(o.discharge_power_entity));e||t?e!==t&&i.push({code:"INCOMPLETE_BATTERY_SPLIT_PAIR",path:"battery",message:"split_charge_discharge requires both charge_power_entity and discharge_power_entity."}):r.push({code:"MISSING_BATTERY_SPLIT_ENTITIES",path:"battery",message:"Select charge_power_entity and discharge_power_entity for split battery mode."})}else Fe(o.power_entity)&&!o.power_mode?i.push({code:"AMBIGUOUS_BATTERY_SIGN",path:"battery.power_mode",message:"Ambiguous unsigned battery power_entity: specify signed_positive_discharge or signed_positive_charge."}):Fe(o.power_entity)||r.push({code:"MISSING_BATTERY_POWER_ENTITY",path:"battery.power_entity",message:"Battery power entity is not configured yet."});else i.push({code:"INVALID_BATTERY_POWER_MODE",path:"battery.power_mode",message:`Invalid battery.power_mode "${String(o.power_mode)}".`});Fe(o.soc_entity)||r.push({code:"MISSING_BATTERY_SOC_ENTITY",path:"battery.soc_entity",message:"battery.soc_entity is not configured yet."});const c=n.power_mode;let _=n.confirmation_mode;void 0===c||Re.has(c)||i.push({code:"INVALID_GRID_POWER_MODE",path:"grid.power_mode",message:`Invalid grid.power_mode "${String(n.power_mode)}".`});void 0===_||Le.has(_)||i.push({code:"INVALID_GRID_CONFIRMATION_MODE",path:"grid.confirmation_mode",message:`Invalid grid.confirmation_mode "${String(_)}".`});if("backend_confirmed"===c){"frontend_hysteresis"!==_&&"none"!==_||i.push({code:"DOUBLE_CONFIRMATION_CONFLICT",path:"grid.confirmation_mode",message:'grid.power_mode "backend_confirmed" requires confirmation_mode "backend_entity" and cannot be combined with frontend confirmation.'}),_=_??"backend_entity";const e=Boolean(Fe(n.direction_entity)),t=Boolean(Fe(n.power_entity));e!==t?i.push({code:"INCOMPLETE_BACKEND_GRID_PAIR",path:"grid",message:"backend_confirmed grid mode requires both direction_entity and power_entity."}):e||t||r.push({code:"MISSING_GRID_BACKEND_ENTITIES",path:"grid",message:"Select grid direction_entity and power_entity."})}else{if("backend_entity"===_&&i.push({code:"CONFLICTING_BACKEND_CONFIRMATION",path:"grid.confirmation_mode",message:'confirmation_mode "backend_entity" requires grid.power_mode to be "backend_confirmed".'}),"split_import_export"===c){const e=Boolean(Fe(n.import_power_entity)),t=Boolean(Fe(n.export_power_entity)),a=!1!==n.export_supported;e||t?(!e||a&&!t)&&i.push({code:"INCOMPLETE_GRID_SPLIT_PAIR",path:"grid",message:"split_import_export requires import_power_entity and export_power_entity (unless export_supported is false)."}):r.push({code:"MISSING_GRID_SPLIT_ENTITIES",path:"grid",message:"Grid import/export entities are not configured yet."})}else Fe(n.power_entity)&&!c?i.push({code:"AMBIGUOUS_GRID_SIGN",path:"grid.power_mode",message:"Ambiguous unsigned grid power_entity: specify signed_negative_import, signed_positive_import, split_import_export, or backend_confirmed."}):Fe(n.power_entity)||r.push({code:"MISSING_GRID_POWER_ENTITY",path:"grid.power_entity",message:"Grid power mapping is not configured yet."});_=_??Me}t.grid={...n,confirmation_mode:_,hysteresis:p},Fe(s.power_entity)||r.push({code:"MISSING_HOME_POWER_ENTITY",path:"home.power_entity",message:"home.power_entity is not configured yet."})}(r,n,t,i);const p=0===t.length&&i.length>0;return{valid:0===t.length,partial:p,errors:t,warnings:i,normalized:n}}function Be(e){return{type:"custom:universal-inverter-flow",mode:e,language:"auto",overrides:{},solar:{},battery:{},grid:{confirmation_mode:"adapter"===e?"backend_entity":Me,hysteresis:{enter_w:ke,exit_w:60,import_confirm_s:4,export_confirm_s:24}},home:{},inverter:{},appearance:{show_flow_centerline:me,chevron_width_scale:.6,popup_mode:ve,max_power_w:fe,throughput_max_w:we,idle_threshold_w:25,temperature_unit:"auto"},advanced:{flow_smooth_tau_ms:650,flow_speed_curve:xe,debug_hit:!1,show_advanced_diagnostics:he}}}const Ue={en:{card:{title_default:"Universal Inverter Flow",loading:"Loading Home Assistant data...",foundation_badge:"UF-04-R2 Foundation Host",config_error:"Invalid card configuration",config_partial:"Configuration incomplete (preview mode)",not_available:"N/A",unknown:"Unknown"},nodes:{solar:"Solar",grid:"Grid",battery:"Battery",home:"Home",inverter:"Inverter",alarm:"Alarm"},flow:{idle:"Idle",unavailable:"N/A",unknown:"N/A",missing:"Unmapped",grid_import:"Imp",grid_export:"Exp",battery_charging:"Chg",battery_discharging:"Dis",active:"Active"},supply_mode:{inverter:"INV",ats_bypass:"ATS",internal_bypass:"BYP",grid_tie:"GRID",off:"OFF",unknown:"UNK"},inverter_status:{running:"Running",initializing:"Initializing",standby:"Standby",utility:"Utility Operation",bypass:"Bypass",fault:"Fault",offline:"Offline",unknown:"Unknown"},alarm:{ok:"OK",active:"Live Fault Active",disagreement:"Source Disagreement",unknown:"Telemetry Unknown",historical_note:"Historical fault records (non-blocking / cannot raise live alarm)"},modes:{adapter:"Universal Adapter Mode",manual:"Manual Entity Mapping Mode",grid_owner_backend:"Backend Confirmed",grid_owner_hysteresis:"Frontend Hysteresis",grid_owner_immediate:"Immediate Threshold"},validation:{missing_required:"Required entity mapping is missing",double_confirmation:"Conflicting grid confirmation configuration (double confirmation is prohibited)",ambiguous_sign:"Unsigned power requires explicit sign convention or split entities",inconsistent_override:"Adapter grid direction and flow power must be overridden together",invalid_adapter_instance:"Invalid adapter instance identifier",invalid_hysteresis:"Invalid hysteresis thresholds or confirmation delays",codes:{INVALID_CONFIG_OBJECT:"Card configuration must be a valid mapping object.",INVALID_MODE:"Unsupported configuration mode. Choose Adapter Mode or Manual Entity Mapping.",INVALID_APPEARANCE_NUMBER:"Appearance numeric setting is outside the supported range.",ADAPTER_INSTANCE_MISSING:"Select a discovered Universal Adapter instance or enter its prefix.",INVALID_ADAPTER_INSTANCE:"Adapter instance identifier must use lowercase letters, digits, or underscores (for example uf_site_a).",ADAPTER_FORBIDS_FRONTEND_CONFIRMATION:"Adapter Mode already handles grid confirmation on the backend; remove manual frontend confirmation.",INVALID_OVERRIDE_ENTITY:"Adapter override must reference a valid Home Assistant entity ID.",INCONSISTENT_ADAPTER_GRID_OVERRIDE:"Select both Confirmed Grid Direction and Confirmed Grid Power overrides together.",INCONSISTENT_ADAPTER_RAW_GRID_OVERRIDE:"Override Confirmed Grid Direction and Power alongside import/export overrides.",INVALID_HYSTERESIS_THRESHOLDS:"Hysteresis enter threshold must be greater than exit threshold (enter > exit >= 0).",INVALID_HYSTERESIS_TIMERS:"Hysteresis confirmation delays must be 0 seconds or greater.",MISSING_SOLAR_POWER_ENTITY:"Select a total solar power entity.",INVALID_BATTERY_POWER_MODE:"Select a valid battery power sign convention.",MISSING_BATTERY_SPLIT_ENTITIES:"Select both charging and discharging battery power entities.",INCOMPLETE_BATTERY_SPLIT_PAIR:"Select both charging and discharging battery power entities for separate mode.",AMBIGUOUS_BATTERY_SIGN:"Select an explicit battery power sign convention so flow direction is unambiguous.",MISSING_BATTERY_POWER_ENTITY:"Select a battery power entity.",MISSING_BATTERY_SOC_ENTITY:"Select a battery state of charge (SOC) entity.",INVALID_GRID_POWER_MODE:"Select a valid grid power mapping mode.",INVALID_GRID_CONFIRMATION_MODE:"Select a valid grid confirmation ownership mode.",DOUBLE_CONFIRMATION_CONFLICT:"Backend-confirmed grid power already owns confirmation; choose Backend Entity Confirmed to prevent double hysteresis.",INCOMPLETE_BACKEND_GRID_PAIR:"Select both confirmed grid direction and grid power entities.",MISSING_GRID_BACKEND_ENTITIES:"Select confirmed grid direction and grid power entities.",CONFLICTING_BACKEND_CONFIRMATION:"Backend entity confirmation requires Backend Confirmed Direction + Power mode.",MISSING_GRID_SPLIT_ENTITIES:"Select grid import and export power entities.",INCOMPLETE_GRID_SPLIT_PAIR:"Select both grid import and export power entities (or disable export support).",AMBIGUOUS_GRID_SIGN:"Select a grid power mapping mode so import/export direction is unambiguous.",MISSING_GRID_POWER_ENTITY:"Complete the grid power mapping by selecting a grid power entity.",MISSING_HOME_POWER_ENTITY:"Select a household consumption power entity."}},editor:{general:"General",solar:"Solar",battery:"Battery",grid:"Grid",home:"Home",inverter:"Inverter",appearance:"Appearance",chevron_width_scale:"Chevron Width Scale",advanced:"Advanced",mode:"Configuration Mode",mode_adapter:"Universal Adapter Mode",mode_manual:"Manual Entity Mapping",mode_note:"Switching modes preserves all adapter overrides and manual entity selections.",adapter_instance:"Universal Adapter Instance",adapter_prefix_custom:"Custom Adapter Prefix",adapter_discovered:"Detected Universal Adapter Instances",adapter_none_found:"No complete adapter instance auto-detected in current Home Assistant state; enter a prefix manually or switch to Manual Mode.",adapter_entities_matched:"entities matched",adapter_overrides_title:"Optional Adapter Entity Overrides",title:"Card Title (Optional)",language:"Language",language_auto:"Auto (Home Assistant)",language_en:"English",language_es:"Spanish",topology:"Electrical Topology",topology_single_phase:"Single Phase",topology_split_phase:"Split Phase (L1 / L2)",topology_three_phase:"Three Phase (L1 / L2 / L3)",ac_voltage_reference:"Nominal AC Voltage Reference",ac_ref_l_n:"Line-to-Neutral (L-N)",ac_ref_l_l:"Line-to-Line (L-L)",temperature_unit:"Temperature Unit",temp_unit_auto:"Auto",temp_unit_c:"Celsius (°C)",temp_unit_f:"Fahrenheit (°F)",validation_ok:"Configuration valid and ready.",validation_errors:"Configuration errors",validation_warnings:"Configuration warnings",unavailable_warning_prefix:"Configured entity unavailable or missing in Home Assistant:",clear_entity:"Clear selection",select_entity_placeholder:"Select an entity",search_entity_placeholder:"Search or select entity...",picker_unavailable_badge:"Unavailable",picker_no_matches:"No matching entities",ha_native_picker:"HA Selector",ha_fallback_picker:"Built-in Selector",solar_voltage_guidance:"Representative PV voltage is used as-is or selected across independent MPPT inputs — never sum independent MPPT voltages.",solar_power_entity:"Total Solar Power Entity",solar_voltage_entity:"Representative PV Voltage Entity",solar_voltage_strategy:"PV Voltage Strategy",strategy_primary_mppt:"Primary MPPT (MPPT 1 / Direct PV)",strategy_max_active_mppt:"Max voltage across active MPPTs",power_unit:"Power Unit",voltage_unit:"Voltage Unit",current_unit:"Current Unit",unit_auto:"Auto",mppt1_group:"MPPT 1 Diagnostics",mppt2_group:"MPPT 2 Diagnostics",mppt1_power:"MPPT 1 Power Entity",mppt1_voltage:"MPPT 1 Voltage Entity",mppt1_current:"MPPT 1 Current Entity",mppt2_power:"MPPT 2 Power Entity",mppt2_voltage:"MPPT 2 Voltage Entity",mppt2_current:"MPPT 2 Current Entity",battery_soc_entity:"Battery State of Charge (SOC) Entity",battery_power_mode:"Battery Power Sign Convention",battery_mode_pos_charge:"Signed (+ Charging / - Discharging)",battery_mode_pos_discharge:"Signed (+ Discharging / - Charging)",battery_mode_separate:"Separate Charge & Discharge Entities",battery_power_entity:"Signed Battery Power Entity",battery_charge_power_entity:"Charging Power Entity",battery_discharge_power_entity:"Discharging Power Entity",battery_voltage_entity:"Battery Voltage Entity",battery_current_entity:"Battery Current Entity",battery_operating_mode_entity:"Battery Operating Mode Entity",battery_temp_entity:"Battery Temperature Entity",battery_live_interpretation:"Live battery interpretation",battery_charging:"Charging",battery_discharging:"Discharging",battery_idle:"Idle / Standby",battery_unknown_sign:"Unsigned or unavailable — check sign convention",grid_confirmation_mode:"Grid Confirmation Ownership",grid_confirm_frontend:"Frontend Hysteresis (Default for raw manual sensors)",grid_confirm_backend:"Backend Entity Confirmed (Adapter / Backend SM)",grid_confirm_immediate:"Immediate (No hysteresis)",grid_double_confirm_warning:"Confirmed backend grid power already owns confirmation. Use Backend Entity Confirmed to avoid double hysteresis.",grid_fix_backend_confirm:"Switch Confirmation to Backend Confirmed",grid_power_mode:"Grid Power Mapping Mode",grid_mode_pos_import:"Signed (+ Import / - Export)",grid_mode_neg_import:"Signed (- Import / + Export)",grid_mode_separate:"Separate Import & Export Entities",grid_mode_confirmed_backend:"Backend Confirmed Direction + Power",grid_power_entity:"Grid Power Entity",grid_import_power_entity:"Grid Import Power Entity",grid_export_power_entity:"Grid Export Power Entity",grid_direction_entity:"Confirmed Grid Direction Entity",grid_export_supported:"Grid Export Supported",grid_voltage_entity:"Grid Voltage Entity",grid_hysteresis_enter_w:"Hysteresis Enter Threshold (W)",grid_hysteresis_exit_w:"Hysteresis Exit Threshold (W)",grid_hysteresis_import_s:"Import Confirmation Delay (s)",grid_hysteresis_export_s:"Export Confirmation Delay (s)",grid_live_interpretation:"Live grid interpretation",grid_importing:"Import",grid_exporting:"Export",grid_idle:"Idle / Zero Export",grid_phase_diagnostics:"Per-Phase Grid Diagnostics",home_guidance:"Inverter AC output power is not necessarily independent household consumption when bypass, grid mixing, or external loads exist.",home_power_entity:"Household Load Power Entity",home_voltage_entity:"Household AC Voltage Entity",home_apparent_power_entity:"Household Apparent Power Entity (VA)",home_load_percent_entity:"Inverter Load Percentage Entity",home_phase_power:"Per-Phase Household Power",inverter_supply_source:"Supply Mode Source Type",supply_none:"None",supply_binary:"Binary Switch / Sensor",supply_enum:"Enum / Text Sensor",inverter_supply_mode_entity:"Supply Mode Entity",inverter_operating_state_entity:"Operating Status Entity",inverter_alarm_active_entity:"Alarm Active Entity",inverter_alarm_summary_entity:"Alarm Summary Entity",inverter_alarm_code_entity:"Alarm Code Entity",inverter_alarm_disagreement_entity:"Source Disagreement Entity",inverter_fault_count_entity:"Historical Fault Count Entity",inverter_fault_pointer_entity:"Historical Fault Pointer Entity",inverter_pv_temp_entity:"PV Stage Temperature Entity",inverter_temp_entity:"Inverter / IGBT Temperature Entity",inverter_transformer_temp_entity:"Transformer Temperature Entity",inverter_ambient_temp_entity:"Ambient Temperature Entity",inverter_bus_pos_entity:"Positive DC Bus Voltage Entity",inverter_bus_neg_entity:"Negative DC Bus Voltage Entity",inverter_rated_power_entity:"Rated Power Entity",inverter_firmware_entity:"Firmware Version Entity",inverter_serial_entity:"Serial Number Entity",popup_mode:"Diagnostic Popup Behavior",popup_builtin:"Built-in Dialogs (Default)",popup_more_info:"Home Assistant More Info",popup_none:"Disabled",show_flow_centerline:"Show Flow Centerline Guide",max_power_w:"Nominal Channel Reference Power (W)",throughput_max_w:"Throughput Scale Max (W)",idle_threshold_w:"Idle Deadband Threshold (W)",flow_smooth_tau_ms:"Animation Smoothing Time Constant (ms)",flow_speed_curve:"Animation Speed Gamma Exponent",debug_hit:"Debug Hit Target Overlay",show_advanced_diagnostics:"Show Advanced Diagnostics",unknown_keys_preserved:"Additional custom YAML keys preserved",l1_voltage:"L1 Voltage Entity",l1_current:"L1 Current Entity",l1_power:"L1 Household Power Entity",l2_voltage:"L2 Voltage Entity",l2_current:"L2 Current Entity",l2_power:"L2 Household Power Entity",l3_voltage:"L3 Voltage Entity",l3_current:"L3 Current Entity",l3_power:"L3 Household Power Entity",adapter_auto_mapped:"Automatically mapped by Universal Adapter",override_grid_signed:"Override Signed Grid Power Entity",override_battery_op_mode:"Override Battery Operating Mode Entity",override_alarm_disagreement:"Override Source Disagreement Entity",adapter_grid_override_note:"If overriding Adapter grid flow, select both Confirmed Grid Direction and Confirmed Grid Power together to stay synchronized with the backend state machine.",clear_manual_confirm_for_adapter:"Clear manual grid confirmation for Adapter Mode",select_sign_convention_placeholder:"Select battery sign convention...",select_grid_mapping_placeholder:"Select grid mapping mode...",compatible_match_badge:"Compatible",battery_not_configured:"Not configured",battery_sign_required:"Sign convention required — flow paused until selected",battery_unavailable_telemetry:"Unavailable or invalid",grid_not_configured:"Not configured",grid_sign_required:"Mapping mode required — select net or import/export polarity",grid_unavailable_telemetry:"Unavailable or invalid",grid_pending_suffix:"Pending confirmation",grid_sensor_type_guidance:"Use a signed net grid sensor when a single meter reports positive/negative net flow, or choose Separate Import & Export when two positive magnitude sensors exist. Sign conventions are never inferred from entity names.",appearance_safety_note:"Visual scaling settings adjust animation speed and channel sizing only — they never modify inverter operating limits or hardware configuration.",help_max_power_w:"Reference wattage used to normalize normal animated flow velocity along each channel.",help_throughput_max_w:"Upper wattage reference used for dynamic visual scaling under heavy inverter throughput.",help_idle_threshold_w:"Minimum wattage deadband below which minor sensor noise renders as valid zero / idle.",help_flow_smooth_tau_ms:"Exponential smoothing time constant dampening sudden telemetry spikes in flow speed.",help_flow_speed_curve:"Nonlinear gamma curve shaping visual flow speed between low and high power levels.",help_debug_hit:"Highlights interactive circular node tap zones for layout verification.",help_show_advanced_diagnostics:"Shows internal confirmation diagnostics, raw alarm registers, source discrepancies, DC bus voltages, hardware revision details, and non-blocking historical fault records in node popups."},popups:{close:"Close dialog",open_more_info:"Open Home Assistant details",empty:"No diagnostic entities mapped for this section.",titles:{solar:"Solar",battery:"Battery",grid:"Grid",home:"Home",inverter:"Inverter / DC-AC",alarm:"Alarm & Link Diagnostics"},sections:{summary:"Overview",mppt1:"PV String 1 (MPPT 1)",mppt2:"PV String 2 (MPPT 2)",battery:"Battery Telemetry",grid_power:"Grid Power & State",grid_phases:"Grid Phases",grid_sm:"Confirmation Diagnostics",home_load:"Household Consumption",home_phases:"Phase Breakdown",temperatures:"Temperatures",dc_bus:"DC Bus & Rating",device_info:"Device Info",alarm_live:"Confirmed Live Alarm",alarm_diagnostics:"Raw & Disagreement Diagnostics",alarm_history:"Historical Fault Records (Non-Blocking)"},rows:{total_pv_power:"Total Solar Power",rep_pv_voltage:"Representative PV Voltage",pv1_power:"PV1 Power",pv1_voltage:"PV1 Voltage",pv1_current:"PV1 Current",pv2_power:"PV2 Power",pv2_voltage:"PV2 Voltage",pv2_current:"PV2 Current",battery_state:"Battery State",battery_soc:"Battery State of Charge",battery_power_signed:"Battery Power (+ discharge / - charge)",battery_voltage:"Battery Voltage",battery_current:"Battery Current",battery_temp:"BMS / Battery Temperature",battery_source:"Active Telemetry Source",net_grid_power:"Net Grid Power (- import / + export)",grid_import_power:"Grid Import Power",grid_export_power:"Grid Export Power",grid_direction:"Confirmed Grid Direction",grid_voltage:"Display Voltage",grid_topology:"AC Topology",grid_l1_v:"Grid L1 Voltage",grid_l1_a:"Grid L1 Current",grid_l2_v:"Grid L2 Voltage",grid_l2_a:"Grid L2 Current",grid_l3_v:"Grid L3 Voltage",grid_l3_a:"Grid L3 Current",grid_owner:"Confirmation Owner",grid_raw_candidate:"Raw Candidate",grid_confirmed_flags:"Confirmed Flags (Imp / Exp / Low)",home_power:"Home Power (Independent)",home_voltage:"Home Voltage",home_l1_power:"Home L1 Power",home_l2_power:"Home L2 Power",home_l3_power:"Home L3 Power",home_apparent:"Apparent Power",home_load_pct:"Inverter Load",supply_mode:"Supply Mode",inverter_status:"Operating Status",pv_temp:"PV Heat Sink Temp",inverter_temp:"Inverter Temp",transformer_temp:"Transformer Temp",ambient_temp:"Ambient Temp",bus_pos:"DC Bus Positive",bus_neg:"DC Bus Negative",rated_power:"Rated Active Power",serial_number:"Serial Number",firmware:"Firmware / Library",hw_versions:"Hardware Versions",alarm_status:"Confirmed Live Alarm",alarm_summary:"Alarm Summary",alarm_classification:"Classification",alarm_code:"Fault / Signature Record",alarm_disagreement:"Source Disagreement",alarm_disagreement_reasons:"Disagreement Details",alarm_raw_bits:"Raw Registers / Flags",fault_count:"Historical Fault Count",fault_pointer:"Historical Fault Pointer",historical_fault_text:"Latest Historical Text",historical_fault_raw:"Historical Latest Raw Code",historical_provenance:"Record Provenance",raw_identifier_prefix:"Raw ID"},states:{disagreement_yes:"Disagreement detected (informational only; not a confirmed fault)",disagreement_no:"No source disagreement",topology_single_phase:"Single Phase",topology_split_phase:"Split Phase",topology_three_phase:"Three Phase",provenance_reconstructed:"Reconstructed/signature record (NOT verified inverter NVRAM hardware memory; cannot trigger live alarms)",provenance_nonblocking:"Historical fault record (informational only; cannot activate live alarm)",battery_charging_state:"Charging",battery_discharging_state:"Discharging",battery_idle_state:"Idle",flag_on:"On",flag_off:"Off"},battery_modes:{charging:"Charging",discharging:"Discharging",idle:"Idle",standby:"Standby",idle_standby:"Idle / Standby",float:"Float",bulk:"Bulk",absorption:"Absorption",equalize:"Equalize",fault:"Fault",offline:"Offline",unknown:"Unknown",unavailable:"Unavailable"},classifications:{ok:"No active fault",no_primary_fault_asserted:"No primary fault asserted",hardware_fault:"Hardware Fault",hardware_primary:"Primary hardware fault",simulated_test_fault:"Simulated Test Fault",simulated_test:"Simulated test fault",hardware_and_simulated_test:"Hardware fault and simulated test",source_disagreement:"Source Disagreement",unknown:"Unknown",unavailable:"Unavailable",on:"Active",off:"Clear"},alarm_summaries:{ok:"OK",live_fault_active:"Live Fault Active",unknown:"Unknown"},provenance_codes:{empirical_signature:"Empirical signature",empirical_signature_record:"Empirical signature record",reconstructed_live_telemetry:"Reconstructed from live telemetry",reconstructed_from_live_ram_unverified_not_p09_memory:"Reconstructed from live RAM (unverified; not P09 inverter fault memory)",historical_reconstructed_display:"Historical reconstructed display record",nvram_hardware_history:"Verified inverter hardware fault record",signature_reconstruction_only_not_verified_nvram:"Signature reconstruction only — not verified hardware memory",signature_record_from_759f_75b1_not_verified_nvram_fault_memory:"Signature record from 759F/75B1; NOT verified NVRAM fault memory.",reconstructed_by_esphome_from_live_ram_when_count_pointer_changed_does_not_read_p09_0xcf08_0xd0f8_inverter_fault_memory_and_may_contain_empirical_fault_49_signature_text:"Reconstructed by ESPHome from live RAM when Count/Pointer changed; does not read P09 (0xCF08-0xD0F8) inverter fault memory and may contain empirical Fault 49 signature text."},disagreement_reasons:{legacy_aggregate_on_without_live_fault:"Legacy aggregate fault flag active without a confirmed live hardware alarm",legacy_aggregate_on_with_live_faults_ok:"Legacy aggregate fault indicator is active while live hardware faults remain OK",legacy_aggregate_active_while_primary_clear:"Legacy aggregate indicator active while primary live alarm is clear",empirical_signature_active_while_primary_clear:"Empirical fault signature active while primary live alarm is clear",primary_sources_split:"Primary live alarm sources disagree with each other",bms_heuristic_active_while_primary_clear:"BMS communication heuristic active while primary live alarm is clear",alarm_word_3_defined_bits_while_primary_clear:"Alarm word 3 defined bits asserted while primary live alarm is clear",alarm_word_3_reserved_bits_asserted:"Alarm word 3 reserved bits asserted",raw_alarm_flag_mismatch:"Raw alarm flag differs from confirmed hardware fault register",fault_word_disagreement:"Alarm register words disagree across telemetry sources"},telemetry_sources:{inverter:"Inverter",bms:"BMS",shunt:"Shunt",manual:"Manual"}}},es:{card:{title_default:"Flujo Universal de Inversor",loading:"Cargando datos de Home Assistant...",foundation_badge:"Base UF-04-R2",config_error:"Configuración de tarjeta no válida",config_partial:"Configuración incompleta (vista previa)",not_available:"N/D",unknown:"Desconocido"},nodes:{solar:"Solar",grid:"Red",battery:"Batería",home:"Hogar",inverter:"Inversor",alarm:"Alarma"},flow:{idle:"Reposo",unavailable:"N/D",unknown:"N/D",missing:"Sin asignar",grid_import:"Imp",grid_export:"Exp",battery_charging:"Carg",battery_discharging:"Desc",active:"Activo"},supply_mode:{inverter:"INV",ats_bypass:"ATS",internal_bypass:"BYP",grid_tie:"RED",off:"APAG",unknown:"DESC"},inverter_status:{running:"En operación",initializing:"Inicializando",standby:"En espera",utility:"Operación en red",bypass:"Bypass",fault:"Falla",offline:"Desconectado",unknown:"Desconocido"},alarm:{ok:"OK",active:"Falla en vivo activa",disagreement:"Discrepancia de fuentes",unknown:"Telemetría desconocida",historical_note:"Registros históricos de fallas (no bloqueante / no activa alarma en vivo)"},modes:{adapter:"Modo Adaptador Universal",manual:"Modo Mapeo Manual de Entidades",grid_owner_backend:"Confirmado por el servidor",grid_owner_hysteresis:"Histéresis en Frontend",grid_owner_immediate:"Umbral Inmediato"},validation:{missing_required:"Falta una asignación de entidad obligatoria",double_confirmation:"Configuración de confirmación de red en conflicto (se prohíbe la doble confirmación)",ambiguous_sign:"La potencia sin signo requiere convención de signo explícita o entidades separadas",inconsistent_override:"La dirección de flujo de red y la potencia del adaptador deben sobrescribirse juntas",invalid_adapter_instance:"Identificador de instancia de adaptador no válido",invalid_hysteresis:"Umbrales de histéresis o tiempos de confirmación no válidos",codes:{INVALID_CONFIG_OBJECT:"La configuración de la tarjeta debe ser un objeto válido.",INVALID_MODE:"Modo de configuración no compatible. Elija Modo Adaptador o Mapeo Manual.",INVALID_APPEARANCE_NUMBER:"El parámetro numérico de apariencia está fuera del rango permitido.",ADAPTER_INSTANCE_MISSING:"Seleccione una instancia detectada del Adaptador Universal o ingrese su prefijo.",INVALID_ADAPTER_INSTANCE:"El identificador del adaptador debe usar minúsculas, dígitos o guiones bajos (ej. uf_site_a).",ADAPTER_FORBIDS_FRONTEND_CONFIRMATION:"El Modo Adaptador ya gestiona la confirmación de red en el backend; quite la confirmación manual.",INVALID_OVERRIDE_ENTITY:"La anulación del adaptador debe apuntar a un ID de entidad válido de Home Assistant.",INCONSISTENT_ADAPTER_GRID_OVERRIDE:"Seleccione juntas las anulaciones de Dirección confirmada y Potencia confirmada de red.",INCONSISTENT_ADAPTER_RAW_GRID_OVERRIDE:"Anule también Dirección confirmada y Potencia confirmada junto con importación/exportación.",INVALID_HYSTERESIS_THRESHOLDS:"El umbral de entrada debe ser mayor que el umbral de salida (entrada > salida >= 0).",INVALID_HYSTERESIS_TIMERS:"Los tiempos de confirmación deben ser mayores o iguales a 0 segundos.",MISSING_SOLAR_POWER_ENTITY:"Seleccione una entidad de potencia solar total.",INVALID_BATTERY_POWER_MODE:"Seleccione una convención de signo de potencia de batería válida.",MISSING_BATTERY_SPLIT_ENTITIES:"Seleccione las entidades separadas de potencia de carga y descarga.",INCOMPLETE_BATTERY_SPLIT_PAIR:"Seleccione ambas entidades de carga y descarga para el modo separado.",AMBIGUOUS_BATTERY_SIGN:"Seleccione una convención de signo de batería para determinar la dirección sin ambigüedad.",MISSING_BATTERY_POWER_ENTITY:"Seleccione una entidad de potencia de batería.",MISSING_BATTERY_SOC_ENTITY:"Seleccione una entidad de estado de carga (SOC) de batería.",INVALID_GRID_POWER_MODE:"Seleccione un modo válido de mapeo de potencia de red.",INVALID_GRID_CONFIRMATION_MODE:"Seleccione un propietario válido de confirmación de red.",DOUBLE_CONFIRMATION_CONFLICT:"La potencia confirmada en backend ya gestiona la confirmación; use Confirmado en entidad backend.",INCOMPLETE_BACKEND_GRID_PAIR:"Seleccione juntas la entidad de dirección confirmada y la entidad de potencia de red.",MISSING_GRID_BACKEND_ENTITIES:"Seleccione las entidades de dirección confirmada y potencia de red.",CONFLICTING_BACKEND_CONFIRMATION:"La confirmación en backend requiere el modo Dirección + potencia confirmadas en backend.",MISSING_GRID_SPLIT_ENTITIES:"Complete el mapeo de red seleccionando entidades de importación y exportación.",INCOMPLETE_GRID_SPLIT_PAIR:"Seleccione ambas entidades de importación y exportación (o desactive la exportación).",AMBIGUOUS_GRID_SIGN:"Seleccione el modo de mapeo de red para determinar importación/exportación sin ambigüedad.",MISSING_GRID_POWER_ENTITY:"Complete el mapeo de potencia de red seleccionando una entidad de red.",MISSING_HOME_POWER_ENTITY:"Seleccione una entidad de potencia de consumo del hogar."}},editor:{general:"General",solar:"Solar",battery:"Batería",grid:"Red",home:"Hogar",inverter:"Inversor",appearance:"Apariencia",chevron_width_scale:"Escala de ancho de flechas",advanced:"Avanzado",mode:"Modo de configuración",mode_adapter:"Modo Adaptador Universal",mode_manual:"Mapeo Manual de Entidades",mode_note:"Cambiar de modo conserva todas las anulaciones del adaptador y los mapeos manuales.",adapter_instance:"Instancia del Adaptador Universal",adapter_prefix_custom:"Prefijo personalizado del adaptador",adapter_discovered:"Instancias de Adaptador Detectadas",adapter_none_found:"No se detectó un adaptador completo en el estado actual de Home Assistant; ingrese un prefijo o cambie a Modo Manual.",adapter_entities_matched:"entidades detectadas",adapter_overrides_title:"Anulaciones opcionales del adaptador",title:"Título de la tarjeta (Opcional)",language:"Idioma",language_auto:"Automático (Home Assistant)",language_en:"Inglés",language_es:"Español",topology:"Topología eléctrica",topology_single_phase:"Monofásico",topology_split_phase:"Fase partida (L1 / L2)",topology_three_phase:"Trifásico (L1 / L2 / L3)",ac_voltage_reference:"Referencia nominal de voltaje CA",ac_ref_l_n:"Línea a neutro (L-N)",ac_ref_l_l:"Línea a línea (L-L)",temperature_unit:"Unidad de temperatura",temp_unit_auto:"Automático",temp_unit_c:"Celsius (°C)",temp_unit_f:"Fahrenheit (°F)",validation_ok:"Configuración válida y lista.",validation_errors:"Errores de configuración",validation_warnings:"Advertencias de configuración",unavailable_warning_prefix:"Entidad configurada no disponible o ausente en Home Assistant:",clear_entity:"Limpiar selección",select_entity_placeholder:"Seleccionar una entidad",search_entity_placeholder:"Buscar o seleccionar entidad...",picker_unavailable_badge:"No disponible",picker_no_matches:"Sin entidades coincidentes",ha_native_picker:"Selector HA",ha_fallback_picker:"Selector integrado",solar_voltage_guidance:"El voltaje FV representativo se toma directo o se selecciona entre entradas MPPT independientes — nunca sume voltajes MPPT independientes.",solar_power_entity:"Entidad de potencia solar total",solar_voltage_entity:"Entidad de voltaje FV representativo",solar_voltage_strategy:"Estrategia de voltaje FV",strategy_primary_mppt:"MPPT principal (MPPT 1 / FV directo)",strategy_max_active_mppt:"Máximo entre MPPTs activos",power_unit:"Unidad de potencia",voltage_unit:"Unidad de voltaje",current_unit:"Unidad de corriente",unit_auto:"Automático",mppt1_group:"Diagnóstico MPPT 1",mppt2_group:"Diagnóstico MPPT 2",mppt1_power:"Potencia MPPT 1",mppt1_voltage:"Voltaje MPPT 1",mppt1_current:"Corriente MPPT 1",mppt2_power:"Potencia MPPT 2",mppt2_voltage:"Voltaje MPPT 2",mppt2_current:"Corriente MPPT 2",battery_soc_entity:"Estado de carga (SOC) de batería",battery_power_mode:"Convención de signo de batería",battery_mode_pos_charge:"Con signo (+ Carga / - Descarga)",battery_mode_pos_discharge:"Con signo (+ Descarga / - Carga)",battery_mode_separate:"Entidades separadas de carga y descarga",battery_power_entity:"Entidad de potencia de batería con signo",battery_charge_power_entity:"Entidad de potencia de carga",battery_discharge_power_entity:"Entidad de potencia de descarga",battery_voltage_entity:"Entidad de voltaje de batería",battery_current_entity:"Entidad de corriente de batería",battery_operating_mode_entity:"Entidad de modo operativo de batería",battery_temp_entity:"Entidad de temperatura de batería",battery_live_interpretation:"Interpretación en vivo de batería",battery_charging:"Cargando",battery_discharging:"Descargando",battery_idle:"Reposo / En espera",battery_unknown_sign:"Sin signo o no disponible — verifique la convención",grid_confirmation_mode:"Origen de la confirmación de red",grid_confirm_frontend:"Histéresis en tarjeta (Predeterminado manual)",grid_confirm_backend:"Confirmado por el servidor (Adaptador / SM)",grid_confirm_immediate:"Inmediato (Sin histéresis)",grid_double_confirm_warning:"La potencia confirmada por el servidor ya gestiona la confirmación. Use Confirmado por el servidor para evitar doble histéresis.",grid_fix_backend_confirm:"Cambiar confirmación a Confirmado por el servidor",grid_power_mode:"Modo de mapeo de potencia de red",grid_mode_pos_import:"Con signo (+ Importación / - Exportación)",grid_mode_neg_import:"Con signo (- Importación / + Exportación)",grid_mode_separate:"Entidades separadas de importación y exportación",grid_mode_confirmed_backend:"Dirección + potencia confirmadas por el servidor",grid_power_entity:"Entidad de potencia de red",grid_import_power_entity:"Entidad de potencia importada de red",grid_export_power_entity:"Entidad de potencia exportada a red",grid_direction_entity:"Entidad de dirección confirmada de red",grid_export_supported:"Exportación a red habilitada",grid_voltage_entity:"Entidad de voltaje de red",grid_hysteresis_enter_w:"Umbral de entrada de histéresis (W)",grid_hysteresis_exit_w:"Umbral de salida de histéresis (W)",grid_hysteresis_import_s:"Retardo de confirmación de importación (s)",grid_hysteresis_export_s:"Retardo de confirmación de exportación (s)",grid_live_interpretation:"Interpretación en vivo de red",grid_importing:"Importando",grid_exporting:"Exportando",grid_idle:"Reposo / Cero exportación",grid_phase_diagnostics:"Diagnóstico de red por fase",home_guidance:"La potencia de salida CA del inversor no equivale necesariamente al consumo independiente del hogar cuando hay bypass, mezcla de red o cargas externas.",home_power_entity:"Entidad de potencia de carga del hogar",home_voltage_entity:"Entidad de voltaje CA del hogar",home_apparent_power_entity:"Potencia aparente del hogar (VA)",home_load_percent_entity:"Porcentaje de carga del inversor",home_phase_power:"Potencia del hogar por fase",inverter_supply_source:"Origen del modo de suministro",supply_none:"Ninguno",supply_binary:"Interruptor / sensor binario",supply_enum:"Sensor de texto / enumeración",inverter_supply_mode_entity:"Entidad de modo de suministro",inverter_operating_state_entity:"Entidad de estado operativo",inverter_alarm_active_entity:"Entidad de alarma activa",inverter_alarm_summary_entity:"Entidad de resumen de alarma",inverter_alarm_code_entity:"Entidad de código de alarma",inverter_alarm_disagreement_entity:"Entidad de desacuerdo de fuente",inverter_fault_count_entity:"Contador histórico de fallas",inverter_fault_pointer_entity:"Puntero histórico de fallas",inverter_pv_temp_entity:"Temperatura de etapa FV",inverter_temp_entity:"Temperatura de inversor / IGBT",inverter_transformer_temp_entity:"Temperatura de transformador",inverter_ambient_temp_entity:"Temperatura ambiente",inverter_bus_pos_entity:"Voltaje de bus CC positivo",inverter_bus_neg_entity:"Voltaje de bus CC negativo",inverter_rated_power_entity:"Entidad de potencia nominal",inverter_firmware_entity:"Entidad de versión de firmware",inverter_serial_entity:"Entidad de número de serie",popup_mode:"Comportamiento de ventanas emergentes",popup_builtin:"Diálogos integrados (Predeterminado)",popup_more_info:"Más información de Home Assistant",popup_none:"Deshabilitado",show_flow_centerline:"Mostrar guía central de flujo",max_power_w:"Potencia nominal de referencia (W)",throughput_max_w:"Escala máxima de rendimiento (W)",idle_threshold_w:"Umbral de banda muerta en reposo (W)",flow_smooth_tau_ms:"Constante de suavizado de animación (ms)",flow_speed_curve:"Exponente de curva de velocidad",debug_hit:"Superposición de depuración de clics",show_advanced_diagnostics:"Mostrar diagnóstico avanzado",unknown_keys_preserved:"Claves YAML personalizadas adicionales conservadas",l1_voltage:"Voltaje L1",l1_current:"Corriente L1",l1_power:"Potencia hogar L1",l2_voltage:"Voltaje L2",l2_current:"Corriente L2",l2_power:"Potencia hogar L2",l3_voltage:"Voltaje L3",l3_current:"Corriente L3",l3_power:"Potencia hogar L3",adapter_auto_mapped:"Mapeado automáticamente por el Adaptador Universal",override_grid_signed:"Anular entidad con signo de potencia de red",override_battery_op_mode:"Anular modo operativo de batería",override_alarm_disagreement:"Anular sensor de desacuerdo de fuente",adapter_grid_override_note:"Si anula el flujo de red del adaptador, seleccione juntos Dirección confirmada y Potencia confirmada para mantener sincronía con el backend.",clear_manual_confirm_for_adapter:"Quitar confirmación manual para Modo Adaptador",select_sign_convention_placeholder:"Seleccione la convención de signo de batería...",select_grid_mapping_placeholder:"Seleccione el modo de mapeo de red...",compatible_match_badge:"Compatible",battery_not_configured:"Sin configurar",battery_sign_required:"Convención requerida — flujo pausado hasta seleccionarla",battery_unavailable_telemetry:"No disponible o no válida",grid_not_configured:"Sin configurar",grid_sign_required:"Modo de mapeo requerido — elija red con signo o importación/exportación",grid_unavailable_telemetry:"No disponible o no válida",grid_pending_suffix:"Confirmación pendiente",grid_sensor_type_guidance:"Use un sensor de red neto con signo cuando un solo medidor reporta flujo positivo/negativo, o Importación y Exportación separadas cuando existan dos sensores positivos. Nunca se infiere la polaridad por el nombre.",appearance_safety_note:"Los parámetros de escala visual solo ajustan la animación y los canales — nunca modifican los límites ni la configuración del inversor.",help_max_power_w:"Potencia de referencia usada para normalizar la velocidad habitual de flujo en cada canal.",help_throughput_max_w:"Referencia superior de potencia para escalar visualmente flujos de alta demanda.",help_idle_threshold_w:"Banda muerta mínima en vatios bajo la cual el ruido menor del sensor se muestra como cero válido / reposo.",help_flow_smooth_tau_ms:"Constante de tiempo de suavizado exponencial que amortigua picos repentinos de telemetría.",help_flow_speed_curve:"Exponente gamma no lineal que ajusta la curvatura de velocidad entre potencias bajas y altas.",help_debug_hit:"Resalta las zonas interactivas circulares de cada nodo para verificar el área táctil.",help_show_advanced_diagnostics:"Muestra diagnósticos internos de confirmación, registros sin procesar de alarma, discrepancias entre fuentes, voltajes del bus CC, detalles internos de hardware y registros históricos no bloqueantes en las ventanas emergentes."},popups:{close:"Cerrar diálogo",open_more_info:"Abrir detalles en Home Assistant",empty:"No hay entidades de diagnóstico asignadas para esta sección.",titles:{solar:"Solar",battery:"Batería",grid:"Red",home:"Hogar",inverter:"Inversor / CC-CA",alarm:"Diagnóstico de Alarma y Enlace"},sections:{summary:"Resumen",mppt1:"Cadena FV 1 (MPPT 1)",mppt2:"Cadena FV 2 (MPPT 2)",battery:"Telemetría de Batería",grid_power:"Potencia y Estado de Red",grid_phases:"Fases de Red",grid_sm:"Diagnóstico de Confirmación",home_load:"Consumo del Hogar",home_phases:"Desglose por Fase",temperatures:"Temperaturas",dc_bus:"Bus CC y Capacidad",device_info:"Información del Dispositivo",alarm_live:"Alarma en Vivo Confirmada",alarm_diagnostics:"Registros sin procesar y discrepancias",alarm_history:"Registros Históricos de Fallas (No bloqueante)"},rows:{total_pv_power:"Potencia Solar Total",rep_pv_voltage:"Voltaje FV Representativo",pv1_power:"Potencia FV1",pv1_voltage:"Voltaje FV1",pv1_current:"Corriente FV1",pv2_power:"Potencia FV2",pv2_voltage:"Voltaje FV2",pv2_current:"Corriente FV2",battery_state:"Estado de Batería",battery_soc:"Nivel de Carga (SOC)",battery_power_signed:"Potencia Batería (+ descarga / - carga)",battery_voltage:"Voltaje Batería",battery_current:"Corriente Batería",battery_temp:"Temperatura BMS / Batería",battery_source:"Fuente de Telemetría Activa",net_grid_power:"Potencia Neta Red (- importación / + exportación)",grid_import_power:"Potencia Importada",grid_export_power:"Potencia Exportada",grid_direction:"Dirección Confirmada de Red",grid_voltage:"Voltaje Mostrado",grid_topology:"Topología CA",grid_l1_v:"Voltaje Red L1",grid_l1_a:"Corriente Red L1",grid_l2_v:"Voltaje Red L2",grid_l2_a:"Corriente Red L2",grid_l3_v:"Voltaje Red L3",grid_l3_a:"Corriente Red L3",grid_owner:"Origen de la confirmación",grid_raw_candidate:"Estado previo a la confirmación",grid_confirmed_flags:"Indicadores confirmados (Imp / Exp / Bajo)",home_power:"Potencia del Hogar (Independiente)",home_voltage:"Voltaje del Hogar",home_l1_power:"Potencia Hogar L1",home_l2_power:"Potencia Hogar L2",home_l3_power:"Potencia Hogar L3",home_apparent:"Potencia Aparente",home_load_pct:"Carga del Inversor",supply_mode:"Modo de Suministro",inverter_status:"Estado Operativo",pv_temp:"Temp. Disipador FV",inverter_temp:"Temp. Inversor",transformer_temp:"Temp. Transformador",ambient_temp:"Temp. Ambiente",bus_pos:"Bus CC Positivo",bus_neg:"Bus CC Negativo",rated_power:"Potencia Nominal",serial_number:"Número de Serie",firmware:"Firmware / Librería",hw_versions:"Versiones de Hardware",alarm_status:"Alarma en Vivo Confirmada",alarm_summary:"Resumen de Alarma",alarm_classification:"Clasificación",alarm_code:"Registro de Falla / Firma",alarm_disagreement:"Discrepancia de Fuentes",alarm_disagreement_reasons:"Detalles de Discrepancia",alarm_raw_bits:"Registros e indicadores sin procesar",fault_count:"Conteo Histórico de Fallas",fault_pointer:"Puntero Histórico de Fallas",historical_fault_text:"Último Texto Histórico",historical_fault_raw:"Código histórico sin procesar",historical_provenance:"Procedencia del Registro",raw_identifier_prefix:"ID técnico"},states:{disagreement_yes:"Discrepancia detectada (solo informativo; no es falla confirmada)",disagreement_no:"Sin discrepancia entre fuentes",topology_single_phase:"Monofásico",topology_split_phase:"Fase partida",topology_three_phase:"Trifásico",provenance_reconstructed:"Registro reconstruido/firma (NO verificado como NVRAM del inversor; no activa alarmas en vivo)",provenance_nonblocking:"Registro histórico de fallas (solo informativo; no activa alarma en vivo)",battery_charging_state:"Cargando",battery_discharging_state:"Descargando",battery_idle_state:"Reposo",flag_on:"Activo",flag_off:"Inactivo"},battery_modes:{charging:"Cargando",discharging:"Descargando",idle:"Reposo",standby:"En espera",idle_standby:"Reposo / En espera",float:"Flotación",bulk:"Carga rápida",absorption:"Absorción",equalize:"Ecualización",fault:"Falla",offline:"Desconectado",unknown:"Desconocido",unavailable:"No disponible"},classifications:{ok:"Sin falla activa",no_primary_fault_asserted:"Sin falla primaria activa",hardware_fault:"Falla de hardware",hardware_primary:"Falla primaria de hardware",simulated_test_fault:"Falla simulada de prueba",simulated_test:"Falla de prueba simulada",hardware_and_simulated_test:"Falla de hardware y prueba simulada",source_disagreement:"Discrepancia de fuentes",unknown:"Desconocido",unavailable:"No disponible",on:"Activa",off:"Despejada"},alarm_summaries:{ok:"OK",live_fault_active:"Falla en vivo activa",unknown:"Desconocido"},provenance_codes:{empirical_signature:"Firma empírica",empirical_signature_record:"Registro de firma empírica",reconstructed_live_telemetry:"Reconstruido desde telemetría en vivo",reconstructed_from_live_ram_unverified_not_p09_memory:"Reconstruido desde RAM en vivo (sin verificar; no corresponde a la memoria de fallas P09)",historical_reconstructed_display:"Registro histórico reconstruido para visualización",nvram_hardware_history:"Registro verificado en memoria de hardware",signature_reconstruction_only_not_verified_nvram:"Solo reconstrucción por firma — no es memoria NVRAM verificada",signature_record_from_759f_75b1_not_verified_nvram_fault_memory:"Registro de firma 759F/75B1; NO es memoria NVRAM verificada del inversor.",reconstructed_by_esphome_from_live_ram_when_count_pointer_changed_does_not_read_p09_0xcf08_0xd0f8_inverter_fault_memory_and_may_contain_empirical_fault_49_signature_text:"Reconstruido por ESPHome desde la RAM en vivo cuando cambió el contador o puntero; no lee la memoria de fallas P09 (0xCF08-0xD0F8) del inversor y puede contener texto empírico de firma de Falla 49."},disagreement_reasons:{legacy_aggregate_on_without_live_fault:"Bandera agregada heredada activa sin falla de hardware confirmada",legacy_aggregate_on_with_live_faults_ok:"El indicador agregado heredado está activo mientras las fallas en vivo están OK",legacy_aggregate_active_while_primary_clear:"Indicador agregado heredado activo mientras la alarma primaria en vivo está despejada",empirical_signature_active_while_primary_clear:"Firma empírica de falla activa mientras la alarma primaria en vivo está despejada",primary_sources_split:"Las fuentes primarias de alarma en vivo discrepan entre sí",bms_heuristic_active_while_primary_clear:"Heurística de comunicación BMS activa mientras la alarma primaria en vivo está despejada",alarm_word_3_defined_bits_while_primary_clear:"Bits definidos de la palabra de alarma 3 activos mientras la alarma primaria está despejada",alarm_word_3_reserved_bits_asserted:"Bits reservados de la palabra de alarma 3 activos",raw_alarm_flag_mismatch:"La bandera de alarma cruda difiere del registro de falla confirmado",fault_word_disagreement:"Las palabras de registro de falla discrepan entre fuentes"},telemetry_sources:{inverter:"Inversor",bms:"BMS",shunt:"Shunt",manual:"Manual"}}}};function He(e,t){return(e&&"auto"!==e?e:t?.language??"en").trim().toLowerCase().startsWith("es")?"es":"en"}function Ge(e,t){const i=t.split(".");let r=e;for(const e of i){if(!r||"object"!=typeof r||!(e in r))return;r=r[e]}return"string"==typeof r?r:void 0}function je(e,t="en"){const i=Ge(Ue[t],e);if(void 0!==i)return i;return Ge(Ue.en,e)??e}function ze(e,t="en"){const i=`validation.codes.${e.code}`,r=je(i,t);return r!==i?r:e.message}function Ye(e,t=""){const i=[];for(const[r,a]of Object.entries(e)){const e=t?`${t}.${r}`:r;a&&"object"==typeof a&&!Array.isArray(a)?i.push(...Ye(a,e)):i.push(e)}return i.sort()}const qe=[{key:"pv_power",domain:"sensor",tier:"required"},{key:"pv_voltage",domain:"sensor",tier:"required"},{key:"grid_import_power",domain:"sensor",tier:"required"},{key:"grid_export_power",domain:"sensor",tier:"required"},{key:"battery_power",domain:"sensor",tier:"required"},{key:"battery_voltage",domain:"sensor",tier:"required"},{key:"battery_soc",domain:"sensor",tier:"required"},{key:"home_power",domain:"sensor",tier:"required"},{key:"ac_voltage",domain:"sensor",tier:"required"},{key:"supply_mode",domain:"sensor",tier:"required"},{key:"inverter_status",domain:"sensor",tier:"required"},{key:"alarm_active",domain:"binary_sensor",tier:"required"},{key:"grid_flow_direction",domain:"sensor",tier:"grid_sm"},{key:"grid_flow_power",domain:"sensor",tier:"grid_sm"},{key:"grid_raw_candidate",domain:"sensor",tier:"grid_sm"},{key:"grid_both_low",domain:"binary_sensor",tier:"grid_sm"},{key:"grid_import_confirmed",domain:"binary_sensor",tier:"grid_sm"},{key:"grid_export_confirmed",domain:"binary_sensor",tier:"grid_sm"},{key:"grid_flow_direction_latch",domain:"sensor",tier:"grid_sm"},{key:"pv1_power",domain:"sensor",tier:"optional"},{key:"pv1_voltage",domain:"sensor",tier:"optional"},{key:"pv1_current",domain:"sensor",tier:"optional"},{key:"pv2_power",domain:"sensor",tier:"optional"},{key:"pv2_voltage",domain:"sensor",tier:"optional"},{key:"pv2_current",domain:"sensor",tier:"optional"},{key:"battery_current",domain:"sensor",tier:"optional"},{key:"battery_operating_mode",domain:"sensor",tier:"optional"},{key:"grid_power_signed",domain:"sensor",tier:"optional"},{key:"grid_voltage",domain:"sensor",tier:"optional"},{key:"grid_l1_voltage",domain:"sensor",tier:"optional"},{key:"grid_l2_voltage",domain:"sensor",tier:"optional"},{key:"grid_l3_voltage",domain:"sensor",tier:"optional"},{key:"grid_l1_current",domain:"sensor",tier:"optional"},{key:"grid_l2_current",domain:"sensor",tier:"optional"},{key:"grid_l3_current",domain:"sensor",tier:"optional"},{key:"home_voltage",domain:"sensor",tier:"optional"},{key:"home_phase_l1_power",domain:"sensor",tier:"optional"},{key:"home_phase_l2_power",domain:"sensor",tier:"optional"},{key:"home_phase_l3_power",domain:"sensor",tier:"optional"},{key:"pv_temp",domain:"sensor",tier:"popup_diagnostic"},{key:"inverter_temp",domain:"sensor",tier:"popup_diagnostic"},{key:"transformer_temp",domain:"sensor",tier:"popup_diagnostic"},{key:"ambient_temp",domain:"sensor",tier:"popup_diagnostic"},{key:"bus_voltage_pos",domain:"sensor",tier:"popup_diagnostic"},{key:"bus_voltage_neg",domain:"sensor",tier:"popup_diagnostic"},{key:"rated_power",domain:"sensor",tier:"popup_diagnostic"},{key:"serial_number",domain:"sensor",tier:"popup_diagnostic"},{key:"firmware_version",domain:"sensor",tier:"popup_diagnostic"},{key:"alarm_summary",domain:"sensor",tier:"popup_diagnostic"},{key:"alarm_code",domain:"sensor",tier:"popup_diagnostic"},{key:"alarm_source_disagreement",domain:"binary_sensor",tier:"popup_diagnostic"},{key:"fault_record_count",domain:"sensor",tier:"popup_diagnostic"},{key:"fault_record_pointer",domain:"sensor",tier:"popup_diagnostic"}],Ke=new Map(qe.map(e=>[e.key,e])),Xe=qe.filter(e=>"required"===e.tier).map(e=>e.key),Je=["grid_flow_direction","grid_flow_power"];function Qe(e,t){const i=Ke.get(t);return`${i?.domain??"sensor"}.${e}_${t}`}function Ze(e){if(!e?.states)return[];const t=new Set;for(const i of Object.keys(e.states)){const e=ge.exec(i);e?.[1]&&t.add(e[1])}const i=[];for(const r of Array.from(t).sort()){const t=`uf_${r}`,a=[];let o=0;for(const i of Xe){const r=Qe(t,i);void 0!==e.states[r]?o++:a.push(r)}let n=0;for(const i of Je){const r=Qe(t,i);void 0!==e.states[r]?n++:a.push(r)}const s=[];for(const i of qe)if("optional"===i.tier||"popup_diagnostic"===i.tier){const r=Qe(t,i.key);void 0!==e.states[r]&&s.push(i.key)}i.push({instancePrefix:t,slug:r,requiredTotal:Xe.length,requiredPresent:o,gridSmTotal:Je.length,gridSmPresent:n,optionalPresentKeys:s,missingRequiredEntities:a,isCompleteCore:o===Xe.length,isCompleteGridSm:n===Je.length})}return i}function et(e,t){const i=e.adapter_instance,r=e.overrides,a=t?.states,o=[],n=[],s=(e,t)=>{const s=r[e];if(s)return o.push(e),s;if(!i)return;const d=Qe(i,e);return a?void 0!==a[d]?(o.push(e),d):t?(n.push(d),d):void 0:t?d:void 0},d=new Set([...Xe,...Je]),l={};for(const e of qe)l[e.key]=s(e.key,d.has(e.key));const p=l.ac_voltage&&a?a[l.ac_voltage]:void 0,c=p?.attributes?.phase_topology,_="split_phase"===c||"three_phase"===c||"single_phase"===c?c:void 0,u=e.grid.topology??_??"single_phase",g=p?.attributes?.ac_voltage_reference,m="l_l"===g||"l_n"===g?g:void 0,h=e.grid.ac_voltage_reference??m??"l_n",v=l.grid_export_power&&a?a[l.grid_export_power]:void 0,y="boolean"==typeof v?.attributes?.export_supported?v.attributes.export_supported:e.grid.export_supported??!0,f=function(e){const t=new Set;for(const i of e)i&&i.trim().length>0&&t.add(i.trim());return Array.from(t)}(Object.values(l));return{mode:"adapter",adapterInstance:i,gridConfirmationOwner:"backend",topology:u,acVoltageReference:h,exportSupported:y,hystParams:e.grid.hysteresis,solar:{powerEntity:l.pv_power,powerUnit:"auto",voltageEntity:l.pv_voltage,voltageUnit:"auto",voltageStrategy:e.solar.voltage_strategy??"primary_mppt",mppt1PowerEntity:l.pv1_power,mppt1VoltageEntity:l.pv1_voltage,mppt1CurrentEntity:l.pv1_current,mppt2PowerEntity:l.pv2_power,mppt2VoltageEntity:l.pv2_voltage,mppt2CurrentEntity:l.pv2_current},battery:{socEntity:l.battery_soc,powerMode:"signed_positive_discharge",powerEntity:l.battery_power,powerUnit:"auto",voltageEntity:l.battery_voltage,voltageUnit:"auto",currentEntity:l.battery_current,currentUnit:"auto",operatingModeEntity:l.battery_operating_mode},grid:{powerMode:"backend_confirmed",powerEntity:l.grid_flow_power,powerUnit:"auto",importPowerEntity:l.grid_import_power,exportPowerEntity:l.grid_export_power,directionEntity:l.grid_flow_direction,signedPowerEntity:l.grid_power_signed,rawCandidateEntity:l.grid_raw_candidate,bothLowEntity:l.grid_both_low,importConfirmedEntity:l.grid_import_confirmed,exportConfirmedEntity:l.grid_export_confirmed,voltageEntity:l.grid_voltage,voltageUnit:"auto",l1VoltageEntity:l.grid_l1_voltage,l1CurrentEntity:l.grid_l1_current,l2VoltageEntity:l.grid_l2_voltage,l2CurrentEntity:l.grid_l2_current,l3VoltageEntity:l.grid_l3_voltage,l3CurrentEntity:l.grid_l3_current},home:{powerEntity:l.home_power,powerUnit:"auto",voltageEntity:l.home_voltage,voltageUnit:"auto",phaseL1PowerEntity:l.home_phase_l1_power,phaseL2PowerEntity:l.home_phase_l2_power,phaseL3PowerEntity:l.home_phase_l3_power},inverter:{statusEntity:l.inverter_status,supplyModeType:"enum_sensor",supplyEntity:l.supply_mode,inverterValues:["inverter","inv"],bypassValues:["ats_bypass","internal_bypass","ats","bypass","grid_tie"],acVoltageFallbackEntity:l.ac_voltage,alarmActiveEntity:l.alarm_active,alarmSummaryEntity:l.alarm_summary,alarmCodeEntity:l.alarm_code,alarmDisagreementEntity:l.alarm_source_disagreement,faultCountEntity:l.fault_record_count,faultPointerEntity:l.fault_record_pointer,pvTempEntity:l.pv_temp,inverterTempEntity:l.inverter_temp,transformerTempEntity:l.transformer_temp,ambientTempEntity:l.ambient_temp,busPosVoltageEntity:l.bus_voltage_pos,busNegVoltageEntity:l.bus_voltage_neg,ratedPowerEntity:l.rated_power,serialEntity:l.serial_number,firmwareEntity:l.firmware_version},subscribedEntities:f,presentFields:o,missingRequiredEntities:n}}function tt(e){const{solar:t,battery:i,grid:r,home:a,inverter:o}=e;let n="frontend_hysteresis";"backend_entity"===r.confirmation_mode||"backend_confirmed"===r.power_mode?n="backend":"none"===r.confirmation_mode&&(n="immediate");const s=function(e){const t=new Set;for(const i of e)i&&i.trim().length>0&&t.add(i.trim());return Array.from(t)}([t.power_entity,t.voltage_entity,t.mppt1_power_entity,t.mppt1_voltage_entity,t.mppt1_current_entity,t.mppt2_power_entity,t.mppt2_voltage_entity,t.mppt2_current_entity,i.soc_entity,i.power_entity,i.charge_power_entity,i.discharge_power_entity,i.voltage_entity,i.current_entity,i.operating_mode_entity,i.temp_entity,r.power_entity,r.import_power_entity,r.export_power_entity,r.direction_entity,r.voltage_entity,r.l1_voltage_entity,r.l1_current_entity,r.l2_voltage_entity,r.l2_current_entity,r.l3_voltage_entity,r.l3_current_entity,a.power_entity,a.voltage_entity,a.phase_l1_power_entity,a.phase_l2_power_entity,a.phase_l3_power_entity,a.apparent_power_entity,a.load_percent_entity,o.status_entity,o.supply_entity,o.alarm_active_entity,o.alarm_summary_entity,o.alarm_code_entity,o.alarm_disagreement_entity,o.fault_count_entity,o.fault_pointer_entity,o.pv_temp_entity,o.inverter_temp_entity,o.transformer_temp_entity,o.ambient_temp_entity,o.bus_pos_voltage_entity,o.bus_neg_voltage_entity,o.rated_power_entity,o.serial_entity,o.firmware_entity]),d=[];return t.power_entity||d.push("solar.power_entity"),i.soc_entity||d.push("battery.soc_entity"),"split_charge_discharge"===i.power_mode?(i.charge_power_entity||d.push("battery.charge_power_entity"),i.discharge_power_entity||d.push("battery.discharge_power_entity")):i.power_entity||d.push("battery.power_entity"),"split_import_export"===r.power_mode?(r.import_power_entity||d.push("grid.import_power_entity"),!1===r.export_supported||r.export_power_entity||d.push("grid.export_power_entity")):"backend_confirmed"===r.power_mode?(r.direction_entity||d.push("grid.direction_entity"),r.power_entity||d.push("grid.power_entity")):r.power_entity||d.push("grid.power_entity"),a.power_entity||d.push("home.power_entity"),{mode:"manual",gridConfirmationOwner:n,topology:r.topology??"single_phase",acVoltageReference:r.ac_voltage_reference??"l_n",exportSupported:!1!==r.export_supported,hystParams:r.hysteresis,solar:{powerEntity:t.power_entity,powerUnit:t.power_unit??"auto",voltageEntity:t.voltage_entity,voltageUnit:t.voltage_unit??"auto",voltageStrategy:t.voltage_strategy??"primary_mppt",mppt1PowerEntity:t.mppt1_power_entity,mppt1VoltageEntity:t.mppt1_voltage_entity,mppt1CurrentEntity:t.mppt1_current_entity,mppt2PowerEntity:t.mppt2_power_entity,mppt2VoltageEntity:t.mppt2_voltage_entity,mppt2CurrentEntity:t.mppt2_current_entity},battery:{socEntity:i.soc_entity,powerMode:i.power_mode,powerEntity:i.power_entity,powerUnit:i.power_unit??"auto",chargePowerEntity:i.charge_power_entity,dischargePowerEntity:i.discharge_power_entity,voltageEntity:i.voltage_entity,voltageUnit:i.voltage_unit??"auto",currentEntity:i.current_entity,currentUnit:i.current_unit??"auto",operatingModeEntity:i.operating_mode_entity,tempEntity:i.temp_entity},grid:{powerMode:r.power_mode,powerEntity:r.power_entity,powerUnit:r.power_unit??"auto",importPowerEntity:r.import_power_entity,exportPowerEntity:r.export_power_entity,directionEntity:r.direction_entity,voltageEntity:r.voltage_entity,voltageUnit:r.voltage_unit??"auto",l1VoltageEntity:r.l1_voltage_entity,l1CurrentEntity:r.l1_current_entity,l2VoltageEntity:r.l2_voltage_entity,l2CurrentEntity:r.l2_current_entity,l3VoltageEntity:r.l3_voltage_entity,l3CurrentEntity:r.l3_current_entity},home:{powerEntity:a.power_entity,powerUnit:a.power_unit??"auto",voltageEntity:a.voltage_entity,voltageUnit:a.voltage_unit??"auto",phaseL1PowerEntity:a.phase_l1_power_entity,phaseL2PowerEntity:a.phase_l2_power_entity,phaseL3PowerEntity:a.phase_l3_power_entity,apparentPowerEntity:a.apparent_power_entity,loadPercentEntity:a.load_percent_entity},inverter:{statusEntity:o.status_entity,supplyModeType:o.supply_mode_type??"none",supplyEntity:o.supply_entity,inverterValues:o.inverter_values??["inverter","inv","off"],bypassValues:o.bypass_values??["ats_bypass","internal_bypass","ats","bypass","on"],alarmActiveEntity:o.alarm_active_entity,alarmSummaryEntity:o.alarm_summary_entity,alarmCodeEntity:o.alarm_code_entity,alarmDisagreementEntity:o.alarm_disagreement_entity,faultCountEntity:o.fault_count_entity,faultPointerEntity:o.fault_pointer_entity,pvTempEntity:o.pv_temp_entity,inverterTempEntity:o.inverter_temp_entity,transformerTempEntity:o.transformer_temp_entity,ambientTempEntity:o.ambient_temp_entity,busPosVoltageEntity:o.bus_pos_voltage_entity,busNegVoltageEntity:o.bus_neg_voltage_entity,ratedPowerEntity:o.rated_power_entity,serialEntity:o.serial_entity,firmwareEntity:o.firmware_entity},subscribedEntities:s,presentFields:s,missingRequiredEntities:d}}const it=/^[+-]?(?:\d+\.?\d*|\.\d+)(?:[eE][+-]?\d+)?$/;function rt(e){if(!e)return{status:"missing",value:null,reason:"Entity missing from Home Assistant state table"};const t=e.state;if(null==t)return{status:"unknown",value:null,reason:"Null state"};const i=String(t).trim(),r=i.toLowerCase();if("unavailable"===r)return{status:"unavailable",value:null,reason:"Entity unavailable"};if("unknown"===r||"none"===r||"null"===r||""===r)return{status:"unknown",value:null,reason:`State "${i}"`};if(!it.test(i))return{status:"invalid",value:null,reason:`Non-numeric state "${i}"`};const a=Number(i);return Number.isFinite(a)?{status:"valid",value:a}:{status:"invalid",value:null,reason:"Non-finite number"}}function at(e,t="auto",i=!0){const r=rt(e);if("valid"!==r.status||null===r.value)return r;const a="auto"!==t?t:"string"==typeof e?.attributes?.unit_of_measurement?e.attributes.unit_of_measurement.trim():"W";let o=1;switch(a){case"":case"W":case"w":o=1;break;case"kW":case"kw":case"KW":o=1e3;break;case"MW":o=1e6;break;default:return{status:"invalid",value:null,unit:"W",reason:`Unsupported power unit "${a}"`}}const n=r.value*o;return!i&&n<0?{status:"invalid",value:null,unit:"W",reason:`Negative magnitude (${n} W) rejected when allowNegative=false`}:{status:"valid",value:n,unit:"W"}}function ot(e,t="auto"){const i=rt(e);if("valid"!==i.status||null===i.value)return i;const r="auto"!==t?t:"string"==typeof e?.attributes?.unit_of_measurement?e.attributes.unit_of_measurement.trim():"V";let a=1;switch(r){case"":case"V":case"v":a=1;break;case"mV":a=.001;break;case"kV":a=1e3;break;default:return{status:"invalid",value:null,unit:"V",reason:`Unsupported voltage unit "${r}"`}}const o=i.value*a;return o<0?{status:"invalid",value:null,unit:"V",reason:`Negative voltage (${o} V) rejected`}:{status:"valid",value:o,unit:"V"}}function nt(e,t="auto",i=!0){const r=rt(e);if("valid"!==r.status||null===r.value)return r;const a="auto"!==t?t:"string"==typeof e?.attributes?.unit_of_measurement?e.attributes.unit_of_measurement.trim():"A";let o=1;switch(a){case"":case"A":case"a":o=1;break;case"mA":o=.001;break;default:return{status:"invalid",value:null,unit:"A",reason:`Unsupported current unit "${a}"`}}const n=r.value*o;return!i&&n<0?{status:"invalid",value:null,unit:"A",reason:`Negative current (${n} A) rejected`}:{status:"valid",value:n,unit:"A"}}function st(e){const t=rt(e);if("valid"!==t.status||null===t.value)return t;const i=e?.attributes?.unit_of_measurement;if("string"==typeof i&&""!==i.trim()&&"%"!==i.trim())return{status:"invalid",value:null,unit:"%",reason:`Unsupported SOC unit "${i}"`};const r=t.value;return r<0||r>100?{status:"invalid",value:null,unit:"%",reason:`Out-of-range SOC (${r}%) rejected`}:{status:"valid",value:r,unit:"%"}}function dt(e,t="auto",i){const r="F"===t?"°F":"C"===t?"°C":"°F"===i?.temperature||"F"===i?.temperature?"°F":"°C",a=rt(e);if("valid"!==a.status||null===a.value)return{status:a.status,celsius:null,displayValue:null,displayUnit:r,reason:a.reason};const o="string"==typeof e?.attributes?.unit_of_measurement?e.attributes.unit_of_measurement.trim():"°C";let n,s;if(""===o||"°C"===o||"C"===o)s="°C",n=a.value;else if("°F"===o||"F"===o)s="°F",n=5*(a.value-32)/9;else{if("K"!==o)return{status:"invalid",celsius:null,displayValue:null,displayUnit:r,reason:`Unsupported temperature unit "${o}"`};s="K",n=a.value-273.15}return{status:"valid",celsius:n,displayValue:"°F"===r?9*n/5+32:n,displayUnit:r,sourceUnit:s}}const lt=new Set(["unavailable","unknown","none","null",""]);function pt(e,t){if(e?.states&&t)return e.states[t]}function ct(e,t,i){if(!t.powerMode)return{status:t.powerEntity?"invalid":"missing",netWatts:null,magnitudeWatts:null,direction:t.powerEntity?"unknown":"missing",reason:"Missing explicit battery power_mode; ambiguous direction cannot be inferred"};if("split_charge_discharge"===t.powerMode){const r=at(pt(e,t.chargePowerEntity),t.powerUnit??"auto",!1),a=at(pt(e,t.dischargePowerEntity),t.powerUnit??"auto",!1);if("valid"!==r.status||"valid"!==a.status||null===r.value||null===a.value){const e="missing"===r.status||"missing"===a.status?"missing":"unavailable"===r.status||"unavailable"===a.status?"unavailable":"invalid"===r.status||"invalid"===a.status?"invalid":"unknown";return{status:e,netWatts:null,magnitudeWatts:null,direction:"missing"===e?"missing":"unavailable"===e?"unavailable":"unknown",reason:r.reason??a.reason}}const o=a.value-r.value;return{status:"valid",netWatts:o,magnitudeWatts:Math.abs(o),direction:o<-i?"charging":o>i?"discharging":"idle"}}const r=at(pt(e,t.powerEntity),t.powerUnit??"auto",!0);if("valid"!==r.status||null===r.value)return{status:r.status,netWatts:null,magnitudeWatts:null,direction:"missing"===r.status?"missing":"unavailable"===r.status?"unavailable":"unknown",reason:r.reason};const a="signed_positive_charge"===t.powerMode?-r.value:r.value;return{status:"valid",netWatts:a,magnitudeWatts:Math.abs(a),direction:a<-i?"charging":a>i?"discharging":"idle"}}function _t(e,t){if(!t.powerMode)return{status:t.powerEntity?"invalid":"missing",importWatts:null,exportWatts:null,reason:"Missing explicit grid power_mode; ambiguous direction cannot be inferred"};if("backend_confirmed"===t.powerMode){const i=pt(e,t.directionEntity),r=at(pt(e,t.powerEntity),t.powerUnit??"auto",!1);if(!i)return{status:"missing",importWatts:null,exportWatts:null,backendConfirmedDirection:"missing",backendConfirmedPowerW:null};const a=String(i.state??"").trim().toLowerCase();let o;return o="import"===a||"export"===a||"idle"===a?a:"unavailable"===a?"unavailable":"unknown","unavailable"===o||"unknown"===o||"valid"!==r.status||null===r.value?{status:"unavailable"===o||"unavailable"===r.status?"unavailable":"unknown",importWatts:null,exportWatts:null,backendConfirmedDirection:"idle"===o?"unknown":o,backendConfirmedPowerW:null,reason:r.reason??`Backend grid direction "${a}" not ready`}:{status:"valid",importWatts:"import"===o?r.value:0,exportWatts:"export"===o?r.value:0,backendConfirmedDirection:o,backendConfirmedPowerW:"idle"===o?0:r.value}}if("split_import_export"===t.powerMode){const i=at(pt(e,t.importPowerEntity),t.powerUnit??"auto",!1);if("valid"!==i.status||null===i.value)return{status:i.status,importWatts:null,exportWatts:null,reason:i.reason};if(!t.exportSupported&&!t.exportPowerEntity)return{status:"valid",importWatts:i.value,exportWatts:0};const r=at(pt(e,t.exportPowerEntity),t.powerUnit??"auto",!1);return"valid"!==r.status||null===r.value?{status:r.status,importWatts:null,exportWatts:null,reason:r.reason}:{status:"valid",importWatts:i.value,exportWatts:r.value}}const i=at(pt(e,t.powerEntity),t.powerUnit??"auto",!0);return"valid"!==i.status||null===i.value?{status:i.status,importWatts:null,exportWatts:null,reason:i.reason}:"signed_negative_import"===t.powerMode?{status:"valid",importWatts:i.value<0?Math.abs(i.value):0,exportWatts:i.value>0?i.value:0}:{status:"valid",importWatts:i.value>0?i.value:0,exportWatts:i.value<0?Math.abs(i.value):0}}function ut(e,t){if(t.voltageEntity){const i=ot(pt(e,t.voltageEntity),t.voltageUnit??"auto");if("valid"===i.status)return i;if(!t.mppt1VoltageEntity&&!t.mppt2VoltageEntity)return i}const i=ot(pt(e,t.mppt1VoltageEntity),t.voltageUnit??"auto"),r=ot(pt(e,t.mppt2VoltageEntity),t.voltageUnit??"auto");if("max_active_mppt"===t.strategy){const e=[i,r].filter(e=>"valid"===e.status&&null!==e.value);if(e.length>0){const t=Math.max(...e.map(e=>e.value));return{status:"valid",value:t,unit:"V"}}return"missing"!==i.status?i:r}return"valid"===i.status||"missing"!==i.status?i:r}function gt(e,t="auto"){const i=at(e,t,!0);return"valid"!==i.status||null===i.value?i:{status:"valid",value:i.value<0?0:i.value,unit:"W"}}function mt(e,t){if("none"===t.supplyModeType)return"unknown";const i=pt(e,t.supplyEntity);if(!i)return"unknown";const r=String(i.state??"").trim().toLowerCase();return lt.has(r)?"unknown":"binary_switch"===t.supplyModeType?"on"===r?"ats_bypass":"off"===r?"inverter":"unknown":"ats_bypass"===r||"ats"===r||"bypass"===r?"ats_bypass":"internal_bypass"===r?"internal_bypass":"grid_tie"===r?"grid_tie":"off"===r?"off":"inverter"===r||"inv"===r?"inverter":t.bypassValues.some(e=>e.trim().toLowerCase()===r)?"ats_bypass":t.inverterValues.some(e=>e.trim().toLowerCase()===r)?"inverter":"unknown"}function ht(e,t){if("on"===t)return"fault";if(!e)return"unknown";const i=String(e.state??"").trim().toLowerCase();return"running"===i||"normal"===i||"ok"===i||"online"===i||"inverter operation"===i?"running":"initializing"===i||"initialization"===i?"initializing":"standby"===i||"idle"===i?"standby":"utility"===i||"utility operation"===i?"utility":"bypass"===i?"bypass":"fault"===i||"alarm"===i||"error"===i?"fault":"offline"===i||"unavailable"===i?"offline":"unknown"}function vt(e,t){const i=pt(e,t.alarmActiveEntity),r=pt(e,t.alarmSummaryEntity),a=pt(e,t.alarmCodeEntity),o=pt(e,t.alarmDisagreementEntity),n=String(i?.state??"").trim().toLowerCase();let s="unknown";i?"on"===n||"true"===n?s="on":"off"===n||"false"===n?s="off":"unavailable"===n&&(s="unavailable"):s="unknown";const d=i?.attributes??{},l=o?.attributes??{},p=a?.attributes??{},c="on"===String(o?.state??"").trim().toLowerCase()||Boolean(d.source_disagreement),_=l.disagreement_reasons??d.disagreement_reasons,u=Array.isArray(_)?_.map(e=>String(e)):[],g=r?.state?String(r.state):"on"===s?"Live Fault Active":"off"===s?"OK":"Unknown";return{liveAlarmActive:s,alarmClassification:"string"==typeof d.alarm_classification?d.alarm_classification:s,hardwareAlarmActive:Boolean(d.hardware_alarm_active),simulatedTestFault:Boolean(d.simulated_test_fault),sourceDisagreement:c,disagreementReasons:u,alarmSummary:g,alarmCode:a?.state?String(a.state):void 0,rawFaultAlarm:void 0!==d.raw_fault_alarm?String(d.raw_fault_alarm):void 0,rawAlarmFlag:void 0!==d.raw_alarm_flag?String(d.raw_alarm_flag):void 0,alarmWord3Raw:"string"==typeof d.alarm_word_3_raw||"number"==typeof d.alarm_word_3_raw?d.alarm_word_3_raw:void 0,legacyAggregateAlarm:"boolean"==typeof d.legacy_aggregate_alarm?d.legacy_aggregate_alarm:void 0,isReconstructedFromLiveTelemetry:"boolean"==typeof p.is_reconstructed_from_live_telemetry?p.is_reconstructed_from_live_telemetry:void 0,readsInverterFaultMemory:"boolean"==typeof p.reads_inverter_p09_fault_memory?p.reads_inverter_p09_fault_memory:void 0,containsEmpiricalSignature:"boolean"==typeof p.contains_empirical_signature?p.contains_empirical_signature:void 0,reliabilityWarning:"string"==typeof p.reliability_warning?p.reliability_warning:void 0,historicalFaultText:"string"==typeof d.historical_fault_text?d.historical_fault_text:void 0,historicalFaultLatest:"string"==typeof d.historical_fault_latest?d.historical_fault_latest:"string"==typeof p.fault_history_latest_raw?p.fault_history_latest_raw:void 0,historicalProvenance:"string"==typeof d.historical_fault_provenance?d.historical_fault_provenance:"string"==typeof p.record_role?p.record_role:void 0,historicalCanActivateAlarm:!1,faultRecordCount:t.faultCountUnitParsed,faultRecordPointer:t.faultPointerUnitParsed}}function yt(e,t){return e?.states&&t?e.states[t]:void 0}function ft(e,t){if(!t)return{configured:!1,text:null};const i=yt(e,t);if(!i)return{configured:!0,entityId:t,text:null};const r=String(i.state??"").trim(),a=r.toLowerCase();return r&&"unavailable"!==a&&"unknown"!==a&&"none"!==a&&"null"!==a?{configured:!0,entityId:t,text:r}:{configured:!0,entityId:t,text:null}}function bt(e,t,i="auto",r=!0){return{configured:Boolean(t),entityId:t,measurement:at(yt(e,t),i??"auto",r)}}function wt(e,t,i="auto"){return{configured:Boolean(t),entityId:t,measurement:ot(yt(e,t),i??"auto")}}function Et(e,t,i="auto",r=!0){return{configured:Boolean(t),entityId:t,measurement:nt(yt(e,t),i??"auto",r)}}function xt(e,t,i){const r=rt(yt(e,t));return{configured:Boolean(t),entityId:t,measurement:"valid"===r.status?{...r,unit:i}:r}}function $t(e){const t=Math.abs(e);return t>=1e3?`${(t/1e3).toFixed(t>=1e4?0:1)}kW`:`${Math.round(t)}W`}function At(e,t,i,r,a){const o=e.appearance.idle_threshold_w,n=i?.config?.unit_system,s=e.appearance.temperature_unit,d=mt(i,{supplyModeType:t.inverter.supplyModeType,supplyEntity:t.inverter.supplyEntity,inverterValues:t.inverter.inverterValues,bypassValues:t.inverter.bypassValues}),l=at(yt(i,t.solar.powerEntity),t.solar.powerUnit,!1),p=ut(i,{voltageEntity:t.solar.voltageEntity,mppt1VoltageEntity:t.solar.mppt1VoltageEntity,mppt2VoltageEntity:t.solar.mppt2VoltageEntity,voltageUnit:t.solar.voltageUnit,strategy:t.solar.voltageStrategy}),c="valid"===l.status&&null!==l.value&&l.value>o,_=ct(i,{powerMode:t.battery.powerMode,powerEntity:t.battery.powerEntity,powerUnit:t.battery.powerUnit,chargePowerEntity:t.battery.chargePowerEntity,dischargePowerEntity:t.battery.dischargePowerEntity},o),u=st(yt(i,t.battery.socEntity)),g=ot(yt(i,t.battery.voltageEntity),t.battery.voltageUnit),m=nt(yt(i,t.battery.currentEntity),t.battery.currentUnit,!0),h=dt(yt(i,t.battery.tempEntity),s,n);let v;v="charging"===_.direction&&null!==_.magnitudeWatts?`${je("flow.battery_charging",r)} ${$t(_.magnitudeWatts)}`:"discharging"===_.direction&&null!==_.magnitudeWatts?`${je("flow.battery_discharging",r)} ${$t(_.magnitudeWatts)}`:"idle"===_.direction?je("flow.idle",r):je("card.not_available",r);const y=_t(i,{powerMode:t.grid.powerMode,powerEntity:t.grid.powerEntity,powerUnit:t.grid.powerUnit,importPowerEntity:t.grid.importPowerEntity,exportPowerEntity:t.grid.exportPowerEntity,directionEntity:t.grid.directionEntity,exportSupported:t.exportSupported});let f,b;"backend"===t.gridConfirmationOwner?(f=y.backendConfirmedDirection??"unknown",b=y.backendConfirmedPowerW??null):"frontend_hysteresis"===t.gridConfirmationOwner&&a?(f=a.direction,b=a.flowPowerW):"valid"!==y.status||null===y.importWatts||null===y.exportWatts?(f="missing"===y.status?"missing":"unavailable"===y.status?"unavailable":"unknown",b=null):y.importWatts>o&&y.importWatts>=y.exportWatts?(f="import",b=y.importWatts):y.exportWatts>o&&y.exportWatts>y.importWatts?(f="export",b=y.exportWatts):(f="idle",b=0);const w=("import"===f||"export"===f)&&null!==b&&b>o;let E;E="import"===f&&null!==b?`${je("flow.grid_import",r)} ${$t(b)}`:"export"===f&&null!==b?`${je("flow.grid_export",r)} ${$t(b)}`:je("idle"===f?"flow.idle":"card.not_available",r);const x=gt(yt(i,t.home.powerEntity),t.home.powerUnit),$="valid"===x.status&&null!==x.value&&x.value>o,A=ot(yt(i,t.inverter.acVoltageFallbackEntity),"auto"),S=ot(yt(i,t.grid.voltageEntity),t.grid.voltageUnit),C=ot(yt(i,t.home.voltageEntity),t.home.voltageUnit),k=t.grid.voltageEntity?S.value:A.value,I=t.home.voltageEntity?C.value:A.value,P=vt(i,{alarmActiveEntity:t.inverter.alarmActiveEntity,alarmSummaryEntity:t.inverter.alarmSummaryEntity,alarmCodeEntity:t.inverter.alarmCodeEntity,alarmDisagreementEntity:t.inverter.alarmDisagreementEntity,faultCountEntity:t.inverter.faultCountEntity,faultPointerEntity:t.inverter.faultPointerEntity,faultCountUnitParsed:rt(yt(i,t.inverter.faultCountEntity)),faultPointerUnitParsed:rt(yt(i,t.inverter.faultPointerEntity))}),T=ht(yt(i,t.inverter.statusEntity),P.liveAlarmActive),M="on"===P.liveAlarmActive?je("alarm.active",r):"off"===P.liveAlarmActive?je("alarm.ok",r):je("alarm.unknown",r),N=(l.value??0)+(b??0)+(_.magnitudeWatts??0)+(x.value??0);return{locale:r,mode:e.mode,title:e.title??je("card.title_default",r),hasHass:Boolean(i?.states),showFlowCenterline:e.appearance.show_flow_centerline,popupMode:e.appearance.popup_mode,showAdvancedDiagnostics:e.advanced.show_advanced_diagnostics,solar:{status:l.status,powerW:l.value,active:c,voltageV:p.value,displayLabel:"valid"===l.status&&null!==l.value?`${Math.round(l.value)} W`:je("card.not_available",r)},battery:{direction:_.direction,netWatts:_.netWatts,magnitudeWatts:_.magnitudeWatts,active:"charging"===_.direction||"discharging"===_.direction,socPercent:u.value,voltageV:g.value,currentA:m.value,temperature:h,displayLabel:v},grid:{confirmationOwner:t.gridConfirmationOwner,direction:f,flowPowerW:b,active:w,voltageV:k,displayLabel:E},home:{status:x.status,powerW:x.value,active:$,voltageV:I,displayLabel:"valid"===x.status&&null!==x.value?$t(x.value):je("card.not_available",r)},supplyModeConfigured:"none"!==t.inverter.supplyModeType,supplyMode:d,supplyModeLabel:je(`supply_mode.${d}`,r),inverterStatus:T,inverterStatusLabel:je(`inverter_status.${T}`,r),alarm:{...P,displayLabel:M},totalThroughputW:N,temperatures:{pv:dt(yt(i,t.inverter.pvTempEntity),s,n),inverter:dt(yt(i,t.inverter.inverterTempEntity),s,n),transformer:dt(yt(i,t.inverter.transformerTempEntity),s,n),ambient:dt(yt(i,t.inverter.ambientTempEntity),s,n)},diagnostics:(()=>{const e=yt(i,t.battery.powerEntity),r=yt(i,t.inverter.firmwareEntity),a=r?.attributes??{},o=e?.attributes?.active_source;return{solar:{mppt1:{powerW:bt(i,t.solar.mppt1PowerEntity,t.solar.powerUnit,!1),voltageV:wt(i,t.solar.mppt1VoltageEntity,t.solar.voltageUnit),currentA:Et(i,t.solar.mppt1CurrentEntity,"auto",!1)},mppt2:{powerW:bt(i,t.solar.mppt2PowerEntity,t.solar.powerUnit,!1),voltageV:wt(i,t.solar.mppt2VoltageEntity,t.solar.voltageUnit),currentA:Et(i,t.solar.mppt2CurrentEntity,"auto",!1)}},battery:{operatingMode:ft(i,t.battery.operatingModeEntity),activeSource:"string"==typeof o&&o.trim()?o.trim():void 0},grid:{topology:t.topology,acVoltageReference:t.acVoltageReference,importPowerW:{configured:Boolean(t.grid.importPowerEntity||null!==y.importWatts),entityId:t.grid.importPowerEntity,measurement:t.grid.importPowerEntity?at(yt(i,t.grid.importPowerEntity),t.grid.powerUnit,!1):"valid"===y.status&&null!==y.importWatts?{status:"valid",value:y.importWatts,unit:"W"}:{status:y.status,value:null,unit:"W"}},exportPowerW:{configured:Boolean(t.grid.exportPowerEntity||null!==y.exportWatts),entityId:t.grid.exportPowerEntity,measurement:t.grid.exportPowerEntity?at(yt(i,t.grid.exportPowerEntity),t.grid.powerUnit,!1):"valid"===y.status&&null!==y.exportWatts?{status:"valid",value:y.exportWatts,unit:"W"}:{status:y.status,value:null,unit:"W"}},signedPowerW:(()=>{const e=t.grid.signedPowerEntity??("signed_negative_import"===t.grid.powerMode||"signed_positive_import"===t.grid.powerMode?t.grid.powerEntity:void 0);return e?bt(i,e,t.grid.powerUnit,!0):"valid"===y.status&&null!==y.exportWatts&&null!==y.importWatts?{configured:!0,measurement:{status:"valid",value:y.exportWatts-y.importWatts,unit:"W"}}:{configured:!1,measurement:{status:"missing",value:null,unit:"W"}}})(),rawCandidate:ft(i,t.grid.rawCandidateEntity),bothLow:ft(i,t.grid.bothLowEntity),importConfirmed:ft(i,t.grid.importConfirmedEntity),exportConfirmed:ft(i,t.grid.exportConfirmedEntity),l1:{voltageV:wt(i,t.grid.l1VoltageEntity,t.grid.voltageUnit),currentA:Et(i,t.grid.l1CurrentEntity,"auto",!0)},l2:{voltageV:wt(i,t.grid.l2VoltageEntity,t.grid.voltageUnit),currentA:Et(i,t.grid.l2CurrentEntity,"auto",!0)},l3:{voltageV:wt(i,t.grid.l3VoltageEntity,t.grid.voltageUnit),currentA:Et(i,t.grid.l3CurrentEntity,"auto",!0)}},home:{phaseL1PowerW:bt(i,t.home.phaseL1PowerEntity,t.home.powerUnit,!0),phaseL2PowerW:bt(i,t.home.phaseL2PowerEntity,t.home.powerUnit,!0),phaseL3PowerW:bt(i,t.home.phaseL3PowerEntity,t.home.powerUnit,!0),apparentPowerVA:xt(i,t.home.apparentPowerEntity,"VA"),loadPercent:xt(i,t.home.loadPercentEntity,"%")},inverter:{busPosVoltageV:wt(i,t.inverter.busPosVoltageEntity,"auto"),busNegVoltageV:wt(i,t.inverter.busNegVoltageEntity,"auto"),ratedPowerW:bt(i,t.inverter.ratedPowerEntity,"auto",!1),serialNumber:ft(i,t.inverter.serialEntity),firmwareVersion:ft(i,t.inverter.firmwareEntity),hardwareInfo:a.hwver_m1||a.hwver_m2||a.hwver_s1||a.libver?{hwverM1:"string"==typeof a.hwver_m1?a.hwver_m1:void 0,hwverM2:"string"==typeof a.hwver_m2?a.hwver_m2:void 0,hwverS1:"string"==typeof a.hwver_s1?a.hwver_s1:void 0,libver:"string"==typeof a.libver?a.libver:void 0}:void 0}}})()}}function St(e,t){return JSON.stringify({mode:e.mode,owner:t.gridConfirmationOwner,powerMode:t.grid.powerMode,powerEntity:t.grid.powerEntity,importPowerEntity:t.grid.importPowerEntity,exportPowerEntity:t.grid.exportPowerEntity,directionEntity:t.grid.directionEntity,powerUnit:t.grid.powerUnit,exportSupported:t.exportSupported,hystParams:t.hystParams,idleThresholdW:e.appearance.idle_threshold_w,supplyModeType:t.inverter.supplyModeType,supplyEntity:t.inverter.supplyEntity,inverterValues:t.inverter.inverterValues,bypassValues:t.inverter.bypassValues})}class Ct{constructor(){this.records=new Map,this.listeners=new Set}publish(e,t,i){const r=this.records.get(e);if(r&&r.smSignature===t&&function(e,t){return e.direction===t.direction&&e.rawCandidate===t.rawCandidate&&e.flowPowerW===t.flowPowerW&&e.bothLow===t.bothLow&&e.pendingTimerActive===t.pendingTimerActive&&e.pendingTarget===t.pendingTarget}(r.snapshot,i))return;this.records.set(e,{cardUid:e,smSignature:t,snapshot:{...i}});const a=r&&r.smSignature!==t?[r.smSignature,t]:[t];this.notify(a)}unpublish(e){const t=this.records.get(e);t&&(this.records.delete(e),this.notify([t.smSignature]))}getLatestForSignature(e,t){if(t){const i=this.records.get(t);return i&&i.smSignature===e?i.snapshot:void 0}let i;for(const t of this.records.values())t.smSignature===e&&(i=t);return i?.snapshot}subscribe(e){return this.listeners.add(e),()=>{this.listeners.delete(e)}}clear(){const e=Array.from(new Set(Array.from(this.records.values(),e=>e.smSignature)));this.records.clear(),e.length>0&&this.notify(e)}notify(e){for(const t of Array.from(this.listeners))t(e)}}const kt=new Ct,It={now:()=>Date.now(),setTimeout:(e,t)=>globalThis.setTimeout(e,t),clearTimeout:e=>globalThis.clearTimeout(e)};class Pt{constructor(e){this.confirmedDirection="idle",this.rawCandidate="idle",this.lastImportW=null,this.lastExportW=null,this.bothLow=!1,this.activeTimer=null,this.pendingTarget=null,this.disposed=!1,this.hyst={...e.hysteresis},this.idleThresholdW=e.idleThresholdW,this.onTransition=e.onTransition,this.scheduler=e.scheduler??It}reconfigure(e){this.clearPendingTimer(),this.hyst={...e.hysteresis},this.idleThresholdW=e.idleThresholdW,this.onTransition=e.onTransition,this.confirmedDirection="idle",this.rawCandidate="idle",this.lastImportW=null,this.lastExportW=null,this.bothLow=!1,this.lastSupplyMode=void 0}update(e,t){if(this.disposed)return this.getSnapshot();const i=void 0!==this.lastSupplyMode&&this.lastSupplyMode!==t;if(this.lastSupplyMode=t,"valid"!==e.status||null===e.importWatts||null===e.exportWatts)return this.clearPendingTimer(),this.confirmedDirection="missing"===e.status?"missing":"unavailable"===e.status?"unavailable":"unknown",this.rawCandidate="unavailable",this.lastImportW=null,this.lastExportW=null,this.bothLow=!1,this.getSnapshot();const r=e.importWatts,a=e.exportWatts;this.lastImportW=r,this.lastExportW=a,"unavailable"!==this.confirmedDirection&&"unknown"!==this.confirmedDirection&&"missing"!==this.confirmedDirection||(this.confirmedDirection="idle");const{enter_w:o,exit_w:n}=this.hyst;let s="idle";r>=o&&r>=a?s="import":a>=o&&a>r&&(s="export");const d=r<=n&&a<=n;return this.bothLow=d,this.rawCandidate=s,!i||"import"!==this.confirmedDirection&&"export"!==this.confirmedDirection||s===this.confirmedDirection||(this.confirmedDirection="idle",this.clearPendingTimer()),"idle"===this.confirmedDirection?this.syncCandidateTimer(s):"import"===this.confirmedDirection?d&&"idle"===s?(this.confirmedDirection="idle",this.clearPendingTimer()):"export"===s?this.syncCandidateTimer("export"):this.clearPendingTimer():"export"===this.confirmedDirection&&(d&&"idle"===s?(this.confirmedDirection="idle",this.clearPendingTimer()):"import"===s?this.syncCandidateTimer("import"):this.clearPendingTimer()),this.getSnapshot()}getSnapshot(){let e=null;return"import"===this.confirmedDirection&&null!==this.lastImportW?e=this.lastImportW>this.idleThresholdW?this.lastImportW:0:"export"===this.confirmedDirection&&null!==this.lastExportW?e=this.lastExportW>this.idleThresholdW?this.lastExportW:0:"idle"===this.confirmedDirection&&(e=0),{direction:this.confirmedDirection,rawCandidate:this.rawCandidate,flowPowerW:e,bothLow:this.bothLow,pendingTimerActive:null!==this.activeTimer,pendingTarget:this.pendingTarget}}dispose(){this.disposed=!0,this.clearPendingTimer()}syncCandidateTimer(e){if("idle"===e)return void this.clearPendingTimer();if(this.pendingTarget===e&&null!==this.activeTimer)return;this.clearPendingTimer();const t="import"===e?Math.round(1e3*this.hyst.import_confirm_s):Math.round(1e3*this.hyst.export_confirm_s);t<=0?this.confirmedDirection=e:(this.pendingTarget=e,this.activeTimer=this.scheduler.setTimeout(()=>{this.disposed||this.pendingTarget!==e||(this.activeTimer=null,this.pendingTarget=null,this.confirmedDirection=e,this.onTransition?.(this.getSnapshot()))},t))}clearPendingTimer(){null!==this.activeTimer&&(this.scheduler.clearTimeout(this.activeTimer),this.activeTimer=null),this.pendingTarget=null}}const Tt="M -0.26 -0.50 L -0.02 -0.50 L 0.28 0 L -0.02 0.50 L -0.26 0.50 L 0.04 0 Z";function Mt(e=1){const t=Math.max(.4,Math.min(1,Number.isFinite(e)?e:1));if(Math.abs(t-1)<1e-6)return Tt;const i=(.5*t).toFixed(4).replace(/\.?0+$/,"");return`M -0.26 -${i} L -0.02 -${i} L 0.28 0 L -0.02 ${i} L -0.26 ${i} L 0.04 0 Z`}const Nt=10,Rt="http://www.w3.org/2000/svg";function Lt(e){return e<.08?0:e<.2?(e-.08)/.12:e>.92?0:e>.8?(.92-e)/.12:1}const Ft={SHIFT_Y:6,X_L:22,X_R:78,Y_T:30,Y_B:78,X_C:50,Y_C:55,R_NODE:10.6,R_DC:14,LINK_X:90,LINK_Y:7.5,LINK_R:3.1,ICON_SCALE:.85,TOP_DROP:-2,BOT_LIFT:2,X_PV_TX:17,X_GRID_TX:83,X_BAT_TX:17,X_HOME_TX:83,HIT_R_NODE:14.3,HIT_R_DC:13.5,HIT_R_LINK:6.7,LINK_FOCUS_R:4.6},Dt={PV:"#f5a623",PV_INACTIVE_RING:"rgba(255,255,255,0.18)",GRID:"#4da3ff",HOME:"#34d3c6",BAT_LOW_SOC:"#ff3b30",BAT_IDLE:"rgba(180,190,210,0.55)",BAT_CHARGE:"#2dd4bf",BAT_DISCHARGE:"#ff4ea1",ALARM:"#ff3b30",DC_OK:"#2aa7c7",LINK_OK:"rgba(255,255,255,0.70)",CHANNEL_BASE:"rgba(255,255,255,0.06)",CHANNEL_INACTIVE_HI:"rgba(255,255,255,0.08)",LABEL_VOLTAGE:"rgba(255,255,255,0.66)",LABEL_POWER_INACTIVE:"rgba(255,255,255,0.92)"},Vt={pv:{id:"pv",d:"M 22 30 C 34 38, 40 46, 46 52",p0:[22,30],p1:[34,38],p2:[40,46],p3:[46,52],baseDur:3.6},grid:{id:"grid",d:"M 78 30 C 66 38, 60 46, 54 52",p0:[78,30],p1:[66,38],p2:[60,46],p3:[54,52],baseDur:2.8},battery:{id:"battery",d:"M 22 78 C 34 70, 40 62, 46 58",p0:[22,78],p1:[34,70],p2:[40,62],p3:[46,58],baseDur:2.2},home:{id:"home",d:"M 54 58 C 60 62, 66 70, 78 78",p0:[54,58],p1:[60,62],p2:[66,70],p3:[78,78],baseDur:2.4}},Ot=128;function Wt(e,t,i,r,a){const o=1-a,n=o*o,s=a*a;return[n*o*e[0]+3*n*a*t[0]+3*o*s*i[0]+s*a*r[0],n*o*e[1]+3*n*a*t[1]+3*o*s*i[1]+s*a*r[1]]}function Bt(e,t,i,r,a){const o=1-a;return[3*o*o*(t[0]-e[0])+6*o*a*(i[0]-t[0])+3*a*a*(r[0]-i[0]),3*o*o*(t[1]-e[1])+6*o*a*(i[1]-t[1])+3*a*a*(r[1]-i[1])]}function Ut(e){const t=[],i=[];let r=e.p0,a=0;for(let o=0;o<=512;o++){const n=o/512,s=Wt(e.p0,e.p1,e.p2,e.p3,n);o>0&&(a+=Math.hypot(s[0]-r[0],s[1]-r[1])),t.push(n),i.push(a),r=s}const o=[];let n=0;for(let r=0;r<=Ot;r++){const s=r/Ot*a;for(;n<511&&i[n+1]<s;)n++;const d=i[n],l=i[n+1]-d,p=l>1e-9?(s-d)/l:0,c=t[n]+p*(t[n+1]-t[n]),[_,u]=Wt(e.p0,e.p1,e.p2,e.p3,c),[g,m]=Bt(e.p0,e.p1,e.p2,e.p3,c),h=180*Math.atan2(m,g)/Math.PI;o.push({x:_,y:u,tangentDeg:h})}return{id:e.id,totalLength:a,samples:o}}const Ht={pv:Ut(Vt.pv),grid:Ut(Vt.grid),battery:Ut(Vt.battery),home:Ut(Vt.home)};function Gt(e){let t=e%360;return t>180&&(t-=360),t<=-180&&(t+=360),t}function jt(e,t,i){const r=Ht[e],a=Math.max(0,Math.min(1,t))*Ot,o=Math.min(127,Math.floor(a)),n=o+1,s=a-o,d=r.samples[o],l=r.samples[n],p=d.x+(l.x-d.x)*s,c=d.y+(l.y-d.y)*s,_=Gt(l.tangentDeg-d.tangentDeg),u=d.tangentDeg+_*s;return{x:p,y:c,tangentDeg:1===i?u:Gt(u+180)}}function zt(e,t,i){return Math.max(t,Math.min(i,e))}function Yt(e){const t=e.replace("#","");return{r:parseInt(t.slice(0,2),16),g:parseInt(t.slice(2,4),16),b:parseInt(t.slice(4,6),16)}}function qt(e,t,i){const r=Yt(e),a=Yt(t);return`#${[Math.round(r.r+(a.r-r.r)*i),Math.round(r.g+(a.g-r.g)*i),Math.round(r.b+(a.b-r.b)*i)].map(e=>e.toString(16).padStart(2,"0")).join("")}`}function Kt(e){if(null===e||!Number.isFinite(e))return Dt.BAT_IDLE;const t=zt(e,0,100);return t<=50?qt("#ff3b30","#ffd60a",t/50):qt("#ffd60a","#34c759",(t-50)/50)}function Xt(e,t,i){const r=i.appearance.max_power_w||3200,a=zt((Math.abs(e)-40)/Math.max(1,r-40),0,1),o=Math.pow(a,i.advanced.flow_speed_curve),n=5.2+2.6*o,s=2.6*t;return{t:o,scale:n,opacity:.12+.38*o,durSec:Math.max(1.8,s-(s-1.8)*o),strokeWidth:(.06+.08*o)/n,strokeAlpha:.045+.075*o,glowPx:.3+.5*o,glowAlpha:.04+.08*o,chevronCount:Math.round(7+3*o)}}const Jt=["pv","grid","battery","home"];class Qt{constructor(e,t){this.state={pv:{active:!1,valid:!1,dir:1,targetWatts:0,smoothWatts:0,phase:0,color:Dt.PV},grid:{active:!1,valid:!1,dir:1,targetWatts:0,smoothWatts:0,phase:0,color:Dt.GRID},battery:{active:!1,valid:!1,dir:1,targetWatts:0,smoothWatts:0,phase:0,color:Dt.BAT_IDLE},home:{active:!1,valid:!1,dir:1,targetWatts:0,smoothWatts:0,phase:0,color:Dt.HOME}},this.rafId=null,this.lastTickMs=null,this.isVisible=!0,this.isDocHidden=!1,this.reducedMotion=!1,this.disposed=!1,this.frameCount=0,this.lastFrameCostMs=0,this.onVisibilityChange=()=>{this.isDocHidden="undefined"!=typeof document&&document.hidden,this.isDocHidden?this.stopRaf():(this.lastTickMs=null,this.reconcileAnimationLoop())},this.onMotionChange=e=>{this.reducedMotion=e.matches,this.reducedMotion?(this.stopRaf(),this.renderStaticReducedMotionFrame()):(this.lastTickMs=null,this.reconcileAnimationLoop())},this.stepFrame=e=>{if(this.rafId=null,"none"!==this.getSuspensionReason())return;const t="undefined"!=typeof performance?performance.now():e,i=null===this.lastTickMs?16.67:Math.max(0,e-this.lastTickMs),r=Math.min(50,i),a=r/1e3;this.lastTickMs=e;const o=this.config.advanced.flow_smooth_tau_ms,n=o>0?1-Math.exp(-r/o):1;for(const e of Jt){const t=this.state[e];if(!t.active||!t.valid)continue;t.smoothWatts=t.smoothWatts+n*(t.targetWatts-t.smoothWatts);const i=1/Xt(t.smoothWatts,Vt[e].baseDur,this.config).durSec;t.phase=(t.phase+a*i)%1}this.paintAllChannels(),this.frameCount+=1,this.lastFrameCostMs=("undefined"!=typeof performance?performance.now():e)-t,"none"===this.getSuspensionReason()&&(this.rafId=requestAnimationFrame(this.stepFrame))},this.refs=e,this.config=t,this.syncChevronPathGeometry(t.appearance.chevron_width_scale)}attach(e){this.disposed=!1,this.hostEl=e,"undefined"!=typeof document&&(this.isDocHidden=document.hidden,document.addEventListener("visibilitychange",this.onVisibilityChange)),"undefined"!=typeof window&&"function"==typeof window.matchMedia&&(this.mediaQueryList=window.matchMedia("(prefers-reduced-motion: reduce)"),this.reducedMotion=this.mediaQueryList.matches,this.mediaQueryList.addEventListener?.("change",this.onMotionChange)),"undefined"!=typeof IntersectionObserver&&(this.intersectionObs=new IntersectionObserver(e=>{const t=e[e.length-1];t&&(this.isVisible=t.isIntersecting||t.intersectionRatio>0,this.isVisible?(this.lastTickMs=null,this.reconcileAnimationLoop()):this.stopRaf())},{threshold:.01}),this.intersectionObs.observe(this.hostEl)),this.reconcileAnimationLoop()}updateConfig(e){this.config=e,this.syncChevronPathGeometry(e.appearance.chevron_width_scale),this.reconcileAnimationLoop()}syncFromViewModel(e,t){this.config=t,this.syncChevronPathGeometry(t.appearance.chevron_width_scale);const i="valid"===e.solar.status&&null!==e.solar.powerW;this.updateChannelTarget("pv",{valid:i,active:i&&e.solar.active,dir:1,watts:i?Math.abs(e.solar.powerW):0,color:Dt.PV});const r=("import"===e.grid.direction||"export"===e.grid.direction||"idle"===e.grid.direction)&&null!==e.grid.flowPowerW;this.updateChannelTarget("grid",{valid:r,active:r&&e.grid.active,dir:"export"===e.grid.direction?-1:1,watts:r?Math.abs(e.grid.flowPowerW):0,color:Dt.GRID});const a=("charging"===e.battery.direction||"discharging"===e.battery.direction||"idle"===e.battery.direction)&&null!==e.battery.magnitudeWatts,o=null!==e.battery.socPercent&&e.battery.socPercent<=15?Dt.BAT_LOW_SOC:"charging"===e.battery.direction?Dt.BAT_CHARGE:"discharging"===e.battery.direction?Dt.BAT_DISCHARGE:Dt.BAT_IDLE;this.updateChannelTarget("battery",{valid:a,active:a&&e.battery.active,dir:"charging"===e.battery.direction?-1:1,watts:a?e.battery.magnitudeWatts:0,color:o});const n="valid"===e.home.status&&null!==e.home.powerW;this.updateChannelTarget("home",{valid:n,active:n&&e.home.active,dir:1,watts:n?Math.abs(e.home.powerW):0,color:Dt.HOME}),this.paintAllChannels(),this.reconcileAnimationLoop()}syncChevronPathGeometry(e){if(this.appliedWidthScale===e)return;this.appliedWidthScale=e;const t=Mt(e);for(const e of Jt)for(const i of this.refs.channels[e].chevronPool)i.getAttribute("d")!==t&&i.setAttribute("d",t)}updateChannelTarget(e,t){const i=this.state[e],r=i.active;i.valid=t.valid,i.active=t.active,i.dir=t.dir,i.color=t.color,t.valid&&t.active?(i.targetWatts=t.watts,(!r||i.smoothWatts<=0)&&(i.smoothWatts=t.watts)):(i.targetWatts=0,t.valid||(i.smoothWatts=0))}hasAnyActiveChannel(){return Jt.some(e=>this.state[e].active&&this.state[e].valid)}getSuspensionReason(){return this.disposed?"disposed":this.reducedMotion?"reduced_motion":this.isDocHidden?"hidden":this.isVisible?this.hasAnyActiveChannel()?"none":"idle":"offscreen"}reconcileAnimationLoop(){const e=this.getSuspensionReason();return"reduced_motion"===e?(this.stopRaf(),void this.renderStaticReducedMotionFrame()):"none"!==e?(this.stopRaf(),void this.paintAllChannels()):void(null===this.rafId&&"function"==typeof requestAnimationFrame&&(this.lastTickMs=null,this.rafId=requestAnimationFrame(this.stepFrame)))}stopRaf(){null!==this.rafId&&"function"==typeof cancelAnimationFrame&&cancelAnimationFrame(this.rafId),this.rafId=null,this.lastTickMs=null}renderStaticReducedMotionFrame(){for(const e of Jt){const t=this.state[e];t.active&&t.valid&&(t.smoothWatts=t.targetWatts,t.phase=.05)}this.paintAllChannels()}setPhaseForTest(e){const t=zt(e,0,.9999);for(const e of Jt){const i=this.state[e];i.active&&i.valid&&(i.phase=t,i.smoothWatts=i.targetWatts)}this.paintAllChannels()}paintAllChannels(){for(const e of Jt)this.paintChannel(e)}paintChannel(e){const t=this.state[e],i=this.refs.channels[e];if(!t.active||!t.valid){i.chevronGroup.setAttribute("display","none"),i.chevronGroup.setAttribute("opacity","0");for(const e of i.chevronPool)"none"!==e.getAttribute("display")&&e.setAttribute("display","none");return}const r=Xt(t.smoothWatts,Vt[e].baseDur,this.config);i.chevronGroup.setAttribute("display",""),i.chevronGroup.setAttribute("opacity",r.opacity.toFixed(3));const a=zt(r.chevronCount,1,10),o=`rgba(255,255,255,${r.strokeAlpha.toFixed(3)})`,n=`drop-shadow(0 0 ${r.glowPx.toFixed(2)}px rgba(255,255,255,${r.glowAlpha.toFixed(3)}))`;for(let s=0;s<10;s++){const d=i.chevronPool[s];if(s>=a){"none"!==d.getAttribute("display")&&d.setAttribute("display","none");continue}const l=(t.phase+s/a)%1,p=1===t.dir?l:1-l,c=Lt(p);if(c<=.01){"none"!==d.getAttribute("display")&&d.setAttribute("display","none");continue}const _=jt(e,p,t.dir);d.setAttribute("display",""),d.setAttribute("transform",`translate(${_.x.toFixed(3)} ${_.y.toFixed(3)}) rotate(${_.tangentDeg.toFixed(2)}) scale(${r.scale.toFixed(3)})`),d.setAttribute("fill",t.color),d.setAttribute("stroke",o),d.setAttribute("stroke-width",r.strokeWidth.toFixed(4)),d.setAttribute("opacity",c.toFixed(3)),d.style.filter=n}}getDebugMetrics(){return{running:null!==this.rafId,suspendedReason:this.getSuspensionReason(),reducedMotion:this.reducedMotion,frameCount:this.frameCount,lastFrameCostMs:this.lastFrameCostMs,phases:{pv:this.state.pv.phase,grid:this.state.grid.phase,battery:this.state.battery.phase,home:this.state.home.phase},smoothWatts:{pv:this.state.pv.smoothWatts,grid:this.state.grid.smoothWatts,battery:this.state.battery.smoothWatts,home:this.state.home.smoothWatts}}}dispose(){this.disposed=!0,this.stopRaf(),"undefined"!=typeof document&&document.removeEventListener("visibilitychange",this.onVisibilityChange),this.mediaQueryList?.removeEventListener?.("change",this.onMotionChange),this.mediaQueryList=void 0,this.intersectionObs?.disconnect(),this.intersectionObs=void 0,this.hostEl=void 0}}function Zt(e,t={}){const i=document.createElementNS(Rt,e);for(const[e,r]of Object.entries(t))i.setAttribute(e,String(r));return i}function ei(e,t,i){const r=t-Ft.R_NODE-13+i;return{voltText:Zt("text",{x:e,y:r+6,"text-anchor":"middle",class:"uif-label-v"}),powText:Zt("text",{x:e,y:r+12,"text-anchor":"middle",class:"uif-label-p"})}}function ti(e,t){const i=`uif-${e}-glow`,r=`uif-${e}-arrowGlow`,a=`uif-${e}-batClip`,o=Zt("svg",{viewBox:"0 0 100 100",preserveAspectRatio:"xMidYMid meet",class:"uif-svg",part:"canvas"}),n=Zt("defs"),s=Zt("filter",{id:i,x:"-60%",y:"-60%",width:"220%",height:"220%"});s.append(Zt("feGaussianBlur",{stdDeviation:1.2,result:"blur"}));const d=Zt("feMerge");d.append(Zt("feMergeNode",{in:"blur"}),Zt("feMergeNode",{in:"SourceGraphic"})),s.append(d);const l=Zt("filter",{id:r,x:"-80%",y:"-80%",width:"260%",height:"260%"});l.append(Zt("feGaussianBlur",{stdDeviation:.9,result:"blur"}));const p=Zt("feMerge");p.append(Zt("feMergeNode",{in:"blur"}),Zt("feMergeNode",{in:"SourceGraphic"})),l.append(p);const c=Zt("clipPath",{id:a});c.append(Zt("rect",{x:-5.9,y:-7,width:11.8,height:14.3,rx:1.8})),n.append(s,l,c),o.append(n);const _=Zt("g",{transform:`translate(${Ft.LINK_X} ${Ft.LINK_Y})`,opacity:"0.95"}),u=Zt("circle",{cx:0,cy:0,r:Ft.LINK_R,fill:"rgba(0,0,0,0.25)",stroke:Dt.LINK_OK,"stroke-width":.8}),g=Zt("path",{d:"M -1.5 0.2 c 0.0 -0.9 0.6 -1.5 1.5 -1.5 h 0.7 c 0.9 0 1.5 0.6 1.5 1.5 c 0.0 0.9 -0.6 1.5 -1.5 1.5 h -0.2",fill:"none",stroke:Dt.LINK_OK,"stroke-width":.7,"stroke-linecap":"round"}),m=Zt("path",{d:"M 1.5 -0.2 c 0.0 0.9 -0.6 1.5 -1.5 1.5 h -0.7 c -0.9 0 -1.5 -0.6 -1.5 -1.5 c 0.0 -0.9 0.6 -1.5 1.5 -1.5 h 0.2",fill:"none",stroke:Dt.LINK_OK,"stroke-width":.7,"stroke-linecap":"round"});_.append(u,g,m),o.append(_);const h=Zt("g",{transform:`translate(0 ${Ft.SHIFT_Y})`}),v={},y=["pv","grid","battery","home"],f=Zt("g",{class:"uif-chevron-layer"}),b=Zt("g",{class:"uif-channel-layer"});for(const e of y){const t=Vt[e],i=Zt("path",{d:t.d,fill:"none",stroke:Dt.CHANNEL_BASE,"stroke-width":6,"stroke-linecap":"round",opacity:"0.20","vector-effect":"non-scaling-stroke","data-channel-outer":e}),r=Zt("path",{d:t.d,fill:"none",stroke:Dt.CHANNEL_INACTIVE_HI,"stroke-width":2.8,"stroke-linecap":"round",opacity:"0.09","vector-effect":"non-scaling-stroke","data-channel-inner":e});b.append(i,r);const a=Zt("g",{opacity:"0",display:"none","data-channel-chevrons":e}),o=[];for(let e=0;e<10;e++){const t=Zt("path",{d:Tt,"paint-order":"stroke",display:"none","data-chevron-index":e});a.append(t),o.push(t)}f.append(a),v[e]={outerStroke:i,innerCenterline:r,chevronGroup:a,chevronPool:o}}h.append(b,f);const w=Zt("circle",{cx:Ft.X_C,cy:Ft.Y_C,r:Ft.R_DC,fill:"#0d3c50",stroke:Dt.DC_OK,"stroke-width":1.1,"stroke-opacity":.5,filter:`url(#${r})`,class:"uif-hub-ring"}),E=Zt("text",{x:Ft.X_C,y:Ft.Y_C+2,"text-anchor":"middle",fill:"#ffffff","font-size":6.8,"font-weight":900,class:"uif-hub-label"});h.append(w,E);const x=Zt("circle",{cx:Ft.X_L,cy:Ft.Y_T,r:Ft.R_NODE,fill:"#0d0f14",stroke:Dt.PV_INACTIVE_RING,"stroke-width":2}),$=function(e,t){const i=Zt("g",{transform:`translate(${e} ${t}) scale(${Ft.ICON_SCALE})`,opacity:"0.95",class:"uif-pv-icon"});return i.append(Zt("rect",{x:-8.5,y:-6,width:17,height:12,rx:2.2,fill:"rgba(255,255,255,0.08)",stroke:"rgba(255,255,255,0.40)","stroke-width":.9}),Zt("line",{x1:-8.5,y1:-2,x2:8.5,y2:-2,stroke:"rgba(255,255,255,0.38)","stroke-width":.8}),Zt("line",{x1:-8.5,y1:2,x2:8.5,y2:2,stroke:"rgba(255,255,255,0.38)","stroke-width":.8}),Zt("line",{x1:-2.8,y1:-6,x2:-2.8,y2:6,stroke:"rgba(255,255,255,0.38)","stroke-width":.8}),Zt("line",{x1:2.8,y1:-6,x2:2.8,y2:6,stroke:"rgba(255,255,255,0.38)","stroke-width":.8})),i}(Ft.X_L,Ft.Y_T),{voltText:A,powText:S}=ei(Ft.X_PV_TX,Ft.Y_T,Ft.TOP_DROP);h.append(x,$,A,S);const C=Zt("circle",{cx:Ft.X_R,cy:Ft.Y_T,r:Ft.R_NODE,fill:"#0d0f14",stroke:Dt.GRID,"stroke-width":2}),k=function(e,t){const i=Zt("g",{transform:`translate(${e} ${t}) scale(${Ft.ICON_SCALE})`,opacity:"0.95"});return i.append(Zt("polygon",{points:"0,-8 4,-1 2,-1 6,8 0,2 -6,8 -2,-1 -4,-1",fill:"rgba(255,255,255,0.42)"}),Zt("line",{x1:-8,y1:8.2,x2:8,y2:8.2,stroke:"rgba(255,255,255,0.40)","stroke-width":1})),i}(Ft.X_R,Ft.Y_T),{voltText:I,powText:P}=ei(Ft.X_GRID_TX,Ft.Y_T,Ft.TOP_DROP);h.append(C,k,I,P);const T=Zt("circle",{cx:Ft.X_L,cy:Ft.Y_B,r:Ft.R_NODE,fill:"#0d0f14",stroke:Dt.BAT_IDLE,"stroke-width":2}),M=Zt("g",{transform:`translate(${Ft.X_L} ${Ft.Y_B}) scale(${Ft.ICON_SCALE})`,opacity:"0.95"}),N=Zt("g",{"clip-path":`url(#${a})`}),R=Zt("rect",{x:-5.9,y:7.3,width:11.8,height:0,rx:1.8,fill:Dt.BAT_IDLE,opacity:"0.55"});N.append(R);const L=Zt("text",{x:0,y:2,"text-anchor":"middle",class:"uif-soc-text"});M.append(Zt("rect",{x:-7.2,y:-9,width:14.4,height:18,rx:2.4,fill:"rgba(255,255,255,0.08)",stroke:"rgba(255,255,255,0.42)","stroke-width":.9}),Zt("rect",{x:-2.8,y:-11,width:5.6,height:2.6,rx:1,fill:"rgba(255,255,255,0.42)"}),N,L);const{voltText:F,powText:D}=ei(Ft.X_BAT_TX,Ft.Y_B,-Ft.BOT_LIFT);h.append(T,M,F,D);const V=Zt("circle",{cx:Ft.X_R,cy:Ft.Y_B,r:Ft.R_NODE,fill:"#0d0f14",stroke:Dt.HOME,"stroke-width":2}),O=function(e,t){const i=Zt("g",{transform:`translate(${e} ${t}) scale(${Ft.ICON_SCALE})`,opacity:"0.95"});return i.append(Zt("polygon",{points:"-7,1 0,-8 7,1",fill:"rgba(255,255,255,0.22)",stroke:"rgba(255,255,255,0.42)","stroke-width":.9}),Zt("rect",{x:-6.5,y:1,width:13,height:7.5,fill:"rgba(255,255,255,0.18)",stroke:"rgba(255,255,255,0.42)","stroke-width":.9}),Zt("rect",{x:-2,y:3.5,width:4,height:5,fill:"rgba(255,255,255,0.35)"})),i}(Ft.X_R,Ft.Y_B),{voltText:W,powText:B}=ei(Ft.X_HOME_TX,Ft.Y_B,-Ft.BOT_LIFT);h.append(V,O,W,B),o.append(h);const U=Zt("g",{class:"uif-hit-layer"}),H=(e,i,r,a)=>{const o=Zt("circle",{cx:i,cy:r,r:a,role:"button",tabindex:"0","data-hit-target":e,class:"uif-hit-target"});return function(e,t,i){e.addEventListener("click",e=>{e.stopPropagation(),i(t)}),e.addEventListener("keydown",e=>{"Enter"!==e.key&&" "!==e.key||(e.preventDefault(),e.stopPropagation(),i(t))})}(o,e,t),U.append(o),o},G={solar:H("solar",Ft.X_L,Ft.Y_T+Ft.SHIFT_Y,Ft.HIT_R_NODE),grid:H("grid",Ft.X_R,Ft.Y_T+Ft.SHIFT_Y,Ft.HIT_R_NODE),battery:H("battery",Ft.X_L,Ft.Y_B+Ft.SHIFT_Y,Ft.HIT_R_NODE),home:H("home",Ft.X_R,Ft.Y_B+Ft.SHIFT_Y,Ft.HIT_R_NODE),inverter:H("inverter",Ft.X_C,Ft.Y_C+Ft.SHIFT_Y,Ft.HIT_R_DC),alarm:H("alarm",Ft.LINK_X,Ft.LINK_Y,Ft.HIT_R_LINK)},j=Zt("circle",{cx:Ft.LINK_X,cy:Ft.LINK_Y,r:Ft.LINK_FOCUS_R,"pointer-events":"none","aria-hidden":"true",class:"uif-alarm-focus-ring"});return U.append(j),o.append(U),{uid:e,rootSvg:o,glowFilterId:i,channels:v,linkCircle:u,linkArcA:g,linkArcB:m,hubCircle:w,hubLabel:E,pvRing:x,pvIconGroup:$,pvVoltText:A,pvPowText:S,gridVoltText:I,gridPowText:P,batRing:T,batFillRect:R,batSocText:L,batVoltText:F,batPowText:D,homeVoltText:W,homePowText:B,hitCircles:G,alarmFocusRing:j}}function ii(e,t,i){e.getAttribute(t)!==i&&e.setAttribute(t,i)}function ri(e,t){e.textContent!==t&&(e.textContent=t)}function ai(e,t){return null!==e&&Number.isFinite(e)?`${e.toFixed(1)} V`:t}function oi(e,t,i,r,a){const o=je("card.not_available",t.locale),n="on"===t.alarm.liveAlarmActive,s=t.showFlowCenterline,d=`url(#${e.glowFilterId})`,l=n?Dt.ALARM:Dt.LINK_OK;ii(e.linkCircle,"stroke",l),ii(e.linkArcA,"stroke",l),ii(e.linkArcB,"stroke",l),e.linkCircle.classList.toggle("is-alarm",n),e.linkArcA.classList.toggle("is-alarm",n),e.linkArcB.classList.toggle("is-alarm",n);const p=n?Dt.ALARM:Dt.DC_OK;ii(e.hubCircle,"stroke",p),ri(e.hubLabel,t.supplyModeConfigured?t.supplyModeLabel:je("supply_mode.inverter",t.locale));const c=zt(t.totalThroughputW/Math.max(1,r),0,1),_=(2.8-1.6*c).toFixed(2),u=(1.1+.4*c).toFixed(2),g=(1.2+1.8*c).toFixed(2),m=(.5+.15*c).toFixed(2),h=(.85+.15*c).toFixed(2);e.hubCircle.style.setProperty("--dc-dur",`${_}s`),e.hubCircle.style.setProperty("--dc-sw-min",u),e.hubCircle.style.setProperty("--dc-sw-max",g),e.hubCircle.style.setProperty("--dc-op-min",m),e.hubCircle.style.setProperty("--dc-op-max",h);const v=function(e){return null!==e.battery.socPercent&&e.battery.socPercent<=15?Dt.BAT_LOW_SOC:"charging"===e.battery.direction?Dt.BAT_CHARGE:"discharging"===e.battery.direction?Dt.BAT_DISCHARGE:Dt.BAT_IDLE}(t),y=Kt(t.battery.socPercent);ii(e.batRing,"stroke",v);const f=null!==t.battery.socPercent&&Number.isFinite(t.battery.socPercent),b=f?zt(t.battery.socPercent,0,100):0,w=f?b/100*14.3:0,E=7.3-w;ii(e.batFillRect,"y",E.toFixed(2)),ii(e.batFillRect,"height",w.toFixed(2)),ii(e.batFillRect,"fill",f?v:Dt.BAT_IDLE),e.batFillRect.classList.toggle("is-active",t.battery.active&&f),ii(e.batSocText,"fill",f?y:Dt.BAT_IDLE),ri(e.batSocText,f?`${Math.round(b)}%`:o);const x="ats_bypass"===t.supplyMode||"internal_bypass"===t.supplyMode||t.grid.active,$={pv:{visible:!0,active:t.solar.active,color:Dt.PV},grid:{visible:x,active:t.grid.active,color:Dt.GRID},battery:{visible:!0,active:t.battery.active,color:v},home:{visible:!0,active:t.home.active,color:Dt.HOME}};for(const t of["pv","grid","battery","home"]){const i=e.channels[t],r=$[t];ii(i.outerStroke,"display",r.visible?"":"none");const a=r.visible&&s;ii(i.innerCenterline,"display",a?"":"none"),a&&(ii(i.innerCenterline,"stroke",r.active?r.color:Dt.CHANNEL_INACTIVE_HI),ii(i.innerCenterline,"opacity",r.active?"0.22":"0.09"))}ii(e.pvRing,"stroke",t.solar.active?Dt.PV:Dt.PV_INACTIVE_RING),e.pvIconGroup.classList.toggle("is-active",t.solar.active),ri(e.pvVoltText,ai(t.solar.voltageV,o)),ri(e.pvPowText,t.solar.displayLabel),ii(e.pvPowText,"fill",t.solar.active?Dt.PV:Dt.LABEL_POWER_INACTIVE),ii(e.pvPowText,"filter",t.solar.active?d:"none"),ri(e.gridVoltText,ai(t.grid.voltageV,o)),ri(e.gridPowText,t.grid.displayLabel),ii(e.gridPowText,"fill",t.grid.active?Dt.GRID:Dt.LABEL_POWER_INACTIVE),ii(e.gridPowText,"filter",t.grid.active?d:"none"),ri(e.batVoltText,ai(t.battery.voltageV,o)),ri(e.batPowText,t.battery.displayLabel),ii(e.batPowText,"fill",t.battery.active?v:Dt.LABEL_POWER_INACTIVE),ii(e.batPowText,"filter",t.battery.active?d:"none"),ri(e.homeVoltText,ai(t.home.voltageV,o)),ri(e.homePowText,t.home.displayLabel),ii(e.homePowText,"fill",t.home.active?Dt.HOME:Dt.LABEL_POWER_INACTIVE),ii(e.homePowText,"filter",t.home.active?d:"none");const A={solar:`${je("nodes.solar",t.locale)}: ${t.solar.displayLabel}`,grid:`${je("nodes.grid",t.locale)}: ${t.grid.displayLabel}`,battery:`${je("nodes.battery",t.locale)}: ${t.battery.displayLabel}`,home:`${je("nodes.home",t.locale)}: ${t.home.displayLabel}`,inverter:t.supplyModeConfigured?`${je("nodes.inverter",t.locale)}: ${t.supplyModeLabel} (${t.inverterStatusLabel})`:`${je("nodes.inverter",t.locale)}: ${t.inverterStatusLabel}`,alarm:`${je("nodes.alarm",t.locale)}: ${t.alarm.displayLabel}`};for(const t of Object.keys(e.hitCircles)){const i=e.hitCircles[t];ii(i,"aria-label",A[t]),i.classList.toggle("is-debug",a)}}class ni{constructor(e){this.triggerEl=null,this.disposed=!1,this.handleBackdropClick=e=>{e.target===this.dialog&&this.close()},this.handleCancel=e=>{e.preventDefault(),this.close()},this.handleKeyDown=e=>{if("Escape"===e.key)return e.preventDefault(),e.stopPropagation(),void this.close();if("Tab"===e.key&&this.isOpen()){const t=this.getFocusableElements();if(0===t.length)return;const i=t[0],r=t[t.length-1],a=this.dialog.getRootNode().activeElement??document.activeElement;!e.shiftKey||a!==i&&this.dialog.contains(a)?e.shiftKey||a!==r||(e.preventDefault(),i.focus()):(e.preventDefault(),r.focus())}},this.callbacks=e,this.dialog=document.createElement("dialog"),this.dialog.className="uif-popup-dialog",this.dialog.setAttribute("aria-modal","true");const t=document.createElement("div");t.className="uif-popup-surface";const i=document.createElement("div");i.className="uif-popup-header",this.titleEl=document.createElement("h2"),this.titleEl.className="uif-popup-title",this.titleEl.id=`uif-popup-title-${Math.random().toString(36).slice(2,8)}`,this.dialog.setAttribute("aria-labelledby",this.titleEl.id),this.closeBtn=document.createElement("button"),this.closeBtn.type="button",this.closeBtn.className="uif-popup-close",this.closeBtn.textContent="✕",this.closeBtn.addEventListener("click",()=>this.close()),i.append(this.titleEl,this.closeBtn),this.bodyEl=document.createElement("div"),this.bodyEl.className="uif-popup-body",t.append(i,this.bodyEl),this.dialog.appendChild(t),this.dialog.addEventListener("click",this.handleBackdropClick),this.dialog.addEventListener("cancel",this.handleCancel),this.dialog.addEventListener("keydown",this.handleKeyDown)}get element(){return this.dialog}isOpen(){return this.dialog.open||this.dialog.hasAttribute("open")}getOpenTarget(){return this.isOpen()?this.activeTarget:void 0}open(e,t){if(!this.disposed){if(this.activeTarget=e.target,this.triggerEl=t??null,this.dialog.setAttribute("data-popup-target",e.target),this.patchContent(e),!this.isOpen())if("function"==typeof this.dialog.showModal)try{this.dialog.showModal()}catch{this.dialog.setAttribute("open","")}else this.dialog.setAttribute("open","");this.closeBtn.focus({preventScroll:!0})}}update(e){this.isOpen()&&this.activeTarget===e.target&&this.patchContent(e)}close(){const e=this.activeTarget;if(this.isOpen())if("function"==typeof this.dialog.close)try{this.dialog.close()}catch{this.dialog.removeAttribute("open")}else this.dialog.removeAttribute("open");this.activeTarget=void 0;const t=this.triggerEl;this.triggerEl=null,t&&t.isConnected&&"function"==typeof t.focus&&t.focus({preventScroll:!0}),this.callbacks.onClose?.(e)}dispose(){if(this.disposed=!0,this.isOpen())if("function"==typeof this.dialog.close)try{this.dialog.close()}catch{this.dialog.removeAttribute("open")}else this.dialog.removeAttribute("open");this.activeTarget=void 0,this.triggerEl=null,this.dialog.removeEventListener("click",this.handleBackdropClick),this.dialog.removeEventListener("cancel",this.handleCancel),this.dialog.removeEventListener("keydown",this.handleKeyDown),this.dialog.remove()}getFocusableElements(){return Array.from(this.dialog.querySelectorAll('button:not([disabled]), [tabindex]:not([tabindex="-1"])'))}patchContent(e){this.titleEl.textContent!==e.title&&(this.titleEl.textContent=e.title),this.closeBtn.setAttribute("aria-label",e.closeAriaLabel);const t=this.bodyEl.scrollTop,i=e.sections.map(e=>`${e.title}:${e.rows.map(e=>e.id).join(",")}`).join("|");if(this.bodyEl.getAttribute("data-structure-sig")!==i){this.bodyEl.innerHTML="",this.bodyEl.setAttribute("data-structure-sig",i);for(const t of e.sections){const i=document.createElement("section");i.className="uif-popup-section";const r=document.createElement("div");r.className="uif-popup-section-title",r.textContent=t.title,i.appendChild(r);const a=document.createElement("div");a.className="uif-popup-list";for(const i of t.rows)a.appendChild(this.createRowElement(i,e.moreInfoAriaLabel));i.appendChild(a),this.bodyEl.appendChild(i)}this.bodyEl.scrollTop=t}else for(const t of e.sections)for(const e of t.rows){const t=this.bodyEl.querySelector(`[data-row-id="${e.id}"]`);if(!t)continue;e.multiline?t.setAttribute("data-multiline","true"):t.removeAttribute("data-multiline");const i=t.querySelector(".uif-popup-val");i&&i.textContent!==e.value&&(i.textContent=e.value),i&&i.setAttribute("data-tone",e.tone??"normal");let r=t.querySelector(".uif-popup-note");e.note?(r||(r=document.createElement("div"),r.className="uif-popup-note",t.appendChild(r)),r.textContent!==e.note&&(r.textContent=e.note)):r&&r.remove()}}createRowElement(e,t){const i=Boolean(e.entityId),r=document.createElement(i?"button":"div");r instanceof HTMLButtonElement&&(r.type="button",r.setAttribute("aria-label",`${e.label}: ${e.value} (${t})`),r.addEventListener("click",()=>{e.entityId&&this.callbacks.onMoreInfo(e.entityId)})),r.className=i?"uif-popup-row is-interactive":"uif-popup-row",r.setAttribute("data-row-id",e.id),e.multiline&&r.setAttribute("data-multiline","true"),e.entityId&&r.setAttribute("data-entity-id",e.entityId);const a=document.createElement("div");a.className="uif-popup-main";const o=document.createElement("span");o.className="uif-popup-label",o.textContent=e.label;const n=document.createElement("span");if(n.className="uif-popup-val",n.setAttribute("data-tone",e.tone??"normal"),n.textContent=e.value,a.append(o,n),r.appendChild(a),e.note){const t=document.createElement("div");t.className="uif-popup-note",t.textContent=e.note,r.appendChild(t)}return r}}function si(e,t){const i=je(e,t);return i!==e?i:void 0}function di(e){return e.trim().toLowerCase().replace(/[^a-z0-9]+/g,"_").replace(/^_|_$/g,"")}function li(e,t){return si(`popups.alarm_summaries.${di(e)}`,t)??e}function pi(e,t){return si(`popups.provenance_codes.${di(e)}`,t)??e}function ci(e,t){return si(`popups.telemetry_sources.${di(e)}`,t)??e}function _i(e,t){const i=e.trim().toLowerCase();return"import"===i||"importing"===i?je("flow.grid_import",t):"export"===i||"exporting"===i?je("flow.grid_export",t):"idle"===i?je("flow.idle",t):"unavailable"===i||"unknown"===i?je("card.not_available",t):e}function ui(e,t,i){if(null===e)return i;const r=e.trim().toLowerCase();return"on"===r||"true"===r?je("popups.states.flag_on",t):"off"===r||"false"===r?je("popups.states.flag_off",t):e}function gi(e,t){return null!==e&&Number.isFinite(e)?`${Math.round(e)} W`:je("card.not_available",t)}function mi(e,t){return null!==e&&Number.isFinite(e)?`${e.toFixed(1)} V`:je("card.not_available",t)}function hi(e,t){return null!==e&&Number.isFinite(e)?`${e.toFixed(1)} A`:je("card.not_available",t)}function vi(e,t){return"valid"!==e.status||null===e.displayValue?je("card.not_available",t):`${e.displayValue.toFixed(1)} ${e.displayUnit}`}function yi(e,t,i,r,a,o="normal"){return i.configured?{id:e,label:t,value:"valid"===i.measurement.status?r(i.measurement.value,a):je("card.not_available",a),entityId:i.entityId,tone:"valid"===i.measurement.status?o:"muted"}:null}function fi(e,t,i,r,a="normal"){return i.configured?{id:e,label:t,value:i.text??je("card.not_available",r),entityId:i.entityId,tone:null!==i.text?a:"muted"}:null}function bi(e){return e.filter(e=>null!==e)}function wi(e,t,i){const r=t.locale,a=je("card.not_available",r);let o;switch(e){case"solar":o=function(e,t,i){const r=e.diagnostics.solar,a=[{id:"pv_total_power",label:je("popups.rows.total_pv_power",i),value:gi(e.solar.powerW,i),entityId:t.solar.powerEntity,tone:e.solar.active?"ok":"normal"}],o=t.solar.voltageEntity??("primary_mppt"===t.solar.voltageStrategy?t.solar.mppt1VoltageEntity:void 0);(o||null!==e.solar.voltageV)&&a.push({id:"pv_rep_voltage",label:je("popups.rows.rep_pv_voltage",i),value:mi(e.solar.voltageV,i),entityId:o,tone:null!==e.solar.voltageV?"normal":"muted"});const n=bi([yi("pv1_power",je("popups.rows.pv1_power",i),r.mppt1.powerW,gi,i),yi("pv1_voltage",je("popups.rows.pv1_voltage",i),r.mppt1.voltageV,mi,i),yi("pv1_current",je("popups.rows.pv1_current",i),r.mppt1.currentA,hi,i)]),s=bi([yi("pv2_power",je("popups.rows.pv2_power",i),r.mppt2.powerW,gi,i),yi("pv2_voltage",je("popups.rows.pv2_voltage",i),r.mppt2.voltageV,mi,i),yi("pv2_current",je("popups.rows.pv2_current",i),r.mppt2.currentA,hi,i)]);return[{title:je("popups.sections.summary",i),rows:a},{title:je("popups.sections.mppt1",i),rows:n},{title:je("popups.sections.mppt2",i),rows:s}]}(t,i,r);break;case"battery":o=function(e,t,i,r){const a=e.battery,o=e.diagnostics.battery,n="charging"===a.direction?je("popups.states.battery_charging_state",i):"discharging"===a.direction?je("popups.states.battery_discharging_state",i):"idle"===a.direction?je("popups.states.battery_idle_state",i):r,s=t.battery.operatingModeEntity??t.battery.powerEntity,d=o.operatingMode.configured?null!==o.operatingMode.text?function(e,t){return si(`popups.battery_modes.${di(e)}`,t)??e}(o.operatingMode.text,i):r:n;let l=r;if(null!==a.netWatts&&Number.isFinite(a.netWatts)){const e=Math.round(a.netWatts),t=`${e>0?"+":""}${e} W`;l="charging"===a.direction?`${t} (${je("popups.states.battery_charging_state",i)})`:"discharging"===a.direction?`${t} (${je("popups.states.battery_discharging_state",i)})`:`${t} (${je("popups.states.battery_idle_state",i)})`}const p=[{id:"bat_state",label:je("popups.rows.battery_state",i),value:d,entityId:s,tone:"charging"===a.direction?"ok":"discharging"===a.direction?"warn":"normal"},{id:"bat_soc",label:je("popups.rows.battery_soc",i),value:null!==a.socPercent?`${Math.round(a.socPercent)}%`:r,entityId:t.battery.socEntity,tone:null!==a.socPercent&&a.socPercent<=15?"fault":"normal"},{id:"bat_power",label:je("popups.rows.battery_power_signed",i),value:l,entityId:t.battery.powerEntity??t.battery.chargePowerEntity}];(t.battery.voltageEntity||null!==a.voltageV)&&p.push({id:"bat_voltage",label:je("popups.rows.battery_voltage",i),value:mi(a.voltageV,i),entityId:t.battery.voltageEntity,tone:null!==a.voltageV?"normal":"muted"});(t.battery.currentEntity||null!==a.currentA)&&p.push({id:"bat_current",label:je("popups.rows.battery_current",i),value:hi(a.currentA,i),entityId:t.battery.currentEntity,tone:null!==a.currentA?"normal":"muted"});t.battery.tempEntity&&p.push({id:"bat_temp",label:je("popups.rows.battery_temp",i),value:vi(a.temperature,i),entityId:t.battery.tempEntity,tone:"valid"===a.temperature.status?"normal":"muted"});e.showAdvancedDiagnostics&&o.activeSource&&p.push({id:"bat_source",label:je("popups.rows.battery_source",i),value:ci(o.activeSource,i),entityId:t.battery.powerEntity,tone:"muted"});return[{title:je("popups.sections.battery",i),rows:p}]}(t,i,r,a);break;case"grid":o=function(e,t,i,r){const a=e.diagnostics.grid,o="import"===e.grid.direction?`${je("flow.grid_import",i)} (${gi(e.grid.flowPowerW,i)})`:"export"===e.grid.direction?`${je("flow.grid_export",i)} (${gi(e.grid.flowPowerW,i)})`:"idle"===e.grid.direction?je("flow.idle",i):r,n=[{id:"grid_direction",label:je("popups.rows.grid_direction",i),value:o,entityId:t.grid.directionEntity??t.grid.powerEntity,tone:e.grid.active?"ok":"normal"}],s=yi("grid_net",je("popups.rows.net_grid_power",i),a.signedPowerW,gi,i);s&&n.push(s);const d=yi("grid_imp",je("popups.rows.grid_import_power",i),a.importPowerW,gi,i);d&&n.push(d);const l=yi("grid_exp",je("popups.rows.grid_export_power",i),a.exportPowerW,gi,i);l&&n.push(l);(t.grid.voltageEntity||t.inverter.acVoltageFallbackEntity||null!==e.grid.voltageV)&&n.push({id:"grid_disp_v",label:je("popups.rows.grid_voltage",i),value:mi(e.grid.voltageV,i),entityId:t.grid.voltageEntity??t.inverter.acVoltageFallbackEntity,tone:null!==e.grid.voltageV?"normal":"muted"});e.supplyModeConfigured&&n.push({id:"grid_supply",label:je("popups.rows.supply_mode",i),value:e.supplyModeLabel,entityId:t.inverter.supplyEntity});const p=[{id:"grid_topology",label:je("popups.rows.grid_topology",i),value:je(`popups.states.topology_${a.topology}`,i),tone:"muted"},yi("grid_l1_v",je("popups.rows.grid_l1_v",i),a.l1.voltageV,mi,i),yi("grid_l1_a",je("popups.rows.grid_l1_a",i),a.l1.currentA,hi,i)];"split_phase"!==a.topology&&"three_phase"!==a.topology||p.push(yi("grid_l2_v",je("popups.rows.grid_l2_v",i),a.l2.voltageV,mi,i),yi("grid_l2_a",je("popups.rows.grid_l2_a",i),a.l2.currentA,hi,i));"three_phase"===a.topology&&p.push(yi("grid_l3_v",je("popups.rows.grid_l3_v",i),a.l3.voltageV,mi,i),yi("grid_l3_a",je("popups.rows.grid_l3_a",i),a.l3.currentA,hi,i));const c=bi(p),_="backend"===t.gridConfirmationOwner?"modes.grid_owner_backend":"frontend_hysteresis"===t.gridConfirmationOwner?"modes.grid_owner_hysteresis":"modes.grid_owner_immediate",u=[{id:"grid_owner",label:je("popups.rows.grid_owner",i),value:je(_,i),tone:"muted"},fi("grid_cand",je("popups.rows.grid_raw_candidate",i),a.rawCandidate.configured?{...a.rawCandidate,text:null!==a.rawCandidate.text?_i(a.rawCandidate.text,i):null}:a.rawCandidate,i)];(a.importConfirmed.configured||a.exportConfirmed.configured||a.bothLow.configured)&&u.push({id:"grid_flags",label:je("popups.rows.grid_confirmed_flags",i),value:`${ui(a.importConfirmed.text,i,r)} / ${ui(a.exportConfirmed.text,i,r)} / ${ui(a.bothLow.text,i,r)}`,entityId:a.rawCandidate.entityId,tone:"muted"});return[{title:je("popups.sections.grid_power",i),rows:n},{title:je("popups.sections.grid_phases",i),rows:c.length>1?c:[]},{title:je("popups.sections.grid_sm",i),rows:e.showAdvancedDiagnostics?bi(u):[]}]}(t,i,r,a);break;case"home":o=function(e,t,i,r){const a=e.diagnostics.home,o=e.diagnostics.grid.topology,n=[{id:"home_power",label:je("popups.rows.home_power",i),value:gi(e.home.powerW,i),entityId:t.home.powerEntity,tone:e.home.active?"ok":"normal"}];(t.home.voltageEntity||t.inverter.acVoltageFallbackEntity||null!==e.home.voltageV)&&n.push({id:"home_voltage",label:je("popups.rows.home_voltage",i),value:mi(e.home.voltageV,i),entityId:t.home.voltageEntity??t.inverter.acVoltageFallbackEntity,tone:null!==e.home.voltageV?"normal":"muted"});e.supplyModeConfigured&&n.push({id:"home_supply",label:je("popups.rows.supply_mode",i),value:e.supplyModeLabel,entityId:t.inverter.supplyEntity});a.apparentPowerVA.configured&&n.push({id:"home_va",label:je("popups.rows.home_apparent",i),value:"valid"===a.apparentPowerVA.measurement.status&&null!==a.apparentPowerVA.measurement.value?`${Math.round(a.apparentPowerVA.measurement.value)} VA`:r,entityId:a.apparentPowerVA.entityId});a.loadPercent.configured&&n.push({id:"home_load_pct",label:je("popups.rows.home_load_pct",i),value:"valid"===a.loadPercent.measurement.status&&null!==a.loadPercent.measurement.value?`${Math.round(a.loadPercent.measurement.value)}%`:r,entityId:a.loadPercent.entityId});const s=[yi("home_l1",je("popups.rows.home_l1_power",i),a.phaseL1PowerW,gi,i)];"split_phase"!==o&&"three_phase"!==o||s.push(yi("home_l2",je("popups.rows.home_l2_power",i),a.phaseL2PowerW,gi,i));"three_phase"===o&&s.push(yi("home_l3",je("popups.rows.home_l3_power",i),a.phaseL3PowerW,gi,i));return[{title:je("popups.sections.home_load",i),rows:n},{title:je("popups.sections.home_phases",i),rows:bi(s)}]}(t,i,r,a);break;case"inverter":o=function(e,t,i){const r=e.diagnostics.inverter,a=[{id:"inv_status",label:je("popups.rows.inverter_status",i),value:e.inverterStatusLabel,entityId:t.inverter.statusEntity,tone:"fault"===e.inverterStatus?"fault":"running"===e.inverterStatus?"ok":"offline"===e.inverterStatus?"muted":"normal"}];e.supplyModeConfigured&&a.push({id:"inv_supply",label:je("popups.rows.supply_mode",i),value:e.supplyModeLabel,entityId:t.inverter.supplyEntity});const o=bi([t.inverter.pvTempEntity?{id:"t_pv",label:je("popups.rows.pv_temp",i),value:vi(e.temperatures.pv,i),entityId:t.inverter.pvTempEntity}:null,t.inverter.inverterTempEntity?{id:"t_inv",label:je("popups.rows.inverter_temp",i),value:vi(e.temperatures.inverter,i),entityId:t.inverter.inverterTempEntity}:null,t.inverter.transformerTempEntity?{id:"t_xfmr",label:je("popups.rows.transformer_temp",i),value:vi(e.temperatures.transformer,i),entityId:t.inverter.transformerTempEntity}:null,t.inverter.ambientTempEntity?{id:"t_amb",label:je("popups.rows.ambient_temp",i),value:vi(e.temperatures.ambient,i),entityId:t.inverter.ambientTempEntity}:null]),n=e.showAdvancedDiagnostics,s=yi("rated_w",je("popups.rows.rated_power",i),r.ratedPowerW,gi,i),d=n?bi([yi("bus_pos",je("popups.rows.bus_pos",i),r.busPosVoltageV,mi,i),yi("bus_neg",je("popups.rows.bus_neg",i),r.busNegVoltageV,mi,i),s]):[],l=[...n?[]:[s],fi("serial",je("popups.rows.serial_number",i),r.serialNumber,i),fi("firmware",je("popups.rows.firmware",i),r.firmwareVersion,i)];if(n&&r.hardwareInfo){const e=[r.hardwareInfo.hwverM1?`M1:${r.hardwareInfo.hwverM1}`:null,r.hardwareInfo.hwverM2?`M2:${r.hardwareInfo.hwverM2}`:null,r.hardwareInfo.hwverS1?`S1:${r.hardwareInfo.hwverS1}`:null,r.hardwareInfo.libver?`Lib:${r.hardwareInfo.libver}`:null].filter(Boolean);e.length>0&&l.push({id:"hw_info",label:je("popups.rows.hw_versions",i),value:e.join(" "),entityId:t.inverter.firmwareEntity,tone:"muted"})}return[{title:je("popups.sections.summary",i),rows:a},{title:je("popups.sections.temperatures",i),rows:o},{title:je("popups.sections.dc_bus",i),rows:d},{title:je("popups.sections.device_info",i),rows:bi(l)}]}(t,i,r);break;case"alarm":o=function(e,t,i,r){const a=e.alarm,o=e.showAdvancedDiagnostics,n="on"===a.liveAlarmActive,s=[{id:"alm_live",label:je("popups.rows.alarm_status",i),value:a.displayLabel,entityId:t.inverter.alarmActiveEntity,tone:n?"fault":"off"===a.liveAlarmActive?"ok":"warn"},{id:"alm_summary",label:je("popups.rows.alarm_summary",i),value:li(a.alarmSummary,i),entityId:t.inverter.alarmSummaryEntity??t.inverter.alarmActiveEntity,tone:n?"fault":"normal"}];if(a.alarmClassification&&a.alarmClassification!==a.liveAlarmActive&&(n||o)){const e=function(e,t){return si(`popups.classifications.${di(e)}`,t)??e}(a.alarmClassification,i);s.push({id:"alm_class",label:je("popups.rows.alarm_classification",i),value:e,entityId:t.inverter.alarmActiveEntity,note:o&&e!==a.alarmClassification?`${je("popups.rows.raw_identifier_prefix",i)}: ${a.alarmClassification}`:void 0,multiline:!0})}!t.inverter.alarmCodeEntity&&void 0===a.alarmCode||!n&&!o||s.push({id:"alm_code",label:je("popups.rows.alarm_code",i),value:a.alarmCode??r,entityId:t.inverter.alarmCodeEntity,note:a.reliabilityWarning?pi(a.reliabilityWarning,i):void 0,multiline:!0});const d=[];if(o){if((t.inverter.alarmDisagreementEntity||a.sourceDisagreement)&&d.push({id:"alm_disagree",label:je("popups.rows.alarm_disagreement",i),value:a.sourceDisagreement?je("popups.states.disagreement_yes",i):je("popups.states.disagreement_no",i),entityId:t.inverter.alarmDisagreementEntity,tone:a.sourceDisagreement?"warn":"ok",multiline:a.sourceDisagreement}),a.disagreementReasons.length>0){const e=a.disagreementReasons.map(e=>function(e,t){return si(`popups.disagreement_reasons.${di(e)}`,t)??e}(e,i)),r=e.some((e,t)=>e!==a.disagreementReasons[t]);d.push({id:"alm_reasons",label:je("popups.rows.alarm_disagreement_reasons",i),value:e.join("; "),entityId:t.inverter.alarmDisagreementEntity,tone:"warn",note:r?`${je("popups.rows.raw_identifier_prefix",i)}: ${a.disagreementReasons.join(", ")}`:void 0,multiline:!0})}if(void 0!==a.rawFaultAlarm||void 0!==a.alarmWord3Raw){const e=[void 0!==a.rawFaultAlarm?`fault_alarm=${a.rawFaultAlarm}`:null,void 0!==a.rawAlarmFlag?`flag=${a.rawAlarmFlag}`:null,void 0!==a.alarmWord3Raw?`word3=${String(a.alarmWord3Raw)}`:null].filter(Boolean);d.push({id:"alm_raw",label:je("popups.rows.alarm_raw_bits",i),value:e.join(" | "),entityId:t.inverter.alarmActiveEntity,tone:"muted",multiline:!0})}}const l=[];if(o&&(t.inverter.faultCountEntity&&l.push({id:"hist_cnt",label:je("popups.rows.fault_count",i),value:"valid"===a.faultRecordCount.status&&null!==a.faultRecordCount.value?String(Math.round(a.faultRecordCount.value)):r,entityId:t.inverter.faultCountEntity,tone:"muted"}),t.inverter.faultPointerEntity&&l.push({id:"hist_ptr",label:je("popups.rows.fault_pointer",i),value:"valid"===a.faultRecordPointer.status&&null!==a.faultRecordPointer.value?String(Math.round(a.faultRecordPointer.value)):r,entityId:t.inverter.faultPointerEntity,tone:"muted"}),a.historicalFaultText&&l.push({id:"hist_text",label:je("popups.rows.historical_fault_text",i),value:a.historicalFaultText,entityId:t.inverter.alarmCodeEntity??t.inverter.alarmActiveEntity,tone:"muted",multiline:!0}),a.historicalFaultLatest&&l.push({id:"hist_raw",label:je("popups.rows.historical_fault_raw",i),value:a.historicalFaultLatest,entityId:t.inverter.alarmCodeEntity,tone:"muted",multiline:!0}),a.historicalFaultText||a.historicalFaultLatest||a.historicalProvenance||void 0!==a.isReconstructedFromLiveTelemetry)){const e=a.isReconstructedFromLiveTelemetry||!1===a.readsInverterFaultMemory?je("popups.states.provenance_reconstructed",i):je("popups.states.provenance_nonblocking",i),t=a.historicalProvenance?pi(a.historicalProvenance,i):void 0,r=a.historicalProvenance&&t&&t!==a.historicalProvenance?`${je("popups.rows.raw_identifier_prefix",i)}: ${a.historicalProvenance}`:void 0;l.push({id:"hist_prov",label:je("popups.rows.historical_provenance",i),value:t?`${t} — ${e}`:e,note:r,tone:"muted",multiline:!0})}return[{title:je("popups.sections.alarm_live",i),rows:s},{title:je("popups.sections.alarm_diagnostics",i),rows:d},{title:je("popups.sections.alarm_history",i),rows:l}]}(t,i,r,a)}const n=o.filter(e=>e.rows.length>0);return 0===n.length&&n.push({title:je("popups.sections.summary",r),rows:[{id:"empty",label:je(`nodes.${e}`,r),value:je("popups.empty",r),tone:"muted"}]}),{target:e,title:je(`popups.titles.${e}`,r),closeAriaLabel:je("popups.close",r),moreInfoAriaLabel:je("popups.open_more_info",r),sections:n}}let Ei=1;class xi extends ne{constructor(){super(...arguments),this._uid=String(Ei++),this._gridSmTick=0,this._dirtySkipCount=0,this._dirtySkipTotalMs=0,this._activeUpdateCount=0,this._activeUpdateTotalMs=0,this._activeUpdateLastMs=0,this._svgMountCount=0}static{this.properties={hass:{attribute:!1},_validation:{state:!0},_gridSmTick:{state:!0}}}static{this.styles=o`
    :host {
      display: block;
      width: 100%;
      height: 100%;
      box-sizing: border-box;
    }
    ha-card.uif-card {
      box-sizing: border-box;
      position: relative;
      padding: 0;
      margin: 0;
      width: 100%;
      height: 100%;
      aspect-ratio: 1 / 1;
      border-radius: 28px;
      overflow: hidden;
      display: flex;
      align-items: center;
      justify-content: center;
      background: none;
      background-color: rgba(7, 10, 12, 0.96);
      background-image: radial-gradient(
        circle at 50% 40%,
        rgba(160, 220, 230, 0.35) 0%,
        rgba(10, 16, 18, 0.92) 55%,
        rgba(7, 10, 12, 0.96) 100%
      );
      background-repeat: no-repeat;
      background-size: cover;
      --ha-card-background: rgba(0, 0, 0, 0);
      --card-background-color: rgba(0, 0, 0, 0);
      box-shadow: 0 10px 24px rgba(0, 0, 0, 0.35);
      font-family: system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
    }
    .uif-svg-stage {
      width: 100%;
      height: 100%;
      min-width: 0;
      min-height: 0;
      display: flex;
      align-items: center;
      justify-content: center;
    }
    svg.uif-svg {
      width: 100%;
      height: 100%;
      max-width: 100%;
      max-height: 100%;
      display: block;
      shape-rendering: geometricPrecision;
      text-rendering: geometricPrecision;
    }
    .uif-label-v {
      fill: rgba(255, 255, 255, 0.66);
      font-size: 4.8px;
      font-weight: 900;
    }
    .uif-label-p {
      font-size: 4.4px;
      font-weight: 900;
    }
    .uif-soc-text {
      font-size: 5.2px;
      font-weight: 900;
    }
    .uif-hub-ring {
      animation: dcPulse var(--dc-dur, 2.8s) ease-in-out infinite;
    }
    .uif-pv-icon.is-active {
      animation: pulseSoft 3.6s ease-in-out infinite;
    }
    rect.is-active {
      animation: pulseFill 3.2s ease-in-out infinite;
    }
    circle.is-alarm {
      animation: alarmBlink 0.9s infinite;
    }
    path.is-alarm {
      animation: alarmBlinkStroke 0.9s infinite;
    }
    .uif-hit-target {
      fill: transparent;
      opacity: 0.001;
      cursor: pointer;
      outline: none;
      -webkit-tap-highlight-color: transparent;
    }
    .uif-hit-target:focus-visible {
      opacity: 1;
      stroke: rgba(255, 255, 255, 0.55);
      stroke-width: 0.7;
    }
    .uif-hit-target[data-hit-target='alarm']:focus-visible {
      stroke: none;
    }
    .uif-hit-target[data-hit-target='alarm']:not(.is-debug):focus-visible {
      opacity: 0.001;
    }
    .uif-alarm-focus-ring {
      fill: none;
      stroke: none;
      opacity: 0;
      pointer-events: none;
    }
    .uif-hit-target[data-hit-target='alarm']:focus-visible + .uif-alarm-focus-ring {
      opacity: 1;
      stroke: rgba(255, 255, 255, 0.55);
      stroke-width: 0.7;
    }
    .uif-hit-target.is-debug {
      fill: rgba(255, 0, 0, 0.45);
      opacity: 1;
    }
    .uif-hit-target.is-disabled {
      cursor: default;
    }
    /* Built-in native top-layer <dialog> matching HA-10-R2 dark popup styling */
    dialog.uif-popup-dialog {
      border: 1px solid rgba(255, 255, 255, 0.12);
      border-radius: 26px;
      padding: 0;
      margin: auto;
      width: min(440px, calc(100vw - 24px));
      max-width: min(440px, calc(100vw - 24px));
      max-height: min(76vh, 620px);
      background: rgba(15, 20, 24, 0.96);
      color: rgba(255, 255, 255, 0.92);
      box-shadow: 0 18px 48px rgba(0, 0, 0, 0.65);
      overflow: hidden;
      font-family: system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
    }
    dialog.uif-popup-dialog::backdrop {
      background: rgba(4, 7, 10, 0.72);
      backdrop-filter: blur(4px);
    }
    .uif-popup-surface {
      display: flex;
      flex-direction: column;
      max-height: min(76vh, 620px);
    }
    .uif-popup-header {
      display: flex;
      align-items: center;
      justify-content: center;
      position: relative;
      padding: 14px 44px 12px 16px;
      border-bottom: 1px solid rgba(255, 255, 255, 0.08);
      background: rgba(15, 20, 24, 0.98);
    }
    .uif-popup-title {
      margin: 0;
      font-size: 1.05rem;
      font-weight: 800;
      color: #ffffff;
      text-align: center;
    }
    .uif-popup-close {
      position: absolute;
      right: 12px;
      top: 50%;
      transform: translateY(-50%);
      width: 32px;
      height: 32px;
      border-radius: 999px;
      border: 1px solid rgba(255, 255, 255, 0.14);
      background: rgba(255, 255, 255, 0.06);
      color: rgba(255, 255, 255, 0.9);
      font-size: 14px;
      font-weight: 700;
      cursor: pointer;
      display: flex;
      align-items: center;
      justify-content: center;
    }
    .uif-popup-close:hover,
    .uif-popup-close:focus-visible {
      background: rgba(255, 255, 255, 0.16);
      outline: 2px solid #2aa7c7;
      outline-offset: 1px;
    }
    .uif-popup-body {
      padding: 12px 16px 16px 16px;
      overflow-y: auto;
      overflow-x: hidden;
      display: flex;
      flex-direction: column;
      gap: 12px;
      scrollbar-width: thin;
      scrollbar-color: rgba(148, 163, 184, 0.42) rgba(255, 255, 255, 0.04);
    }
    .uif-popup-body::-webkit-scrollbar {
      width: 8px;
      height: 8px;
    }
    .uif-popup-body::-webkit-scrollbar-track {
      background: rgba(255, 255, 255, 0.04);
      border-radius: 999px;
    }
    .uif-popup-body::-webkit-scrollbar-thumb {
      background: rgba(148, 163, 184, 0.36);
      border-radius: 999px;
      border: 2px solid transparent;
      background-clip: content-box;
    }
    .uif-popup-body::-webkit-scrollbar-thumb:hover {
      background: rgba(148, 163, 184, 0.58);
      border: 2px solid transparent;
      background-clip: content-box;
    }
    .uif-popup-section-title {
      font-size: 0.75rem;
      font-weight: 800;
      text-transform: uppercase;
      letter-spacing: 0.05em;
      color: rgba(160, 220, 230, 0.85);
      margin-bottom: 6px;
      padding-left: 4px;
    }
    .uif-popup-list {
      background: rgba(255, 255, 255, 0.04);
      border-radius: 18px;
      overflow: hidden;
      border: 1px solid rgba(255, 255, 255, 0.06);
    }
    .uif-popup-row {
      box-sizing: border-box;
      width: 100%;
      padding: 10px 14px;
      border: none;
      border-bottom: 1px solid rgba(255, 255, 255, 0.06);
      background: transparent;
      color: inherit;
      text-align: left;
      font: inherit;
      display: flex;
      flex-direction: column;
      gap: 4px;
      min-width: 0;
    }
    .uif-popup-row:last-child {
      border-bottom: none;
    }
    button.uif-popup-row.is-interactive {
      cursor: pointer;
    }
    button.uif-popup-row.is-interactive:hover,
    button.uif-popup-row.is-interactive:focus-visible {
      background: rgba(255, 255, 255, 0.08);
      outline: none;
    }
    .uif-popup-main {
      display: flex;
      justify-content: space-between;
      align-items: center;
      gap: 12px;
      width: 100%;
      min-width: 0;
    }
    .uif-popup-row[data-multiline='true'] .uif-popup-main {
      flex-direction: column;
      align-items: flex-start;
      gap: 4px;
    }
    .uif-popup-row[data-multiline='true'] .uif-popup-val {
      text-align: left;
      font-size: 0.82rem;
      line-height: 1.4;
      width: 100%;
    }
    .uif-popup-label {
      font-size: 0.84rem;
      color: rgba(255, 255, 255, 0.78);
      min-width: 0;
      overflow-wrap: anywhere;
      word-break: break-word;
    }
    .uif-popup-val {
      font-size: 0.88rem;
      font-weight: 700;
      color: rgba(255, 255, 255, 0.94);
      text-align: right;
      min-width: 0;
      overflow-wrap: anywhere;
      word-break: break-word;
    }
    .uif-popup-val[data-tone='ok'] {
      color: #34d3c6;
    }
    .uif-popup-val[data-tone='warn'] {
      color: #f5a623;
    }
    .uif-popup-val[data-tone='fault'] {
      color: #ff453a;
    }
    .uif-popup-val[data-tone='muted'] {
      color: rgba(255, 255, 255, 0.62);
      font-weight: 600;
    }
    .uif-popup-note {
      font-size: 0.74rem;
      color: rgba(255, 214, 10, 0.82);
      line-height: 1.3;
      min-width: 0;
      overflow-wrap: anywhere;
      word-break: break-word;
    }
    .uif-error-overlay {
      box-sizing: border-box;
      width: 100%;
      height: 100%;
      padding: 20px;
      display: flex;
      flex-direction: column;
      justify-content: center;
      color: rgba(255, 255, 255, 0.92);
    }
    .uif-error-title {
      font-weight: 800;
      font-size: 1rem;
      margin-bottom: 10px;
      color: #ff6b63;
    }
    .uif-error-body {
      padding: 12px;
      border-radius: 14px;
      font-size: 0.85rem;
      background: rgba(255, 59, 48, 0.18);
      border: 1px solid rgba(255, 59, 48, 0.55);
    }
    .uif-loading {
      width: 100%;
      height: 100%;
      display: flex;
      align-items: center;
      justify-content: center;
      color: rgba(255, 255, 255, 0.65);
      font-weight: 700;
    }
    @keyframes pulseSoft {
      0%, 100% { opacity: 0.6; }
      50% { opacity: 0.95; }
    }
    @keyframes pulseFill {
      0%, 100% { opacity: 0.45; }
      50% { opacity: 0.8; }
    }
    @keyframes dcPulse {
      0%, 100% {
        stroke-width: var(--dc-sw-min, 1.1);
        stroke-opacity: var(--dc-op-min, 0.5);
      }
      50% {
        stroke-width: var(--dc-sw-max, 1.2);
        stroke-opacity: var(--dc-op-max, 0.85);
      }
    }
    @keyframes alarmBlink {
      0%, 100% {
        opacity: 0.25;
        stroke-width: 0.8;
        filter: drop-shadow(0 0 0px #ff3b30);
      }
      50% {
        opacity: 1;
        stroke-width: 1.6;
        filter: drop-shadow(0 0 6px #ff3b30);
      }
    }
    @keyframes alarmBlinkStroke {
      0%, 100% {
        opacity: 0.35;
        filter: drop-shadow(0 0 0px #ff3b30);
      }
      50% {
        opacity: 1;
        filter: drop-shadow(0 0 6px #ff3b30);
      }
    }
    @media (prefers-reduced-motion: reduce) {
      .uif-hub-ring,
      .uif-pv-icon.is-active,
      rect.is-active,
      circle.is-alarm,
      path.is-alarm {
        animation: none !important;
      }
    }
  `}get hass(){return this._hass}set hass(e){const t="undefined"!=typeof performance?performance.now():0,i=this._hass;this._hass=e;const r=this.computeSubscribedFingerprint(e);if(void 0!==r&&void 0!==this._lastHassFingerprint&&r===this._lastHassFingerprint){const e=("undefined"!=typeof performance?performance.now():0)-t;return this._dirtySkipCount+=1,void(this._dirtySkipTotalMs+=e)}this._lastHassFingerprint=r,this.syncEntityMapAndSm(!1),this.syncSvgPresentation(),this.requestUpdate("hass",i);const a=("undefined"!=typeof performance?performance.now():0)-t;this._activeUpdateCount+=1,this._activeUpdateTotalMs+=a,this._activeUpdateLastMs=a}static getConfigElement(){return document.createElement("universal-inverter-flow-editor")}static getStubConfig(e){const t=Ze(e);return t.length>0?{type:de,mode:"adapter",adapter_instance:t[0].instancePrefix,appearance:{show_flow_centerline:!1,popup_mode:"builtin"}}:{type:de,mode:"manual",grid:{confirmation_mode:"frontend_hysteresis"},appearance:{show_flow_centerline:!1,popup_mode:"builtin"}}}setConfig(e){if(!e||"object"!=typeof e||Array.isArray(e))throw new Error("Configuration must be an object.");this._rawConfig=structuredClone(e),this._validation=We(this._rawConfig),this._lastHassFingerprint=void 0,this.syncEntityMapAndSm(!0),"builtin"!==this._validation.normalized.appearance.popup_mode&&this._popupDialog?.close(),this.syncSvgPresentation(),this.requestUpdate()}getCardSize(){return 7}getGridOptions(){return{columns:12,min_columns:4,max_columns:12,rows:"auto",min_rows:4}}connectedCallback(){super.connectedCallback(),this.syncEntityMapAndSm(!0),this._svgRefs&&!this._animator&&this._validation?.valid&&(this._animator=new Qt(this._svgRefs,this._validation.normalized),this._animator.attach(this)),this.ensurePersistentSvgMounted(),this.syncSvgPresentation(),this.requestUpdate()}disconnectedCallback(){super.disconnectedCallback(),this._gridSm&&(this._gridSm.dispose(),this._gridSm=void 0),this._lastGridSmSignature=void 0,kt.unpublish(this._uid),this._animator&&(this._animator.dispose(),this._animator=void 0),this._popupDialog&&(this._popupDialog.dispose(),this._popupDialog=void 0),this._lastGridSnapshot=void 0}getCardUid(){return this._uid}getValidationResult(){return this._validation}getResolvedEntityMap(){return this._entityMap}getViewModel(){if(!this._validation?.valid||!this._entityMap)return;const e=He(this._validation.normalized.language,this._hass?.locale);return At(this._validation.normalized,this._entityMap,this._hass,e,this._lastGridSnapshot)}getAnimatorMetrics(){return this._animator?.getDebugMetrics()}getOpenPopupTarget(){return this._popupDialog?.getOpenTarget()}closePopup(){this._popupDialog?.close()}setAnimationPhaseForTest(e){this._animator?.setPhaseForTest(e)}getPerformanceMetrics(){return{dirtySkipCount:this._dirtySkipCount,dirtySkipAvgMs:this._dirtySkipCount>0?this._dirtySkipTotalMs/this._dirtySkipCount:0,activeUpdateCount:this._activeUpdateCount,activeUpdateAvgMs:this._activeUpdateCount>0?this._activeUpdateTotalMs/this._activeUpdateCount:0,activeUpdateLastMs:this._activeUpdateLastMs,svgMountCount:this._svgMountCount}}dispatchMoreInfo(e){this.dispatchEvent(new CustomEvent("hass-more-info",{detail:{entityId:e},bubbles:!0,composed:!0}))}handleHitTarget(e){const t=this._validation?.normalized.appearance.popup_mode??"builtin",i=this.resolvePrimaryEntityForHit(e);if("none"===t)return;if(this.dispatchEvent(new CustomEvent("uif-hit-target",{detail:{target:e,primaryEntityId:i,popupMode:t},bubbles:!0,composed:!0})),"more_info"===t)return void(i&&this.dispatchMoreInfo(i));const r=this._lastViewModel??this.getViewModel();if(!r||!this._entityMap||!this._popupDialog)return;const a=this._svgRefs?.hitCircles[e]??null;this._popupDialog.open(wi(e,r,this._entityMap),a)}resolvePrimaryEntityForHit(e){const t=this._entityMap;if(t)switch(e){case"solar":return t.solar.powerEntity;case"grid":return t.grid.signedPowerEntity??t.grid.powerEntity??t.grid.importPowerEntity;case"battery":return t.battery.powerEntity??t.battery.socEntity;case"home":return t.home.powerEntity;case"inverter":return t.inverter.statusEntity??t.inverter.supplyEntity;case"alarm":return t.inverter.alarmActiveEntity??t.inverter.alarmSummaryEntity}}computeSubscribedFingerprint(e){if(!e?.states||!this._entityMap)return;const t=e.locale?.language??"",i=e.config?.unit_system?.temperature??"",r=[this._validation?.normalized.mode??"",t,i];for(const t of this._entityMap.subscribedEntities){const i=e.states[t],a=i?.attributes?.unit_of_measurement??"",o=i?.attributes?.phase_topology??"",n=i?.attributes?.export_supported??"";r.push(`${t}=${i?.state??"∅"}|${String(a)}|${String(o)}|${String(n)}`)}return r.join(";")}syncEntityMapAndSm(e){if(!this._validation||!this._validation.valid)return this._gridSm&&(this._gridSm.dispose(),this._gridSm=void 0,this._lastGridSnapshot=void 0),this._lastGridSmSignature=void 0,kt.unpublish(this._uid),void(this._entityMap=void 0);const t=this._validation.normalized;if(this._entityMap="adapter"===t.mode?et(t,this._hass):tt(t),"frontend_hysteresis"===this._entityMap.gridConfirmationOwner){const e=St(t,this._entityMap),i=void 0===this._lastGridSmSignature||this._lastGridSmSignature!==e,r=e=>{this._lastGridSnapshot=e,this._gridSmTick+=1,this._lastGridSmSignature&&kt.publish(this._uid,this._lastGridSmSignature,e),this.syncSvgPresentation()};this._gridSm?i&&(this._gridSm.reconfigure({hysteresis:this._entityMap.hystParams,idleThresholdW:t.appearance.idle_threshold_w,onTransition:r}),this._lastGridSmSignature=e):(this._gridSm=new Pt({hysteresis:this._entityMap.hystParams,idleThresholdW:t.appearance.idle_threshold_w,onTransition:r}),this._lastGridSmSignature=e);const a=_t(this._hass,{powerMode:this._entityMap.grid.powerMode,powerEntity:this._entityMap.grid.powerEntity,powerUnit:this._entityMap.grid.powerUnit,importPowerEntity:this._entityMap.grid.importPowerEntity,exportPowerEntity:this._entityMap.grid.exportPowerEntity,directionEntity:this._entityMap.grid.directionEntity,exportSupported:this._entityMap.exportSupported}),o=mt(this._hass,{supplyModeType:this._entityMap.inverter.supplyModeType,supplyEntity:this._entityMap.inverter.supplyEntity,inverterValues:this._entityMap.inverter.inverterValues,bypassValues:this._entityMap.inverter.bypassValues});this._lastGridSnapshot=this._gridSm.update(a,o),this._lastGridSmSignature&&kt.publish(this._uid,this._lastGridSmSignature,this._lastGridSnapshot)}else this._gridSm?(this._gridSm.dispose(),this._gridSm=void 0,this._lastGridSnapshot=void 0,this._lastGridSmSignature=void 0,kt.unpublish(this._uid)):(this._lastGridSmSignature=void 0,kt.unpublish(this._uid))}ensurePersistentSvgMounted(){const e=this.renderRoot?.querySelector(".uif-svg-stage");if(!e||!this._validation?.valid)return;this._svgRefs||(this._svgRefs=ti(this._uid,e=>this.handleHitTarget(e)),this._svgMountCount+=1),this._svgRefs.rootSvg.parentElement!==e&&e.appendChild(this._svgRefs.rootSvg),this._animator||(this._animator=new Qt(this._svgRefs,this._validation.normalized),this.isConnected&&this._animator.attach(this));const t=this.renderRoot?.querySelector("ha-card.uif-card");t&&(this._popupDialog||(this._popupDialog=new ni({onMoreInfo:e=>this.dispatchMoreInfo(e)})),this._popupDialog.element.parentElement!==t&&t.appendChild(this._popupDialog.element))}syncSvgPresentation(){if(!this._validation?.valid||!this._svgRefs)return;const e=this.getViewModel();if(!e)return;this._lastViewModel=e,oi(this._svgRefs,e,this._entityMap,this._validation.normalized.appearance.throughput_max_w,this._validation.normalized.advanced.debug_hit),this._animator?.syncFromViewModel(e,this._validation.normalized);const t="none"===e.popupMode;for(const e of Object.values(this._svgRefs.hitCircles))e.classList.toggle("is-disabled",t),e.setAttribute("tabindex",t?"-1":"0"),t?e.setAttribute("aria-disabled","true"):e.removeAttribute("aria-disabled");const i=this._popupDialog?.getOpenTarget();i&&this._entityMap&&this._popupDialog?.update(wi(i,e,this._entityMap))}updated(){this.ensurePersistentSvgMounted(),this.syncSvgPresentation()}render(){this._gridSmTick,this._lastViewModel;const e=this._validation,t=He(e?.normalized.language,this._hass?.locale);return e?e.valid?U`
      <ha-card class="uif-card">
        <div class="uif-svg-stage"></div>
        ${G}
      </ha-card>
    `:U`
        <ha-card class="uif-card">
          <div class="uif-error-overlay">
            <div class="uif-error-title">${je("card.config_error",t)}</div>
            <div class="uif-error-body">
              ${e.errors.map(e=>U`<div>${ze(e,t)}</div>`)}
            </div>
          </div>
        </ha-card>
      `:U`
        <ha-card class="uif-card">
          <div class="uif-loading">${je("card.loading",t)}</div>
        </ha-card>
      `}}function $i(e){if(Array.isArray(e))return e.map(e=>$i(e));if(null!==e&&"object"==typeof e){const t={};for(const[i,r]of Object.entries(e))void 0!==r&&(t[i]=$i(r));return t}return e}function Ai(e,t){let i=e;for(const e of t){if(null===i||"object"!=typeof i||Array.isArray(i))return;i=i[e]}return i}function Si(e){return null!==e&&"object"==typeof e&&!Array.isArray(e)}function Ci(e,t,i){const r=$i(e);if(0===t.length)return r;const a=[];let o=r;for(let e=0;e<t.length-1;e++){const n=t[e];if(!Si(o[n])){if(void 0===i)return r;o[n]={}}a.push({parent:o,key:n}),o=o[n]}const n=t[t.length-1];if(void 0===i||"string"==typeof i&&""===i.trim()){delete o[n];for(let e=a.length-1;e>=0;e--){const t=a[e],i=t.parent[t.key];if(!Si(i)||0!==Object.keys(i).length)break;delete t.parent[t.key]}}else o[n]=$i(i);return r}function ki(e,t,i){let r=Ci(e,["mode"],t);if("adapter"===t){!("string"==typeof r.adapter_instance?r.adapter_instance.trim():"")&&i&&(r=Ci(r,["adapter_instance"],i))}return r}function Ii(e,t){if(Object.is(e,t))return!0;if(null===e||null===t||typeof e!=typeof t)return!1;if(Array.isArray(e)||Array.isArray(t)){if(!Array.isArray(e)||!Array.isArray(t)||e.length!==t.length)return!1;for(let i=0;i<e.length;i++)if(!Ii(e[i],t[i]))return!1;return!0}if("object"==typeof e&&"object"==typeof t){const i=e,r=t,a=Object.keys(i).filter(e=>void 0!==i[e]),o=Object.keys(r).filter(e=>void 0!==r[e]);if(a.length!==o.length)return!1;for(const e of a){if(!Object.prototype.hasOwnProperty.call(r,e))return!1;if(!Ii(i[e],r[e]))return!1}return!0}return!1}function Pi(e,t,i){if("generic"===e)return!0;const r=t.trim().toLowerCase(),a=i.trim().toLowerCase();switch(e){case"power":return"power"===r||"w"===a||"kw"===a||"mw"===a;case"voltage":return"voltage"===r||"v"===a||"mv"===a||"kv"===a;case"current":return"current"===r||"a"===a||"ma"===a;case"soc":return"battery"===r||"%"===a;case"temperature":return"temperature"===r||"°c"===a||"°f"===a||"c"===a||"f"===a||"k"===a;case"apparent_power":return"apparent_power"===r||"va"===a||"kva"===a;case"percent":return"%"===a}}function Ti(e,t,i,r="generic"){const a=e?.states??{},o=new Set(t),n=[],s=new Set;for(const[e,t]of Object.entries(a)){const i=e.indexOf("."),a=i>0?e.slice(0,i):"";if(!o.has(a))continue;s.add(e);const d=String(t?.state??""),l="unavailable"===d||"unknown"===d,p=t?.attributes??{},c="string"==typeof p.unit_of_measurement?p.unit_of_measurement:"",_="string"==typeof p.device_class?p.device_class:"",u=Pi(r,_,c);n.push({entityId:e,friendlyName:"string"==typeof p.friendly_name&&p.friendly_name.trim()?p.friendly_name.trim():e,domain:a,state:d,unit:c,deviceClass:_,unavailable:l,missingFromHass:!1,compatible:u,compatibilityRank:"generic"===r||u?0:1})}const d="string"==typeof i?i.trim():"";if(d&&!s.has(d)){const e=d.indexOf("."),t=e>0?d.slice(0,e):"sensor";n.push({entityId:d,friendlyName:d,domain:t,state:"unavailable",unit:"",deviceClass:"",unavailable:!0,missingFromHass:!0,compatible:!0,compatibilityRank:0})}return n.sort((e,t)=>{if(e.entityId===d&&t.entityId!==d)return-1;if(t.entityId===d&&e.entityId!==d)return 1;if(e.compatibilityRank!==t.compatibilityRank)return e.compatibilityRank-t.compatibilityRank;const i=e.friendlyName.localeCompare(t.friendlyName);return 0!==i?i:e.entityId.localeCompare(t.entityId)}),n}let Mi=null;function Ni(){if("undefined"==typeof customElements)return{hasHaSelector:!1,hasHaEntityPicker:!1,mode:"fallback"};const e=Boolean(customElements.get("ha-selector")),t=Boolean(customElements.get("ha-entity-picker"));return{hasHaSelector:e,hasHaEntityPicker:t,mode:e?"ha-selector":t?"ha-entity-picker":"fallback"}}async function Ri(){const e=Ni();if(e.hasHaSelector)return e;if("undefined"==typeof window)return e;const t=window;return"function"==typeof t.loadCardHelpers&&(Mi||(Mi=t.loadCardHelpers().then(()=>{}).catch(()=>{})),await Mi),Ni()}function Li(e,t){const i="string"==typeof t?t.trim():"";if(!i)return"empty";const r=e?.states?.[i];return r?"unavailable"===r.state?"unavailable":"unknown"===r.state?"unknown":"ok":e?"missing":"ok"}const Fi="universal-inverter-flow-editor",Di=["general","solar","battery","grid","home","inverter","appearance","advanced"],Vi=new Set(["type","mode","title","language","adapter_instance","overrides","solar","battery","grid","home","inverter","appearance","advanced"]);class Oi extends ne{constructor(){super(...arguments),this._config={type:"custom:universal-inverter-flow",mode:"adapter"},this._expanded={general:!0,solar:!1,battery:!1,grid:!1,home:!1,inverter:!1,appearance:!1,advanced:!1},this._openPickerKey=null,this._pickerSearch={},this._pickerMode="fallback"}static{this.properties={hass:{attribute:!1},_config:{state:!0},_expanded:{state:!0},_openPickerKey:{state:!0},_pickerSearch:{state:!0},_pickerMode:{state:!0}}}static{this.styles=o`
    :host {
      display: block;
      box-sizing: border-box;
      width: 100%;
      max-width: 100%;
      overflow-x: clip;
      color: var(--primary-text-color, #e6edf3);
      font-family: var(--paper-font-body1_-_font-family, system-ui, -apple-system, sans-serif);
      font-size: 13px;
      line-height: 1.4;
    }

    *,
    *::before,
    *::after {
      box-sizing: border-box;
    }

    .editor-root {
      display: flex;
      flex-direction: column;
      gap: 10px;
      width: 100%;
    }

    .summary-banner {
      display: flex;
      flex-direction: column;
      gap: 6px;
      padding: 10px 12px;
      border-radius: 10px;
      border: 1px solid var(--divider-color, rgba(255, 255, 255, 0.14));
      background: var(--secondary-background-color, rgba(255, 255, 255, 0.04));
      font-size: 12px;
    }

    .summary-banner.status-ok {
      border-color: var(--success-color, rgba(63, 185, 80, 0.55));
    }

    .summary-banner.status-warn {
      border-color: var(--warning-color, rgba(210, 153, 34, 0.7));
    }

    .summary-banner.status-error {
      border-color: var(--error-color, rgba(248, 81, 73, 0.85));
    }

    .summary-header {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      justify-content: space-between;
      gap: 8px;
      font-weight: 600;
    }

    .badge {
      display: inline-flex;
      align-items: center;
      gap: 4px;
      padding: 2px 8px;
      border-radius: 999px;
      font-size: 11px;
      font-weight: 600;
      border: 1px solid var(--divider-color, rgba(255, 255, 255, 0.16));
      background: var(--card-background-color, rgba(0, 0, 0, 0.18));
    }

    .badge.ok {
      color: var(--success-color, #3fb950);
    }

    .badge.warn {
      color: var(--warning-color, #d29922);
    }

    .badge.error {
      color: var(--error-color, #f85149);
    }

    .issue-list {
      margin: 0;
      padding-left: 18px;
      display: flex;
      flex-direction: column;
      gap: 3px;
      font-size: 12px;
    }

    .section-card {
      border: 1px solid var(--divider-color, rgba(255, 255, 255, 0.14));
      border-radius: 10px;
      background: var(--card-background-color, rgba(22, 27, 34, 0.72));
      overflow: visible;
    }

    .section-toggle {
      width: 100%;
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 10px;
      padding: 11px 13px;
      background: transparent;
      border: none;
      color: inherit;
      font: inherit;
      font-weight: 600;
      font-size: 13.5px;
      text-align: left;
      cursor: pointer;
      border-radius: 10px;
    }

    .section-toggle:hover {
      background: var(--secondary-background-color, rgba(255, 255, 255, 0.05));
    }

    .section-toggle:focus-visible,
    button:focus-visible,
    input:focus-visible,
    select:focus-visible {
      outline: 2px solid var(--primary-color, #58a6ff);
      outline-offset: 2px;
    }

    .section-chevron {
      font-size: 12px;
      opacity: 0.8;
      transition: transform 0.15s ease;
    }

    .section-chevron.expanded {
      transform: rotate(90deg);
    }

    .section-body {
      padding: 4px 13px 14px;
      display: flex;
      flex-direction: column;
      gap: 12px;
      border-top: 1px solid var(--divider-color, rgba(255, 255, 255, 0.1));
    }

    .section-stack {
      display: flex;
      flex-direction: column;
      gap: 12px;
    }

    .grid-2 {
      display: grid;
      grid-template-columns: repeat(2, minmax(0, 1fr));
      gap: 10px 12px;
    }

    .field {
      display: flex;
      flex-direction: column;
      gap: 4px;
      min-width: 0;
    }

    .field label,
    .field-label {
      font-size: 12px;
      font-weight: 500;
      color: var(--secondary-text-color, #9ba7b4);
    }

    input[type='text'],
    input[type='number'],
    select {
      width: 100%;
      min-width: 0;
      padding: 7px 9px;
      border-radius: 7px;
      border: 1px solid var(--divider-color, rgba(255, 255, 255, 0.2));
      background: var(--secondary-background-color, rgba(13, 17, 23, 0.85));
      color: var(--primary-text-color, #e6edf3);
      font: inherit;
      font-size: 12.5px;
    }

    input[type='range'] {
      width: 100%;
      accent-color: var(--primary-color, #58a6ff);
    }

    .checkbox-row {
      display: flex;
      align-items: center;
      gap: 8px;
      padding: 6px 2px;
      cursor: pointer;
      font-size: 12.5px;
    }

    .checkbox-row input[type='checkbox'] {
      width: 16px;
      height: 16px;
      accent-color: var(--primary-color, #58a6ff);
      flex: 0 0 auto;
    }

    .callout {
      padding: 8px 10px;
      border-radius: 8px;
      font-size: 12px;
      line-height: 1.4;
      border: 1px solid var(--divider-color, rgba(255, 255, 255, 0.14));
      background: var(--secondary-background-color, rgba(255, 255, 255, 0.04));
    }

    .callout.info {
      border-left: 3px solid var(--primary-color, #58a6ff);
    }

    .callout.warn {
      border-left: 3px solid var(--warning-color, #d29922);
    }

    .callout.error {
      border-left: 3px solid var(--error-color, #f85149);
    }

    .live-pill {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      justify-content: space-between;
      gap: 6px;
      padding: 8px 10px;
      border-radius: 8px;
      font-size: 12px;
      font-weight: 600;
      border: 1px solid var(--divider-color, rgba(255, 255, 255, 0.16));
      background: var(--secondary-background-color, rgba(255, 255, 255, 0.05));
    }

    .entity-picker-wrap {
      position: relative;
      display: flex;
      flex-direction: column;
      gap: 4px;
      min-width: 0;
    }

    .combobox-row {
      display: flex;
      align-items: center;
      gap: 4px;
      width: 100%;
    }

    .combobox-input {
      flex: 1 1 auto;
    }

    .icon-btn {
      flex: 0 0 auto;
      padding: 6px 8px;
      border-radius: 7px;
      border: 1px solid var(--divider-color, rgba(255, 255, 255, 0.2));
      background: var(--secondary-background-color, rgba(255, 255, 255, 0.06));
      color: inherit;
      cursor: pointer;
      font-size: 12px;
      line-height: 1;
    }

    .icon-btn:hover {
      border-color: var(--primary-color, #58a6ff);
    }

    .entity-dropdown {
      position: absolute;
      left: 0;
      right: 0;
      top: calc(100% - 2px);
      z-index: 40;
      max-height: 210px;
      overflow-y: auto;
      overflow-x: hidden;
      border-radius: 8px;
      border: 1px solid var(--primary-color, #58a6ff);
      background: var(--card-background-color, #161b22);
      box-shadow: 0 8px 24px rgba(0, 0, 0, 0.45);
      display: flex;
      flex-direction: column;
      scrollbar-width: thin;
      scrollbar-color: rgba(148, 163, 184, 0.42) rgba(255, 255, 255, 0.04);
    }

    .entity-dropdown::-webkit-scrollbar {
      width: 8px;
    }

    .entity-dropdown::-webkit-scrollbar-track {
      background: rgba(255, 255, 255, 0.04);
      border-radius: 999px;
    }

    .entity-dropdown::-webkit-scrollbar-thumb {
      background: rgba(148, 163, 184, 0.36);
      border-radius: 999px;
      border: 2px solid transparent;
      background-clip: content-box;
    }

    .entity-dropdown::-webkit-scrollbar-thumb:hover {
      background: rgba(148, 163, 184, 0.58);
      border: 2px solid transparent;
      background-clip: content-box;
    }

    .entity-option {
      display: flex;
      flex-direction: column;
      align-items: flex-start;
      gap: 2px;
      width: 100%;
      min-width: 0;
      padding: 7px 10px;
      border: none;
      border-bottom: 1px solid var(--divider-color, rgba(255, 255, 255, 0.08));
      background: transparent;
      color: inherit;
      text-align: left;
      cursor: pointer;
      font: inherit;
    }

    .entity-option:hover,
    .entity-option[aria-selected='true'] {
      background: var(--secondary-background-color, rgba(88, 166, 255, 0.14));
    }

    .entity-option-title {
      display: flex;
      width: 100%;
      min-width: 0;
      justify-content: space-between;
      align-items: center;
      gap: 6px;
      font-size: 12px;
      font-weight: 600;
    }

    .entity-option-name {
      min-width: 0;
      overflow-wrap: anywhere;
      word-break: break-word;
    }

    .entity-option-meta {
      flex: 0 0 auto;
      display: inline-flex;
      align-items: center;
      gap: 4px;
      font-size: 11px;
    }

    .match-chip {
      padding: 1px 5px;
      border-radius: 999px;
      font-size: 10px;
      font-weight: 700;
      color: var(--success-color, #3fb950);
      border: 1px solid rgba(63, 185, 80, 0.45);
      background: rgba(63, 185, 80, 0.12);
    }

    .entity-option-id {
      font-size: 11px;
      color: var(--secondary-text-color, #9ba7b4);
      max-width: 100%;
      overflow-wrap: anywhere;
      word-break: break-all;
    }

    .issue-path {
      font-size: 10.5px;
      font-family: ui-monospace, SFMono-Regular, Consolas, monospace;
      color: var(--secondary-text-color, #9ba7b4);
      opacity: 0.85;
      margin-left: 4px;
    }

    .field-help {
      font-size: 11.5px;
      line-height: 1.35;
      color: var(--secondary-text-color, #9ba7b4);
    }

    .field-warn {
      font-size: 11px;
      color: var(--warning-color, #d29922);
      word-break: break-word;
    }

    .sub-group {
      display: flex;
      flex-direction: column;
      gap: 8px;
      padding: 9px 10px;
      border-radius: 8px;
      border: 1px dashed var(--divider-color, rgba(255, 255, 255, 0.15));
    }

    .sub-group-title {
      font-size: 12px;
      font-weight: 600;
      color: var(--primary-text-color, #e6edf3);
    }

    .adapter-card-list {
      display: flex;
      flex-direction: column;
      gap: 6px;
    }

    .adapter-card-btn {
      display: flex;
      flex-wrap: wrap;
      justify-content: space-between;
      align-items: center;
      gap: 6px;
      padding: 8px 10px;
      border-radius: 8px;
      border: 1px solid var(--divider-color, rgba(255, 255, 255, 0.18));
      background: var(--secondary-background-color, rgba(255, 255, 255, 0.04));
      color: inherit;
      cursor: pointer;
      text-align: left;
      font: inherit;
    }

    .adapter-card-btn.selected {
      border-color: var(--primary-color, #58a6ff);
      background: rgba(88, 166, 255, 0.12);
    }

    .action-btn {
      align-self: flex-start;
      padding: 6px 10px;
      border-radius: 7px;
      border: 1px solid var(--primary-color, #58a6ff);
      background: rgba(88, 166, 255, 0.14);
      color: inherit;
      font: inherit;
      font-size: 12px;
      font-weight: 600;
      cursor: pointer;
    }

    .range-row {
      display: grid;
      grid-template-columns: minmax(0, 1fr) 64px;
      align-items: center;
      gap: 8px;
    }

    .range-val {
      text-align: right;
      font-variant-numeric: tabular-nums;
      font-weight: 600;
      font-size: 12px;
    }

    @media (max-width: 520px) {
      .grid-2 {
        grid-template-columns: minmax(0, 1fr);
      }

      .section-toggle {
        padding: 10px;
      }

      .section-body {
        padding: 4px 10px 12px;
      }
    }
  `}setConfig(e){if(!e||"object"!=typeof e||Array.isArray(e))throw new Error("Configuration must be an object.");this._config=$i(e),this.requestUpdate()}getConfig(){return $i(this._config)}expandSection(e){const t={...this._expanded};for(const i of Di)t[i]=i===e;this._expanded=t}connectedCallback(){super.connectedCallback(),this._pickerMode=Ni().mode,Ri().then(e=>{e.mode!==this._pickerMode&&(this._pickerMode=e.mode)}),this._unsubscribeGridStatus||(this._unsubscribeGridStatus=kt.subscribe(e=>{this._currentGridSmSignature&&e.includes(this._currentGridSmSignature)&&this.requestUpdate()}))}disconnectedCallback(){super.disconnectedCallback(),this._unsubscribeGridStatus&&(this._unsubscribeGridStatus(),this._unsubscribeGridStatus=void 0)}getLocale(){return He(this._config.language,this.hass?.locale)}emitConfig(e){const t=$i(e);t.type||(t.type="custom:universal-inverter-flow"),Ii(this._config,t)||(this._config=t,this.dispatchEvent(new CustomEvent("config-changed",{detail:{config:$i(t)},bubbles:!0,composed:!0})))}updatePath(e,t){const i=Ci(this._config,e,t);this.emitConfig(i)}toggleSection(e){const t=!this._expanded[e],i={...this._expanded};for(const r of Di)i[r]=t&&r===e;this._expanded=i,this._openPickerKey=null}getAdapterAcVoltageAttributes(e){if("adapter"!==e.mode||!this.hass?.states)return;const t=e.overrides.ac_voltage??(e.adapter_instance?Qe(e.adapter_instance,"ac_voltage"):void 0);return t?this.hass.states[t]?.attributes:void 0}resolveEffectiveTopology(e){if(e.grid.topology)return e.grid.topology;const t=this.getAdapterAcVoltageAttributes(e)?.phase_topology;return"split_phase"===t||"three_phase"===t||"single_phase"===t?t:"single_phase"}resolveEffectiveAcVoltageReference(e){if(e.grid.ac_voltage_reference)return e.grid.ac_voltage_reference;const t=this.getAdapterAcVoltageAttributes(e)?.ac_voltage_reference;return"l_l"===t||"l_n"===t?t:"l_n"}handleModeChange(e){const t=Ze(this.hass),i=ki(this._config,e,t[0]?.instancePrefix);this.emitConfig(i)}collectConfiguredEntities(e){const t=new Set,i=e.normalized,r=e=>{if(e)for(const[r,a]of Object.entries(e))"string"==typeof a&&a.includes(".")&&(r.endsWith("_entity")||"adapter"===i.mode)&&t.add(a)};return r(i.overrides),r(i.solar),r(i.battery),r(i.grid),r(i.home),r(i.inverter),Array.from(t)}findUnavailableEntities(e){return this.hass?this.collectConfiguredEntities(e).filter(e=>{const t=Li(this.hass,e);return"unavailable"===t||"unknown"===t||"missing"===t}):[]}renderValidationBanner(e,t,i){const r=e.errors.length>0,a=e.warnings.length>0||t.length>0;return U`
      <div class="summary-banner ${r?"status-error":a?"status-warn":"status-ok"}" role="status" aria-live="polite" data-testid="validation-banner">
        <div class="summary-header">
          <span>
            ${r?`${je("editor.validation_errors",i)} (${e.errors.length})`:a?`${je("editor.validation_warnings",i)} (${e.warnings.length+t.length})`:je("editor.validation_ok",i)}
          </span>
          <span class="badge ${"fallback"===this._pickerMode?"":"ok"}">
            ${"fallback"===this._pickerMode?je("editor.ha_fallback_picker",i):je("editor.ha_native_picker",i)}
          </span>
        </div>
        ${e.errors.length>0||e.warnings.length>0||t.length>0?U`
              <ul class="issue-list">
                ${e.errors.map(e=>U`<li data-issue-code=${e.code}>
                    ${ze(e,i)}${e.path?U`<span class="issue-path">(${e.path})</span>`:G}
                  </li>`)}
                ${e.warnings.map(e=>U`<li data-issue-code=${e.code}>
                    ${ze(e,i)}${e.path?U`<span class="issue-path">(${e.path})</span>`:G}
                  </li>`)}
                ${t.map(e=>U`<li>${je("editor.unavailable_warning_prefix",i)} <code>${e}</code></li>`)}
              </ul>
              ${e.errors.some(e=>"ADAPTER_FORBIDS_FRONTEND_CONFIRMATION"===e.code)?U`
                    <button
                      type="button"
                      class="action-btn"
                      data-action="clear-adapter-manual-confirm"
                      @click=${()=>this.updatePath(["grid","confirmation_mode"],void 0)}
                    >
                      ${je("editor.clear_manual_confirm_for_adapter",i)}
                    </button>
                  `:G}
            `:G}
      </div>
    `}renderSelectField(e,t,i,r,a,o){const n=`field-${e}`;return U`
      <div class="field">
        <label for=${n}>${t}</label>
        <select
          id=${n}
          data-config-path=${i.join(".")}
          .value=${r}
          @change=${e=>{const t=e.target.value;o?o(t):this.updatePath(i,t)}}
        >
          ${a.map(e=>U`<option value=${e.value} ?selected=${e.value===r}>${e.label}</option>`)}
        </select>
      </div>
    `}renderNumberField(e,t,i,r,a){const o=`field-${e}`;return U`
      <div class="field">
        <label for=${o}>${t}</label>
        <input
          id=${o}
          type="number"
          data-config-path=${i.join(".")}
          min=${a.min??0}
          max=${a.max??999999}
          step=${a.step??1}
          .value=${String(r)}
          @change=${e=>{const t=Number(e.target.value);Number.isFinite(t)&&this.updatePath(i,t)}}
        />
        ${a.helpText?U`<div class="field-help">${a.helpText}</div>`:G}
      </div>
    `}renderCheckboxField(e,t,i,r,a){return U`
      <div class="field">
        <label class="checkbox-row" for=${`field-${e}`}>
          <input
            id=${`field-${e}`}
            type="checkbox"
            data-config-path=${i.join(".")}
            .checked=${r}
            @change=${e=>{this.updatePath(i,e.target.checked)}}
          />
          <span>${t}</span>
        </label>
        ${a?U`<div class="field-help">${a}</div>`:G}
      </div>
    `}renderEntityField(e,t,i,r,a,o,n="generic"){const s="string"==typeof a?a:"",d=Li(this.hass,s),l="unavailable"===d||"unknown"===d||"missing"===d?U`<div class="field-warn" data-entity-warning=${e}>
            ${je("editor.picker_unavailable_badge",o)}: <code>${s}</code> (${d})
          </div>`:G;if("ha-selector"===this._pickerMode){const a={entity:{domain:1===r.length?r[0]:[...r]}};return U`
        <div class="entity-picker-wrap" data-picker-key=${e}>
          <ha-selector
            .hass=${this.hass}
            .selector=${a}
            .value=${s}
            .label=${t}
            .required=${!1}
            data-config-path=${i.join(".")}
            @value-changed=${e=>{const t="string"==typeof e.detail?.value?e.detail.value:"";this.updatePath(i,t||void 0)}}
          ></ha-selector>
          ${l}
        </div>
      `}if("ha-entity-picker"===this._pickerMode)return U`
        <div class="entity-picker-wrap" data-picker-key=${e}>
          <ha-entity-picker
            .hass=${this.hass}
            .includeDomains=${[...r]}
            .value=${s}
            .label=${t}
            .placeholder=${je("editor.select_entity_placeholder",o)}
            .allowCustomEntity=${!0}
            data-config-path=${i.join(".")}
            @value-changed=${e=>{const t="string"==typeof e.detail?.value?e.detail.value:"";this.updatePath(i,t||void 0)}}
          ></ha-entity-picker>
          ${l}
        </div>
      `;const p=`entity-${e}`,c=this._openPickerKey===e,_=c?this._pickerSearch[e]??"":s,u=Ti(this.hass,r,s,n),g=(this._pickerSearch[e]??"").trim().toLowerCase(),m=c&&g?u.filter(e=>e.entityId.toLowerCase().includes(g)||e.friendlyName.toLowerCase().includes(g)):u;return U`
      <div class="entity-picker-wrap" data-picker-key=${e}>
        <label class="field-label" for=${p}>${t}</label>
        <div class="combobox-row">
          <input
            id=${p}
            class="combobox-input"
            type="text"
            role="combobox"
            aria-expanded=${c?"true":"false"}
            aria-autocomplete="list"
            autocomplete="off"
            data-config-path=${i.join(".")}
            placeholder=${je("editor.search_entity_placeholder",o)}
            .value=${_}
            @focus=${()=>{this._pickerSearch={...this._pickerSearch,[e]:""},this._openPickerKey=e}}
            @input=${t=>{const i=t.target.value;this._pickerSearch={...this._pickerSearch,[e]:i},this._openPickerKey=e}}
            @keydown=${t=>{if("Escape"===t.key)this._openPickerKey=null;else if("Enter"===t.key){const t=(this._pickerSearch[e]??"").trim();t.includes(".")?(this.updatePath(i,t),this._openPickerKey=null):m.length>0&&(this.updatePath(i,m[0].entityId),this._openPickerKey=null)}}}
            @blur=${t=>{const r=t.relatedTarget;if(r&&r.closest(`[data-picker-key="${e}"]`))return;const a=(this._pickerSearch[e]??"").trim();this._openPickerKey===e&&(a.includes(".")&&a!==s&&this.updatePath(i,a),this._openPickerKey=null)}}
          />
          ${s?U`
                <button
                  type="button"
                  class="icon-btn"
                  title=${je("editor.clear_entity",o)}
                  aria-label="${je("editor.clear_entity",o)} ${t}"
                  data-clear-key=${e}
                  @click=${()=>{this._pickerSearch={...this._pickerSearch,[e]:""},this._openPickerKey=null,this.updatePath(i,void 0)}}
                >
                  ✕
                </button>
              `:G}
        </div>
        ${c?U`
              <div class="entity-dropdown" role="listbox" aria-label=${t}>
                ${0===m.length?U`<div class="entity-option">${je("editor.picker_no_matches",o)}</div>`:m.slice(0,60).map(t=>U`
                        <button
                          type="button"
                          class="entity-option"
                          role="option"
                          aria-selected=${t.entityId===s?"true":"false"}
                          data-option-entity=${t.entityId}
                          @mousedown=${e=>e.preventDefault()}
                          @click=${()=>{this.updatePath(i,t.entityId),this._openPickerKey=null,this._pickerSearch={...this._pickerSearch,[e]:""}}}
                        >
                          <span class="entity-option-title">
                            <span class="entity-option-name">${t.friendlyName}</span>
                            <span class="entity-option-meta">
                              ${"generic"!==n&&t.compatible&&!t.missingFromHass?U`<span class="match-chip">${je("editor.compatible_match_badge",o)}</span>`:G}
                              <span>
                                ${t.unavailable?je("editor.picker_unavailable_badge",o):`${t.state}${t.unit?` ${t.unit}`:""}`}
                              </span>
                            </span>
                          </span>
                          <span class="entity-option-id">${t.entityId}</span>
                        </button>
                      `)}
              </div>
            `:G}
        ${l}
      </div>
    `}renderAdapterMappingHint(e,t,i){if(!t)return G;const r=Qe(t,e),a=this.hass?.states?.[r],o=a?`${a.state}${a.attributes?.unit_of_measurement?` ${String(a.attributes.unit_of_measurement)}`:""}`:"unregistered";return U`<div class="callout info">${je("editor.adapter_auto_mapped",i)}: <code>${r}</code> (${o})</div>`}renderGeneralSection(e,t,i){const r=[{value:"adapter",label:je("editor.mode_adapter",i)},{value:"manual",label:je("editor.mode_manual",i)}],a=[{value:"auto",label:je("editor.language_auto",i)},{value:"en",label:je("editor.language_en",i)},{value:"es",label:je("editor.language_es",i)}],o=[{value:"single_phase",label:je("editor.topology_single_phase",i)},{value:"split_phase",label:je("editor.topology_split_phase",i)},{value:"three_phase",label:je("editor.topology_three_phase",i)}],n=[{value:"l_n",label:je("editor.ac_ref_l_n",i)},{value:"l_l",label:je("editor.ac_ref_l_l",i)}],s=[{value:"auto",label:je("editor.temp_unit_auto",i)},{value:"C",label:je("editor.temp_unit_c",i)},{value:"F",label:je("editor.temp_unit_f",i)}];return U`
      <div class="section-stack">
        ${this.renderSelectField("mode",je("editor.mode",i),["mode"],e.mode,r,e=>this.handleModeChange(e))}
        <div class="callout info">${je("editor.mode_note",i)}</div>

        ${"adapter"===e.mode?U`
              <div class="sub-group">
                <div class="sub-group-title">${je("editor.adapter_discovered",i)}</div>
                ${0===t.length?U`<div class="callout warn">${je("editor.adapter_none_found",i)}</div>`:U`
                      <div class="adapter-card-list">
                        ${t.map(t=>U`
                            <button
                              type="button"
                              class="adapter-card-btn ${e.adapter_instance===t.instancePrefix?"selected":""}"
                              data-adapter-select=${t.instancePrefix}
                              @click=${()=>this.updatePath(["adapter_instance"],t.instancePrefix)}
                            >
                              <span><code>${t.instancePrefix}</code></span>
                              <span class="badge ${t.isCompleteCore?"ok":"warn"}">
                                ${t.requiredPresent}/${t.requiredTotal} ${je("editor.adapter_entities_matched",i)}
                              </span>
                            </button>
                          `)}
                      </div>
                    `}
                <div class="field">
                  <label for="field-adapter_instance">${je("editor.adapter_prefix_custom",i)}</label>
                  <input
                    id="field-adapter_instance"
                    type="text"
                    data-config-path="adapter_instance"
                    .value=${this._config.adapter_instance??""}
                    @change=${e=>{const t=e.target.value.trim();this.updatePath(["adapter_instance"],t||void 0)}}
                  />
                </div>
              </div>
            `:G}

        <div class="grid-2">
          <div class="field">
            <label for="field-title">${je("editor.title",i)}</label>
            <input
              id="field-title"
              type="text"
              data-config-path="title"
              .value=${this._config.title??""}
              @change=${e=>{const t=e.target.value.trim();this.updatePath(["title"],t||void 0)}}
            />
          </div>
          ${this.renderSelectField("language",je("editor.language",i),["language"],e.language,a)}
          ${this.renderSelectField("topology",je("editor.topology",i),["grid","topology"],this.resolveEffectiveTopology(e),o)}
          ${this.renderSelectField("ac_voltage_reference",je("editor.ac_voltage_reference",i),["grid","ac_voltage_reference"],this.resolveEffectiveAcVoltageReference(e),n)}
          ${this.renderSelectField("temperature_unit",je("editor.temperature_unit",i),["appearance","temperature_unit"],e.appearance.temperature_unit,s)}
        </div>
      </div>
    `}renderSolarSection(e,t){const i=[{value:"auto",label:je("editor.unit_auto",t)},{value:"W",label:"W"},{value:"kW",label:"kW"},{value:"MW",label:"MW"}],r=[{value:"auto",label:je("editor.unit_auto",t)},{value:"V",label:"V"},{value:"mV",label:"mV"},{value:"kV",label:"kV"}],a=[{value:"primary_mppt",label:je("editor.strategy_primary_mppt",t)},{value:"max_active_mppt",label:je("editor.strategy_max_active_mppt",t)}];return"adapter"===e.mode?U`
        <div class="callout info">${je("editor.solar_voltage_guidance",t)}</div>
        ${this.renderAdapterMappingHint("pv_power",e.adapter_instance,t)}
        ${this.renderAdapterMappingHint("pv_voltage",e.adapter_instance,t)}
        <div class="sub-group">
          <div class="sub-group-title">${je("editor.adapter_overrides_title",t)}</div>
          <div class="grid-2">
            ${this.renderEntityField("ovr_pv_power",je("editor.solar_power_entity",t),["overrides","pv_power"],["sensor"],this._config.overrides?.pv_power,t,"power")}
            ${this.renderEntityField("ovr_pv_voltage",je("editor.solar_voltage_entity",t),["overrides","pv_voltage"],["sensor"],this._config.overrides?.pv_voltage,t,"voltage")}
          </div>
          ${this.renderSelectField("solar_voltage_strategy_adapter",je("editor.solar_voltage_strategy",t),["solar","voltage_strategy"],e.solar.voltage_strategy??"primary_mppt",a)}
        </div>
      `:U`
      <div class="callout info">${je("editor.solar_voltage_guidance",t)}</div>
      <div class="grid-2">
        ${this.renderEntityField("solar_power",je("editor.solar_power_entity",t),["solar","power_entity"],["sensor"],this._config.solar?.power_entity,t,"power")}
        ${this.renderSelectField("solar_power_unit",je("editor.power_unit",t),["solar","power_unit"],e.solar.power_unit??"auto",i)}
        ${this.renderEntityField("solar_voltage",je("editor.solar_voltage_entity",t),["solar","voltage_entity"],["sensor"],this._config.solar?.voltage_entity,t,"voltage")}
        ${this.renderSelectField("solar_voltage_unit",je("editor.voltage_unit",t),["solar","voltage_unit"],e.solar.voltage_unit??"auto",r)}
        ${this.renderSelectField("solar_voltage_strategy",je("editor.solar_voltage_strategy",t),["solar","voltage_strategy"],e.solar.voltage_strategy??"primary_mppt",a)}
      </div>

      <div class="sub-group">
        <div class="sub-group-title">${je("editor.mppt1_group",t)}</div>
        <div class="grid-2">
          ${this.renderEntityField("mppt1_power",je("editor.mppt1_power",t),["solar","mppt1_power_entity"],["sensor"],this._config.solar?.mppt1_power_entity,t,"power")}
          ${this.renderEntityField("mppt1_voltage",je("editor.mppt1_voltage",t),["solar","mppt1_voltage_entity"],["sensor"],this._config.solar?.mppt1_voltage_entity,t,"voltage")}
          ${this.renderEntityField("mppt1_current",je("editor.mppt1_current",t),["solar","mppt1_current_entity"],["sensor"],this._config.solar?.mppt1_current_entity,t,"current")}
        </div>
      </div>

      <div class="sub-group">
        <div class="sub-group-title">${je("editor.mppt2_group",t)}</div>
        <div class="grid-2">
          ${this.renderEntityField("mppt2_power",je("editor.mppt2_power",t),["solar","mppt2_power_entity"],["sensor"],this._config.solar?.mppt2_power_entity,t,"power")}
          ${this.renderEntityField("mppt2_voltage",je("editor.mppt2_voltage",t),["solar","mppt2_voltage_entity"],["sensor"],this._config.solar?.mppt2_voltage_entity,t,"voltage")}
          ${this.renderEntityField("mppt2_current",je("editor.mppt2_current",t),["solar","mppt2_current_entity"],["sensor"],this._config.solar?.mppt2_current_entity,t,"current")}
        </div>
      </div>
    `}renderBatteryInterpretationPill(e,t){if("manual"!==e.mode)return G;const i=e.battery.power_mode;if(!i)return U`
        <div class="live-pill" data-testid="battery-live-pill">
          <span>${je("editor.battery_live_interpretation",t)}:</span>
          ${e.battery.power_entity?U`<span class="badge warn">${je("editor.battery_sign_required",t)}</span>`:U`<span class="badge">${je("editor.battery_not_configured",t)}</span>`}
        </div>
      `;if(!("split_charge_discharge"===i?Boolean(e.battery.charge_power_entity||e.battery.discharge_power_entity):Boolean(e.battery.power_entity)))return U`
        <div class="live-pill" data-testid="battery-live-pill">
          <span>${je("editor.battery_live_interpretation",t)}:</span>
          <span class="badge">${je("editor.battery_not_configured",t)}</span>
        </div>
      `;const r=ct(this.hass,{powerMode:i,powerEntity:e.battery.power_entity,powerUnit:e.battery.power_unit,chargePowerEntity:e.battery.charge_power_entity,dischargePowerEntity:e.battery.discharge_power_entity},e.appearance.idle_threshold_w);if("valid"!==r.status)return U`
        <div class="live-pill" data-testid="battery-live-pill">
          <span>${je("editor.battery_live_interpretation",t)}:</span>
          <span class="badge warn">${je("editor.battery_unavailable_telemetry",t)}</span>
        </div>
      `;const a=at(e.battery.power_entity?this.hass?.states?.[e.battery.power_entity]:void 0,e.battery.power_unit??"auto"),o="valid"===a.status?a.value:null,n=at(e.battery.charge_power_entity?this.hass?.states?.[e.battery.charge_power_entity]:void 0,e.battery.power_unit??"auto"),s=at(e.battery.discharge_power_entity?this.hass?.states?.[e.battery.discharge_power_entity]:void 0,e.battery.power_unit??"auto"),d="split_charge_discharge"===i?`${null!==n.value?Math.round(n.value):0} W / ${null!==s.value?Math.round(s.value):0} W`:null!==o?`${Math.round(o)} W`:"—",l="charging"===r.direction?je("editor.battery_charging",t):"discharging"===r.direction?je("editor.battery_discharging",t):je("editor.battery_idle",t);return U`
      <div class="live-pill" data-testid="battery-live-pill">
        <span>${je("editor.battery_live_interpretation",t)}:</span>
        <span>${d} → ${l}</span>
      </div>
    `}renderBatterySection(e,t){const i=[{value:"",label:je("editor.select_sign_convention_placeholder",t)},{value:"signed_positive_discharge",label:je("editor.battery_mode_pos_discharge",t)},{value:"signed_positive_charge",label:je("editor.battery_mode_pos_charge",t)},{value:"split_charge_discharge",label:je("editor.battery_mode_separate",t)}],r=[{value:"auto",label:je("editor.unit_auto",t)},{value:"W",label:"W"},{value:"kW",label:"kW"},{value:"MW",label:"MW"}],a=[{value:"auto",label:je("editor.unit_auto",t)},{value:"V",label:"V"},{value:"mV",label:"mV"}],o=[{value:"auto",label:je("editor.unit_auto",t)},{value:"A",label:"A"},{value:"mA",label:"mA"}];if("adapter"===e.mode)return U`
        ${this.renderAdapterMappingHint("battery_soc",e.adapter_instance,t)}
        ${this.renderAdapterMappingHint("battery_power",e.adapter_instance,t)}
        <div class="sub-group">
          <div class="sub-group-title">${je("editor.adapter_overrides_title",t)}</div>
          <div class="grid-2">
            ${this.renderEntityField("ovr_bat_soc",je("editor.battery_soc_entity",t),["overrides","battery_soc"],["sensor"],this._config.overrides?.battery_soc,t,"soc")}
            ${this.renderEntityField("ovr_bat_pow",je("editor.battery_power_entity",t),["overrides","battery_power"],["sensor"],this._config.overrides?.battery_power,t,"power")}
            ${this.renderEntityField("ovr_bat_v",je("editor.battery_voltage_entity",t),["overrides","battery_voltage"],["sensor"],this._config.overrides?.battery_voltage,t,"voltage")}
            ${this.renderEntityField("ovr_bat_i",je("editor.battery_current_entity",t),["overrides","battery_current"],["sensor"],this._config.overrides?.battery_current,t,"current")}
            ${this.renderEntityField("ovr_bat_op",je("editor.override_battery_op_mode",t),["overrides","battery_operating_mode"],["sensor"],this._config.overrides?.battery_operating_mode,t,"generic")}
          </div>
        </div>
      `;const n=e.battery.power_mode??"";return U`
      ${this.renderBatteryInterpretationPill(e,t)}
      <div class="grid-2">
        ${this.renderEntityField("bat_soc",je("editor.battery_soc_entity",t),["battery","soc_entity"],["sensor"],this._config.battery?.soc_entity,t,"soc")}
        ${this.renderSelectField("bat_power_mode",je("editor.battery_power_mode",t),["battery","power_mode"],n,i,e=>this.updatePath(["battery","power_mode"],e||void 0))}
      </div>

      ${"split_charge_discharge"===n?U`
            <div class="grid-2">
              ${this.renderEntityField("bat_chg_pow",je("editor.battery_charge_power_entity",t),["battery","charge_power_entity"],["sensor"],this._config.battery?.charge_power_entity,t,"power")}
              ${this.renderEntityField("bat_dis_pow",je("editor.battery_discharge_power_entity",t),["battery","discharge_power_entity"],["sensor"],this._config.battery?.discharge_power_entity,t,"power")}
              ${this.renderSelectField("bat_power_unit",je("editor.power_unit",t),["battery","power_unit"],e.battery.power_unit??"auto",r)}
            </div>
          `:U`
            <div class="grid-2">
              ${this.renderEntityField("bat_pow",je("editor.battery_power_entity",t),["battery","power_entity"],["sensor"],this._config.battery?.power_entity,t,"power")}
              ${this.renderSelectField("bat_power_unit",je("editor.power_unit",t),["battery","power_unit"],e.battery.power_unit??"auto",r)}
            </div>
          `}

      <div class="grid-2">
        ${this.renderEntityField("bat_v",je("editor.battery_voltage_entity",t),["battery","voltage_entity"],["sensor"],this._config.battery?.voltage_entity,t,"voltage")}
        ${this.renderSelectField("bat_v_unit",je("editor.voltage_unit",t),["battery","voltage_unit"],e.battery.voltage_unit??"auto",a)}
        ${this.renderEntityField("bat_i",je("editor.battery_current_entity",t),["battery","current_entity"],["sensor"],this._config.battery?.current_entity,t,"current")}
        ${this.renderSelectField("bat_i_unit",je("editor.current_unit",t),["battery","current_unit"],e.battery.current_unit??"auto",o)}
        ${this.renderEntityField("bat_op_mode",je("editor.battery_operating_mode_entity",t),["battery","operating_mode_entity"],["sensor"],this._config.battery?.operating_mode_entity,t,"generic")}
        ${this.renderEntityField("bat_temp",je("editor.battery_temp_entity",t),["battery","temp_entity"],["sensor"],this._config.battery?.temp_entity,t,"temperature")}
      </div>
    `}renderGridInterpretationPill(e,t){if("manual"!==e.mode)return G;const i=e.grid.power_mode;if(!i)return U`
        <div class="live-pill" data-testid="grid-live-pill">
          <span>${je("editor.grid_live_interpretation",t)}:</span>
          ${e.grid.power_entity?U`<span class="badge warn">${je("editor.grid_sign_required",t)}</span>`:U`<span class="badge">${je("editor.grid_not_configured",t)}</span>`}
        </div>
      `;if(!("split_import_export"===i?Boolean(e.grid.import_power_entity&&(!1===e.grid.export_supported||e.grid.export_power_entity)):"backend_confirmed"===i?Boolean(e.grid.direction_entity&&e.grid.power_entity):Boolean(e.grid.power_entity)))return U`
        <div class="live-pill" data-testid="grid-live-pill">
          <span>${je("editor.grid_live_interpretation",t)}:</span>
          <span class="badge">${je("editor.grid_not_configured",t)}</span>
        </div>
      `;const r=_t(this.hass,{powerMode:i,powerEntity:e.grid.power_entity,powerUnit:e.grid.power_unit,importPowerEntity:e.grid.import_power_entity,exportPowerEntity:e.grid.export_power_entity,directionEntity:e.grid.direction_entity,exportSupported:!1!==e.grid.export_supported});if("valid"!==r.status)return U`
        <div class="live-pill" data-testid="grid-live-pill">
          <span>${je("editor.grid_live_interpretation",t)}:</span>
          <span class="badge warn">${je("editor.grid_unavailable_telemetry",t)}</span>
        </div>
      `;const a=r.importWatts??0,o=r.exportWatts??0,n=a-o,s=at(e.grid.power_entity?this.hass?.states?.[e.grid.power_entity]:void 0,e.grid.power_unit??"auto"),d="valid"===s.status&&null!==s.value?s.value:n,l=e.grid.confirmation_mode??"frontend_hysteresis";let p=je("editor.grid_idle",t);if("import"===r.backendConfirmedDirection)p=je("editor.grid_importing",t);else if("export"===r.backendConfirmedDirection)p=je("editor.grid_exporting",t);else if("idle"===r.backendConfirmedDirection)p=je("editor.grid_idle",t);else if("frontend_hysteresis"===l){const{enter_w:i,import_confirm_s:r,export_confirm_s:n}=e.grid.hysteresis,s=this._currentGridSmSignature?kt.getLatestForSignature(this._currentGridSmSignature,this.statusSourceCardUid):void 0;if(s){if("unavailable"===s.direction||"unknown"===s.direction||"missing"===s.direction)return U`
            <div class="live-pill" data-testid="grid-live-pill">
              <span>${je("editor.grid_live_interpretation",t)}:</span>
              <span class="badge warn">${je("editor.grid_unavailable_telemetry",t)}</span>
            </div>
          `;p="export"===s.direction?s.pendingTimerActive&&"import"===s.pendingTarget?`${je("editor.grid_exporting",t)} → ${je("editor.grid_importing",t)} (${je("editor.grid_pending_suffix",t)} ${r}s)`:je("editor.grid_exporting",t):"import"===s.direction?s.pendingTimerActive&&"export"===s.pendingTarget?`${je("editor.grid_importing",t)} → ${je("editor.grid_exporting",t)} (${je("editor.grid_pending_suffix",t)} ${n}s)`:je("editor.grid_importing",t):s.pendingTimerActive&&"export"===s.pendingTarget?n>0?`${je("editor.grid_exporting",t)} (${je("editor.grid_pending_suffix",t)} ${n}s)`:je("editor.grid_exporting",t):s.pendingTimerActive&&"import"===s.pendingTarget?r>0?`${je("editor.grid_importing",t)} (${je("editor.grid_pending_suffix",t)} ${r}s)`:je("editor.grid_importing",t):je("editor.grid_idle",t)}else a>=i&&a>=o?p=r>0?`${je("editor.grid_importing",t)} (${je("editor.grid_pending_suffix",t)} ${r}s)`:je("editor.grid_importing",t):o>=i&&o>a&&(p=n>0?`${je("editor.grid_exporting",t)} (${je("editor.grid_pending_suffix",t)} ${n}s)`:je("editor.grid_exporting",t))}else Math.abs(n)>=e.appearance.idle_threshold_w&&(p=je(n>0?"editor.grid_importing":"editor.grid_exporting",t));return U`
      <div class="live-pill" data-testid="grid-live-pill">
        <span>${je("editor.grid_live_interpretation",t)}:</span>
        <span>${null!==d?`${Math.round(d)} W`:"—"} → ${p}</span>
      </div>
    `}renderGridSection(e,t){const i=this.resolveEffectiveTopology(e),r=[{value:"auto",label:je("editor.unit_auto",t)},{value:"W",label:"W"},{value:"kW",label:"kW"},{value:"MW",label:"MW"}],a=[{value:"auto",label:je("editor.unit_auto",t)},{value:"V",label:"V"},{value:"mV",label:"mV"}];if("adapter"===e.mode)return U`
        <div class="callout info">${je("editor.adapter_grid_override_note",t)}</div>
        ${this.renderAdapterMappingHint("grid_flow_direction",e.adapter_instance,t)}
        ${this.renderAdapterMappingHint("grid_flow_power",e.adapter_instance,t)}
        <div class="sub-group">
          <div class="sub-group-title">${je("editor.adapter_overrides_title",t)}</div>
          <div class="grid-2">
            ${this.renderEntityField("ovr_grid_dir",je("editor.grid_direction_entity",t),["overrides","grid_flow_direction"],["sensor","binary_sensor"],this._config.overrides?.grid_flow_direction,t,"generic")}
            ${this.renderEntityField("ovr_grid_pow",je("editor.grid_power_entity",t),["overrides","grid_flow_power"],["sensor"],this._config.overrides?.grid_flow_power,t,"power")}
            ${this.renderEntityField("ovr_grid_imp",je("editor.grid_import_power_entity",t),["overrides","grid_import_power"],["sensor"],this._config.overrides?.grid_import_power,t,"power")}
            ${this.renderEntityField("ovr_grid_exp",je("editor.grid_export_power_entity",t),["overrides","grid_export_power"],["sensor"],this._config.overrides?.grid_export_power,t,"power")}
            ${this.renderEntityField("ovr_grid_sgn",je("editor.override_grid_signed",t),["overrides","grid_power_signed"],["sensor"],this._config.overrides?.grid_power_signed,t,"power")}
            ${this.renderEntityField("ovr_ac_v",je("editor.grid_voltage_entity",t),["overrides","ac_voltage"],["sensor"],this._config.overrides?.ac_voltage,t,"voltage")}
          </div>
          ${this.renderCheckboxField("grid_export_supported_adapter",je("editor.grid_export_supported",t),["grid","export_supported"],!1!==e.grid.export_supported)}
        </div>
      `;const o=[{value:"",label:je("editor.select_grid_mapping_placeholder",t)},{value:"signed_positive_import",label:je("editor.grid_mode_pos_import",t)},{value:"signed_negative_import",label:je("editor.grid_mode_neg_import",t)},{value:"split_import_export",label:je("editor.grid_mode_separate",t)},{value:"backend_confirmed",label:je("editor.grid_mode_confirmed_backend",t)}],n=[{value:"frontend_hysteresis",label:je("editor.grid_confirm_frontend",t)},{value:"backend_entity",label:je("editor.grid_confirm_backend",t)},{value:"none",label:je("editor.grid_confirm_immediate",t)}],s=e.grid.power_mode??"",d=e.grid.confirmation_mode??"frontend_hysteresis",l="backend_confirmed"===s&&"backend_entity"!==d;return U`
      ${this.renderGridInterpretationPill(e,t)}
      <div class="callout info">${je("editor.grid_sensor_type_guidance",t)}</div>

      ${l?U`
            <div class="callout error" data-testid="double-confirm-warning">
              <div>${je("editor.grid_double_confirm_warning",t)}</div>
              <button
                type="button"
                class="action-btn"
                data-action="fix-backend-confirmation"
                @click=${()=>this.updatePath(["grid","confirmation_mode"],"backend_entity")}
              >
                ${je("editor.grid_fix_backend_confirm",t)}
              </button>
            </div>
          `:G}

      <div class="grid-2">
        ${this.renderSelectField("grid_power_mode",je("editor.grid_power_mode",t),["grid","power_mode"],s,o,e=>{let t=Ci(this._config,["grid","power_mode"],e||void 0);"backend_confirmed"===e?t=Ci(t,["grid","confirmation_mode"],"backend_entity"):"backend_entity"===Ai(t,["grid","confirmation_mode"])&&(t=Ci(t,["grid","confirmation_mode"],"frontend_hysteresis")),this.emitConfig(t)})}
        ${this.renderSelectField("grid_confirmation_mode",je("editor.grid_confirmation_mode",t),["grid","confirmation_mode"],d,"backend_confirmed"===s?n.filter(e=>"backend_entity"===e.value):n.filter(e=>"backend_entity"!==e.value))}
      </div>

      ${"split_import_export"===s?U`
            <div class="grid-2">
              ${this.renderEntityField("grid_imp_pow",je("editor.grid_import_power_entity",t),["grid","import_power_entity"],["sensor"],this._config.grid?.import_power_entity,t,"power")}
              ${this.renderEntityField("grid_exp_pow",je("editor.grid_export_power_entity",t),["grid","export_power_entity"],["sensor"],this._config.grid?.export_power_entity,t,"power")}
              ${this.renderSelectField("grid_power_unit",je("editor.power_unit",t),["grid","power_unit"],e.grid.power_unit??"auto",r)}
            </div>
          `:"backend_confirmed"===s?U`
              <div class="grid-2">
                ${this.renderEntityField("grid_dir",je("editor.grid_direction_entity",t),["grid","direction_entity"],["sensor","binary_sensor"],this._config.grid?.direction_entity,t,"generic")}
                ${this.renderEntityField("grid_pow",je("editor.grid_power_entity",t),["grid","power_entity"],["sensor"],this._config.grid?.power_entity,t,"power")}
                ${this.renderSelectField("grid_power_unit",je("editor.power_unit",t),["grid","power_unit"],e.grid.power_unit??"auto",r)}
              </div>
            `:U`
              <div class="grid-2">
                ${this.renderEntityField("grid_pow",je("editor.grid_power_entity",t),["grid","power_entity"],["sensor"],this._config.grid?.power_entity,t,"power")}
                ${this.renderSelectField("grid_power_unit",je("editor.power_unit",t),["grid","power_unit"],e.grid.power_unit??"auto",r)}
              </div>
            `}

      ${"frontend_hysteresis"===d&&"backend_confirmed"!==s?U`
            <div class="sub-group" data-testid="grid-hysteresis-controls">
              <div class="sub-group-title">${je("editor.grid_confirm_frontend",t)}</div>
              <div class="grid-2">
                ${this.renderNumberField("hyst_enter_w",je("editor.grid_hysteresis_enter_w",t),["grid","hysteresis","enter_w"],e.grid.hysteresis.enter_w,{min:1,max:5e3,step:5})}
                ${this.renderNumberField("hyst_exit_w",je("editor.grid_hysteresis_exit_w",t),["grid","hysteresis","exit_w"],e.grid.hysteresis.exit_w,{min:0,max:5e3,step:5})}
                ${this.renderNumberField("hyst_imp_s",je("editor.grid_hysteresis_import_s",t),["grid","hysteresis","import_confirm_s"],e.grid.hysteresis.import_confirm_s,{min:0,max:300,step:1})}
                ${this.renderNumberField("hyst_exp_s",je("editor.grid_hysteresis_export_s",t),["grid","hysteresis","export_confirm_s"],e.grid.hysteresis.export_confirm_s,{min:0,max:300,step:1})}
              </div>
            </div>
          `:G}

      <div class="grid-2">
        ${this.renderEntityField("grid_v",je("editor.grid_voltage_entity",t),["grid","voltage_entity"],["sensor"],this._config.grid?.voltage_entity,t,"voltage")}
        ${this.renderSelectField("grid_v_unit",je("editor.voltage_unit",t),["grid","voltage_unit"],e.grid.voltage_unit??"auto",a)}
      </div>
      ${this.renderCheckboxField("grid_export_supported",je("editor.grid_export_supported",t),["grid","export_supported"],!1!==e.grid.export_supported)}

      ${"single_phase"!==i?U`
            <div class="sub-group" data-testid="grid-phase-controls">
              <div class="sub-group-title">${je("editor.grid_phase_diagnostics",t)} (${i})</div>
              <div class="grid-2">
                ${this.renderEntityField("grid_l1_v",je("editor.l1_voltage",t),["grid","l1_voltage_entity"],["sensor"],this._config.grid?.l1_voltage_entity,t,"voltage")}
                ${this.renderEntityField("grid_l1_i",je("editor.l1_current",t),["grid","l1_current_entity"],["sensor"],this._config.grid?.l1_current_entity,t,"current")}
                ${this.renderEntityField("grid_l2_v",je("editor.l2_voltage",t),["grid","l2_voltage_entity"],["sensor"],this._config.grid?.l2_voltage_entity,t,"voltage")}
                ${this.renderEntityField("grid_l2_i",je("editor.l2_current",t),["grid","l2_current_entity"],["sensor"],this._config.grid?.l2_current_entity,t,"current")}
                ${"three_phase"===i?U`
                      ${this.renderEntityField("grid_l3_v",je("editor.l3_voltage",t),["grid","l3_voltage_entity"],["sensor"],this._config.grid?.l3_voltage_entity,t,"voltage")}
                      ${this.renderEntityField("grid_l3_i",je("editor.l3_current",t),["grid","l3_current_entity"],["sensor"],this._config.grid?.l3_current_entity,t,"current")}
                    `:G}
              </div>
            </div>
          `:G}
    `}renderHomeSection(e,t){const i=this.resolveEffectiveTopology(e),r=[{value:"auto",label:je("editor.unit_auto",t)},{value:"W",label:"W"},{value:"kW",label:"kW"},{value:"MW",label:"MW"}],a=[{value:"auto",label:je("editor.unit_auto",t)},{value:"V",label:"V"},{value:"mV",label:"mV"}];return"adapter"===e.mode?U`
        <div class="callout info">${je("editor.home_guidance",t)}</div>
        ${this.renderAdapterMappingHint("home_power",e.adapter_instance,t)}
        ${this.renderAdapterMappingHint("ac_voltage",e.adapter_instance,t)}
        <div class="sub-group">
          <div class="sub-group-title">${je("editor.adapter_overrides_title",t)}</div>
          <div class="grid-2">
            ${this.renderEntityField("ovr_home_pow",je("editor.home_power_entity",t),["overrides","home_power"],["sensor"],this._config.overrides?.home_power,t,"power")}
            ${this.renderEntityField("ovr_home_v",je("editor.home_voltage_entity",t),["overrides","ac_voltage"],["sensor"],this._config.overrides?.ac_voltage,t,"voltage")}
          </div>
        </div>
      `:U`
      <div class="callout info">${je("editor.home_guidance",t)}</div>
      <div class="grid-2">
        ${this.renderEntityField("home_pow",je("editor.home_power_entity",t),["home","power_entity"],["sensor"],this._config.home?.power_entity,t,"power")}
        ${this.renderSelectField("home_pow_unit",je("editor.power_unit",t),["home","power_unit"],e.home.power_unit??"auto",r)}
        ${this.renderEntityField("home_v",je("editor.home_voltage_entity",t),["home","voltage_entity"],["sensor"],this._config.home?.voltage_entity,t,"voltage")}
        ${this.renderSelectField("home_v_unit",je("editor.voltage_unit",t),["home","voltage_unit"],e.home.voltage_unit??"auto",a)}
        ${this.renderEntityField("home_va",je("editor.home_apparent_power_entity",t),["home","apparent_power_entity"],["sensor"],this._config.home?.apparent_power_entity,t,"apparent_power")}
        ${this.renderEntityField("home_load_pct",je("editor.home_load_percent_entity",t),["home","load_percent_entity"],["sensor"],this._config.home?.load_percent_entity,t,"percent")}
      </div>

      ${"single_phase"!==i?U`
            <div class="sub-group">
              <div class="sub-group-title">${je("editor.home_phase_power",t)}</div>
              <div class="grid-2">
                ${this.renderEntityField("home_l1_p",je("editor.l1_power",t),["home","phase_l1_power_entity"],["sensor"],this._config.home?.phase_l1_power_entity,t,"power")}
                ${this.renderEntityField("home_l2_p",je("editor.l2_power",t),["home","phase_l2_power_entity"],["sensor"],this._config.home?.phase_l2_power_entity,t,"power")}
                ${"three_phase"===i?this.renderEntityField("home_l3_p",je("editor.l3_power",t),["home","phase_l3_power_entity"],["sensor"],this._config.home?.phase_l3_power_entity,t,"power"):G}
              </div>
            </div>
          `:G}
    `}renderInverterSection(e,t){const i=[{value:"none",label:je("editor.supply_none",t)},{value:"binary_switch",label:je("editor.supply_binary",t)},{value:"enum_sensor",label:je("editor.supply_enum",t)}];if("adapter"===e.mode)return U`
        ${this.renderAdapterMappingHint("supply_mode",e.adapter_instance,t)}
        ${this.renderAdapterMappingHint("inverter_status",e.adapter_instance,t)}
        ${this.renderAdapterMappingHint("alarm_summary",e.adapter_instance,t)}
        <div class="sub-group">
          <div class="sub-group-title">${je("editor.adapter_overrides_title",t)}</div>
          <div class="grid-2">
            ${this.renderEntityField("ovr_supply",je("editor.inverter_supply_mode_entity",t),["overrides","supply_mode"],["sensor","binary_sensor","switch"],this._config.overrides?.supply_mode,t)}
            ${this.renderEntityField("ovr_inv_st",je("editor.inverter_operating_state_entity",t),["overrides","inverter_status"],["sensor"],this._config.overrides?.inverter_status,t)}
            ${this.renderEntityField("ovr_alarm_act",je("editor.inverter_alarm_active_entity",t),["overrides","alarm_active"],["binary_sensor","sensor"],this._config.overrides?.alarm_active,t)}
            ${this.renderEntityField("ovr_alarm_sum",je("editor.inverter_alarm_summary_entity",t),["overrides","alarm_summary"],["sensor"],this._config.overrides?.alarm_summary,t)}
            ${this.renderEntityField("ovr_alarm_dis",je("editor.override_alarm_disagreement",t),["overrides","alarm_source_disagreement"],["binary_sensor","sensor"],this._config.overrides?.alarm_source_disagreement,t)}
          </div>
        </div>
      `;const r=e.inverter.supply_mode_type??"none";return U`
      <div class="grid-2">
        ${this.renderSelectField("inv_supply_type",je("editor.inverter_supply_source",t),["inverter","supply_mode_type"],r,i)}
        ${"none"!==r?this.renderEntityField("inv_supply_ent",je("editor.inverter_supply_mode_entity",t),["inverter","supply_entity"],"binary_switch"===r?["binary_sensor","switch","sensor"]:["sensor"],this._config.inverter?.supply_entity,t):G}
        ${this.renderEntityField("inv_status",je("editor.inverter_operating_state_entity",t),["inverter","status_entity"],["sensor"],this._config.inverter?.status_entity,t)}
        ${this.renderEntityField("inv_alarm_active",je("editor.inverter_alarm_active_entity",t),["inverter","alarm_active_entity"],["binary_sensor","sensor"],this._config.inverter?.alarm_active_entity,t)}
        ${this.renderEntityField("inv_alarm_summary",je("editor.inverter_alarm_summary_entity",t),["inverter","alarm_summary_entity"],["sensor"],this._config.inverter?.alarm_summary_entity,t)}
        ${this.renderEntityField("inv_alarm_code",je("editor.inverter_alarm_code_entity",t),["inverter","alarm_code_entity"],["sensor"],this._config.inverter?.alarm_code_entity,t)}
        ${this.renderEntityField("inv_alarm_dis",je("editor.inverter_alarm_disagreement_entity",t),["inverter","alarm_disagreement_entity"],["binary_sensor","sensor"],this._config.inverter?.alarm_disagreement_entity,t)}
        ${this.renderEntityField("inv_fault_cnt",je("editor.inverter_fault_count_entity",t),["inverter","fault_count_entity"],["sensor"],this._config.inverter?.fault_count_entity,t)}
        ${this.renderEntityField("inv_fault_ptr",je("editor.inverter_fault_pointer_entity",t),["inverter","fault_pointer_entity"],["sensor"],this._config.inverter?.fault_pointer_entity,t)}
        ${this.renderEntityField("inv_pv_temp",je("editor.inverter_pv_temp_entity",t),["inverter","pv_temp_entity"],["sensor"],this._config.inverter?.pv_temp_entity,t,"temperature")}
        ${this.renderEntityField("inv_temp",je("editor.inverter_temp_entity",t),["inverter","inverter_temp_entity"],["sensor"],this._config.inverter?.inverter_temp_entity,t,"temperature")}
        ${this.renderEntityField("inv_tx_temp",je("editor.inverter_transformer_temp_entity",t),["inverter","transformer_temp_entity"],["sensor"],this._config.inverter?.transformer_temp_entity,t,"temperature")}
        ${this.renderEntityField("inv_amb_temp",je("editor.inverter_ambient_temp_entity",t),["inverter","ambient_temp_entity"],["sensor"],this._config.inverter?.ambient_temp_entity,t,"temperature")}
        ${this.renderEntityField("inv_bus_pos",je("editor.inverter_bus_pos_entity",t),["inverter","bus_pos_voltage_entity"],["sensor"],this._config.inverter?.bus_pos_voltage_entity,t,"voltage")}
        ${this.renderEntityField("inv_bus_neg",je("editor.inverter_bus_neg_entity",t),["inverter","bus_neg_voltage_entity"],["sensor"],this._config.inverter?.bus_neg_voltage_entity,t,"voltage")}
        ${this.renderEntityField("inv_rated_pow",je("editor.inverter_rated_power_entity",t),["inverter","rated_power_entity"],["sensor"],this._config.inverter?.rated_power_entity,t,"power")}
        ${this.renderEntityField("inv_serial",je("editor.inverter_serial_entity",t),["inverter","serial_entity"],["sensor"],this._config.inverter?.serial_entity,t)}
        ${this.renderEntityField("inv_fw",je("editor.inverter_firmware_entity",t),["inverter","firmware_entity"],["sensor"],this._config.inverter?.firmware_entity,t)}
      </div>
    `}renderAppearanceSection(e,t){const i=[{value:"builtin",label:je("editor.popup_builtin",t)},{value:"more_info",label:je("editor.popup_more_info",t)},{value:"none",label:je("editor.popup_none",t)}],r=Math.round(100*e.appearance.chevron_width_scale);return U`
      <div class="section-stack">
        ${this.renderSelectField("app_popup_mode",je("editor.popup_mode",t),["appearance","popup_mode"],e.appearance.popup_mode,i)}

        <div class="field">
          <label for="field-chevron_width_scale">${je("editor.chevron_width_scale",t)} (${r}%)</label>
          <div class="range-row">
            <input
              id="field-chevron_width_scale"
              type="range"
              data-config-path="appearance.chevron_width_scale"
              min=${Se}
              max=${1}
              step="0.05"
              .value=${String(e.appearance.chevron_width_scale)}
              @input=${e=>{const t=Number(e.target.value);Number.isFinite(t)&&this.updatePath(["appearance","chevron_width_scale"],Number(t.toFixed(2)))}}
            >
            <span class="range-val">${e.appearance.chevron_width_scale.toFixed(2)}</span>
          </div>
        </div>

        ${this.renderCheckboxField("app_centerline",je("editor.show_flow_centerline",t),["appearance","show_flow_centerline"],e.appearance.show_flow_centerline)}

        <div class="callout info" data-testid="appearance-safety-note">${je("editor.appearance_safety_note",t)}</div>

        <div class="grid-2">
          ${this.renderNumberField("app_max_w",je("editor.max_power_w",t),["appearance","max_power_w"],e.appearance.max_power_w,{min:100,max:2e5,step:100,helpText:je("editor.help_max_power_w",t)})}
          ${this.renderNumberField("app_throughput_w",je("editor.throughput_max_w",t),["appearance","throughput_max_w"],e.appearance.throughput_max_w,{min:100,max:4e5,step:100,helpText:je("editor.help_throughput_max_w",t)})}
          ${this.renderNumberField("app_idle_w",je("editor.idle_threshold_w",t),["appearance","idle_threshold_w"],e.appearance.idle_threshold_w,{min:0,max:500,step:5,helpText:je("editor.help_idle_threshold_w",t)})}
        </div>
      </div>
    `}renderAdvancedSection(e,t){const i=Object.keys(this._config).filter(e=>!Vi.has(e));return U`
      <div class="section-stack">
        <div class="grid-2">
          ${this.renderNumberField("adv_tau_ms",je("editor.flow_smooth_tau_ms",t),["advanced","flow_smooth_tau_ms"],e.advanced.flow_smooth_tau_ms,{min:0,max:5e3,step:50,helpText:je("editor.help_flow_smooth_tau_ms",t)})}
          ${this.renderNumberField("adv_speed_curve",je("editor.flow_speed_curve",t),["advanced","flow_speed_curve"],e.advanced.flow_speed_curve,{min:.2,max:2,step:.02,helpText:je("editor.help_flow_speed_curve",t)})}
        </div>
        ${this.renderCheckboxField("adv_diagnostics",je("editor.show_advanced_diagnostics",t),["advanced","show_advanced_diagnostics"],e.advanced.show_advanced_diagnostics,je("editor.help_show_advanced_diagnostics",t))}
        ${this.renderCheckboxField("adv_debug_hit",je("editor.debug_hit",t),["advanced","debug_hit"],e.advanced.debug_hit,je("editor.help_debug_hit",t))}
        ${i.length>0?U`
              <div class="callout info" data-testid="unknown-keys-info">
                ${je("editor.unknown_keys_preserved",t)}: <code>${i.join(", ")}</code>
              </div>
            `:G}
      </div>
    `}renderSectionContent(e,t,i,r){switch(e){case"general":return this.renderGeneralSection(t,i,r);case"solar":return this.renderSolarSection(t,r);case"battery":return this.renderBatterySection(t,r);case"grid":return this.renderGridSection(t,r);case"home":return this.renderHomeSection(t,r);case"inverter":return this.renderInverterSection(t,r);case"appearance":return this.renderAppearanceSection(t,r);case"advanced":return this.renderAdvancedSection(t,r)}}render(){const e=this.getLocale(),t=We(this._config),i=this.findUnavailableEntities(t),r=Ze(this.hass),a=t.normalized;return t.valid&&"manual"===a.mode&&"frontend_hysteresis"===a.grid.confirmation_mode&&a.grid.power_mode&&"backend_confirmed"!==a.grid.power_mode?this._currentGridSmSignature=St(a,tt(a)):this._currentGridSmSignature=void 0,U`
      <div class="editor-root" data-locale=${e}>
        ${this.renderValidationBanner(t,i,e)}

        ${Di.map(t=>{const i=Boolean(this._expanded[t]),o=`section-body-${t}`;return U`
            <section class="section-card" data-section=${t}>
              <button
                type="button"
                class="section-toggle"
                aria-expanded=${i?"true":"false"}
                aria-controls=${o}
                data-section-toggle=${t}
                @click=${()=>this.toggleSection(t)}
              >
                <span>${je(`editor.${t}`,e)}</span>
                <span class="section-chevron ${i?"expanded":""}" aria-hidden="true">▸</span>
              </button>
              ${i?U`
                    <div id=${o} class="section-body">
                      ${this.renderSectionContent(t,a,r,e)}
                    </div>
                  `:G}
            </section>
          `})}
      </div>
    `}}function Wi(){if("undefined"==typeof customElements||customElements.get(pe)||customElements.define(pe,xi),"undefined"==typeof customElements||customElements.get(Fi)||customElements.define(Fi,Oi),"undefined"!=typeof window){window.customCards=window.customCards??[];window.customCards.some(e=>e.type===le)||window.customCards.push({type:le,name:"Universal Inverter Flow",description:"Standalone solar, battery, grid, and home energy flow card supporting Universal Adapter Mode and Manual Entity Mapping.",preview:!0})}}Wi();export{ge as ADAPTER_DISCOVERY_PV_REGEX,_e as ADAPTER_INSTANCE_PATTERN,ue as ADAPTER_SLUG_PATTERN,le as CARD_REGISTRY_TYPE,pe as CARD_TAG,de as CARD_TYPE,ce as CARD_VERSION,Vt as CHANNEL_CURVES,Ht as CHANNEL_LUTS,Nt as CHEVRON_POOL_SIZE,Tt as CHEVRON_UNIT_PATH,Ae as CHEVRON_WIDTH_SCALE_DEFAULT,Ce as CHEVRON_WIDTH_SCALE_MAX,Se as CHEVRON_WIDTH_SCALE_MIN,Dt as COLORS,ye as DIALOG_MECHANISM_DEFAULT,Fi as EDITOR_TAG,$e as FLOW_SMOOTH_TAU_MS_DEFAULT,xe as FLOW_SPEED_CURVE_DEFAULT,Qt as FlowAnimationController,ni as FlowPopupDialog,ke as GRID_ENTER_W_DEFAULT,Ie as GRID_EXIT_W_DEFAULT,Te as GRID_EXPORT_CONFIRM_S_DEFAULT,Pe as GRID_IMPORT_CONFIRM_S_DEFAULT,Ct as GridConfirmationStatusRegistry,Ee as IDLE_THRESHOLD_W_DEFAULT,Ue as LOCALES,Me as MANUAL_GRID_CONFIRMATION_DEFAULT,fe as MAX_POWER_W_DEFAULT,be as MIN_POWER_W_DEFAULT,Pt as ManualGridStateMachine,ve as POPUP_MODE_DEFAULT,Je as REQUIRED_BACKEND_GRID_KEYS,Xe as REQUIRED_CORE_KEYS,he as SHOW_ADVANCED_DIAGNOSTICS_DEFAULT,me as SHOW_FLOW_CENTERLINE_DEFAULT,Ft as SVG_CONSTANTS,Rt as SVG_NS,we as THROUGHPUT_MAX_W_DEFAULT,Ke as UF_CONTRACT_BY_KEY,qe as UF_CONTRACT_FIELDS,xi as UniversalInverterFlowCard,Oi as UniversalInverterFlowEditor,oi as applyViewModelToSvg,Qe as buildAdapterEntityId,At as buildCardViewModel,Mt as buildChevronPath,wi as buildPopupModel,zt as clamp,Ti as collectDomainEntities,Ye as collectLocaleKeys,Lt as computeChannelEdgeFade,Xt as computeFlowVisualParams,St as computeGridSmSignature,Kt as computeSocColor,ti as createPersistentSvg,$i as deepClone,Ni as detectHaPickerCapabilities,Ze as discoverAdapterInstances,Ri as ensureHaCardHelpersLoaded,$t as formatCompactWatts,ze as formatValidationIssue,Ai as getAtPath,Li as getEntityAvailabilityStatus,kt as gridConfirmationRegistry,et as mapAdapterEntities,tt as mapManualEntities,De as normalizeAdapterSlug,vt as normalizeAlarmAndProvenance,ct as normalizeBatteryPower,nt as normalizeCurrentA,_t as normalizeGridInputs,gt as normalizeHomePower,ht as normalizeInverterStatus,at as normalizePowerW,st as normalizeSocPercent,mt as normalizeSupplyMode,dt as normalizeTemperature,ot as normalizeVoltageV,rt as parseNumericEntityState,Wi as registerCustomCard,He as resolveLocale,jt as sampleCurveAtFraction,ut as selectPvVoltage,Ci as setAtPath,Ii as stableConfigEquals,ki as switchConfigMode,je as t,We as validateAndNormalizeConfig};
