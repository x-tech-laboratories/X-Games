# X-Games as X-App's Nix lib builds it; the flake and shell.nix both read it.
{
  name = "x-games";
  display_name = "X-Games";
  env_prefix = "X_GAMES";
  src = ../.;
  description = "Games to play, with playtime, stores, launchers and collections, synced through your own server";
  module_description = "a web app for tracking games that its devices sync with";
  desktop_comment = "Games to play, with playtime, stores, launchers and collections";
  desktop_categories = [ "Utility" ];
  port = 7820;
  # The daemon's libp2p sync port, TCP and UDP, which the module's syncPort defaults to and openFirewall opens.
  sync_port = 27821;
  database_file = "games.db";
  sync_example = "https://games.example.org/api/";
  # The server keeps its plugins beside its data.
  server_config = dir: { plugins_folder = "${dir}/plugins"; };
}
