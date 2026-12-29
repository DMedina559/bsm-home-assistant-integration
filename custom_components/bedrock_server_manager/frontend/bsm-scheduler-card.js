import{b}from"./shared-JCWZIVII.js";import{i,j as m,l as $}from"./shared-5XY5SSVD.js";var u={mode:"parallel",delay_seconds:0,max_concurrency:null,continue_on_failure:!0,overlap_policy:"skip"},x=new Set(["player:scan","system:prune_downloads","system:sync_marketplace_sources"]);function T(d){if(!d||typeof d!="object")return"Global (no targets)";let s=Object.entries(d).filter(([,t])=>Array.isArray(t)&&t.length>0).map(([t,a])=>a.length<=3?`${t}: ${a.join(", ")}`:`${t}: ${a.slice(0,2).join(", ")} (+${a.length-2})`);return s.length?s.join(" \xD7 "):"Global (no targets)"}var _=class extends b{static title="Scheduler";static role="manager";static key="bsm_version";static properties={scheduleId:{state:!0},configuration:{state:!0},targetsJson:{state:!0},serverTargetsText:{state:!0},options:{state:!0}};constructor(){super(),this.resetForm()}resetForm(){this.scheduleId="",this.options="{}",this.serverTargetsText="",this.targetsJson="",this.configuration={task:"",targets:null,execution:{...u},enabled:!1,time:"03:00",timezone:"",weekdays:[0,1,2,3,4,5,6],catch_up:!0},this._baseline=this.formSnapshot()}formSnapshot(){return JSON.stringify([this.scheduleId,this.configuration,this.serverTargetsText,this.targetsJson,this.options])}isTargetless(s){let t=this.result?.task_definitions?.[s];return t&&"target_schema"in t?t.target_schema===null:x.has(s)}isServerOnlyTask(s){let t=this.result?.task_definitions?.[s];if(t?.target_resources){let a=Object.keys(t.target_resources);return a.length===1&&t.target_resources[a[0]]==="servers"}return!this.isTargetless(s)}loadEntry(s){if(this.formSnapshot()!==this._baseline&&!window.confirm("Discard unsaved schedule changes?"))return;this.scheduleId=s.schedule_id;let{options:t,targets:a,execution:r,...l}=s.configuration;this.configuration={...l,targets:a??null,execution:{...u,...r||{}}},this.serverTargetsText=Array.isArray(a?.servers)?a.servers.join(", "):"",this.targetsJson=a?JSON.stringify(a,null,2):"",this.options=JSON.stringify(t||{},null,2),this._baseline=this.formSnapshot()}selectedChanged(){super.selectedChanged(),this.resetForm(),this._catalogRequested=!1,this.syncState()}reconnected(){super.reconnected(),this._catalogRequested=!1,this.syncState()}syncState(){this.available&&!this._catalogRequested&&(this._catalogRequested=!0,this.read("list_schedules"))}get taskTypes(){return[...new Set([...this.result?.task_types||[],...Object.keys(this.result?.task_definitions||{})])].sort()}async read(s,t={},a=!0){let r=await super.read(s,t,a);if(r&&a&&s==="list_schedules"&&!this.configuration.task){let l=this.formSnapshot()===this._baseline;this.change("task",this.taskTypes[0]||""),l&&(this._baseline=this.formSnapshot())}return r}change(s,t){this.configuration={...this.configuration,[s]:t}}changeExecution(s,t){this.configuration={...this.configuration,execution:{...u,...this.configuration.execution||{},[s]:t}}}async action(s,...t){let a=this._generation,r=await super.action(s,...t);return r&&a===this._generation&&["save_schedule","delete_schedule","control_schedule","retry_execution_group"].includes(s)&&await this.read("list_schedules"),r}buildTargetsPayload(){if(this.isTargetless(this.configuration.task))return null;if(this.isServerOnlyTask(this.configuration.task)){let s=this.serverTargetsText.split(",").map(t=>t.trim()).filter(Boolean);return s.length?{servers:s}:null}return this.targetsJson.trim()?JSON.parse(this.targetsJson):null}async save(){try{let s=JSON.parse(this.options||"{}"),t=this.buildTargetsPayload(),{timezone:a,execution:r,...l}=this.configuration,o={...u,...r||{}};await this.action("save_schedule",{schedule_id:this.scheduleId,configuration:{...l,targets:t,execution:{mode:o.mode,delay_seconds:Number(o.delay_seconds||0),max_concurrency:o.max_concurrency===""||o.max_concurrency===null||o.max_concurrency===void 0?null:Number(o.max_concurrency),continue_on_failure:!!o.continue_on_failure,overlap_policy:o.overlap_policy||"skip"},...a.trim()?{timezone:a.trim()}:{},options:s}},"Schedule saved.")&&(this._baseline=this.formSnapshot())}catch(s){this.error=s.message}}render(){let s=this.busy||this.loading||!this.available,t=this.configuration,a={...u,...t.execution||{}},r=this.taskTypes,l=this.result?.task_definitions?.[t.task],o=this.isTargetless(t.task),h=this.isServerOnlyTask(t.task),k=l?.execution_modes?.length?l.execution_modes:o?["parallel"]:["parallel","sequential","staggered"],v=o||(h?this.serverTargetsText.split(",").map(e=>e.trim()).filter(Boolean).length>0:!!this.targetsJson.trim()),y=[{value:"",label:"Select task"},...t.task&&!r.includes(t.task)?[{value:t.task,label:`${t.task} (unavailable)`}]:[],...r];return this.frame(i`${this.readNotice()}${this.readButton("Refresh schedules","list_schedules")}
        <p class="muted">
          Leave timezone blank for the application default. Schedules run on the
          BSM host. Use an IANA timezone such as America/Los_Angeles; daylight
          saving changes apply automatically.
        </p>
        ${this.result?i`<p>
                  Host: ${this.result.host_timezone||"Unknown"} · Server time:
                  ${this.result.server_time||"Unknown"}
                </p>
                ${this.result.timezone_database_available===!1?i`<p class="error">Timezone data is missing on the BSM host.</p>`:""}${(this.result.schedules||[]).map(e=>{let c={...u,...e.configuration.execution||{}},n=e.recent_groups?.[0],g=!!n&&((n.failed_targets||0)>0||(n.skipped_targets||0)>0||["partial","failed","interrupted"].includes(n.status));return i`<div class="tile">
                    <strong>${e.schedule_id}</strong
                    ><span
                      >${e.configuration.task} ·
                      ${T(e.configuration.targets)} ·
                      ${c.mode}${c.delay_seconds?` (${c.delay_seconds}s)`:""}
                      · ${e.configuration.time}
                      ${e.configuration.timezone}</span
                    ><small
                      >Next:
                      ${e.next_run_at?new Date(e.next_run_at).toLocaleString():"Not scheduled"}
                      · ${e.last_status||"Not run"}</small
                    >
                    ${n?i`<small
                            >Latest group: ${n.status}
                            (${n.completed_targets||0}/${n.total_targets||0}
                            completed${n.failed_targets?`, ${n.failed_targets} failed`:""}${n.skipped_targets?`, ${n.skipped_targets} skipped`:""})</small
                          >`:""}
                    ${e.missing_targets?.length?i`<p class="error">Missing target(s): ${e.missing_targets.join(", ")}</p>`:""}
                    ${e.next_attempt_at?i`<small>Next attempt: ${new Date(e.next_attempt_at).toLocaleString()}</small>`:""}
                    ${e.blocked_reason?i`<small>${e.blocked_reason}</small>`:""}
                    ${e.retry_exhausted?i`<p class="error">Automatic retries exhausted.</p>`:""}
                    <div class="actions">
                      ${[["run_now","Run now"],[e.configuration.enabled?"pause":"resume",e.configuration.enabled?"Pause":"Resume"],...["failed","partial","interrupted","deferred"].includes(e.last_status)?[["retry","Retry now"]]:[]].map(([p,f])=>i`<button ?disabled=${s||this.actionDenied("control_schedule")||["run_now","retry"].includes(p)&&!e.available} @click=${()=>this.action("control_schedule",{schedule_id:e.schedule_id,action:p,...e.revision?{revision:e.revision}:{}},"Schedule action accepted.",{confirm:p==="run_now"||p==="retry"?`${f} for ${e.schedule_id}?`:null})}>${f}</button>`)}
                      ${g?i`<button
                              ?disabled=${s||this.actionDenied("retry_execution_group")}
                              @click=${()=>this.action("retry_execution_group",{group_id:n.group_id},"Failed targets queued for retry.",{confirm:`Retry failed targets in group ${n.group_id}?`})}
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
                    ${e.last_error?i`<p class="error">${e.last_error}</p>`:""}
                  </div>`})}`:""}
        <h3>Schedule configuration</h3>
        ${this.result?r.length?"":i`<p>No scheduler tasks are currently available on this manager.</p>`:i`<p>Load the manager's registered tasks before creating a schedule.</p>`}
        ${t.task&&!r.includes(t.task)?i`<p class="error">This task is not currently registered. Select an available task before saving.</p>`:""}
        ${l?i`<p>
                  ${l.description||t.task}${l.owner?i`<small>Provided by: ${l.owner}</small>`:""}
                </p>
                ${l.options_schema?i`<details>
                        <summary>Task options schema</summary>
                        ${m(l.options_schema)}
                      </details>`:""}`:""}
        <fieldset ?disabled=${s}>
          <div class="grid">
            ${this.input("Schedule ID",this.scheduleId,e=>this.scheduleId=e)}${this.selectInput("Task",t.task,y,e=>this.change("task",e))}
            ${o?"":h?this.input("Servers (comma-separated)",this.serverTargetsText,e=>this.serverTargetsText=e):""}
            ${this.input("Time",t.time,e=>this.change("time",e),"time")}
            <label
              >Timezone<input
                aria-label="Timezone"
                list="schedule-timezones"
                .value=${t.timezone}
                @input=${e=>this.change("timezone",e.target.value)}
              /><datalist id="schedule-timezones">
                ${(this.result?.timezones||["UTC","America/Los_Angeles"]).map(e=>i`<option value=${e}></option>`)}
              </datalist></label
            >
            ${o?"":i`${this.selectInput("Execution mode",a.mode,k.map(e=>({value:e,label:e[0].toUpperCase()+e.slice(1)})),e=>this.changeExecution("mode",e))}
                  ${a.mode!=="parallel"?this.input("Delay (seconds)",a.delay_seconds,e=>this.changeExecution("delay_seconds",Number(e)),"number"):""}
                  ${a.mode!=="sequential"?this.input("Max concurrency",a.max_concurrency??"",e=>this.changeExecution("max_concurrency",e===""?null:Number(e)),"number"):""}`}
            ${this.selectInput("Overlap policy",a.overlap_policy,[{value:"skip",label:"Skip overlapping run"},{value:"queue",label:"Queue one pending run"},{value:"allow",label:"Allow concurrent runs"}],e=>this.changeExecution("overlap_policy",e))}
          </div>
          ${!o&&!h?i`<label
                  >Targets (JSON)<textarea
                    aria-label="Targets"
                    .value=${this.targetsJson}
                    @input=${e=>this.targetsJson=e.target.value}
                  ></textarea>
                </label>`:""}
          <div class="row">
            ${["Mon","Tue","Wed","Thu","Fri","Sat","Sun"].map((e,c)=>i`<label class="row"><input style="width:auto" type="checkbox" aria-label=${e} .checked=${t.weekdays.includes(c)} @change=${n=>this.change("weekdays",n.target.checked?[...t.weekdays,c].sort():t.weekdays.filter(g=>g!==c))} />${e}</label>`)}
          </div>
          <div class="row">
            ${[["enabled","Enabled"],["catch_up","Catch up after downtime"]].map(([e,c])=>i`<label class="row"
                  ><input
                    style="width:auto"
                    type="checkbox"
                    .checked=${t[e]}
                    @change=${n=>this.change(e,n.target.checked)}
                  />${c}</label
                >`)}
            ${o?"":i`<label class="row"
                    ><input
                      style="width:auto"
                      type="checkbox"
                      .checked=${!!a.continue_on_failure}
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
          ?disabled=${s||this.actionDenied("save_schedule")||!r.includes(t.task)||!this.scheduleId||!v||!t.weekdays.length}
          @click=${this.save}
        >
          Save schedule
        </button>
        <details>
          <summary>Execution history and supported tasks</summary>
          ${m(this.result)}
        </details>`)}};$("bsm-scheduler-card",_,"BSM Scheduler","Manage multi-target backup, verification, and plugin task schedules with execution policies and group retries.");
