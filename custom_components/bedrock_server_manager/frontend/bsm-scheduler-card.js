import{b as v}from"./shared-JCWZIVII.js";import{i as a,j as _,l as k}from"./shared-5XY5SSVD.js";var u={mode:"parallel",delay_seconds:0,max_concurrency:null,continue_on_failure:!0,overlap_policy:"skip"},w=new Set(["player:scan","system:prune_downloads","system:sync_marketplace_sources"]);function E(d){if(!d||typeof d!="object")return"Global (no targets)";let s=Object.entries(d).filter(([,t])=>Array.isArray(t)&&t.length>0).map(([t,i])=>i.length<=3?`${t}: ${i.join(", ")}`:`${t}: ${i.slice(0,2).join(", ")} (+${i.length-2})`);return s.length?s.join(" \xD7 "):"Global (no targets)"}var m=class extends v{static title="Scheduler";static role="manager";static key="bsm_version";static properties={scheduleId:{state:!0},configuration:{state:!0},targetsJson:{state:!0},serverTargetsText:{state:!0},options:{state:!0}};constructor(){super(),this.resetForm()}resetForm(){this.scheduleId="",this.options="{}",this.serverTargetsText="",this.targetsJson="",this.configuration={task:"",targets:null,execution:{...u},enabled:!1,time:"03:00",timezone:"",weekdays:[0,1,2,3,4,5,6],catch_up:!0},this._baseline=this.formSnapshot()}formSnapshot(){return JSON.stringify([this.scheduleId,this.configuration,this.serverTargetsText,this.targetsJson,this.options])}isTargetless(s){let t=this.result?.task_definitions?.[s];return t&&"target_schema"in t?t.target_schema===null:w.has(s)}isServerOnlyTask(s){let t=this.result?.task_definitions?.[s];if(t?.target_resources){let i=Object.keys(t.target_resources);return i.length===1&&t.target_resources[i[0]]==="servers"}return!this.isTargetless(s)}loadEntry(s){if(this.formSnapshot()!==this._baseline&&!window.confirm("Discard unsaved schedule changes?"))return;this.scheduleId=s.schedule_id;let{options:t,targets:i,execution:o,...l}=s.configuration;this.configuration={...l,targets:i??null,execution:{...u,...o||{}}},this.serverTargetsText=Array.isArray(i?.servers)?i.servers.join(", "):"",this.targetsJson=i?JSON.stringify(i,null,2):"",this.options=JSON.stringify(t||{},null,2),this._baseline=this.formSnapshot()}selectedChanged(){super.selectedChanged(),this.resetForm(),this._catalogRequested=!1,this.syncState()}reconnected(){super.reconnected(),this._catalogRequested=!1,this.syncState()}syncState(){this.available&&!this._catalogRequested&&(this._catalogRequested=!0,this.read("list_schedules"))}get taskTypes(){return[...new Set([...this.result?.task_types||[],...Object.keys(this.result?.task_definitions||{})])].sort()}async read(s,t={},i=!0){let o=await super.read(s,t,i);if(o&&i&&s==="list_schedules"&&!this.configuration.task){let l=this.formSnapshot()===this._baseline;this.change("task",this.taskTypes[0]||""),l&&(this._baseline=this.formSnapshot())}return o}change(s,t){this.configuration={...this.configuration,[s]:t}}changeExecution(s,t){this.configuration={...this.configuration,execution:{...u,...this.configuration.execution||{},[s]:t}}}async action(s,...t){let i=this._generation,o=await super.action(s,...t);return o&&i===this._generation&&["save_schedule","delete_schedule","control_schedule","retry_execution_group","control_execution_group"].includes(s)&&await this.read("list_schedules"),o}buildTargetsPayload(){if(this.isTargetless(this.configuration.task))return null;if(this.isServerOnlyTask(this.configuration.task)){let s=this.serverTargetsText.split(",").map(t=>t.trim()).filter(Boolean);return s.length?{servers:s}:null}return this.targetsJson.trim()?JSON.parse(this.targetsJson):null}async save(){try{let s=JSON.parse(this.options||"{}"),t=this.buildTargetsPayload(),{timezone:i,execution:o,...l}=this.configuration,r={...u,...o||{}};await this.action("save_schedule",{schedule_id:this.scheduleId,configuration:{...l,targets:t,execution:{mode:r.mode,delay_seconds:Number(r.delay_seconds||0),max_concurrency:r.max_concurrency===""||r.max_concurrency===null||r.max_concurrency===void 0?null:Number(r.max_concurrency),continue_on_failure:!!r.continue_on_failure,overlap_policy:r.overlap_policy||"skip"},...i.trim()?{timezone:i.trim()}:{},options:s}},"Schedule saved.")&&(this._baseline=this.formSnapshot())}catch(s){this.error=s.message}}render(){let s=this.busy||this.loading||!this.available,t=this.configuration,i={...u,...t.execution||{}},o=this.taskTypes,l=this.result?.task_definitions?.[t.task],r=this.isTargetless(t.task),h=this.isServerOnlyTask(t.task),x=l?.execution_modes?.length?l.execution_modes:r?["parallel"]:["parallel","sequential","staggered"],y=r||(h?this.serverTargetsText.split(",").map(e=>e.trim()).filter(Boolean).length>0:!!this.targetsJson.trim()),T=[{value:"",label:"Select task"},...t.task&&!o.includes(t.task)?[{value:t.task,label:`${t.task} (unavailable)`}]:[],...o];return this.frame(a`${this.readNotice()}${this.readButton("Refresh schedules","list_schedules")}
        <p class="muted">
          Leave timezone blank for the application default. Schedules run on the
          BSM host. Use an IANA timezone such as America/Los_Angeles; daylight
          saving changes apply automatically.
        </p>
        ${this.result?a`<p>
                  Host: ${this.result.host_timezone||"Unknown"} · Server time:
                  ${this.result.server_time||"Unknown"}
                </p>
                ${this.result.timezone_database_available===!1?a`<p class="error">Timezone data is missing on the BSM host.</p>`:""}${(this.result.schedules||[]).map(e=>{let c={...u,...e.configuration.execution||{}},n=e.recent_groups?.[0],g=!!n&&((n.failed_targets||0)>0||(n.skipped_targets||0)>0||["partial","failed","interrupted","cancelled"].includes(n.status)),$=!!n&&["pending","running"].includes(n.status),f=!!n&&n.status==="paused",S=$||f;return a`<div class="tile">
                    <strong>${e.schedule_id}</strong
                    ><span
                      >${e.configuration.task} ·
                      ${E(e.configuration.targets)} ·
                      ${c.mode}${c.delay_seconds?` (${c.delay_seconds}s)`:""}
                      · ${e.configuration.time}
                      ${e.configuration.timezone}</span
                    ><small
                      >Next:
                      ${e.next_run_at?new Date(e.next_run_at).toLocaleString():"Not scheduled"}
                      · ${e.last_status||"Not run"}</small
                    >
                    ${n?a`<small
                            >Latest group: ${n.status}
                            (${n.completed_targets||0}/${n.total_targets||0}
                            completed${n.failed_targets?`, ${n.failed_targets} failed`:""}${n.skipped_targets?`, ${n.skipped_targets} skipped`:""})</small
                          >`:""}
                    ${e.missing_targets?.length?a`<p class="error">Missing target(s): ${e.missing_targets.join(", ")}</p>`:""}
                    ${e.next_attempt_at?a`<small>Next attempt: ${new Date(e.next_attempt_at).toLocaleString()}</small>`:""}
                    ${e.blocked_reason?a`<small>${e.blocked_reason}</small>`:""}
                    ${e.retry_exhausted?a`<p class="error">Automatic retries exhausted.</p>`:""}
                    <div class="actions">
                      ${[["run_now","Run now"],[e.configuration.enabled?"pause":"resume",e.configuration.enabled?"Pause":"Resume"],...["failed","partial","interrupted","deferred"].includes(e.last_status)?[["retry","Retry now"]]:[]].map(([p,b])=>a`<button ?disabled=${s||this.actionDenied("control_schedule")||["run_now","retry"].includes(p)&&!e.available} @click=${()=>this.action("control_schedule",{schedule_id:e.schedule_id,action:p,...e.revision?{revision:e.revision}:{}},"Schedule action accepted.",{confirm:p==="run_now"||p==="retry"?`${b} for ${e.schedule_id}?`:null})}>${b}</button>`)}
                      ${$?a`<button
                              ?disabled=${s||this.actionDenied("control_execution_group")}
                              @click=${()=>this.action("control_execution_group",{group_id:n.group_id,action:"pause"},"Execution group paused.")}
                            >
                              Pause Run
                            </button>`:""}
                      ${f?a`<button
                              ?disabled=${s||this.actionDenied("control_execution_group")}
                              @click=${()=>this.action("control_execution_group",{group_id:n.group_id,action:"resume"},"Execution group resumed.")}
                            >
                              Resume Run
                            </button>`:""}
                      ${S?a`<button
                              ?disabled=${s||this.actionDenied("control_execution_group")}
                              @click=${()=>this.action("control_execution_group",{group_id:n.group_id,action:"cancel"},"Execution group cancelled.",{confirm:`Cancel execution group ${n.group_id}?`})}
                            >
                              Cancel Run
                            </button>`:""}
                      ${g?a`<button
                              ?disabled=${s||this.actionDenied("retry_execution_group")}
                              @click=${()=>this.action("retry_execution_group","control_execution_group",{group_id:n.group_id},"Failed targets queued for retry.",{confirm:`Retry failed targets in group ${n.group_id}?`})}
                            >
                              Retry Failed
                            </button>`:""}
                      <button
                        ?disabled=${s}
                        @click=${()=>this.loadEntry(e)}
                      >
                        Edit</button
                      ><button
                        ?disabled=${s||this.actionDenied("delete_schedule")}
                        @click=${()=>this.action("delete_schedule",{schedule_id:e.schedule_id},"Schedule deleted.",{confirm:`Delete ${e.schedule_id}?`})}
                      >
                        Delete
                      </button>
                    </div>
                    ${e.last_error?a`<p class="error">${e.last_error}</p>`:""}
                  </div>`})}`:""}
        <h3>Schedule configuration</h3>
        ${this.result?o.length?"":a`<p>No scheduler tasks are currently available on this manager.</p>`:a`<p>Load the manager's registered tasks before creating a schedule.</p>`}
        ${t.task&&!o.includes(t.task)?a`<p class="error">This task is not currently registered. Select an available task before saving.</p>`:""}
        ${l?a`<p>
                  ${l.description||t.task}${l.owner?a`<small>Provided by: ${l.owner}</small>`:""}
                </p>
                ${l.options_schema?a`<details>
                        <summary>Task options schema</summary>
                        ${_(l.options_schema)}
                      </details>`:""}`:""}
        <fieldset ?disabled=${s}>
          <div class="grid">
            ${this.input("Schedule ID",this.scheduleId,e=>this.scheduleId=e)}${this.selectInput("Task",t.task,T,e=>this.change("task",e))}
            ${r?"":h?this.input("Servers (comma-separated)",this.serverTargetsText,e=>this.serverTargetsText=e):""}
            ${this.input("Time",t.time,e=>this.change("time",e),"time")}
            <label
              >Timezone<input
                aria-label="Timezone"
                list="schedule-timezones"
                .value=${t.timezone}
                @input=${e=>this.change("timezone",e.target.value)}
              /><datalist id="schedule-timezones">
                ${(this.result?.timezones||["UTC","America/Los_Angeles"]).map(e=>a`<option value=${e}></option>`)}
              </datalist></label
            >
            ${r?"":a`${this.selectInput("Execution mode",i.mode,x.map(e=>({value:e,label:e[0].toUpperCase()+e.slice(1)})),e=>this.changeExecution("mode",e))}
                  ${i.mode!=="parallel"?this.input("Delay (seconds)",i.delay_seconds,e=>this.changeExecution("delay_seconds",Number(e)),"number"):""}
                  ${i.mode!=="sequential"?this.input("Max concurrency",i.max_concurrency??"",e=>this.changeExecution("max_concurrency",e===""?null:Number(e)),"number"):""}`}
            ${this.selectInput("Overlap policy",i.overlap_policy,[{value:"skip",label:"Skip overlapping run"},{value:"queue",label:"Queue one pending run"},{value:"allow",label:"Allow concurrent runs"}],e=>this.changeExecution("overlap_policy",e))}
          </div>
          ${!r&&!h?a`<label
                  >Targets (JSON)<textarea
                    aria-label="Targets"
                    .value=${this.targetsJson}
                    @input=${e=>this.targetsJson=e.target.value}
                  ></textarea>
                </label>`:""}
          <div class="row">
            ${["Mon","Tue","Wed","Thu","Fri","Sat","Sun"].map((e,c)=>a`<label class="row"><input style="width:auto" type="checkbox" aria-label=${e} .checked=${t.weekdays.includes(c)} @change=${n=>this.change("weekdays",n.target.checked?[...t.weekdays,c].sort():t.weekdays.filter(g=>g!==c))} />${e}</label>`)}
          </div>
          <div class="row">
            ${[["enabled","Enabled"],["catch_up","Catch up after downtime"]].map(([e,c])=>a`<label class="row"
                  ><input
                    style="width:auto"
                    type="checkbox"
                    .checked=${t[e]}
                    @change=${n=>this.change(e,n.target.checked)}
                  />${c}</label
                >`)}
            ${r?"":a`<label class="row"
                    ><input
                      style="width:auto"
                      type="checkbox"
                      .checked=${!!i.continue_on_failure}
                      @change=${e=>this.changeExecution("continue_on_failure",e.target.checked)}
                    />Continue on failure</label
                  >`}
          </div>
          <label
            >Task options (JSON)<textarea
              aria-label="Task options"
              .value=${this.options}
              @input=${e=>this.options=e.target.value}
            ></textarea>
          </label>
        </fieldset>
        <button
          ?disabled=${s||this.actionDenied("save_schedule")||!o.includes(t.task)||!this.scheduleId||!y||!t.weekdays.length}
          @click=${this.save}
        >
          Save schedule
        </button>
        <details>
          <summary>Execution history and supported tasks</summary>
          ${_(this.result)}
        </details>`)}};k("bsm-scheduler-card",m,"BSM Scheduler","Manage multi-target backup, verification, and plugin task schedules with execution policies and group retries.");
