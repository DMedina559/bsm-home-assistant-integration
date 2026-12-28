import{i as s,l,m as n}from"./shared-5XY5SSVD.js";var t=class extends n{static title="Plugins";static role="manager";static key="plugin_statuses";render(){let i=this.state?.attributes.plugins_data||{};return this.frame(s`${Object.entries(i).map(([a,e])=>s`<section class="tile">
            <div class="heading">
              <strong>${e.name||a}</strong
              ><small
                >${e.version||""} ·
                ${e.enabled?"Enabled":"Disabled"} ·
                ${e.status||"UNKNOWN"}</small
              >
            </div>
            <p class="muted">${e.description||""}</p>
            <p class="muted">
              Permissions:
              ${e.permissions===null||e.permissions===void 0?"Not declared (legacy plugin)":e.permissions.join(", ")||"None"}
            </p>
            <p class="muted">
              Settings:
              ${[e.has_settings&&"Plugin",e.has_global_settings&&"Global",e.has_server_settings&&"Server"].filter(Boolean).join(" \xB7 ")||"None"}
            </p>
            ${e.plugin_api_version||e.api_compatibility?s`<p class="muted">
                    API:
                    ${[e.plugin_api_version&&`v${e.plugin_api_version}`,e.api_compatibility].filter(Boolean).join(" \xB7 ")}${e.api_compatibility_message?` \u2014 ${e.api_compatibility_message}`:""}
                  </p>`:""}
            ${e.error_message?s`<p class="error">${e.error_message}</p>`:""}
            ${this.button(e.enabled?"Disable":"Enable","set_plugin_enabled",{plugin_name:a,plugin_enabled:!e.enabled},{message:"Plugin state updated."})}
            ${this.button("Reload this plugin","reload_plugin",{plugin_name:a},{message:"Plugin reloaded.",confirm:"Reload this plugin? Its current listeners and tasks will be drained."})}
          </section>`)}${this.available&&!Object.keys(i).length?s`<p class="muted">No plugins are loaded.</p>`:""}${this.button("Reload plugins","reload_plugins",{},{message:"Plugins reloaded."})}`)}};l("bsm-plugins-card",t,"BSM Plugins","Inspect and control loaded plugins.");
