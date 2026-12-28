import { BsmCard, html, register } from "./base.js";
import { isValidXuid } from "./model.js";
class PlayersCard extends BsmCard {
  static role = "manager";
  static key = "global_players_count";
  static title = "Global players";
  static properties = {
    playerName: { state: true },
    xuid: { state: true },
    editingId: { state: true },
    editName: { state: true },
    editXuid: { state: true },
    search: { state: true },
  };
  constructor() {
    super();
    this.playerName = "";
    this.xuid = "";
    this.editingId = null;
    this.editName = "";
    this.editXuid = "";
    this.search = "";
  }
  selectedChanged() {
    this.playerName = "";
    this.xuid = "";
    this.editingId = null;
    this.editName = "";
    this.editXuid = "";
    this.search = "";
  }
  startEdit(player) {
    this.editingId = player.id ?? null;
    this.editName = player.name || "";
    this.editXuid = player.xuid || "";
    this.error = "";
  }
  cancelEdit() {
    this.editingId = null;
    this.editName = "";
    this.editXuid = "";
  }
  async saveEdit() {
    const name = this.editName.trim();
    const xuid = this.editXuid.trim();
    if (this.editingId == null || !name || !isValidXuid(xuid)) {
      this.error =
        "Enter a player name and a valid unsigned 64-bit integer XUID.";
      return;
    }
    if (
      await this.action(
        "update_global_player",
        {
          player_id: this.editingId,
          player_name: name,
          xuid,
        },
        "Player updated.",
      )
    )
      this.cancelEdit();
  }
  async add() {
    const name = this.playerName.trim();
    const xuid = this.xuid.trim();
    if (!name || !isValidXuid(xuid)) {
      this.error =
        "Enter a player name and a valid unsigned 64-bit integer XUID.";
      return;
    }
    if (
      await this.action(
        "add_global_players",
        { players: [{ name, xuid }] },
        "Player added.",
      )
    ) {
      this.playerName = "";
      this.xuid = "";
    }
  }
  render() {
    const allPlayers = this.state?.attributes.global_players_list || [];
    const query = this.search.trim().toLowerCase();
    const players = query
      ? allPlayers.filter(
          (p) =>
            (p.name || "").toLowerCase().includes(query) ||
            (p.xuid || "").toLowerCase().includes(query),
        )
      : allPlayers;
    return this.frame(
      html`${this.input("Filter players", this.search, (v) => (this.search = v))}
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
              ${players.map((player) =>
                this.editingId !== null && this.editingId === player.id
                  ? html`<tr>
                      <td>
                        <input
                          aria-label="Edit player name"
                          .value=${this.editName}
                          ?disabled=${this.busy}
                          @input=${(e) => (this.editName = e.target.value)}
                        />
                      </td>
                      <td>
                        <input
                          aria-label="Edit XUID"
                          .value=${this.editXuid}
                          ?disabled=${this.busy}
                          @input=${(e) => (this.editXuid = e.target.value)}
                        />
                      </td>
                      <td class="actions">
                        <button
                          class="primary"
                          type="button"
                          ?disabled=${this.busy || !this.available || this.actionDenied("update_global_player") || !this.editName.trim() || !isValidXuid(this.editXuid)}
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
                    </tr>`
                  : html`<tr>
                      <td>${player.name || player.xuid}</td>
                      <td>${player.xuid}</td>
                      <td class="actions">
                        <button
                          type="button"
                          ?disabled=${this.busy || !this.available || player.id == null || this.actionDenied("update_global_player")}
                          @click=${() => this.startEdit(player)}
                        >
                          Edit</button
                        >${this.button(
                          "Remove",
                          "remove_global_players",
                          { player_ids: [player.id] },
                          {
                            disabled: player.id == null,
                            message: `Removed ${player.name || player.xuid}.`,
                            confirm: `Remove ${player.name || player.xuid} from global players?`,
                          },
                        )}
                      </td>
                    </tr>`,
              )}
            </tbody>
          </table>
        </div>
        ${this.available && !players.length ? html`<p class="muted">${allPlayers.length ? "No players match the current filter." : "No global players recorded."}</p>` : ""}
        <div class="grid">
          ${this.input("Player name", this.playerName, (v) => (this.playerName = v))}${this.input("XUID", this.xuid, (v) => (this.xuid = v))}
        </div>
        <div class="actions">
          <button
            class="primary"
            type="button"
            ?disabled=${this.busy || !this.available || this.actionDenied("add_global_players") || !this.playerName.trim() || !isValidXuid(this.xuid)}
            @click=${this.add}
          >
            Add player</button
          >${this.button("Scan for players", "scan_players", {}, { message: "Player scan completed." })}
        </div>`,
    );
  }
}
register(
  "bsm-players-card",
  PlayersCard,
  "BSM Global Players",
  "View, add, edit, remove and scan known players across the manager.",
);
