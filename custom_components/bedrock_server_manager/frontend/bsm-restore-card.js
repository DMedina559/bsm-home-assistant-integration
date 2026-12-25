import{a as u,b as d}from"./shared-KC6SSC3K.js";import{i,j as c,l as p}from"./shared-H7PK4CHZ.js";var v=[{value:"world",label:"Active world (includes world packs)"},{value:"server.properties",label:"Server properties"},{value:"allowlist.json",label:"Allowlist"},{value:"permissions.json",label:"Player permissions"},{value:"script_config",label:"Script configuration"},{value:"bsm_settings",label:"BSM server settings"},{value:"behavior_packs",label:"Server behavior packs"},{value:"resource_packs",label:"Server resource packs"},{value:"development_behavior_packs",label:"Development behavior packs"},{value:"development_resource_packs",label:"Development resource packs"}],b=["world","server.properties","allowlist.json","permissions.json","script_config","bsm_settings"],l=class extends d{static title="Server backups";static key="world_backups_count";static properties={filePath:{state:!0},recoveryKey:{state:!0},backups:{state:!0},backupId:{state:!0},mode:{state:!0},encryption:{state:!0},stopStartServer:{state:!0},stopRunningOnRestore:{state:!0},restartOnRestore:{state:!0},components:{state:!0},choices:{state:!0},manifest:{state:!0},plan:{state:!0},selectedComponents:{state:!0}};constructor(){super(),this.resetBackupState()}resetBackupState(){this.filePath="",this.recoveryKey="",this.backups=null,this.backupId="",this.mode="default",this.encryption="default",this.stopStartServer=!1,this.stopRunningOnRestore=!0,this.restartOnRestore=!0,this.components=[...b],this.choices=v.map(t=>({...t})),this.manifest=null,this.plan=null,this.selectedComponents=[],this._handled=new Set,this._discoveredFor=""}selectedChanged(){super.selectedChanged(),this.resetBackupState()}reconnected(){super.reconnected(),this.plan=null,this._discoveredFor="",this.available&&this.syncState()}syncState(){!this.available||this._discoveredFor===this.selection||(this._discoveredFor=this.selection,this.discoverComponentChoices(!1))}chooseBackup(t){this.backupId=t,this.manifest=null,this.plan=null,this.selectedComponents=[]}async discoverComponentChoices(t=!0){let s=this._generation;try{let e=u(await this.responseService("discover_operations",{}));if(s!==this._generation)return;let o=e?.operations?.find(r=>r.operation_id==="create_server_snapshot")?.request_body?.content?.["application/json"]?.schema?.properties?.components,n=o?.anyOf?.find(r=>r.type==="array")||o,h=(n?.items?.enum||[]).map(r=>({value:r,label:n?.["x-bsm-choice-labels"]?.[r]||r}));h.length&&(this.choices=h,this.components.length||(this.components=n?.["x-bsm-default-components"]||[...b]))}catch(e){s===this._generation&&(t?this.error=e.message:this._discoveredFor="")}}async refresh(){let t=this._generation,s=await this.read("list_server_snapshots",{});!s||t!==this._generation||(this.backups=s.backups||[],this.backups.some(e=>e.backup_id===this.backupId)||this.chooseBackup(""),await this.discoverComponentChoices(!0))}_showTasks(){super._showTasks();for(let{task:t}of this._tasks.values())if(!(t.status!=="completed"||this._handled.has(t.id))){if(this._handled.add(t.id),t.result?.backup?.backup_id){let s=t.result.backup;this.backups=[s,...(this.backups||[]).filter(e=>e.backup_id!==s.backup_id)]}t.result?.backup?.backup_id===this.backupId&&(this.manifest=t.result.backup.manifest,this.selectedComponents=Object.entries(this.manifest?.components||{}).filter(([,s])=>s==="included").map(([s])=>s),this.plan=null),t.result?.plan?.backup_id===this.backupId&&(this.plan=t.result.plan)}}componentLabel(t){return this.choices.find(s=>s.value===t)?.label||t}selectionFields(t,s,e){return i`<fieldset ?disabled=${this.busy||this.loading}>
      <legend>Components</legend>
      ${t.map(a=>i`<label class="row"><input style="width:auto" type="checkbox" .checked=${s.includes(a.value)} @change=${o=>e(o.target.checked?[...s,a.value]:s.filter(n=>n!==a.value))} />${a.label}</label>`)}
    </fieldset>`}async action(t,...s){let e=this._generation,a=await super.action(t,...s);return a&&e===this._generation&&t==="restore_server_snapshot"&&(this.plan=null),a}credential(){return this.recoveryKey?{recovery_key:this.recoveryKey}:{}}requestData(){return{backup_id:this.backupId,components:this.selectedComponents,...this.credential()}}render(){let t=this.busy||this.loading||!this.available,s=Object.entries(this.manifest?.components||{}).filter(([,e])=>e==="included").map(([e])=>({value:e,label:this.componentLabel(e)}));return this.frame(i`${this.readNotice()}
        <div class="actions">
          <button ?disabled=${t} @click=${this.refresh}>
            Refresh backups</button
          >${this.readButton("Backup health","get_backup_health")}${this.readButton("Recovery status","get_restore_recovery")}
        </div>
        <h3>Create backup</h3>
        ${this.selectInput("Backup contents",this.mode,[{value:"default",label:"Use configured default"},{value:"world",label:"World only"},{value:"selected",label:"Selected components"},{value:"full",label:"Full server directory"}],e=>this.mode=e)}
        ${this.mode==="world"?i`<p class="muted">
                Captures the active world and its world-local packs.
              </p>`:""}
        ${this.mode==="full"?i`<p class="muted">
                Includes every world, binaries, configuration, server packs, and
                BSM server settings. Stop the server first or enable stop and
                restart.
              </p>`:""}
        ${this.mode==="selected"?this.selectionFields(this.choices,this.components,e=>this.components=e):""}
        ${this.mode==="selected"&&!this.components.length?i`<p class="error" role="alert">
                Select at least one component.
              </p>`:""}
        ${this.selectInput("Encryption",this.encryption,[{value:"default",label:"Use configured default"},{value:"encrypted",label:"Encrypted"},{value:"plain",label:"Unencrypted"}],e=>this.encryption=e)}
        <label class="row">
          <input
            style="width:auto"
            type="checkbox"
            .checked=${this.stopStartServer}
            ?disabled=${t}
            @change=${e=>this.stopStartServer=e.target.checked}
          />
          Stop server before backup and restart after
        </label>
        <button
          class="primary"
          ?disabled=${t||this.actionDenied("create_server_snapshot")||this.mode==="selected"&&!this.components.length}
          @click=${()=>this.action("create_server_snapshot",{...this.mode==="default"?{}:{mode:this.mode,...this.mode==="selected"?{components:this.components}:{}},...this.encryption==="default"?{}:{encrypted:this.encryption==="encrypted"},...this.stopStartServer?{stop_start_server:!0}:{}},"Backup requested.")}
        >
          Create backup
        </button>
        <h3>Saved backups</h3>
        ${this.backups===null?i`<p class="muted">Load backups to see available archives.</p>`:this.backups.length?this.selectInput("Backup",this.backupId,[{value:"",label:"Select backup"},...this.backups.map(e=>({value:e.backup_id,label:`${e.label||e.filename} \xB7 ${e.created_at?new Date(e.created_at).toLocaleString():"Unknown time"} \xB7 ${e.verification?.status||"unverified"}`}))],e=>this.chooseBackup(e)):i`<p>No backups available.</p>`}
        ${this.backupId?i`<div class="actions"><button ?disabled=${t} @click=${()=>this.action("inspect_server_snapshot",{backup_id:this.backupId,...this.credential()},"Inspection requested.")}>Inspect</button>${["verify","pin","unpin","drill"].map(e=>i`<button ?disabled=${t} @click=${()=>this.action("manage_server_snapshot",{backup_id:this.backupId,action:e,...this.credential()},"Request accepted.")}>${{verify:"Verify",pin:"Pin",unpin:"Unpin",drill:"Recovery drill"}[e]}</button>`)}</div>`:""}
        ${this.manifest?i`<h3>Restore selection</h3>
                ${this.selectionFields(s,this.selectedComponents,e=>{this.selectedComponents=e,this.plan=null})}
                <div class="actions">
                  <button
                    ?disabled=${t||!this.selectedComponents.length}
                    @click=${()=>{this.plan=null,this.action("plan_snapshot_restore",this.requestData(),"Review requested.")}}
                  >
                    Review restore</button
                  ><button
                    ?disabled=${t||!this.selectedComponents.length}
                    @click=${()=>this.action("dry_run_server_restore",this.requestData(),"Dry run requested.")}
                  >
                    Dry run
                  </button>
                </div>`:""}
        ${this.plan?i`<h3>Restore review</h3>
                ${c({...this.plan,token:void 0})}
                <label class="row">
                  <input
                    style="width:auto"
                    type="checkbox"
                    .checked=${this.stopRunningOnRestore}
                    ?disabled=${t}
                    @change=${e=>this.stopRunningOnRestore=e.target.checked}
                  />
                  Stop server if running before restore
                </label>
                <label class="row">
                  <input
                    style="width:auto"
                    type="checkbox"
                    .checked=${this.restartOnRestore}
                    ?disabled=${t}
                    @change=${e=>this.restartOnRestore=e.target.checked}
                  />
                  Restart server after restore
                </label>
                <button
                  class="primary"
                  ?disabled=${t}
                  @click=${()=>{let e=this.plan;this.action("restore_server_snapshot",{backup_id:e.backup_id,components:e.components,token:e.token,stop_running:this.stopRunningOnRestore,restart:this.restartOnRestore,...this.credential()},"Restore requested.",{confirm:"Restore the reviewed components? Current data will be replaced and the server may stop and restart."})}}
                >
                  Restore reviewed components
                </button>`:""}
        <details>
          <summary>Files and recovery key</summary>
          <form @submit=${e=>e.preventDefault()}>
            ${this.input("File path on Home Assistant",this.filePath,e=>this.filePath=e)}
            ${this.input("Recovery key (optional)",this.recoveryKey,e=>{this.recoveryKey=e,this.plan=null},"password")}
            <p class="muted">
              Use an allowed Home Assistant directory. Downloads need a new
              filename. A recovery key is only needed when the BSM host does not
              have the archive key.
            </p>
            <div class="actions">
              <button
                type="button"
                ?disabled=${t||!this.filePath}
                @click=${()=>this.action("import_server_snapshot",{file_path:this.filePath,...this.credential()},"Import requested.")}
              >
                Import archive</button
              ><button
                type="button"
                ?disabled=${t||!this.filePath||!this.backupId}
                @click=${()=>this.action("download_server_snapshot",{backup_id:this.backupId,file_path:this.filePath},"Archive saved on Home Assistant.")}
              >
                Export archive
              </button>
            </div>
          </form>
        </details>
        <div class="actions">
          ${this.button("Prune backups","prune_backups",{},{confirm:"Prune unprotected backups using retention settings? Removed backups cannot be recovered."})}${this.button("Retry recovery","recover_server_backup",{},{confirm:"Retry restore journal recovery? Stop the server first; recovery can roll back server data."})}
        </div>
        <details>
          <summary>Health and recovery details</summary>
          ${c(this.result)}
        </details>`)}};p("bsm-restore-card",l,"BSM Backups and Restore","Create component backups, inspect archives, verify, and review restores before applying.");
