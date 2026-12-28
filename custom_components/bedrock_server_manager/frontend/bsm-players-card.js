import{g as a,i as s,l as n,m as h}from"./shared-5XY5SSVD.js";var l=class extends h{static role="manager";static key="global_players_count";static title="Global players";static properties={playerName:{state:!0},xuid:{state:!0},editingId:{state:!0},editName:{state:!0},editXuid:{state:!0},search:{state:!0}};constructor(){super(),this.playerName="",this.xuid="",this.editingId=null,this.editName="",this.editXuid="",this.search=""}selectedChanged(){this.playerName="",this.xuid="",this.editingId=null,this.editName="",this.editXuid="",this.search=""}startEdit(i){this.editingId=i.id??null,this.editName=i.name||"",this.editXuid=i.xuid||"",this.error=""}cancelEdit(){this.editingId=null,this.editName="",this.editXuid=""}async saveEdit(){let i=this.editName.trim(),e=this.editXuid.trim();if(this.editingId==null||!i||!a(e)){this.error="Enter a player name and a valid unsigned 64-bit integer XUID.";return}await this.action("update_global_player",{player_id:this.editingId,player_name:i,xuid:e},"Player updated.")&&this.cancelEdit()}async add(){let i=this.playerName.trim(),e=this.xuid.trim();if(!i||!a(e)){this.error="Enter a player name and a valid unsigned 64-bit integer XUID.";return}await this.action("add_global_players",{players:[{name:i,xuid:e}]},"Player added.")&&(this.playerName="",this.xuid="")}render(){let i=this.state?.attributes.global_players_list||[],e=this.search.trim().toLowerCase(),r=e?i.filter(t=>(t.name||"").toLowerCase().includes(e)||(t.xuid||"").toLowerCase().includes(e)):i;return this.frame(s`${this.input("Filter players",this.search,t=>this.search=t)}
        <div class="scroll">
          <table>
            <thead>
              <tr>
                <th>Player</th>
                <th>XUID</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              ${r.map(t=>this.editingId!==null&&this.editingId===t.id?s`<tr>
                      <td>
                        <input
                          aria-label="Edit player name"
                          .value=${this.editName}
                          ?disabled=${this.busy}
                          @input=${d=>this.editName=d.target.value}
                        />
                      </td>
                      <td>
                        <input
                          aria-label="Edit XUID"
                          .value=${this.editXuid}
                          ?disabled=${this.busy}
                          @input=${d=>this.editXuid=d.target.value}
                        />
                      </td>
                      <td class="actions">
                        <button
                          class="primary"
                          type="button"
                          ?disabled=${this.busy||!this.available||this.actionDenied("update_global_player")||!this.editName.trim()||!a(this.editXuid)}
                          @click=${this.saveEdit}
                        >
                          Save</button
                        ><button
                          type="button"
                          ?disabled=${this.busy}
                          @click=${this.cancelEdit}
                        >
                          Cancel
                        </button>
                      </td>
                    </tr>`:s`<tr>
                      <td>${t.name||t.xuid}</td>
                      <td>${t.xuid}</td>
                      <td class="actions">
                        <button
                          type="button"
                          ?disabled=${this.busy||!this.available||t.id==null||this.actionDenied("update_global_player")}
                          @click=${()=>this.startEdit(t)}
                        >
                          Edit</button
                        >${this.button("Remove","remove_global_players",{player_ids:[t.id]},{disabled:t.id==null,message:`Removed ${t.name||t.xuid}.`,confirm:`Remove ${t.name||t.xuid} from global players?`})}
                      </td>
                    </tr>`)}
            </tbody>
          </table>
        </div>
        ${this.available&&!r.length?s`<p class="muted">${i.length?"No players match the current filter.":"No global players recorded."}</p>`:""}
        <div class="grid">
          ${this.input("Player name",this.playerName,t=>this.playerName=t)}${this.input("XUID",this.xuid,t=>this.xuid=t)}
        </div>
        <div class="actions">
          <button
            class="primary"
            type="button"
            ?disabled=${this.busy||!this.available||this.actionDenied("add_global_players")||!this.playerName.trim()||!a(this.xuid)}
            @click=${this.add}
          >
            Add player</button
          >${this.button("Scan for players","scan_players",{},{message:"Player scan completed."})}
        </div>`)}};n("bsm-players-card",l,"BSM Global Players","View, add, edit, remove and scan known players across the manager.");
