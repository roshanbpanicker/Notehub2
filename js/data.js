/* ==========================================================================
   Notes Hub — data layer
   Everything the site shows lives here. Edit this file to add real content.
   Exposes window.NH
   ========================================================================== */
window.NH = (function () {
  'use strict';

  /* ---------- Site settings ---------- */
  const SITE = {
    name: 'Notes Hub',
    university: 'Your University',          // shown on question-paper cards
    // PDF locations. Leave pdfBase empty to show a sample PDF everywhere.
    // Set e.g. 'pdfs' to load  pdfs/<dept>/sem<N>/<subject>/module-1.pdf  etc.
    pdfBase: '',
    samplePdf: 'https://www.w3.org/WAI/ER/tests/xhtml/testfiles/resources/pdf/dummy.pdf',
    email: 'hello@noteshub.example',
    github: 'https://github.com/',
    linkedin: 'https://www.linkedin.com/'
  };

  const slug = (s) =>
    s.toLowerCase().replace(/&/g, 'and').replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');

  const hashStr = (s) => {
    let h = 0;
    for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) >>> 0;
    return h;
  };

  /* ---------- Departments (branch stickers) ---------- */
  const DEPARTMENTS = [
    { id: 'cse', code: 'CSE', name: 'Computer Science Engineering', icon: '💻', color: '#2B59FF', fg: '#fff',
      short: 'Algorithms, operating systems, networks and software that power the digital world.',
      desc: 'From data structures to machine learning — notes, papers and revision material for every Computer Science subject, semester by semester.' },
    { id: 'ece', code: 'ECE', name: 'Electronics and Communication Engineering', icon: '📡', color: '#7C3AED', fg: '#fff',
      short: 'Circuits, signals, communication systems, VLSI and embedded design.',
      desc: 'Everything about analog and digital electronics, signal processing and wireless communication in one organised place.' },
    { id: 'eee', code: 'EEE', name: 'Electrical and Electronics Engineering', icon: '⚡', color: '#FFB400', fg: '#14213D',
      short: 'Machines, power systems, control and the electronics that run them.',
      desc: 'Power systems, electrical machines, control and power electronics — notes and papers for the whole EEE curriculum.' },
    { id: 'me', code: 'ME', name: 'Mechanical Engineering', icon: '⚙️', color: '#FF8A4C', fg: '#14213D',
      short: 'Thermodynamics, design, manufacturing and machines in motion.',
      desc: 'Design, thermal, manufacturing and production subjects with module-wise notes, syllabus and exam papers.' },
    { id: 'aids', code: 'AI&DS', name: 'Artificial Intelligence & Data Science', icon: '🤖', color: '#5ED6A0', fg: '#14213D',
      short: 'Machine learning, deep learning, statistics and data-driven systems.',
      desc: 'Learn and revise machine learning, NLP, computer vision, big data and modern AI engineering topics.' },
    { id: 'ecs', code: 'ECS', name: 'Electronics & Computer Science', icon: '🔌', color: '#14213D', fg: '#FFE45E',
      short: 'Where hardware meets software: embedded, IoT and intelligent systems.',
      desc: 'A blend of electronics and computing — embedded systems, IoT, signals, networks and programming.' }
  ];

  /* ---------- Landing-page features ---------- */
  const FEATURES = [
    { icon: '📚', title: 'Semester-wise Notes', text: 'Module-by-module notes with an embedded PDF viewer for every subject.', tag: 'NOTES', cls: 'ink' },
    { icon: '📄', title: 'Previous Year Questions', text: 'Past university papers, year by year, ready to preview or download.', tag: 'PYQ', cls: 'blue' },
    { icon: '📝', title: 'Model Question Papers', text: 'Practise with model papers that follow the real exam pattern.', tag: 'MODEL PAPER', cls: 'yellow' },
    { icon: '📑', title: 'Series Exam Papers', text: 'Internal series exam papers so you know what to expect.', tag: 'SERIES', cls: 'blue' },
    { icon: '📖', title: 'Complete Syllabus', text: 'Module-wise syllabus in clean expandable sections — no PDF hunting.', tag: 'SYLLABUS', cls: 'ink' },
    { icon: '🎥', title: 'YouTube Learning Resources', text: 'Handpicked playlists from the channels students already trust.', tag: 'VIDEO', cls: 'red' },
    { icon: '⚡', title: 'Quick Revision Notes', text: 'Summaries, formulas, key points and flowcharts for the night before.', tag: 'REVISION', cls: 'red' },
    { icon: '⭐', title: 'Important Questions', text: 'Long, short and frequently asked questions — with the hot ones flagged.', tag: 'IMP', cls: 'yellow' }
  ];

  /* ---------- Subject-dashboard resources ---------- */
  const RESOURCES = [
    { id: 'notes',     icon: '📚', title: 'Notes',                   tag: 'NOTES',       cls: 'ink',    desc: 'Module-wise notes with an embedded PDF viewer.' },
    { id: 'syllabus',  icon: '📖', title: 'Syllabus',                tag: 'SYLLABUS',    cls: 'ink',    desc: 'Complete syllabus in expandable module sections.' },
    { id: 'model',     icon: '📝', title: 'Model Question Papers',   tag: 'MODEL PAPER', cls: 'yellow', desc: 'Practice papers that follow the exam pattern.' },
    { id: 'pyq',       icon: '📄', title: 'Previous Year Questions', tag: 'PYQ',         cls: 'blue',   desc: 'University question papers from earlier years.' },
    { id: 'series',    icon: '📑', title: 'Series Question Papers',  tag: 'SERIES',      cls: 'blue',   desc: 'Internal series exam papers, exam by exam.' },
    { id: 'youtube',   icon: '🎥', title: 'YouTube Classes',         tag: 'VIDEO',       cls: 'red',    desc: 'Curated playlists and recommended channels.' },
    { id: 'important', icon: '⭐', title: 'Important Questions',     tag: 'IMP',         cls: 'yellow', desc: 'Long, short and frequently asked questions.' },
    { id: 'revision',  icon: '⚡', title: 'Quick Revision',          tag: 'REVISION',    cls: 'red',    desc: 'Summaries, formulas, key points and flowcharts.' }
  ];

  const SEM_ICONS = ['🌱', '📘', '📗', '📙', '📕', '🎯', '🚀', '🎓'];

  /* ---------- Subjects ---------- */
  // [name, emoji]
  const COMMON = {
    1: [['Linear Algebra and Calculus', '📐'], ['Engineering Physics', '⚛️'], ['Engineering Chemistry', '🧪'],
        ['Engineering Graphics', '📏'], ['Basics of Civil and Mechanical Engineering', '🏗️'], ['Professional Communication', '🗣️']],
    2: [['Vector Calculus and Differential Equations', '📈'], ['Engineering Mechanics', '🛠️'], ['Basics of Electrical Engineering', '💡'],
        ['Basics of Electronics Engineering', '🔋'], ['Programming in C', '👨‍💻'], ['Environmental Science', '🌱']]
  };

  const BY_DEPT = {
    cse: {
      3: [['Discrete Mathematical Structures', '🔢'], ['Data Structures', '🌳'], ['Logic System Design', '🔲'], ['Object Oriented Programming using Java', '☕'], ['Computer Organization and Architecture', '🖥️']],
      4: [['Graph Theory', '🕸️'], ['Database Management Systems', '🗄️'], ['Operating Systems', '💾'], ['Design and Analysis of Algorithms', '🧮'], ['Formal Languages and Automata Theory', '🔤']],
      5: [['Computer Networks', '🌐'], ['Software Engineering', '🧩'], ['Compiler Design', '⚙️'], ['Microprocessors and Microcontrollers', '🔧'], ['Management for Engineers', '📊']],
      6: [['Machine Learning', '🤖'], ['Computer Graphics', '🎨'], ['Distributed Computing', '☁️'], ['Cryptography and Network Security', '🔐'], ['Web Programming', '🌍']],
      7: [['Artificial Intelligence', '🧠'], ['Cloud Computing', '☁️'], ['Data Mining', '⛏️'], ['Mobile Application Development', '📱'], ['Project Phase I', '🚀']],
      8: [['Big Data Analytics', '📊'], ['Internet of Things', '📡'], ['Deep Learning', '🧬'], ['Project Phase II', '🏁'], ['Seminar', '🎤']]
    },
    ece: {
      3: [['Network Theory', '🔌'], ['Solid State Devices', '💎'], ['Logic Circuit Design', '🔲'], ['Signals and Systems', '〰️']],
      4: [['Analog Circuits', '📉'], ['Computer Architecture and Microcontrollers', '🖥️'], ['Control Systems', '🎛️'], ['Electromagnetic Theory', '🧲']],
      5: [['Analog and Digital Communication', '📡'], ['Digital Signal Processing', '📶'], ['Linear Integrated Circuits', '🔧'], ['Information Theory and Coding', '🔣']],
      6: [['Microwave and Antennas', '📻'], ['Embedded Systems', '🧰'], ['VLSI Design', '🔬'], ['Digital Image Processing', '🖼️']],
      7: [['Optical Communication', '🔦'], ['Wireless Communication', '📲'], ['Radar Engineering', '🛰️'], ['Project Phase I', '🚀']],
      8: [['Advanced Communication Systems', '📡'], ['Satellite Communication', '🛰️'], ['Professional Elective', '🎯'], ['Project Phase II', '🏁']]
    },
    eee: {
      3: [['Circuits and Networks', '🔌'], ['Analog Electronics', '📉'], ['Electrical Machines I', '⚙️'], ['Measurements and Instrumentation', '📏']],
      4: [['Synchronous and Induction Machines', '🌀'], ['Digital Electronics', '🔲'], ['Power Systems I', '🏭'], ['Signals and Systems', '〰️']],
      5: [['Microprocessors and Microcontrollers', '🖥️'], ['Power Systems II', '🔋'], ['Control Systems', '🎛️'], ['Power Electronics', '⚡']],
      6: [['Electrical Machine Design', '📐'], ['Protection and Switchgear', '🛡️'], ['Industrial Automation', '🤖'], ['Renewable Energy Systems', '☀️']],
      7: [['HVDC and FACTS', '🔗'], ['Smart Grid', '🌐'], ['Power System Dynamics', '📈'], ['Project Phase I', '🚀']],
      8: [['Energy Management', '🔆'], ['Electric Vehicles', '🚗'], ['Professional Elective', '🎯'], ['Project Phase II', '🏁']]
    },
    me: {
      3: [['Mechanics of Solids', '🧱'], ['Fluid Mechanics', '💧'], ['Thermodynamics', '🔥'], ['Metallurgy and Materials', '🔩']],
      4: [['Manufacturing Processes', '🏭'], ['Theory of Machines', '⚙️'], ['Fluid Machinery', '🌊'], ['Machine Drawing', '📏']],
      5: [['Heat and Mass Transfer', '♨️'], ['Design of Machine Elements', '🛠️'], ['Dynamics of Machinery', '🔄'], ['Industrial Engineering', '📊']],
      6: [['Internal Combustion Engines', '🚘'], ['CAD and CAM', '🖱️'], ['Refrigeration and Air Conditioning', '❄️'], ['Mechatronics', '🤖']],
      7: [['Finite Element Analysis', '🧮'], ['Robotics', '🦾'], ['Power Plant Engineering', '🏗️'], ['Project Phase I', '🚀']],
      8: [['Operations Research', '📈'], ['Automobile Engineering', '🚗'], ['Professional Elective', '🎯'], ['Project Phase II', '🏁']]
    },
    aids: {
      3: [['Discrete Mathematics', '🔢'], ['Data Structures', '🌳'], ['Python for Data Science', '🐍'], ['Digital Fundamentals', '🔲']],
      4: [['Database Management Systems', '🗄️'], ['Operating Systems', '💾'], ['Probability and Statistics', '🎲'], ['Design and Analysis of Algorithms', '🧮']],
      5: [['Machine Learning', '🤖'], ['Data Visualization', '📊'], ['Computer Networks', '🌐'], ['Big Data Technologies', '🐘']],
      6: [['Deep Learning', '🧬'], ['Natural Language Processing', '💬'], ['Computer Vision', '👁️'], ['Cloud Computing', '☁️']],
      7: [['Reinforcement Learning', '🎮'], ['MLOps', '🔁'], ['Generative AI', '✨'], ['Project Phase I', '🚀']],
      8: [['AI Ethics and Governance', '⚖️'], ['Time Series Analysis', '⏱️'], ['Professional Elective', '🎯'], ['Project Phase II', '🏁']]
    },
    ecs: {
      3: [['Digital Electronics', '🔲'], ['Data Structures', '🌳'], ['Network Analysis', '🔌'], ['Signals and Systems', '〰️']],
      4: [['Microprocessors', '🖥️'], ['Object Oriented Programming', '☕'], ['Analog Communication', '📻'], ['Operating Systems', '💾']],
      5: [['Embedded Systems', '🧰'], ['Computer Networks', '🌐'], ['Digital Signal Processing', '📶'], ['Database Management Systems', '🗄️']],
      6: [['Internet of Things', '📡'], ['VLSI Design', '🔬'], ['Machine Learning', '🤖'], ['Wireless Sensor Networks', '📶']],
      7: [['Edge Computing', '🌐'], ['Robotics and Automation', '🦾'], ['Cyber Physical Systems', '🔗'], ['Project Phase I', '🚀']],
      8: [['Smart Systems Design', '🏙️'], ['Real Time Operating Systems', '⏲️'], ['Professional Elective', '🎯'], ['Project Phase II', '🏁']]
    }
  };

  /* ---------- Module library (real content for core subjects) ---------- */
  // M(title, topics, formula?, definitions?)
  const M = (t, tp, f, d) => ({ title: t, topics: tp, formula: f || '', defs: d || [] });

  const LIB = {
    'operating-systems': [
      M('Introduction and Process Management', ['OS functions and structure', 'System calls', 'Process states and PCB', 'Threads and multithreading', 'Inter-process communication'],
        'CPU utilisation = (CPU busy time ÷ total time) × 100%',
        [['Process', 'A program in execution, with its own address space, registers and PCB.'], ['Thread', 'A lightweight unit of execution that shares code and data with its sibling threads.']]),
      M('CPU Scheduling', ['FCFS and SJF', 'Round Robin', 'Priority scheduling', 'Multilevel queues', 'Multiprocessor scheduling'],
        'TAT = CT − AT   |   WT = TAT − BT',
        [['Context switch', 'Saving the state of one process and restoring another so the CPU can be reassigned.']]),
      M('Synchronization and Deadlocks', ['Critical section problem', 'Semaphores and mutex', 'Classical problems', 'Deadlock characterization', "Banker's algorithm"],
        'Need = Max − Allocation',
        [['Deadlock', 'A state where processes wait forever for resources held by one another.']]),
      M('Memory Management', ['Paging and segmentation', 'Page tables and TLB', 'Virtual memory', 'Page replacement (FIFO, LRU, Optimal)', 'Thrashing'],
        'EAT = h(T + M) + (1 − h)(T + 2M)',
        [['Page fault', 'An interrupt raised when a referenced page is not present in main memory.']]),
      M('File Systems and Storage', ['File concepts', 'Allocation methods', 'Directory structure', 'Disk scheduling (SSTF, SCAN, C-SCAN)', 'RAID levels'],
        'Total seek = Σ |track(i+1) − track(i)|')
    ],
    'computer-networks': [
      M('Network Fundamentals and Physical Layer', ['OSI and TCP/IP models', 'Network topologies', 'Transmission media', 'Switching techniques', 'Multiplexing'],
        'Propagation delay = distance ÷ propagation speed',
        [['Protocol', 'A set of rules that governs data exchange between communicating entities.']]),
      M('Data Link Layer', ['Framing', 'Error detection (CRC, checksum)', 'Sliding window protocols', 'Ethernet and CSMA/CD', 'Switches and VLANs'],
        'Stop-and-Wait efficiency = 1 ÷ (1 + 2a),  a = Tp ÷ Tt'),
      M('Network Layer', ['IPv4 addressing and subnetting', 'Routing algorithms', 'RIP and OSPF', 'ICMP and ARP', 'IPv6'],
        'Usable hosts = 2^h − 2   (h = host bits)',
        [['Subnetting', 'Dividing a network into smaller networks by borrowing host bits.']]),
      M('Transport Layer', ['UDP', 'TCP connection management', 'Flow control', 'Congestion control', 'Sockets'],
        'Throughput = window size ÷ RTT'),
      M('Application Layer and Security', ['DNS', 'HTTP and HTTPS', 'SMTP, POP3, IMAP', 'FTP and DHCP', 'Network security basics'],
        'RTT = 2 × one-way delay  (symmetric link)')
    ],
    'database-management-systems': [
      M('Introduction and ER Modelling', ['DBMS architecture', 'Data models', 'ER diagrams', 'Keys and constraints', 'EER model'],
        'Cardinality ratios:  1:1   1:N   M:N',
        [['Primary key', 'A minimal set of attributes that uniquely identifies every tuple in a relation.']]),
      M('Relational Model and SQL', ['Relational algebra', 'SQL DDL and DML', 'Joins and subqueries', 'Views and triggers', 'Embedded SQL'],
        'σ select · π project · ⋈ join · ∪ union · − difference · × product'),
      M('Normalization', ['Functional dependencies', '1NF, 2NF, 3NF', 'BCNF', 'Multivalued dependencies and 4NF', 'Lossless decomposition'],
        'X → Y holds  ⇔  Y ⊆ X⁺',
        [['Normalization', 'Organising relations to reduce redundancy and update anomalies.']]),
      M('Transactions and Concurrency', ['ACID properties', 'Serializability', 'Two-phase locking', 'Timestamp ordering', 'Deadlock handling'],
        'Conflict-serializable ⇔ precedence graph is acyclic'),
      M('Storage, Indexing and Recovery', ['File organisation', 'B and B+ trees', 'Hashing', 'Log-based recovery', 'Checkpoints and ARIES'],
        'B+ tree of order p: max keys per node = p − 1')
    ],
    'design-and-analysis-of-algorithms': [
      M('Algorithm Analysis', ['Asymptotic notations', 'Recurrence relations', 'Master theorem', 'Amortized analysis', 'Best, average, worst case'],
        'T(n) = a·T(n/b) + f(n)',
        [['Big-O', 'An upper bound on the growth rate of an algorithm\'s running time.']]),
      M('Divide and Conquer', ['Merge sort', 'Quick sort', 'Binary search', "Strassen's multiplication", 'Closest pair of points'],
        'Merge sort:  T(n) = 2T(n/2) + n  →  Θ(n log n)'),
      M('Greedy Method', ['Fractional knapsack', 'Job sequencing', 'Huffman coding', "Prim's and Kruskal's MST", "Dijkstra's algorithm"],
        'Kruskal O(E log E)   |   Prim (heap) O(E log V)'),
      M('Dynamic Programming', ['Principle of optimality', '0/1 knapsack', 'Longest common subsequence', 'Matrix chain multiplication', 'Floyd–Warshall'],
        'LCS: c[i][j] = c[i−1][j−1] + 1  if match, else max(c[i−1][j], c[i][j−1])'),
      M('Backtracking, Branch and Bound, NP', ['N-Queens', 'Graph colouring', 'Branch and bound (TSP)', 'P, NP, NP-complete', 'Approximation algorithms'],
        'P ⊆ NP     NP-complete = NP ∩ NP-hard')
    ],
    'software-engineering': [
      M('Process Models', ['SDLC phases', 'Waterfall and V-model', 'Agile and Scrum', 'Spiral and prototyping', 'DevOps basics']),
      M('Requirements and Design', ['SRS document', 'Use cases', 'UML diagrams', 'Coupling and cohesion', 'Design patterns']),
      M('Project Estimation', ['Function points', 'COCOMO', 'Risk management', 'PERT and CPM', 'Configuration management'],
        'Effort = a·(KLOC)^b  person-months'),
      M('Testing', ['Black-box and white-box', 'Unit and integration testing', 'Cyclomatic complexity', 'Regression testing', 'Test automation'],
        'V(G) = E − N + 2P'),
      M('Maintenance and Quality', ['Types of maintenance', 'Reengineering', 'CMMI and ISO 9001', 'Software metrics', 'Reliability'],
        'Availability = MTTF ÷ (MTTF + MTTR)')
    ],
    'compiler-design': [
      M('Lexical Analysis', ['Phases of a compiler', 'Tokens, lexemes, patterns', 'Regular expressions', 'Finite automata', 'Lex tool']),
      M('Top-down Parsing', ['CFG and derivations', 'Ambiguity', 'FIRST and FOLLOW', 'LL(1) parsing', 'Recursive descent'],
        'LL(1): FIRST(α) ∩ FIRST(β) = ∅  for  A → α | β'),
      M('Bottom-up Parsing', ['Shift-reduce parsing', 'LR(0) items', 'SLR(1)', 'CLR(1) and LALR(1)', 'YACC']),
      M('Semantic Analysis and Intermediate Code', ['Syntax-directed translation', 'Synthesized and inherited attributes', 'Three-address code', 'Quadruples and triples', 'Type checking']),
      M('Optimization and Code Generation', ['Basic blocks and flow graphs', 'Peephole optimisation', 'Common subexpression elimination', 'Register allocation', 'Runtime environments'])
    ],
    'computer-organization-and-architecture': [
      M('Basic Structure and Instruction Sets', ['Functional units', 'Instruction formats', 'Addressing modes', 'RISC vs CISC', 'Bus structures']),
      M('Computer Arithmetic', ['Signed number representation', "Booth's multiplication", 'Division algorithms', 'IEEE 754 floating point', 'ALU design'],
        'IEEE-754 single:  (−1)^s × 1.f × 2^(e − 127)'),
      M('Processor and Control Unit', ['Datapath', 'Hardwired control', 'Microprogrammed control', 'Instruction pipelining', 'Hazards'],
        'Speedup = n·k ÷ (k + n − 1)'),
      M('Memory Organization', ['Memory hierarchy', 'Cache mapping', 'Replacement and write policies', 'Virtual memory', 'Associative memory'],
        'AMAT = hit time + miss rate × miss penalty'),
      M('I/O and Parallelism', ['Programmed I/O', 'Interrupts', 'DMA', 'Multiprocessors', "Flynn's taxonomy"],
        'CPU time = IC × CPI × clock period')
    ],
    'data-structures': [
      M('Arrays, Stacks and Queues', ['Array ADT', 'Stack operations', 'Infix to postfix', 'Queue and circular queue', 'Deque']),
      M('Linked Lists', ['Singly linked list', 'Doubly and circular lists', 'Polynomial addition', 'Sparse matrices', 'Dynamic memory allocation']),
      M('Trees', ['Binary trees and traversals', 'Binary search tree', 'AVL trees', 'B-trees', 'Heap and priority queue'],
        'Height of complete binary tree = ⌊log₂ n⌋'),
      M('Graphs', ['Representations', 'BFS and DFS', 'Topological sort', 'Shortest paths', 'Spanning trees'],
        'Adjacency matrix O(V²)   |   list O(V + E)'),
      M('Sorting and Hashing', ['Bubble, insertion, selection', 'Merge and quick sort', 'Hash functions', 'Collision resolution', 'Searching'],
        'Load factor α = n ÷ m')
    ]
  };

  const GENERIC = [
    'Introduction and Fundamentals', 'Core Concepts and Principles', 'Techniques and Methods',
    'Advanced Topics', 'Applications and Case Studies'
  ];

  /* ---------- Accessors ---------- */
  const getDept = (id) => DEPARTMENTS.find((d) => d.id === id);

  function getSubjects(deptId, sem) {
    const list = sem <= 2 ? COMMON[sem] : (BY_DEPT[deptId] || {})[sem];
    return (list || []).map(([name, icon]) => ({ id: slug(name), name, icon, dept: deptId, sem: Number(sem) }));
  }

  const getSubject = (deptId, sem, subId) => getSubjects(deptId, sem).find((s) => s.id === subId);

  function getModules(subject) {
    if (LIB[subject.id]) return LIB[subject.id];
    const n = subject.name;
    return GENERIC.map((g, i) =>
      M(`Module ${i + 1}: ${g}`, [
        `${g} of ${n}`, `Key terminology in ${n}`, `Worked examples (Module ${i + 1})`, `Common exam problems`, `Diagrams and standard derivations`
      ])
    );
  }

  const moduleName = (m, i) => (/^Module \d/.test(m.title) ? m.title : `Module ${i + 1}: ${m.title}`);

  function pdfUrl(dept, sem, sub, file) {
    return SITE.pdfBase ? `${SITE.pdfBase}/${dept}/sem${sem}/${sub}/${file}.pdf` : SITE.samplePdf;
  }

  function getPapers(kind) {
    if (kind === 'pyq')
      return [2025, 2024, 2023].map((y) => ({ file: `pyq-${y}`, title: `University Exam ${y}`, badge: String(y), org: SITE.university, meta: 'End semester • Regular' }));
    if (kind === 'model')
      return [1, 2, 3].map((n) => ({ file: `model-${n}`, title: `Model Question Paper ${n}`, badge: `SET ${n}`, org: SITE.university, meta: '100 marks • 3 hours' }));
    return [1, 2, 3].map((n) => ({ file: `series-${n}`, title: `Series Exam ${n}`, badge: `S${n}`, org: `${SITE.university} · Internal`, meta: '50 marks • 1.5 hours' }));
  }

  /* ---------- YouTube ---------- */
  const ytSearch = (q) => 'https://www.youtube.com/results?search_query=' + encodeURIComponent(q);

  const CHANNELS = [
    { name: 'Gate Smashers', note: 'Crisp, exam-focused CS lectures', icon: '🎯' },
    { name: 'Neso Academy', note: 'Clear fundamentals, EE and CS', icon: '🎓' },
    { name: "Jenny's Lectures", note: 'Detailed CS/IT playlists', icon: '👩‍🏫' },
    { name: 'Knowledge Gate', note: 'GATE + university prep', icon: '🚪' }
  ].map((c) => Object.assign(c, { url: ytSearch(c.name) }));

  function getVideos(subject) {
    const h = hashStr(subject.id);
    const kinds = ['Complete Playlist', 'Full Course', 'Exam Revision Series', 'Important Topics Explained'];
    return kinds.map((k, i) => {
      const ch = CHANNELS[(h + i) % CHANNELS.length];
      const mins = 45 + ((h >> (i * 3)) % 480);
      const lessons = 12 + ((h >> (i * 2)) % 60);
      return {
        title: `${subject.name} — ${k}`,
        channel: ch.name,
        duration: `${Math.floor(mins / 60)}h ${String(mins % 60).padStart(2, '0')}m`,
        lessons,
        hue: (h + i * 67) % 360,
        url: ytSearch(`${subject.name} ${ch.name}`)
      };
    });
  }

  /* ---------- Important questions ---------- */
  function getImportant(subject) {
    const mods = getModules(subject);
    const long = mods.map((m, i) => ({
      q: `Explain ${m.topics[0]} and ${m.topics[1]} with neat diagrams.`, marks: 10, hot: i % 2 === 0, mod: i + 1
    }));
    const short = mods.map((m, i) => ({
      q: `Define ${m.topics[2]} and give one example.`, marks: 3, hot: i % 3 === 0, mod: i + 1
    }));
    const faq = [];
    mods.forEach((m, i) => {
      if (i % 2 === 0) faq.push({ q: `Differentiate between ${m.topics[2]} and ${m.topics[3]}.`, marks: 5, hot: true, mod: i + 1 });
      else faq.push({ q: `Why is ${m.topics[4]} important in ${subject.name}?`, marks: 5, hot: false, mod: i + 1 });
    });
    return [
      { id: 'long', title: 'Long Answer Questions', icon: '🧾', items: long },
      { id: 'short', title: 'Short Answer Questions', icon: '✏️', items: short },
      { id: 'faq', title: 'Frequently Asked Questions', icon: '💬', items: faq }
    ];
  }

  /* ---------- Quick revision ---------- */
  function getRevision(subject) {
    return getModules(subject).map((m, i) => ({
      no: i + 1,
      title: m.title,
      summary: `${m.title} covers ${m.topics[0]}, ${m.topics[1]} and ${m.topics[2]}. Revise the definitions, redraw the key diagrams and solve one worked example per topic.`,
      formula: m.formula || 'No standard formula here — revise the definitions and diagrams.',
      points: m.topics.map((t) => `Be ready to explain ${t} in 4–5 lines.`),
      defs: m.defs.length ? m.defs : m.topics.slice(0, 2).map((t) => [t, 'Add your one-line definition here.']),
      flow: m.topics.slice(0, 4)
    }));
  }

  const resourceCount = (subject) => getModules(subject).length + 1 + 3 + 3 + 3 + 4 + 1 + 1;

  function totalSubjects() {
    let n = 0;
    DEPARTMENTS.forEach((d) => { for (let s = 1; s <= 8; s++) n += getSubjects(d.id, s).length; });
    return n;
  }

  /* ---------- Home-page sample widgets ---------- */
  const TRENDING = [
    { title: 'Operating Systems · Unit 3', dept: 'cse', sem: 4, sub: 'operating-systems', res: 'notes' },
    { title: 'Database Management Systems · PYQ', dept: 'cse', sem: 4, sub: 'database-management-systems', res: 'pyq' },
    { title: 'Computer Networks · Revision', dept: 'cse', sem: 5, sub: 'computer-networks', res: 'revision' }
  ];

  const CONTRIBUTORS = [
    { name: '@student_one', notes: 42 }, { name: '@student_two', notes: 37 }, { name: '@student_three', notes: 29 }
  ];

  /* ---------- Academic calendar (sample — edit freely) ---------- */
  // type: exam | holiday | event ; end is optional (inclusive)
  const EVENTS = [
    { date: '2026-12-16', end: '2026-12-18', title: 'Series Exam 2', type: 'exam' },
    { date: '2026-12-25', title: 'Christmas', type: 'holiday' },
    { date: '2026-12-28', title: 'Winter break begins', type: 'event' },
    { date: '2027-01-01', title: "New Year's Day", type: 'holiday' },
    { date: '2027-01-11', end: '2027-01-13', title: 'Series Exam 3', type: 'exam' },
    { date: '2027-01-14', title: 'Makar Sankranti / Pongal', type: 'holiday' },
    { date: '2027-01-20', title: 'Last working day (odd semesters)', type: 'event' },
    { date: '2027-01-26', title: 'Republic Day', type: 'holiday' },
    { date: '2027-01-28', end: '2027-02-19', title: 'End Semester Exams (odd)', type: 'exam' },
    { date: '2027-02-22', end: '2027-02-24', title: 'Series Exam 1 (even)', type: 'exam' },
    { date: '2027-03-26', title: 'Good Friday', type: 'holiday' },
    { date: '2027-03-29', end: '2027-03-31', title: 'Series Exam 2 (even)', type: 'exam' },
    { date: '2027-04-14', title: 'Dr. Ambedkar Jayanti', type: 'holiday' },
    { date: '2027-05-01', title: 'May Day', type: 'holiday' },
    { date: '2027-05-10', end: '2027-05-28', title: 'End Semester Exams (even)', type: 'exam' },
    { date: '2027-08-15', title: 'Independence Day', type: 'holiday' },
    { date: '2027-10-02', title: 'Gandhi Jayanti', type: 'holiday' }
  ];

  /* ---------- Info pages ---------- */
  const INFO = {
    about: {
      title: 'About Notes Hub', icon: '📓', note: 'built by students, for students',
      body: [
        'Notes Hub is an all-in-one academic platform for engineering students. Instead of digging through group chats and drives, you open one place and find notes, syllabus, model and previous year question papers, series exam papers, video playlists, important questions and quick revision sheets — organised by department, semester and subject.',
        'The goal is simple: make the hours before an exam feel calmer. Everything is searchable (press / anywhere), works on a phone, and has a dark mode for late-night revision.',
        'All sample content in this build is placeholder. Replace the files and text in js/data.js with your own university material.'
      ]
    },
    contact: {
      title: 'Contact', icon: '✉️', note: 'say hi!',
      body: [`Questions, corrections or want to contribute notes? Write to ${SITE.email}. We read everything.`]
    },
    privacy: {
      title: 'Privacy Policy', icon: '🔒', note: 'short and plain',
      body: [
        'Notes Hub does not ask you to create an account and does not collect personal data.',
        'Your theme choice and study streak are stored only in your own browser (localStorage). Clearing your browser data removes them.',
        'Links to YouTube and other sites are governed by those sites\' own privacy policies.'
      ]
    },
    terms: {
      title: 'Terms of Use', icon: '📜', note: 'the fine print',
      body: [
        'Study material is shared for educational use. Please do not redistribute copyrighted books or papers without permission from the owner.',
        'Content may contain errors — always cross-check with your official university syllabus and notices.',
        'The platform is provided as-is, without warranty of any kind.'
      ]
    },
    feedback: {
      title: 'Feedback', icon: '💬', note: 'tell us what to fix', form: true,
      body: ['Found a wrong answer, a broken link or want a new feature? Tell us below.']
    }
  };

  return {
    SITE, DEPARTMENTS, FEATURES, RESOURCES, SEM_ICONS, CHANNELS, EVENTS, INFO, TRENDING, CONTRIBUTORS,
    slug, getDept, getSubjects, getSubject, getModules, moduleName, pdfUrl, getPapers, getVideos,
    getImportant, getRevision, resourceCount, totalSubjects
  };
})();
