import{a as n,f as o,i,l as c,m as d}from"./shared-H7PK4CHZ.js";var r=class extends d{static title="Install server content";static properties={source:{state:!0},file:{state:!0},uploadPath:{state:!0},canUpload:{state:!0},stopStartServer:{state:!0}};static getConfigForm(){let e=super.getConfigForm();return e.schema.push({name:"content_source_sensor_entity",selector:{entity:{integration:"bedrock_server_manager",domain:"sensor"}}}),e}setConfig(e){super.setConfig(e),this.source=e.content_source_sensor_entity||""}selectedChanged(){this.file="",this.canUpload=!1,this.stopStartServer=!1,this._checked=""}reconnected(){super.reconnected(),this._checked="",this.available&&this.syncState()}syncState(){if(!this.available||this._checked===this.selection)return;this._checked=this.selection;let e=this._generation;this.responseService("discover_operations",{}).then(l=>{e===this._generation&&(this.canUpload=(l.results?.[0]?.result?.operations||[]).some(s=>s.operation_id==="upload_content"))}).catch(()=>{e===this._generation&&(this._checked="")})}render(){let e=this.state?.attributes.bsm_manager_url,l=Object.entries(this.hass?.states||{}).filter(([,t])=>e&&t.attributes.bsm_manager_url===e&&(t.attributes.available_worlds_list||t.attributes.available_addons_list)),s=l.find(([t])=>t===this.source)?.[1],a=s?.attributes.available_worlds_list?"world":"addon",h=(s?.attributes.available_worlds_list||s?.attributes.available_addons_list||[]).map(o);return this.frame(i`${this.selectInput("Content source",this.source||"",[{value:"",label:"Select source"},...l.map(([t,u])=>({value:t,label:u.attributes.friendly_name||t}))],t=>{this.source=t,this.file=""})}${this.selectInput("File",this.file||"",[{value:"",label:"Select file"},...h],t=>this.file=t)}${s&&n(s)?i`<p class="error">The content source is unavailable.</p>`:""}${a==="addon"?i`<label class="row">
                <input
                  style="width:auto"
                  type="checkbox"
                  .checked=${!!this.stopStartServer}
                  ?disabled=${!this.available||this.busy}
                  @change=${t=>this.stopStartServer=t.target.checked}
                />
                Stop server before installing addon and restart after
              </label>`:""}<button
          ?disabled=${!this.available||this.busy||this.actionDenied(`install_${a}`)||!this.file||n(s)}
          @click=${()=>this.action(`install_${a}`,{filename:this.file,...a==="addon"&&this.stopStartServer?{stop_start_server:!0}:{}},"Request accepted.",{confirm:a==="world"?"Installing a world replaces this server\u2019s current world. Continue?":null})}
        >
          Install ${a}
        </button>
        ${this.button("Export world","export_world",{},{message:"Export requested."})}
        ${this.canUpload?i`<details>
                <summary>Upload from Home Assistant</summary>
                <small
                  >The file must be inside a Home Assistant allowed path.</small
                >${this.input("File path",this.uploadPath||"",t=>this.uploadPath=t)}<button
                  ?disabled=${!this.available||this.busy||this.actionDenied("upload_content")||!this.uploadPath}
                  @click=${()=>this.action("upload_content",{file_path:this.uploadPath},"Content uploaded.")}
                >
                  Upload content
                </button>
              </details>`:i`<small>Uploads require the content-uploader plugin.</small>`}`)}};c("bsm-content-card",r,"BSM Content","Install available worlds or addons and follow task outcomes.");customElements.get("bsm-content-installer-card")||customElements.define("bsm-content-installer-card",class extends r{});
