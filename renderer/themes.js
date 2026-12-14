// Thèmes : couleurs d'interface + palette du terminal.
window.THEMES = {
  // Calqué sur le schéma « Claude Dark » de Windows Terminal : noir pur, texte crème, curseur corail.
  claude: {
    name: 'Claude Dark',
    dark: true,
    ui: { bg: '#000000', bar: '#000000', panel: '#000000', head: '#0b0b0a', border: '#22221f', border2: '#34332f', text: '#e8e6dc', muted: '#8f8d84', accent: '#d97757' },
    term: {
      background: '#000000', foreground: '#e8e6dc', cursor: '#d97757', cursorAccent: '#000000', selectionBackground: '#2e2e2e',
      black: '#1a1a1a', red: '#e06a5f', green: '#8fb573', yellow: '#d9a64e', blue: '#6a9bcc', magenta: '#a88bb8', cyan: '#6fb3b8', white: '#c8c6bc',
      brightBlack: '#5e5d59', brightRed: '#f07a6e', brightGreen: '#a8cc8c', brightYellow: '#e8be6a', brightBlue: '#8ab4de', brightMagenta: '#bfa2cc', brightCyan: '#8ccbcf', brightWhite: '#f5f4ee',
    },
  },
  minuit: {
    name: 'Minuit',
    dark: true,
    ui: { bg: '#0b0c0f', bar: '#0b0c0f', panel: '#111318', head: '#14161c', border: '#1f222a', border2: '#2b2f39', text: '#e7e8ec', muted: '#8b8f9a', accent: '#d97757' },
    term: {
      background: '#111318', foreground: '#d9dbe0', cursor: '#d97757', cursorAccent: '#111318', selectionBackground: '#d977573d',
      black: '#1c1f26', red: '#e36d6d', green: '#8cc58a', yellow: '#e5c07b', blue: '#73a7f0', magenta: '#c49af0', cyan: '#66c2cd', white: '#c9ccd3',
      brightBlack: '#5c6170', brightRed: '#f08585', brightGreen: '#a4d6a1', brightYellow: '#f0d08f', brightBlue: '#8dbaf5', brightMagenta: '#d3b0f5', brightCyan: '#7fd3dc', brightWhite: '#f1f2f5',
    },
  },
  graphite: {
    name: 'Graphite',
    dark: true,
    ui: { bg: '#161719', bar: '#161719', panel: '#1c1d20', head: '#202125', border: '#2a2c31', border2: '#373a40', text: '#e4e4e6', muted: '#8e9096', accent: '#6ea8fe' },
    term: {
      background: '#1c1d20', foreground: '#dcdde0', cursor: '#6ea8fe', cursorAccent: '#1c1d20', selectionBackground: '#6ea8fe38',
      black: '#26282c', red: '#ef7a7a', green: '#93c98f', yellow: '#e2c27f', blue: '#6ea8fe', magenta: '#c39ae8', cyan: '#6cc3c9', white: '#c8c9cd',
      brightBlack: '#62656d', brightRed: '#f59595', brightGreen: '#acd8a8', brightYellow: '#ecd39b', brightBlue: '#94c0ff', brightMagenta: '#d6b6f2', brightCyan: '#8ad3d8', brightWhite: '#f4f4f6',
    },
  },
  tokyo: {
    name: 'Tokyo Nuit',
    dark: true,
    ui: { bg: '#15161e', bar: '#15161e', panel: '#1a1b26', head: '#1f2030', border: '#262838', border2: '#33364a', text: '#c0caf5', muted: '#7880a6', accent: '#7aa2f7' },
    term: {
      background: '#1a1b26', foreground: '#c0caf5', cursor: '#c0caf5', cursorAccent: '#1a1b26', selectionBackground: '#33467c',
      black: '#15161e', red: '#f7768e', green: '#9ece6a', yellow: '#e0af68', blue: '#7aa2f7', magenta: '#bb9af7', cyan: '#7dcfff', white: '#a9b1d6',
      brightBlack: '#414868', brightRed: '#ff8ea1', brightGreen: '#b4e083', brightYellow: '#ecc185', brightBlue: '#94b6ff', brightMagenta: '#ccb0ff', brightCyan: '#9adcff', brightWhite: '#c0caf5',
    },
  },
  nord: {
    name: 'Nord',
    dark: true,
    ui: { bg: '#262b35', bar: '#262b35', panel: '#2e3440', head: '#323946', border: '#3b4252', border2: '#4a5263', text: '#e5e9f0', muted: '#8f99ab', accent: '#88c0d0' },
    term: {
      background: '#2e3440', foreground: '#d8dee9', cursor: '#d8dee9', cursorAccent: '#2e3440', selectionBackground: '#4c566a',
      black: '#3b4252', red: '#bf616a', green: '#a3be8c', yellow: '#ebcb8b', blue: '#81a1c1', magenta: '#b48ead', cyan: '#88c0d0', white: '#e5e9f0',
      brightBlack: '#616e88', brightRed: '#d0757e', brightGreen: '#b5cfa0', brightYellow: '#f2d9a5', brightBlue: '#94b3d1', brightMagenta: '#c5a3bf', brightCyan: '#8fbcbb', brightWhite: '#eceff4',
    },
  },
  mocha: {
    name: 'Moka',
    dark: true,
    ui: { bg: '#181825', bar: '#181825', panel: '#1e1e2e', head: '#232334', border: '#2c2c40', border2: '#3a3a52', text: '#cdd6f4', muted: '#8a8fad', accent: '#cba6f7' },
    term: {
      background: '#1e1e2e', foreground: '#cdd6f4', cursor: '#f5e0dc', cursorAccent: '#1e1e2e', selectionBackground: '#585b7066',
      black: '#45475a', red: '#f38ba8', green: '#a6e3a1', yellow: '#f9e2af', blue: '#89b4fa', magenta: '#f5c2e7', cyan: '#94e2d5', white: '#bac2de',
      brightBlack: '#585b70', brightRed: '#f5a0b8', brightGreen: '#b8ebb4', brightYellow: '#fbe9c2', brightBlue: '#a2c4fb', brightMagenta: '#f8d1ee', brightCyan: '#a9eadf', brightWhite: '#a6adc8',
    },
  },
  papier: {
    name: 'Papier',
    dark: false,
    ui: { bg: '#eeece7', bar: '#eeece7', panel: '#faf9f6', head: '#f4f2ee', border: '#dedad2', border2: '#cdc8bd', text: '#1f1e1c', muted: '#78746c', accent: '#c96442' },
    term: {
      background: '#faf9f6', foreground: '#2b2a27', cursor: '#c96442', cursorAccent: '#faf9f6', selectionBackground: '#c9644233',
      black: '#2b2a27', red: '#c0392b', green: '#3f8a4a', yellow: '#a77b14', blue: '#2f6fbf', magenta: '#8e4fb3', cyan: '#2a8b94', white: '#b9b5ac',
      brightBlack: '#7d796f', brightRed: '#d8513f', brightGreen: '#4fa35b', brightYellow: '#c49222', brightBlue: '#3f83d6', brightMagenta: '#a465c9', brightCyan: '#3aa1ab', brightWhite: '#e7e4dd',
    },
  },
};

// Couleurs des espaces de travail (pastilles d'onglets).
window.WS_COLORS = ['#d97757', '#e0b25b', '#86b97f', '#5fb3b3', '#6ea8fe', '#a78bfa', '#e27aa6', '#9aa0aa'];

// Accents proposés dans les réglages.
window.ACCENTS = ['#d97757', '#e0b25b', '#86b97f', '#5fb3b3', '#6ea8fe', '#a78bfa', '#e27aa6'];
