import { html, register } from "./base.js";
import { InspectorCard } from "./inspector.js";
import { outcomeValue } from "./task-outcome.js";

const DEFAULT_EXECUTION = {
  mode: "parallel",
  delay_seconds: 0,
  max_concurrency: null,
  continue_on_failure: true,
  overlap_policy: "skip",
};

const TARGETLESS_FALLBACK = new Set([
  "player:scan",
  "system:prune_downloads",
  "system:sync_marketplace_sources",
]);

function formatTargetsSummary(targets) {
  if (!targets || typeof targets !== "object") return "Global (no targets)";
  const parts = Object.entries(targets)
    .filter(([, val]) => Array.isArray(val) && val.length > 0)
    .map(([key, list]) =>
      list.length <= 3
        ? `${key}: ${list.join(", ")}`
        : `${key}: ${list.slice(0, 2).join(", ")} (+${list.length - 2})`,
    );
  return parts.length ? parts.join(" × ") : "Global (no targets)";
}

class SchedulerCard extends InspectorCard {
  static title = "Scheduler";
  static role = "manager";
  static key = "bsm_version";
  static properties = {
    scheduleId: { state: true },
    configuration: { state: true },
    targetsJson: { state: true },
    serverTargetsText: { state: true },
    options: { state: true },
  };
  constructor() {
    super();
    this.resetForm();
  }
  resetForm() {
    this.scheduleId = "";
    this.options = "{}";
    this.serverTargetsText = "";
    this.targetsJson = "";
    this.configuration = {
      task: "",
      targets: null,
      execution: { ...DEFAULT_EXECUTION },
      enabled: false,
      time: "03:00",
      timezone: "",
      weekdays: [0, 1, 2, 3, 4, 5, 6],
      catch_up: true,
    };
    this._baseline = this.formSnapshot();
  }
  formSnapshot() {
    return JSON.stringify([
      this.scheduleId,
      this.configuration,
      this.serverTargetsText,
      this.targetsJson,
      this.options,
    ]);
  }
  isTargetless(task) {
    const def = this.result?.task_definitions?.[task];
    if (def && "target_schema" in def) return def.target_schema === null;
    return TARGETLESS_FALLBACK.has(task);
  }
  isServerOnlyTask(task) {
    const def = this.result?.task_definitions?.[task];
    if (def?.target_resources) {
      const keys = Object.keys(def.target_resources);
      return keys.length === 1 && def.target_resources[keys[0]] === "servers";
    }
    return !this.isTargetless(task);
  }
  loadEntry(entry) {
    if (
      this.formSnapshot() !== this._baseline &&
      !window.confirm("Discard unsaved schedule changes?")
    )
      return;
    this.scheduleId = entry.schedule_id;
    const { options, targets, execution, ...rest } = entry.configuration;
    this.configuration = {
      ...rest,
      targets: targets ?? null,
      execution: { ...DEFAULT_EXECUTION, ...(execution || {}) },
    };
    this.serverTargetsText = Array.isArray(targets?.servers)
      ? targets.servers.join(", ")
      : "";
    this.targetsJson = targets ? JSON.stringify(targets, null, 2) : "";
    this.options = JSON.stringify(options || {}, null, 2);
    this._baseline = this.formSnapshot();
  }
  selectedChanged() {
    super.selectedChanged();
    this.resetForm();
    this._catalogRequested = false;
    this.syncState();
  }
  reconnected() {
    super.reconnected();
    this._catalogRequested = false;
    this.syncState();
  }
  syncState() {
    if (this.available && !this._catalogRequested) {
      this._catalogRequested = true;
      this.read("list_schedules");
    }
  }
  get taskTypes() {
    return [
      ...new Set([
        ...(this.result?.task_types || []),
        ...Object.keys(this.result?.task_definitions || {}),
      ]),
    ].sort();
  }
  async read(service, data = {}, apply = true) {
    const result = await super.read(service, data, apply);
    if (
      result &&
      apply &&
      service === "list_schedules" &&
      !this.configuration.task
    ) {
      const pristine = this.formSnapshot() === this._baseline;
      this.change("task", this.taskTypes[0] || "");
      if (pristine) this._baseline = this.formSnapshot();
    }
    return result;
  }
  change(key, value) {
    this.configuration = { ...this.configuration, [key]: value };
  }
  changeExecution(key, value) {
    this.configuration = {
      ...this.configuration,
      execution: {
        ...DEFAULT_EXECUTION,
        ...(this.configuration.execution || {}),
        [key]: value,
      },
    };
  }
  async action(service, ...args) {
    const generation = this._generation;
    const success = await super.action(service, ...args);
    if (
      success &&
      generation === this._generation &&
      [
        "save_schedule",
        "delete_schedule",
        "control_schedule",
        "retry_execution_group",
        "control_execution_group",
      ].includes(service)
    )
      await this.read("list_schedules");
    return success;
  }
  buildTargetsPayload() {
    if (this.isTargetless(this.configuration.task)) return null;
    if (this.isServerOnlyTask(this.configuration.task)) {
      const servers = this.serverTargetsText
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean);
      return servers.length ? { servers } : null;
    }
    if (!this.targetsJson.trim()) return null;
    return JSON.parse(this.targetsJson);
  }
  async save() {
    try {
      const options = JSON.parse(this.options || "{}");
      const targets = this.buildTargetsPayload();
      const { timezone, execution, ...rest } = this.configuration;
      const exec = { ...DEFAULT_EXECUTION, ...(execution || {}) };
      const saved = await this.action(
        "save_schedule",
        {
          schedule_id: this.scheduleId,
          configuration: {
            ...rest,
            targets,
            execution: {
              mode: exec.mode,
              delay_seconds: Number(exec.delay_seconds || 0),
              max_concurrency:
                exec.max_concurrency === "" ||
                exec.max_concurrency === null ||
                exec.max_concurrency === undefined
                  ? null
                  : Number(exec.max_concurrency),
              continue_on_failure: Boolean(exec.continue_on_failure),
              overlap_policy: exec.overlap_policy || "skip",
            },
            ...(timezone.trim() ? { timezone: timezone.trim() } : {}),
            options,
          },
        },
        "Schedule saved.",
      );
      if (saved) this._baseline = this.formSnapshot();
    } catch (error) {
      this.error = error.message;
    }
  }
  render() {
    const disabled = this.busy || this.loading || !this.available,
      c = this.configuration;
    const exec = { ...DEFAULT_EXECUTION, ...(c.execution || {}) };
    const tasks = this.taskTypes;
    const definition = this.result?.task_definitions?.[c.task];
    const targetless = this.isTargetless(c.task);
    const serverOnly = this.isServerOnlyTask(c.task);
    const allowedModes = definition?.execution_modes?.length
      ? definition.execution_modes
      : targetless
        ? ["parallel"]
        : ["parallel", "sequential", "staggered"];
    const hasTargets =
      targetless ||
      (serverOnly
        ? this.serverTargetsText
            .split(",")
            .map((s) => s.trim())
            .filter(Boolean).length > 0
        : Boolean(this.targetsJson.trim()));
    const taskOptions = [
      { value: "", label: "Select task" },
      ...(c.task && !tasks.includes(c.task)
        ? [{ value: c.task, label: `${c.task} (unavailable)` }]
        : []),
      ...tasks,
    ];
    return this.frame(
      html`${this.readNotice()}${this.readButton("Refresh schedules", "list_schedules")}
        <p class="muted">
          Leave timezone blank for the application default. Schedules run on the
          BSM host. Use an IANA timezone such as America/Los_Angeles; daylight
          saving changes apply automatically.
        </p>
        ${
          this.result
            ? html`<p>
                  Host: ${this.result.host_timezone || "Unknown"} · Server time:
                  ${this.result.server_time || "Unknown"}
                </p>
                ${this.result.timezone_database_available === false ? html`<p class="error">Timezone data is missing on the BSM host.</p>` : ""}${(
                  this.result.schedules || []
                ).map((entry) => {
                  const eExec = {
                    ...DEFAULT_EXECUTION,
                    ...(entry.configuration.execution || {}),
                  };
                  const latestGroup = entry.recent_groups?.[0];
                  const canRetryGroup =
                    Boolean(latestGroup) &&
                    ((latestGroup.failed_targets || 0) > 0 ||
                      (latestGroup.skipped_targets || 0) > 0 ||
                      [
                        "partial",
                        "failed",
                        "interrupted",
                        "cancelled",
                      ].includes(latestGroup.status));
                  const canPauseGroup =
                    Boolean(latestGroup) &&
                    ["pending", "running"].includes(latestGroup.status);
                  const canResumeGroup =
                    Boolean(latestGroup) && latestGroup.status === "paused";
                  const canCancelGroup = canPauseGroup || canResumeGroup;
                  return html`<div class="tile">
                    <strong>${entry.schedule_id}</strong
                    ><span
                      >${entry.configuration.task} ·
                      ${formatTargetsSummary(entry.configuration.targets)} ·
                      ${eExec.mode}${eExec.delay_seconds ? ` (${eExec.delay_seconds}s)` : ""}
                      · ${entry.configuration.time}
                      ${entry.configuration.timezone}</span
                    ><small
                      >Next:
                      ${entry.next_run_at ? new Date(entry.next_run_at).toLocaleString() : "Not scheduled"}
                      · ${entry.last_status || "Not run"}</small
                    >
                    ${
                      latestGroup
                        ? html`<small
                            >Latest group: ${latestGroup.status}
                            (${latestGroup.completed_targets || 0}/${latestGroup.total_targets || 0}
                            completed${latestGroup.failed_targets ? `, ${latestGroup.failed_targets} failed` : ""}${latestGroup.skipped_targets ? `, ${latestGroup.skipped_targets} skipped` : ""})</small
                          >`
                        : ""
                    }
                    ${entry.missing_targets?.length ? html`<p class="error">Missing target(s): ${entry.missing_targets.join(", ")}</p>` : ""}
                    ${entry.next_attempt_at ? html`<small>Next attempt: ${new Date(entry.next_attempt_at).toLocaleString()}</small>` : ""}
                    ${entry.blocked_reason ? html`<small>${entry.blocked_reason}</small>` : ""}
                    ${entry.retry_exhausted ? html`<p class="error">Automatic retries exhausted.</p>` : ""}
                    <div class="actions">
                      ${[["run_now", "Run now"], [entry.configuration.enabled ? "pause" : "resume", entry.configuration.enabled ? "Pause" : "Resume"], ...(["failed", "partial", "interrupted", "deferred"].includes(entry.last_status) ? [["retry", "Retry now"]] : [])].map(([action, label]) => html`<button ?disabled=${disabled || this.actionDenied("control_schedule") || (["run_now", "retry"].includes(action) && !entry.available)} @click=${() => this.action("control_schedule", { schedule_id: entry.schedule_id, action, ...(entry.revision ? { revision: entry.revision } : {}) }, "Schedule action accepted.", { confirm: action === "run_now" || action === "retry" ? `${label} for ${entry.schedule_id}?` : null })}>${label}</button>`)}
                      ${
                        canPauseGroup
                          ? html`<button
                              ?disabled=${disabled || this.actionDenied("control_execution_group")}
                              @click=${() =>
                                this.action(
                                  "control_execution_group",
                                  {
                                    group_id: latestGroup.group_id,
                                    action: "pause",
                                  },
                                  "Execution group paused.",
                                )}
                            >
                              Pause Run
                            </button>`
                          : ""
                      }
                      ${
                        canResumeGroup
                          ? html`<button
                              ?disabled=${disabled || this.actionDenied("control_execution_group")}
                              @click=${() =>
                                this.action(
                                  "control_execution_group",
                                  {
                                    group_id: latestGroup.group_id,
                                    action: "resume",
                                  },
                                  "Execution group resumed.",
                                )}
                            >
                              Resume Run
                            </button>`
                          : ""
                      }
                      ${
                        canCancelGroup
                          ? html`<button
                              ?disabled=${disabled || this.actionDenied("control_execution_group")}
                              @click=${() =>
                                this.action(
                                  "control_execution_group",
                                  {
                                    group_id: latestGroup.group_id,
                                    action: "cancel",
                                  },
                                  "Execution group cancelled.",
                                  {
                                    confirm: `Cancel execution group ${latestGroup.group_id}?`,
                                  },
                                )}
                            >
                              Cancel Run
                            </button>`
                          : ""
                      }
                      ${
                        canRetryGroup
                          ? html`<button
                              ?disabled=${disabled || this.actionDenied("retry_execution_group")}
                              @click=${() =>
                                this.action(
                                  "retry_execution_group",
                                  "control_execution_group",
                                  { group_id: latestGroup.group_id },
                                  "Failed targets queued for retry.",
                                  {
                                    confirm: `Retry failed targets in group ${latestGroup.group_id}?`,
                                  },
                                )}
                            >
                              Retry Failed
                            </button>`
                          : ""
                      }
                      <button
                        ?disabled=${disabled}
                        @click=${() => this.loadEntry(entry)}
                      >
                        Edit</button
                      ><button
                        ?disabled=${disabled || this.actionDenied("delete_schedule")}
                        @click=${() => this.action("delete_schedule", { schedule_id: entry.schedule_id }, "Schedule deleted.", { confirm: `Delete ${entry.schedule_id}?` })}
                      >
                        Delete
                      </button>
                    </div>
                    ${entry.last_error ? html`<p class="error">${entry.last_error}</p>` : ""}
                  </div>`;
                })}`
            : ""
        }
        <h3>Schedule configuration</h3>
        ${!this.result ? html`<p>Load the manager's registered tasks before creating a schedule.</p>` : !tasks.length ? html`<p>No scheduler tasks are currently available on this manager.</p>` : ""}
        ${c.task && !tasks.includes(c.task) ? html`<p class="error">This task is not currently registered. Select an available task before saving.</p>` : ""}
        ${
          definition
            ? html`<p>
                  ${definition.description || c.task}${definition.owner ? html`<small>Provided by: ${definition.owner}</small>` : ""}
                </p>
                ${
                  definition.options_schema
                    ? html`<details>
                        <summary>Task options schema</summary>
                        ${outcomeValue(definition.options_schema)}
                      </details>`
                    : ""
                }`
            : ""
        }
        <fieldset ?disabled=${disabled}>
          <div class="grid">
            ${this.input("Schedule ID", this.scheduleId, (v) => (this.scheduleId = v))}${this.selectInput("Task", c.task, taskOptions, (v) => this.change("task", v))}
            ${
              targetless
                ? ""
                : serverOnly
                  ? this.input(
                      "Servers (comma-separated)",
                      this.serverTargetsText,
                      (v) => (this.serverTargetsText = v),
                    )
                  : ""
            }
            ${this.input("Time", c.time, (v) => this.change("time", v), "time")}
            <label
              >Timezone<input
                aria-label="Timezone"
                list="schedule-timezones"
                .value=${c.timezone}
                @input=${(e) => this.change("timezone", e.target.value)}
              /><datalist id="schedule-timezones">
                ${(this.result?.timezones || ["UTC", "America/Los_Angeles"]).map((zone) => html`<option value=${zone}></option>`)}
              </datalist></label
            >
            ${
              !targetless
                ? html`${this.selectInput(
                    "Execution mode",
                    exec.mode,
                    allowedModes.map((m) => ({
                      value: m,
                      label: m[0].toUpperCase() + m.slice(1),
                    })),
                    (v) => this.changeExecution("mode", v),
                  )}
                  ${
                    exec.mode !== "parallel"
                      ? this.input(
                          "Delay (seconds)",
                          exec.delay_seconds,
                          (v) =>
                            this.changeExecution("delay_seconds", Number(v)),
                          "number",
                        )
                      : ""
                  }
                  ${
                    exec.mode !== "sequential"
                      ? this.input(
                          "Max concurrency",
                          exec.max_concurrency ?? "",
                          (v) =>
                            this.changeExecution(
                              "max_concurrency",
                              v === "" ? null : Number(v),
                            ),
                          "number",
                        )
                      : ""
                  }`
                : ""
            }
            ${this.selectInput(
              "Overlap policy",
              exec.overlap_policy,
              [
                { value: "skip", label: "Skip overlapping run" },
                { value: "queue", label: "Queue one pending run" },
                { value: "allow", label: "Allow concurrent runs" },
              ],
              (v) => this.changeExecution("overlap_policy", v),
            )}
          </div>
          ${
            !targetless && !serverOnly
              ? html`<label
                  >Targets (JSON)<textarea
                    aria-label="Targets"
                    .value=${this.targetsJson}
                    @input=${(e) => (this.targetsJson = e.target.value)}
                  ></textarea>
                </label>`
              : ""
          }
          <div class="row">
            ${["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].map((day, index) => html`<label class="row"><input style="width:auto" type="checkbox" aria-label=${day} .checked=${c.weekdays.includes(index)} @change=${(e) => this.change("weekdays", e.target.checked ? [...c.weekdays, index].sort() : c.weekdays.filter((v) => v !== index))} />${day}</label>`)}
          </div>
          <div class="row">
            ${[
              ["enabled", "Enabled"],
              ["catch_up", "Catch up after downtime"],
            ].map(
              ([key, title]) =>
                html`<label class="row"
                  ><input
                    style="width:auto"
                    type="checkbox"
                    .checked=${c[key]}
                    @change=${(e) => this.change(key, e.target.checked)}
                  />${title}</label
                >`,
            )}
            ${
              !targetless
                ? html`<label class="row"
                    ><input
                      style="width:auto"
                      type="checkbox"
                      .checked=${Boolean(exec.continue_on_failure)}
                      @change=${(e) =>
                        this.changeExecution(
                          "continue_on_failure",
                          e.target.checked,
                        )}
                    />Continue on failure</label
                  >`
                : ""
            }
          </div>
          <label
            >Task options (JSON)<textarea
              aria-label="Task options"
              .value=${this.options}
              @input=${(e) => (this.options = e.target.value)}
            ></textarea>
          </label>
        </fieldset>
        <button
          ?disabled=${disabled || this.actionDenied("save_schedule") || !tasks.includes(c.task) || !this.scheduleId || !hasTargets || !c.weekdays.length}
          @click=${this.save}
        >
          Save schedule
        </button>
        <details>
          <summary>Execution history and supported tasks</summary>
          ${outcomeValue(this.result)}
        </details>`,
    );
  }
}
register(
  "bsm-scheduler-card",
  SchedulerCard,
  "BSM Scheduler",
  "Manage multi-target backup, verification, and plugin task schedules with execution policies and group retries.",
);
