import{b as d,i as n,l as o,m as c}from"./shared-H7PK4CHZ.js";var l=class extends c{static title="Installed addons";static key="server_addons_count";static properties={type:{state:!0},stopStartServer:{state:!0}};constructor(){super(),this.type="behavior",this.stopStartServer=!1}syncState(){if(this.available){let t=this.state.attributes.server_addons_list||{};this.draft.update(Object.fromEntries(Object.entries(t).map(([e,s])=>[e,s.map(a=>a.uuid)]))),this.requestUpdate()}}selectedChanged(){this.stopStartServer=!1,this.syncState()}lifecycleOptions(){return this.stopStartServer?{stop_start_server:!0}:{}}get packs(){let t=`${this.type}_packs`,e=this.state?.attributes.server_addons_list?.[t]||[],s=this.draft.value[t]||[],a=i=>{let r=s.indexOf(i.uuid);return r<0?s.length:r};return[...e].sort((i,r)=>a(i)-a(r))}move(t,e){let s=`${this.type}_packs`,a=[...this.packs];[a[t],a[t+e]]=[a[t+e],a[t]],this.draft.set(s,a.map(i=>i.uuid)),this.requestUpdate()}async save(){if(this.draft.conflicts.length)return;if(await this.action("reorder_addons",{pack_type:this.type,uuids:this.packs.filter(e=>e.status==="ACTIVE").map(e=>e.uuid),...this.lifecycleOptions()},"Addon order saved.")){let e=`${this.type}_packs`,s=this.draft.value[e];delete this.draft.changes[e],this.draft.base[e]=d(s),this.draft.live[e]=d(s),this.requestUpdate()}}render(){return this.frame(n`${this.selectInput("Pack type",this.type,["behavior","resource"],t=>this.type=t)}<label
          class="row"
        >
          <input
            style="width:auto"
            type="checkbox"
            .checked=${this.stopStartServer}
            ?disabled=${this.busy||!this.available}
            @change=${t=>this.stopStartServer=t.target.checked}
          />
          Stop server before addon changes and restart after
        </label>
        ${this.editNotice()}${this.packs.map((t,e)=>n`<section class="tile">
              <div class="heading">
                <strong>${t.name||t.uuid}</strong
                ><small>${t.status}</small>
              </div>
              <div class="actions">
                ${this.button(t.status==="ACTIVE"?"Disable":"Enable",t.status==="ACTIVE"?"disable_addon":"enable_addon",{pack_uuid:t.uuid,pack_type:this.type,...this.lifecycleOptions()})}${this.button("Uninstall","uninstall_addon",{pack_uuid:t.uuid,pack_type:this.type,...this.lifecycleOptions()},{confirm:`Uninstall ${t.name||t.uuid}?`})}<button
                  aria-label=${`Move ${t.name} up`}
                  ?disabled=${this.busy||!this.available||e===0}
                  @click=${()=>this.move(e,-1)}
                >
                  ↑</button
                ><button
                  aria-label=${`Move ${t.name} down`}
                  ?disabled=${this.busy||!this.available||e===this.packs.length-1}
                  @click=${()=>this.move(e,1)}
                >
                  ↓
                </button>
              </div>
              ${t.subpacks?.length?this.selectInput(`Subpack for ${t.name}`,t.active_subpack||"",[{value:"",label:"Default"},...t.subpacks.map(s=>({value:s.folder_name,label:s.name||s.folder_name}))],s=>this.action("update_addon_subpack",{pack_uuid:t.uuid,pack_type:this.type,subpack_name:s,...this.lifecycleOptions()})):""}
            </section>`)}${this.available&&!this.packs.length?n`<p class="muted">No ${this.type} packs installed.</p>`:""}<button
          ?disabled=${this.busy||!this.available||this.actionDenied("reorder_addons")||!this.draft.dirty||this.draft.conflicts.length>0}
          @click=${this.save}
        >
          Save addon order
        </button>`)}};o("bsm-addon-card",l,"BSM Addons","Enable, configure and reorder installed addons.");
