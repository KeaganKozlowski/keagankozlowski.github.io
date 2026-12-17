/*
 * ─────────────────────────────────────────────────────────────
 *  SITE CONTENT
 *  Everything you'd want to change lives here. Edit, save, push.
 *  No build step: the page reads this file directly.
 * ─────────────────────────────────────────────────────────────
 */
window.SITE = {
  name: 'Keagan Kozlowski',
  firstName: 'Keagan',

  // Shown under your name in the hero.
  lede:
    "Software developer and computer science student. I build things from machine-learning pipelines to Bluetooth wearables, and currently I'm working on my quantum computing dissertation.",

  // The small status line in the hero and the About section.
  status: 'Suffering through my dissertation',

  // Used for the live clock in About. Any IANA time zone works.
  timeZone: 'Europe/London',

  // Split so scrapers can't harvest it from the HTML. Check this is right!
  email: { user: 'keagan', domain: 'koz.ski' },

  links: {
    github: 'https://github.com/keagankozlowski',
    linkedin: 'https://linkedin.com/in/keagankozlowski',
  },

  // Put your CV in the repo (e.g. "Keagan-Kozlowski-CV.pdf") and set the path here.
  // While this is null, every "Download CV" button stays hidden.
  cv: null,

  about: [
    "I'm Keagan, a software developer and computer science student. I like building software that touches the real world: smartwatch data that drives art installations, models that sort your inbox, and tools for practising the stock market without the risk.",
    "I've just come back from placement where I sharpened my DevOps and development skills",
    "Currently I am working on my quantum computing dissertation and building the foundations of my startup",
    'When I\'m not doing that, I\'m usually hiding another secret on this website.',
  ],

  // Grouped skills. Clicking one filters the projects list.
  skills: {
    Languages: ['Python', 'Java', 'JavaScript', 'HTML', 'CSS'],
    'Data and ML': ['Pandas', 'NumPy', 'SciPy', 'Naive Bayes', 'CNN', 'RNN', 'LSTM'],
    'Frameworks and tools': ['JavaFX', 'Flet', 'Bleak', 'Bluetooth LE', 'Canvas'],
  },

  // Optional. Add roles here and an "Experience" list appears in About automatically.
  // { role: 'DevOps placement', org: 'Company name', when: '2025 – present', note: 'One line on what you do.' }
  experience: [],

  /*
   * Projects. `links` is optional: add as many as you like, e.g.
   *   links: [{ label: 'Source code', url: 'https://github.com/keagankozlowski/repo' },
   *           { label: 'Live demo',   url: 'https://…' }]
   * `stat` is optional. `categories` drive the filter buttons.
   */
  projects: [
    {
      id: 'stock-sim',
      title: 'Virtual stock market trading simulator',
      summary:
        'A desktop simulator for practising trading strategies on more than 5,500 NASDAQ stocks, without risking a penny.',
      details: [
        'Practise trading strategies with historical and real-time data for over 5,500 NASDAQ stocks.',
        'An interactive dashboard brings together dynamic price charts, detailed stock analysis and live portfolio tracking.',
      ],
      stat: { value: '5,500+', label: 'NASDAQ stocks with historical and real-time data' },
      tags: ['Java', 'JavaFX', 'RNN', 'LSTM', 'Big data'],
      categories: ['Desktop', 'Machine learning'],
      links: [],
    },
    {
      id: 'pinetime',
      title: 'Many PineTimes Heartbeat',
      summary:
        'Live heart rate and motion data from a crowd of PineTime smartwatches, used to control interactive art installations.',
      details: [
        'An open-source system that holds a stable connection to multiple PineTime watches and extracts biometric data such as heart rate, motion and step counts.',
        'Robust Bluetooth data transmission feeds a central GUI for real-time device monitoring and system control.',
      ],
      stat: null,
      tags: ['Python', 'Flet', 'Bleak', 'Bluetooth LE'],
      categories: ['Hardware', 'Python'],
      links: [],
    },
    {
      id: 'spam',
      title: 'Email spam classifier',
      summary: 'A natural language processing pipeline that filters spam emails with 98.36% accuracy on unseen data.',
      details: [
        'The pipeline analyses email content and classifies it with a fine-tuned Naive Bayes model, reaching 98.36% accuracy on emails it had never seen.',
        'I validated its performance and robustness against a deep-learning CNN architecture.',
      ],
      stat: { value: '98.36%', label: 'accuracy on unseen data' },
      tags: ['Python', 'Pandas', 'NumPy', 'SciPy', 'Naive Bayes', 'CNN'],
      categories: ['Machine learning', 'Python'],
      links: [],
    },
    {
      id: 'website',
      title: 'koz.ski, this website',
      summary: 'A hand-built portfolio with no frameworks, a working terminal, a ski game and hidden achievements.',
      details: [
        'Rebuilt from a basic Tailwind page into a fast, fully responsive site with no frameworks or build step, hosted on GitHub Pages.',
        'It has a terminal with tab completion and history, a canvas ski game, a clicker game and a site-wide achievement system, all saved in your browser.',
      ],
      stat: { value: '{achievements}', label: 'achievements hidden around this page' },
      tags: ['HTML', 'CSS', 'JavaScript', 'Canvas'],
      categories: ['Web'],
      links: [{ label: 'My GitHub', url: 'https://github.com/keagankozlowski' }],
    },
  ],
};