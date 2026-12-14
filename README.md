# Claude Deck

Un gestionnaire de fenêtres pour [Claude Code](https://docs.claude.com/en/docs/claude-code) sous Windows : plusieurs terminaux Claude côte à côte, rangés dans des espaces de travail en onglets.

> Projet personnel, non officiel, sans lien avec Anthropic.

## Télécharger

Dans les [Releases](https://github.com/kyniops/claude-deck/releases/latest) :

- **`Claude-Deck-x.y.z-portable.exe`** : rien à installer, on double-clique.
- **`Claude-Deck-x.y.z-setup.exe`** : installeur classique (menu Démarrer, désinstallation).

Les exécutables ne sont pas signés : Windows SmartScreen peut afficher « Windows a protégé votre ordinateur ». Cliquer sur **Informations complémentaires** puis **Exécuter quand même**.

**Prérequis :** Claude Code installé et accessible via la commande `claude` dans PowerShell.

## Fonctions

- **Suivi des sessions Claude** : chaque panneau affiche « Travaille », « Attend ta validation » ou « Terminé », l'onglet de l'espace aussi, et une notification Windows prévient quand un Claude hors de vue a fini ou attend ta validation. Fonctionne via des hooks HTTP locaux passés à `claude --settings`, sans modifier tes réglages Claude.
- **Reprise des conversations** : au redémarrage, chaque panneau rouvre sa conversation (`claude --resume <id>`).
- **Mise à jour automatique** (version installée) : téléchargement en arrière-plan, installation au redémarrage. La version portable signale les nouvelles versions.
- **Espaces de travail** en onglets colorés. Chaque espace garde ses terminaux, leur disposition et un dossier de projet, même après redémarrage.
- **Mosaïque** : nouveau terminal à droite ou en bas, séparations redimensionnables (double-clic pour égaliser), panneau agrandi en plein écran.
- **Glisser-déposer** : glisse l'en-tête d'un panneau sur le bord d'un autre pour le placer, au centre pour échanger, sur un onglet pour l'envoyer dans cet espace, sur **+** pour en créer un.
- **Dispositions** : colonnes, lignes, grille, principal + pile.
- **Profils** : Claude, Claude `--continue`, Claude `--resume`, PowerShell, commande personnalisée.
- **Thèmes** : Claude Dark (défaut), Minuit, Graphite, Tokyo Nuit, Nord, Moka, Papier, avec couleur d'accent, police, taille, interligne et marges réglables.

## Raccourcis

| Raccourci | Action |
|---|---|
| `Ctrl+Shift+T` | Nouveau terminal Claude |
| `Ctrl+Shift+E` | Nouveau PowerShell |
| `Ctrl+Shift+W` | Fermer le panneau |
| `Ctrl+Shift+Entrée` | Agrandir / réduire |
| `Alt+Flèches` | Changer de panneau |
| `Ctrl+Alt+Flèches` | Déplacer le panneau |
| `Ctrl+Shift+N` | Nouvel espace |
| `Ctrl+Tab` / `Ctrl+1…9` | Changer d'espace |
| `Ctrl+C` / `Ctrl+V` | Copier (si sélection) / coller |
| `Ctrl+=` / `Ctrl+-` | Taille du texte |
| `Ctrl+,` | Réglages |

## Développement

```powershell
npm install
npm start        # lancer
npm run dist     # construire les .exe dans dist/
```

Electron, [xterm.js](https://xtermjs.org/) et [`@lydell/node-pty`](https://www.npmjs.com/package/@lydell/node-pty) (binaires précompilés, pas de compilation native). La police par défaut est JetBrainsMono Nerd Font si elle est installée, sinon Cascadia Mono ou Consolas.

## Licence

MIT
