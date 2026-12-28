// All editable content lives here. Add a skill/link/card = add one line.
// Mirrors the GitHub profile README (github.com/wikiepeidia/wikiepeidia): same graphs, quotes, tools and socials.
const USER = "wikiepeidia";
const README = `https://raw.githubusercontent.com/${USER}/${USER}`; // the README repo; its branches hold the generated graphs
const img = (file) => `${README}/main/images/${file}`; // the README's own icons
const dev = (file) => `https://raw.githubusercontent.com/devicons/devicon/v2.18.0/icons/${file}`;

const metrics = (file) => `${README}/metrics-output/images/${file}`;
const activity = (theme) =>
  `https://github-readme-activity-graph.ashutosh-dwivedi0710.workers.dev/graph?username=${USER}&theme=${theme}&area=true&hide_border=true`;
const quote = (theme) => `https://quotes-github-readme.vercel.app/api?type=horizontal&theme=${theme}`;

const SITE = {
  // tools, socials and games are copied from the README tables (github.com/wikiepeidia/wikiepeidia): same groups, same
  // items, same icons, nothing added. Item: [name, link, icon, flags?]. No icon = text-only chip.
  // flags (space-separated): "plate" = the icon is drawn for light backgrounds, so it gets a light tile in dark mode;
  // "rare" = crossed out on the README: I know it, but rarely use it; "wide" = a wordmark, not a square icon;
  // "say" = the name has words in it, translated in js/i18n/profile.js ("name.<name>").
  tools: [
    {
      group: "Frontend", items: [
        ["HTML", "https://developer.mozilla.org/en-US/docs/Web/HTML/", dev("html5/html5-original.svg")],
        ["CSS", "https://developer.mozilla.org/en-US/docs/Web/CSS/", dev("css/css-original.svg")],
        ["JavaScript", "https://developer.mozilla.org/en-US/docs/Web/JavaScript/", dev("javascript/javascript-original.svg")],
        ["TypeScript", "https://www.typescriptlang.org/", dev("typescript/typescript-original.svg")],
        ["Vue", "https://vuejs.org/", dev("vuejs/vuejs-original.svg")],
      ],
    },
    {
      group: "Backend", items: [
        ["Python", "https://www.python.org/", dev("python/python-original.svg")],
        ["Java", "https://dev.java/", dev("java/java-original.svg")],
        ["Kotlin", "https://kotlinlang.org/", dev("kotlin/kotlin-original.svg")],
        ["C#", "https://learn.microsoft.com/dotnet/csharp/", dev("csharp/csharp-original.svg")],
        ["Rust", "https://www.rust-lang.org/", img("rust-rare-tile.svg"), "rare"],
        ["Lua", "https://www.lua.org/", img("lua-rare-tile.svg"), "rare"],
      ],
    },
    {
      group: "Frameworks & libraries", items: [
        ["PyTorch", "https://pytorch.org/", dev("pytorch/pytorch-original.svg")],
        ["TensorFlow", "https://www.tensorflow.org/", dev("tensorflow/tensorflow-original.svg")],
        ["Hugging Face Transformers", "https://huggingface.co/docs/transformers", img("robo-bear.png")],
        ["Spring Boot", "https://spring.io/projects/spring-boot", dev("spring/spring-original.svg")],
        ["Node.js", "https://nodejs.org/", img("nodejs.svg")],
        ["npm", "https://www.npmjs.com/", dev("npm/npm-original-wordmark.svg")],
        ["Flask", "https://flask.palletsprojects.com/", img("flask-tile.svg")],
        ["Elasticsearch", "https://www.elastic.co/elasticsearch", dev("elasticsearch/elasticsearch-original.svg")],
      ],
    },
    {
      group: "Database", items: [
        ["PostgreSQL", "https://www.postgresql.org/", dev("postgresql/postgresql-original.svg")],
        ["Neon Postgres", "https://neon.com/", img("neon.svg")],
        ["SQLite", "https://www.sqlite.org/", img("sqlite-tile.svg")],
      ],
    },
    {
      group: "Testing", items: [
        ["pytest", "https://docs.pytest.org/", dev("pytest/pytest-original.svg")],
        ["JUnit 5", "https://junit.org/junit5/", dev("junit/junit-original.svg")],
        ["Gradle", "https://gradle.org/", img("gradle-tile.svg")],
        ["Vitest", "https://vitest.dev/", img("vitest-tile.svg")],
        ["Playwright", "https://playwright.dev/", img("playwright-tile.svg")],
      ],
    },
    {
      group: "CI/CD & automation", items: [
        ["GitHub Actions", "https://github.com/features/actions", dev("githubactions/githubactions-original.svg")],
        ["YAML", "https://yaml.org/", img("yaml-tile.svg")],
        ["n8n", "https://n8n.io/", img("n8n.svg"), "plate"],
        ["Make.com", "https://www.make.com/", img("make-rare-tile.svg"), "rare"],
      ],
    },
    {
      group: "Development tools", items: [
        ["VS Code", "https://code.visualstudio.com/", dev("vscode/vscode-original.svg")],
        ["Git", "https://git-scm.com/", dev("git/git-original.svg")],
        ["Android Studio", "https://developer.android.com/studio", img("android-studio-rare-tile.svg"), "rare"],
      ],
    },
    {
      group: "Productivity tools", items: [
        ["Canva", "https://www.canva.com/", img("canva-tile.svg")],
        ["Microsoft Office", "https://www.microsoft365.com/", img("office-tile.svg")],
        ["Pandoc", "https://pandoc.org/", img("pandoc-tile.svg")],
        ["LaTeX", "https://www.latex-project.org/", img("latex-tile.svg")],
        ["FFmpeg", "https://ffmpeg.org/", img("ffmpeg-tile.svg")],
      ],
    },
    {
      group: "Shells & terminals", items: [
        ["Bash", "https://www.gnu.org/software/bash/", img("bash-tile.svg")],
        ["Zsh", "https://www.zsh.org/", img("zsh-tile.svg")],
        ["POSIX Shell (.sh)", "https://pubs.opengroup.org/onlinepubs/9699919799/utilities/sh.html", img("sh-tile.svg")],
        ["PowerShell 7 (.ps1)", "https://learn.microsoft.com/powershell/", dev("powershell/powershell-original.svg")],
        ["Command Prompt / Batch (.cmd, .bat)", "https://learn.microsoft.com/windows-server/administration/windows-commands/cmd", img("cmd-tile.svg")],
        ["Git Bash", "https://gitforwindows.org/", img("git-bash.png")],
        ["Termux", "https://termux.dev/", img("termux-tile.svg")],
      ],
    },
    {
      group: "AI tools", items: [
        ["ChatGPT Codex", "https://chatgpt.com/codex", img("codex.svg")],
        ["Gemini", "https://gemini.google.com/", img("gemini.svg")],
        ["Claude Code", "https://claude.com/product/claude-code", img("claudecode.svg")],
        ["OpenCode", "https://opencode.ai/", img("opencode.svg")],
        ["GitHub Copilot", "https://github.com/features/copilot", img("github-copilot-tile.svg")],
      ],
    },
    {
      group: "Local AI models", items: [
        ["Qwen", "https://huggingface.co/Qwen", img("qwen-tile.svg")],
        ["Meta Llama", "https://www.llama.com/", img("llama-tile.svg")],
        ["Florence-2 (vision)", "https://huggingface.co/microsoft/Florence-2-base", img("florence-2-tile.svg"), "say"],
        ["Phi-3", "https://huggingface.co/microsoft/Phi-3-mini-4k-instruct", img("phi-3-tile.svg")],
      ],
    },
    {
      group: "Local AI tooling", items: [
        ["Ollama", "https://ollama.com/", img("ollama-rare-tile.svg"), "rare"],
        ["llama.cpp", "https://github.com/ggml-org/llama.cpp", img("llama-cpp-tile.svg")],
        ["GGUF", "https://huggingface.co/docs/hub/gguf", img("gguf-tile.svg")],
        ["Unsloth", "https://github.com/unslothai/unsloth", img("unsloth-sticker.png")],
        ["LoRA / QLoRA (PEFT)", "https://github.com/huggingface/peft", img("lora-tile.svg")],
        ["AdamW optimizer", "https://pytorch.org/docs/stable/generated/torch.optim.AdamW.html", img("adamw-tile.svg"), "say"],
      ],
    },
    {
      group: "Cloud GPU & compute", items: [
        ["Google Colab", "https://colab.research.google.com/", dev("googlecolab/googlecolab-original.svg")],
        ["Vast.ai", "https://vast.ai/", img("vast-ai-tile.svg")],
      ],
    },
    {
      group: "Containers & virtualization", items: [
        ["Docker", "https://www.docker.com/", dev("docker/docker-original.svg")],
        ["Windows Subsystem for Linux (WSL)", "https://learn.microsoft.com/windows/wsl/", img("wsl-tile.svg")],
        ["VMware", "https://www.vmware.com/", img("vmware-tile.svg")],
        ["VirtualBox", "https://www.virtualbox.org/", img("virtualbox-rare-tile.svg"), "rare"],
        ["QEMU", "https://www.qemu.org/", img("qemu-tile.svg")],
      ],
    },
    {
      group: "Operating systems", items: [
        ["Windows", "https://www.microsoft.com/windows/", dev("windows11/windows11-original.svg")],
        ["Ubuntu", "https://ubuntu.com/", dev("ubuntu/ubuntu-original.svg")],
        ["Linux Mint", "https://linuxmint.com/", img("linux-mint-tile.svg")],
        ["Nobara Linux", "https://nobaraproject.org/", img("nobara-rare-tile.svg"), "rare"],
        ["Samsung One UI", "https://www.samsung.com/us/apps/one-ui/", img("one-ui.png")],
        ["Xiaomi HyperOS", "https://www.mi.com/global/hyperos/", img("hyperos.png")],
        ["PixelExperience", "https://github.com/PixelExperience", img("pixel-experience-rare.png"), "rare"],
        ["crDroid", "https://crdroid.net/", img("crdroid-rare.png"), "rare"],
        ["LineageOS", "https://lineageos.org/", img("lineageos-rare.png"), "rare"],
        ["iOS", "https://www.apple.com/ios/", img("ios-rare-tile.svg"), "rare"],
        ["iPadOS", "https://www.apple.com/ipados/", img("ipados-rare-tile.svg"), "rare"],
      ],
    },
  ],

  // `dark` is optional (picked by the visitor's theme). `tall` spans two rows, `wide` the whole row.
  // `size` [width, height] reserves the space before the picture loads, so the page doesn't jump around.
  // The metrics SVGs switch to dark colours by themselves. `link` is an optional link under the picture.
  stats: [
    { label: "github overview", alt: "GitHub overview and top languages", src: metrics("metrics-overview.svg"), size: [480, 771] },
    { label: "wakatime", alt: "All-time WakaTime coding activity and AI usage", src: metrics("metrics-wakatime.svg?v=tachometer"), size: [480, 1330], tall: true },
    {
      label: "rank & streaks", alt: "GitHub README rank, current and longest streak, and average contributions per day",
      src: metrics("metrics-activity.svg"), size: [480, 514],
      links: [
        { url: "https://wikiepeidia.github.io/wikiepeidia/", key: "stat.link.rank & streaks", text: "What's your rank? Try your own username" },
        { url: "https://wikiepeidia.github.io/wikiepeidia/details.html", key: "stat.link.rank & streaks.details", text: "Your detailed stats" },
      ],
    },
    {
      label: "readme pet", alt: "README pet: its level, mood, recent visitors and top 10 visits", wide: true,
      src: `${README}/pet-output/images/pet.svg`, size: [640, 427],
      links: [
        { url: "https://wikiepeidia.github.io/wikiepeidia/leaderboard/", key: "stat.link.readme pet.leaderboard", text: "Pet leaderboard" },
        { url: "https://github.com/wikiepeidia/wikiepeidia/issues/new?title=pet%3A+feed&body=Just+press+Create+%F0%9F%8D%96", key: "stat.link.readme pet.feed", text: "Feed the pet" },
      ],
    },
    {
      label: "commits", alt: "Pacman contribution graph", wide: true,
      src: `${README}/output/pacman-contribution-graph.svg`, dark: `${README}/output/pacman-contribution-graph-dark.svg`, size: [1166, 184],
    },
    { label: "activity", alt: "Contribution activity graph", wide: true, src: activity("github-light"), dark: activity("github-dark"), size: [1200, 420] },
  ],

  quote: {
    light: quote("light"), dark: quote("dark"),
    ai: `${README}/ai-quote-output/images/ai-quote.svg`, // a new AI-written programming joke every day
  },
  // `repo` is the repo name under github.com/USER; with `org: true` it's a GitHub organisation (github.com/<repo>)
  projects: [
    {
      repo: "Internship-project",
      title: "VNPhish",
      desc: "Local-first Vietnamese phishing detection. Self-built 2,097-message dataset, Qwen3-4B (QLoRA) and PhoBERT both above 0.98 macro-F1 on a held-out set, quantized GGUF CLI that runs fully on-device.",
      tags: ["Python", "QLoRA", "PhoBERT", "GGUF"],
    },
    {
      repo: "ANSER-Logistics",
      org: true,
      title: "ANSER Logistics",
      desc: "Bookkeeping, inventory and freight quotes for Vietnamese small businesses. ANSER moved into this org: Body is the Next.js app people use every day, Brain is the self-hosted Qwen service it calls to read invoices and explain the numbers.",
      tags: ["Next.js", "TypeScript", "Python", "FastAPI", "Qwen3", "n8n"],
    },
    {
      repo: "mindguard-project",
      title: "MindGuard",
      desc: "Community-driven threat intelligence platform: Flask backend, SQLite index of localized fraud reports and an AI triage bot behind REST endpoints.",
      tags: ["Python", "Flask", "SQLite"],
    },
    {
      repo: "predict-future-import-for-Retail-store-products",
      title: "Predict future imports",
      desc: "Forecasting pipeline for retail stock: MobileNetV2 CNN for data entry plus an LSTM for demand prediction, served through a Flask REST API.",
      tags: ["Python", "TensorFlow", "LSTM", "Flask"],
    },
    {
      repo: "Mobile-dev-camstudy",
      title: "CamStudy",
      desc: "Android study companion: on-device YOLOv5 (TensorFlow Lite) object detection, Azure Cognitive Services translation and an offline Room (SQLite) layer.",
      tags: ["Java", "Android", "TFLite"],
    },
    {
      repo: "files-shuffle-script",
      title: "Files Shuffle Script",
      desc: "PowerShell script that shuffles every file in a folder: 1.mp3 ends up holding 2.mp4's content, and so on. Scrambles a game's assets in seconds; just don't point it at system32.",
      tags: ["PowerShell", "Windows"],
    },
  ],

  // YouTube id from the URL; `start` (seconds) is optional
  videos: [
    {
      id: "A-yt1UTzRFM",
      title: "Me & my family",
      quote: "Myself and my family.Also my first truly handmade video",
    },
    {
      id: "e4S8x04DYkg",
      title: "Crazy stuff on a 2GB RAM PC",
      quote: "A 12-year-old doing crazy stuff on a PC with 2GB of RAM and an HDD that was already 10 years old in 2017.",
    },
    {
      id: "uGXnbzjt1yE", start: 4,
      title: "Low effort, same views twice",
      quote: "Low effort video: 100K views before the takedown. Reuploaded nearly 2 years later, and it still reached the same amount of views.",
    },
    {
      id: "x83fFtAHtUk",
      title: "12000 mph bus on Roblox",
      quote: "12000 mph bus on Roblox be like.",
    },
  ],

  // Childhood Wix sites, shown as click-to-load mini windows. `year` is optional
  oldSites: [
    {
      url: "https://dtichoai.wixsite.com/windowsxp", year: 2017, title: "Windows XP fan site",
      quote: "Useless information about Windows XP, made by a 12-year-old kid in 2017.",
    },
    {
      url: "https://dtichoai.wixsite.com/roblox", year: 2017, title: "Roblox site",
      quote: "Can't even make a proper Roblox site in 2017.",
    },
    {
      url: "https://phamtheminh2409.wixsite.com/mysite", year: 2020, title: "mysite",
      quote: "Get rickrolled in 2020.",
    },
    {
      url: "https://phamtheminh2409.wixsite.com/wikiepeidiashop", title: "wikiepeidia shop",
      quote: "A shop that doesn't sell anything properly.",
    },
  ],

  // Grouped like the README "Socials" table. Item: [name, link, icon]
  socials: [
    {
      group: "Social media", items: [
        ["Facebook", "https://www.facebook.com/phamtheminh.intelcorei9", img("social/facebook.svg")],
        ["Twitter", "https://www.x.com/wikiepeidia", img("social/twitter.svg")],
        ["X", "https://www.x.com/wikiepeidia", img("social/x.svg")],
        ["Discord", "https://discord.com/users/wikiepeidia", img("social/discord.svg")],
        ["Roblox", "https://www.roblox.com/users/186311650/profile", img("games/roblox.svg")],
        ["Threads", "https://www.threads.net/@pham.theminh", img("social/threads.svg")],
        ["Instagram", "https://instagram.com/pham.theminh", img("social/instagram.svg")],
      ],
    },
    {
      group: "Video & streaming", items: [
        ["Twitch", "https://www.twitch.tv/wikiepeidia", img("social/twitch.svg")],
        ["YouTube", "https://www.youtube.com/@wikiepeidia", img("social/youtube.svg")],
      ],
    },
    {
      group: "Developer profiles", items: [
        ["GitHub", "https://www.github.com/wikiepeidia", img("social/github.svg")],
        ["GitLab", "https://www.gitlab.com/wikiepeidia", img("social/gitlab.svg")],
        ["Scratch", "https://scratch.mit.edu/users/phamtheminh/", img("social/scratch.svg"), "wide"],
        ["Hugging Face", "https://huggingface.co/wikiepeidia", img("hugging-face-tile.svg")],
      ],
    },
  ],

  // The README "Games" table. I don't actually play anything, so "currently playing" is a widget that crashed.
  games: {
    // shown one at a time in the broken "Currently playing" widget; Retry shows the next one
    errors: [
      "TypeError: Cannot read properties of undefined (reading 'title')",
      "ReferenceError: freeTime is not defined",
      "Error: game.exe has stopped responding (it never started)",
      "404: social life not found",
      "RangeError: hours played must be greater than 0",
      "ENOENT: no such file or directory, open 'C:\\Games\\'",
      "NullPointerException: player2 is null",
      "Warning: Steam library is empty. Did you mean: VS Code?",
      "SyntaxError: Unexpected token '<' (it was homework)",
      "Segmentation fault (core dumped) while loading 'fun'",
    ],
    groups: [
      {
        group: "Developing", items: [
          ["Roblox Studio", "https://create.roblox.com/", img("games/roblox-studio.svg")],
          ["Unity", "https://unity.com/", img("games/unity-rare.svg"), "rare"],
          ["Godot", "https://godotengine.org/", img("games/godot-rare.svg"), "rare"],
          ["Scratch", "https://scratch.mit.edu/users/phamtheminh/", img("games/scratch-rare.svg"), "rare"],
        ],
      },
      {
        group: "Sandbox playground", items: [
          ["Roblox Studio", "https://create.roblox.com/", img("games/roblox-studio.svg")],
          ["BeamNG.drive", "https://www.beamng.com/game/", img("games/beamng.png")],
          ["Floating Sandbox", "https://floatingsandbox.com/", img("games/floating-sandbox.png")],
          ["Google Search", "https://www.google.com/", img("games/google-search.svg")],
          ["Google Images", "https://images.google.com/", img("games/google-images.svg"), "wide"],
          ["Gboard", "https://play.google.com/store/apps/details?id=com.google.android.inputmethod.latin", img("games/gboard.svg")],
          ["Google Translate", "https://translate.google.com/", img("games/google-translate.svg")],
          ["AI chatbots (all of them)", "https://en.wikipedia.org/wiki/Chatbot", img("games/ai-chatbot.svg"), "say"],
        ],
      },
      {
        group: "Nostalgic", items: [
          ["Bee Swarm Simulator", "https://www.roblox.com/games/1537690962/Bee-Swarm-Simulator", img("games/bee-swarm.png")],
          ["BeamNG.drive", "https://www.beamng.com/game/", img("games/beamng.png")],
          ["Game 24h (2,574 Flash games saved)", "https://web.archive.org/web/2011/http://game.24h.com.vn/", img("games/game-24h.svg"), "say"],
          ["Algodoo", "https://www.algodoo.com/", img("games/algodoo-rare.svg"), "rare wide"],
          ["Garry's Mod", "https://gmod.facepunch.com/", img("games/garrys-mod-rare.svg"), "rare"],
          ["Pet Rescue Saga", "https://www.king.com/game/petrescue", img("games/pet-rescue-saga-rare.svg"), "rare"],
        ],
      },
    ],
  },

  // [label, url, badge image] (same badges as the README)
  support: [
    ["Buy me a coffee", "https://www.buymeacoffee.com/wikiepeidia", "https://img.shields.io/badge/Buy_Me_a_Coffee-FFDD00?style=for-the-badge&logo=buymeacoffee&logoColor=black"],
    ["Join me on Patreon", "https://patreon.com/wikiepeidia", "https://img.shields.io/badge/Join_on_Patreon-B83B31?style=for-the-badge&logo=patreon&logoColor=white"],
  ],
  bank: { light: img("bank.jpg"), dark: img("bank-dark.png"), alt: "Techcombank transfer QR code for Pham The Minh", size: [367, 694] },
};

if (typeof module !== "undefined" && module.exports) module.exports = { USER, SITE };
