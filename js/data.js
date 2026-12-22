/**
 * StudyNova AI - Central Data Store & Realistic Academic Knowledge Base
 */

const StudyData = {
  // Current Student Profile
  student: {
    name: "Aryan Sharma",
    avatar: "https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150&auto=format&fit=crop&q=80",
    role: "B.Tech CSE & AI • 3rd Semester",
    institution: "Indian Institute of Technology / Tech University",
    level: 14,
    levelTitle: "Cosmic Scholar",
    xp: 3420,
    nextLevelXp: 4000,
    streakDays: 14,
    streakFreezes: 2,
    dailyGoalHours: 4.5,
    todayStudiedHours: 3.2, // 71%
    totalStudyHours: 218.4,
    completedChapters: 42,
    quizzesTaken: 38,
    averageAccuracy: 88.6,
    flashcardsReviewed: 684,
  },

  // Gamification Badges
  badges: [
    {
      id: "streak-14",
      title: "Hyper-Focus Titan",
      description: "Maintained a continuous 14-day study streak",
      icon: "flame",
      color: "text-amber-400",
      bg: "bg-amber-500/10 border-amber-500/30",
      unlocked: true,
      unlockedDate: "Yesterday",
      xp: "+250 XP"
    },
    {
      id: "quiz-prodigy",
      title: "Quiz Prodigy",
      description: "Scored 95%+ in 3 consecutive mock exams",
      icon: "award",
      color: "text-purple-400",
      bg: "bg-purple-500/10 border-purple-500/30",
      unlocked: true,
      unlockedDate: "3 days ago",
      xp: "+300 XP"
    },
    {
      id: "night-owl",
      title: "Cosmic Night Owl",
      description: "Completed 5 deep focus Pomodoro sessions past midnight",
      icon: "moon",
      color: "text-cyan-400",
      bg: "bg-cyan-500/10 border-cyan-500/30",
      unlocked: true,
      unlockedDate: "Nov 18",
      xp: "+200 XP"
    },
    {
      id: "formula-wizard",
      title: "Formula Alchemist",
      description: "Solved and rendered 50+ complex LaTeX equations",
      icon: "sigma",
      color: "text-emerald-400",
      bg: "bg-emerald-500/10 border-emerald-500/30",
      unlocked: true,
      unlockedDate: "Nov 15",
      xp: "+150 XP"
    },
    {
      id: "polyglot-scholar",
      title: "Bilingual Polyglot",
      description: "Switched AI Study Tutor into Hindi/Hinglish mode for 10 sessions",
      icon: "languages",
      color: "text-pink-400",
      bg: "bg-pink-500/10 border-pink-500/30",
      unlocked: true,
      unlockedDate: "Nov 12",
      xp: "+180 XP"
    },
    {
      id: "centurion",
      title: "Centurion Notes",
      description: "Upload and analyze 100 academic papers (84/100 completed)",
      icon: "book-open",
      color: "text-slate-400",
      bg: "bg-slate-500/10 border-slate-500/30",
      unlocked: false,
      unlockedDate: "In Progress",
      xp: "+500 XP"
    }
  ],

  // Upcoming Exams
  upcomingExams: [
    {
      id: "exam-algo",
      title: "Advanced Data Structures & Algorithms",
      subject: "Computer Science",
      code: "CS-302",
      date: "2026-11-23",
      daysLeft: 3,
      targetScore: "95%",
      readiness: 88,
      urgency: "critical", // critical, medium, relaxed
      topicsRemaining: ["Dijkstra & Bellman-Ford", "Red-Black Trees", "Dynamic Programming memoization"],
      icon: "binary"
    },
    {
      id: "exam-ml",
      title: "Machine Learning & Neural Architectures",
      subject: "Artificial Intelligence",
      code: "AI-301",
      date: "2026-11-28",
      daysLeft: 8,
      targetScore: "92%",
      readiness: 76,
      urgency: "medium",
      topicsRemaining: ["Backpropagation Calculus", "Transformer Attention", "SVM Dual Formulation"],
      icon: "brain-circuit"
    },
    {
      id: "exam-discrete",
      title: "Linear Algebra & Spectral Theory",
      subject: "Mathematics",
      code: "MATH-201",
      date: "2026-12-05",
      daysLeft: 15,
      targetScore: "90%",
      readiness: 65,
      urgency: "medium",
      topicsRemaining: ["Eigenvalues & SVD", "Orthogonal Projections", "Markov Matrices"],
      icon: "grid"
    },
    {
      id: "exam-os",
      title: "Operating Systems & Concurrency",
      subject: "Computer Science",
      code: "CS-304",
      date: "2026-12-14",
      daysLeft: 24,
      targetScore: "88%",
      readiness: 50,
      urgency: "relaxed",
      topicsRemaining: ["Virtual Memory Paging", "Semaphores & Mutex Locks", "File Systems"],
      icon: "cpu"
    }
  ],

  // Recently Studied Subjects & Chapters
  recentSubjects: [
    {
      id: "subj-ds",
      title: "Graph Algorithms & Shortest Path",
      subject: "Data Structures",
      progress: 92,
      lastStudied: "Today, 10:45 AM",
      totalCards: 32,
      masteredCards: 29,
      accuracy: "94%",
      color: "from-purple-500 to-indigo-600",
      accent: "text-purple-400"
    },
    {
      id: "subj-qm",
      title: "Quantum Wave Functions & Operators",
      subject: "Modern Physics",
      progress: 74,
      lastStudied: "Yesterday, 9:20 PM",
      totalCards: 24,
      masteredCards: 18,
      accuracy: "82%",
      color: "from-cyan-500 to-blue-600",
      accent: "text-cyan-400"
    },
    {
      id: "subj-chem",
      title: "Electrophilic Aromatic Substitution",
      subject: "Organic Chemistry",
      progress: 68,
      lastStudied: "Nov 18, 4:15 PM",
      totalCards: 28,
      masteredCards: 19,
      accuracy: "78%",
      color: "from-emerald-500 to-teal-600",
      accent: "text-emerald-400"
    },
    {
      id: "subj-econ",
      title: "Monetary Policy & IS-LM Curve",
      subject: "Macroeconomics",
      progress: 81,
      lastStudied: "Nov 17, 11:30 AM",
      totalCards: 20,
      masteredCards: 16,
      accuracy: "85%",
      color: "from-amber-500 to-orange-600",
      accent: "text-amber-400"
    }
  ],

  // AI Personalized Recommendations
  aiRecommendations: [
    {
      type: "weakness",
      badge: "High Priority",
      badgeColor: "bg-rose-500/20 text-rose-300 border-rose-500/30",
      title: "Review Bellman-Ford Negative Cycle Detection",
      reason: "Your accuracy in Graph Theory quizzes dropped to 64% on negative edge weights.",
      actionLabel: "Start 5-min Focused Quiz",
      actionType: "quiz",
      targetId: "exam-algo"
    },
    {
      type: "revision",
      badge: "Spaced Repetition",
      badgeColor: "bg-purple-500/20 text-purple-300 border-purple-500/30",
      title: "18 Organic Chemistry Flashcards Due Today",
      reason: "Optimal retention window reached for Benzene Reaction Mechanisms.",
      actionLabel: "Review Cards Now",
      actionType: "flashcards",
      targetId: "deck-chem"
    },
    {
      type: "milestone",
      badge: "Exam Countdown",
      badgeColor: "bg-cyan-500/20 text-cyan-300 border-cyan-500/30",
      title: "CS-302 Algorithms Exam in 3 Days",
      reason: "AI schedule suggests completing a 45-minute timed mock test this evening.",
      actionLabel: "Launch Mock Exam",
      actionType: "quiz",
      targetId: "algo-mock"
    }
  ],

  // Pre-loaded Smart Documents (Full detailed analysis)
  smartDocuments: [
    {
      id: "doc-1",
      title: "Quantum_Mechanics_Fundamentals.pdf",
      fileType: "PDF",
      fileSize: "4.8 MB",
      pageCount: 38,
      uploadedAt: "2 hours ago",
      subject: "Physics",
      status: "Analyzed by StudyNova Engine",
      summary: "Comprehensive mathematical treatment of quantum mechanical observables, the time-dependent and time-independent Schrödinger equations, Hermitian operators, and eigenvalue spectrums in infinite potential wells.",
      executiveBulletPoints: [
        "Wave functions $\\Psi(x,t)$ describe probability amplitudes where $|\\Psi(x,t)|^2$ is the probability density.",
        "Physical observables correspond to Hermitian operators $\\hat{A}$ possessing real eigenvalues.",
        "Heisenberg's Uncertainty Principle imposes fundamental limits on simultaneous measurement: $\\Delta x \\Delta p \\ge \\frac{\\hbar}{2}$.",
        "Bound states inside a 1D infinite square well result in discrete quantized energy eigenvalues $E_n = \\frac{n^2 \\pi^2 \\hbar^2}{2m L^2}$."
      ],
      keyFormulas: [
        { label: "Schrödinger Equation", math: "i\\hbar \\frac{\\partial}{\\partial t} \\Psi(x,t) = \\hat{H}\\Psi(x,t) = \\left[ -\\frac{\\hbar^2}{2m}\\frac{\\partial^2}{\\partial x^2} + V(x) \\right] \\Psi(x,t)" },
        { label: "Uncertainty Principle", math: "\\Delta x \\cdot \\Delta p \\geq \\frac{\\hbar}{2}" },
        { label: "Infinite Well Eigenenergies", math: "E_n = \\frac{n^2 \\pi^2 \\hbar^2}{2m L^2}, \\quad n=1,2,3,\\dots" }
      ],
      chapters: [
        {
          num: 1,
          title: "The Wave Function & Born Interpretation",
          content: "Max Born postulated that while the wave function $\\Psi(x,t)$ can be complex-valued, the product $\\Psi^* \\Psi = |\\Psi|^2$ represents the probability density of finding the particle at position $x$ at time $t$. The wave function must always be normalizable, such that $\\int_{-\\infty}^{+\\infty} |\\Psi(x,t)|^2 dx = 1$."
        },
        {
          num: 2,
          title: "Time-Independent Schrödinger Equation (TISE)",
          content: "Using separation of variables $\\Psi(x,t) = \\psi(x) e^{-iEt/\\hbar}$, the dynamics reduce to the spatial eigenvalue equation: $-\\frac{\\hbar^2}{2m}\\frac{d^2\\psi}{dx^2} + V(x)\\psi = E\\psi$. Stationary states possess constant probability densities over time."
        },
        {
          num: 3,
          title: "Quantum Harmonic Oscillator",
          content: "With potential $V(x) = \\frac{1}{2}m\\omega^2 x^2$, the system is elegantly solved using ladder creation and annihilation operators $a$ and $a^\\dagger$, leading to equally spaced ladder energies: $E_n = \\left(n + \\frac{1}{2}\\right)\\hbar\\omega$."
        }
      ]
    },
    {
      id: "doc-2",
      title: "Data_Structures_Graph_Algorithms.docx",
      fileType: "DOCX",
      fileSize: "2.4 MB",
      pageCount: 26,
      uploadedAt: "Yesterday",
      subject: "Computer Science",
      status: "Analyzed by StudyNova Engine",
      summary: "In-depth algorithmic analysis of shortest path problems (Dijkstra, Bellman-Ford, Floyd-Warshall), minimum spanning trees (Kruskal, Prim), and asymptotic runtime tradeoffs.",
      executiveBulletPoints: [
        "Dijkstra's Algorithm operates with greedy choice, achieving $\\mathcal{O}((V + E)\\log V)$ using a Min-Priority Fibonacci/Binary Heap.",
        "Dijkstra fails on graphs with negative edge weights; Bellman-Ford must be used instead, running in $\\mathcal{O}(V \\cdot E)$ and detecting negative cycles.",
        "Floyd-Warshall solves All-Pairs Shortest Paths in $\\mathcal{O}(V^3)$ using 2D dynamic programming.",
        "Kruskal's MST algorithm employs Disjoint Set Union (DSU) with Path Compression and Union by Rank in $\\mathcal{O}(E \\log E)$."
      ],
      keyFormulas: [
        { label: "Dijkstra Heap Runtime", math: "\\mathcal{O}\\big((|V| + |E|)\\log |V|\\big)" },
        { label: "Bellman-Ford Relaxation", math: "d[v] = \\min(d[v], d[u] + w(u,v)) \\quad \\forall (u,v) \\in E" },
        { label: "DSU Ackermann Bound", math: "\\mathcal{O}\\big(m \\cdot \\alpha(n)\\big) \\approx \\mathcal{O}(m)" }
      ],
      chapters: [
        {
          num: 1,
          title: "Single Source Shortest Path: Dijkstra",
          content: "Dijkstra maintains a set of visited vertices whose shortest distance from source is finalized. At each step, the unvisited vertex with the minimum distance label is extracted from the priority heap and relaxed."
        },
        {
          num: 2,
          title: "Handling Negative Weights: Bellman-Ford",
          content: "Performs $|V|-1$ passes over all edges. If on the $|V|$-th iteration any distance can still be relaxed, a negative weight cycle reachable from the source is confirmed."
        }
      ]
    },
    {
      id: "doc-3",
      title: "Organic_Chemistry_Reaction_Mechanisms.ppt",
      fileType: "PPTX",
      fileSize: "7.1 MB",
      pageCount: 44,
      uploadedAt: "3 days ago",
      subject: "Chemistry",
      status: "Analyzed by StudyNova Engine",
      summary: "Comprehensive guide to aliphatic nucleophilic substitutions (SN1 vs SN2), elimination reactions (E1 vs E2), stereochemistry inversions, and electrophilic aromatic additions.",
      executiveBulletPoints: [
        "SN2 is concerted (single step) with complete Walden inversion of stereocenters, favoring primary substrates and polar aprotic solvents (DMSO, Acetone).",
        "SN1 proceeds via a planar carbocation intermediate causing partial racemization, favoring tertiary substrates and polar protic solvents (H2O, EtOH).",
        "Zaitsev's Rule predicts the most substituted and thermodynamically stable alkene as the major elimination product.",
        "Benzene undergoes Electrophilic Aromatic Substitution (EAS) retaining aromatic sextet stability (Nitration, Friedel-Crafts Alkylation/Acylation)."
      ],
      keyFormulas: [
        { label: "SN2 Rate Law", math: "\\text{Rate} = k[\\text{Substrate}][\\text{Nucleophile}]" },
        { label: "SN1 Rate Law", math: "\\text{Rate} = k[\\text{Substrate}]" },
        { label: "Hückel's Rule for Aromaticity", math: "4n + 2 \\quad \\pi\\text{-electrons}, \\; n \\in \\{0,1,2,\\dots\\}" }
      ],
      chapters: [
        {
          num: 1,
          title: "SN1 vs SN2 Substrate Kinetics",
          content: "Steric hindrance dictates mechanism preference: methyl > 1° > 2° (slow) > 3° (unreactive) for SN2, while carbocation stability $3^\\circ > 2^\\circ > 1^\\circ$ dictates SN1."
        }
      ]
    }
  ],

  // Flashcards Decks with Spaced Repetition Data
  flashcardDecks: [
    {
      id: "deck-algo",
      title: "Algorithms & Complexity (CS-302)",
      subject: "Computer Science",
      cardCount: 15,
      mastery: 84,
      color: "from-purple-600 to-indigo-700",
      cards: [
        {
          id: "card-1",
          question: "What is the time complexity of Dijkstra's algorithm implemented with a Min-Heap (Binary Heap)?",
          answer: "O((V + E) log V). Extract-min runs in O(V log V) and decrease-key edge relaxations take O(E log V).",
          hint: "Think about binary heap extraction for each vertex and heap update for each edge.",
          category: "Graph Theory",
          mastery: "easy",
          easeFactor: 2.5,
          interval: 7
        },
        {
          id: "card-2",
          question: "Why does Dijkstra's Algorithm fail when edges have negative weights?",
          answer: "Because Dijkstra assumes once a vertex is marked visited, its computed distance is optimal and permanent (greedy property). A negative edge encountered later could provide a shorter path, violating this assumption.",
          hint: "Greedy choice property assumption.",
          category: "Graph Theory",
          mastery: "good",
          easeFactor: 2.3,
          interval: 3
        },
        {
          id: "card-3",
          question: "What is the primary difference between Kruskal's and Prim's Minimum Spanning Tree algorithms?",
          answer: "Kruskal is edge-centric (sorts all edges and uses Disjoint Set Union to avoid cycles). Prim is vertex-centric (grows a single connected tree outwards by greedily adding the cheapest adjacent vertex).",
          hint: "Edge-centric vs. tree-growing vertex-centric.",
          category: "MST",
          mastery: "easy",
          easeFactor: 2.6,
          interval: 10
        },
        {
          id: "card-4",
          question: "What is the amortized time complexity of Union-Find operations with Path Compression and Union by Rank?",
          answer: "O(α(N)), where α is the inverse Ackermann function. In practice, α(N) ≤ 4 for all conceivable values of N (virtually linear O(1)).",
          hint: "Inverse of an extremely fast-growing function.",
          category: "Data Structures",
          mastery: "hard",
          easeFactor: 1.8,
          interval: 1
        },
        {
          id: "card-5",
          question: "What condition must be satisfied for Dynamic Programming to be applicable to an optimization problem?",
          answer: "1. Optimal Substructure (an optimal solution contains optimal solutions to subproblems).\n2. Overlapping Subproblems (the same subproblems are solved multiple times).",
          hint: "Two golden properties.",
          category: "Dynamic Programming",
          mastery: "good",
          easeFactor: 2.4,
          interval: 4
        }
      ]
    },
    {
      id: "deck-physics",
      title: "Quantum Physics & Wave Mechanics",
      subject: "Physics",
      cardCount: 12,
      mastery: 72,
      color: "from-cyan-600 to-blue-700",
      cards: [
        {
          id: "card-p1",
          question: "What physical property ensures that quantum observables yield real-valued measurement outcomes?",
          answer: "The operator representing the observable must be Hermitian (self-adjoint), so that Â = Â†, which mathematically guarantees purely real eigenvalues.",
          hint: "Hermitian adjoint equality.",
          category: "Operators",
          mastery: "good",
          easeFactor: 2.2,
          interval: 3
        },
        {
          id: "card-p2",
          question: "State the expression for the energy levels of a 1D Quantum Harmonic Oscillator.",
          answer: "E_n = (n + 1/2) * ℏ * ω, for n = 0, 1, 2, 3... Note that the ground state energy is non-zero: E_0 = (1/2)ℏω (Zero-Point Energy).",
          hint: "Ladder spacing by ℏω with zero-point offset.",
          category: "Oscillator",
          mastery: "easy",
          easeFactor: 2.5,
          interval: 5
        },
        {
          id: "card-p3",
          question: "What is the physical meaning of the commutator [X̂, P̂] = iℏ?",
          answer: "Since the commutator is non-zero, Position and Momentum do not share a common eigenbasis and cannot be simultaneously determined with infinite precision (Heisenberg Uncertainty Principle).",
          hint: "Commutation relation and simultaneous observability.",
          category: "Principles",
          mastery: "hard",
          easeFactor: 1.9,
          interval: 1
        }
      ]
    },
    {
      id: "deck-chem",
      title: "Organic Chemistry Mechanisms",
      subject: "Chemistry",
      cardCount: 14,
      mastery: 65,
      color: "from-emerald-600 to-teal-700",
      cards: [
        {
          id: "card-c1",
          question: "Explain the stereochemical outcome of an SN2 reaction.",
          answer: "SN2 reactions proceed with complete inversion of configuration (Walden Inversion) because the nucleophile attacks the electrophilic carbon from the backside opposite to the leaving group (180° attack).",
          hint: "Backside nucleophile attack.",
          category: "Substitutions",
          mastery: "easy",
          easeFactor: 2.6,
          interval: 6
        },
        {
          id: "card-c2",
          question: "What solvent conditions favor SN1 vs SN2 reactions?",
          answer: "SN1 is favored by Polar Protic solvents (e.g., H2O, EtOH) which stabilize the carbocation intermediate and leaving group anion.\nSN2 is favored by Polar Aprotic solvents (e.g., DMSO, Acetone, DMF) which do not solvate/deactivate the nucleophile.",
          hint: "Protic vs. Aprotic stabilization.",
          category: "Solvents",
          mastery: "hard",
          easeFactor: 1.7,
          interval: 1
        }
      ]
    }
  ],

  // Interactive Quizzes with Exam Engine
  quizzes: [
    {
      id: "quiz-algo-mock",
      title: "Mock Exam: Advanced Graph Algorithms & Complexity",
      subject: "Computer Science",
      code: "CS-302",
      durationMinutes: 15,
      totalQuestions: 6,
      difficulty: "Advanced (University / GATE Level)",
      questions: [
        {
          id: "q1",
          type: "mcq",
          question: "Consider a directed graph G = (V, E) with non-negative edge weights. If the weight of every edge in G is increased by a positive constant c > 0, which of the following statements is ALWAYS TRUE?",
          options: [
            "The shortest path between any two vertices remains unchanged.",
            "The shortest path may change, because paths with more edges accumulate more added weight.",
            "The Minimum Spanning Tree of the graph will change.",
            "Dijkstra's algorithm will now fail to terminate."
          ],
          correctIndex: 1,
          explanation: "Adding a constant c to every edge adds k*c to a path of k edges. A previously longer path with fewer edges may now become shorter than a path with many edges. Hence, shortest paths can change!",
          topic: "Shortest Path Properties"
        },
        {
          id: "q2",
          type: "mcq",
          question: "What is the worst-case time complexity of Bellman-Ford algorithm on a graph with V vertices and E edges?",
          options: [
            "O(V log V + E)",
            "O(V * E)",
            "O(V^3)",
            "O(E log V)"
          ],
          correctIndex: 1,
          explanation: "Bellman-Ford relaxes all E edges (V - 1) times in the outer loop, resulting in an exact worst-case runtime of O(V * E).",
          topic: "Complexity Analysis"
        },
        {
          id: "q3",
          type: "mcq",
          question: "In Kruskal's algorithm, what data structure provides the optimal nearly-linear cycle detection?",
          options: [
            "Adjacency Matrix",
            "Fibonacci Heap",
            "Disjoint Set Union (DSU) with Path Compression",
            "Red-Black Balanced Tree"
          ],
          correctIndex: 2,
          explanation: "Disjoint Set Union (Union-Find) with path compression and rank heuristic allows cycle checks in near O(1) amortized time per edge, bounded by O(E * α(V)).",
          topic: "Data Structures & MST"
        },
        {
          id: "q4",
          type: "mcq",
          question: "Which algorithmic paradigm does the Floyd-Warshall all-pairs shortest path algorithm employ?",
          options: [
            "Greedy Method",
            "Divide and Conquer",
            "Dynamic Programming",
            "Branch and Bound"
          ],
          correctIndex: 2,
          explanation: "Floyd-Warshall is a classic Dynamic Programming algorithm: dist[i][j] = min(dist[i][j], dist[i][k] + dist[k][j]) considering intermediate vertices k from 1 to V.",
          topic: "Dynamic Programming"
        },
        {
          id: "q5",
          type: "mcq",
          question: "What is the maximum number of edges in a simple connected planar graph with V ≥ 3 vertices?",
          options: [
            "3V - 6",
            "2V - 4",
            "V^2 / 2",
            "3V - 3"
          ],
          correctIndex: 0,
          explanation: "By Euler's formula V - E + F = 2 and the planar property 2E ≥ 3F, substituting gives E ≤ 3V - 6.",
          topic: "Planar Graph Theory"
        },
        {
          id: "q6",
          type: "mcq",
          question: "What is the topological sort of a graph containing a directed cycle?",
          options: [
            "Reverse of the BFS order",
            "Any DFS finishing order",
            "Does not exist (impossible for graphs with directed cycles)",
            "Sorted order of in-degrees"
          ],
          correctIndex: 2,
          explanation: "Topological ordering is strictly defined only for Directed Acyclic Graphs (DAGs). If a directed cycle exists, no linear ordering can satisfy u -> v for all directed edges.",
          topic: "Topological Sort"
        }
      ]
    },
    {
      id: "quiz-qm-core",
      title: "Diagnostic Quiz: Quantum Operators & Square Wells",
      subject: "Physics",
      code: "PHY-201",
      durationMinutes: 10,
      totalQuestions: 4,
      difficulty: "Intermediate",
      questions: [
        {
          id: "qm1",
          type: "mcq",
          question: "What is the ground state energy E1 of a particle of mass m trapped in an infinite 1D potential well of width L?",
          options: [
            "0",
            "(π² ℏ²) / (2 m L²)",
            "(π² ℏ²) / (8 m L²)",
            "(ℏ ω) / 2"
          ],
          correctIndex: 1,
          explanation: "For an infinite square well, E_n = (n² π² ℏ²) / (2 m L²). For ground state n = 1, E_1 = (π² ℏ²) / (2 m L²).",
          topic: "Bound States"
        },
        {
          id: "qm2",
          type: "mcq",
          question: "If two quantum operators Â and B̂ commute ([Â, B̂] = 0), what does it imply?",
          options: [
            "Neither observable can be measured.",
            "They share a complete set of simultaneous eigenfunctions.",
            "Their product ÂB̂ must be anti-Hermitian.",
            "The energy of the system is zero."
          ],
          correctIndex: 1,
          explanation: "Commuting Hermitian operators can be simultaneously diagonalized, possessing common eigenstates with zero reciprocal uncertainty.",
          topic: "Quantum Operators"
        },
        {
          id: "qm3",
          type: "mcq",
          question: "What happens to the wave function of a quantum state when a measurement of observable Â is performed?",
          options: [
            "It disperses continuously into vacuum.",
            "It collapses instantaneously into an eigenstate corresponding to the measured eigenvalue.",
            "It turns into a plane wave.",
            "It is inverted by 180 degrees."
          ],
          correctIndex: 1,
          explanation: "According to the measurement postulate (Copenhagen interpretation), the wave function collapses instantaneously to the specific eigenstate associated with the observed eigenvalue.",
          topic: "Measurement Postulate"
        },
        {
          id: "qm4",
          type: "mcq",
          question: "What is the parity of the first excited state (n = 2) wave function in a symmetric square well centered at x = 0?",
          options: [
            "Even Parity (ψ(-x) = ψ(x))",
            "Odd Parity (ψ(-x) = -ψ(x))",
            "Neither even nor odd",
            "Zero everywhere"
          ],
          correctIndex: 1,
          explanation: "In a symmetric potential centered at x=0, states alternate in parity: n=1 is even (cosine), n=2 is odd (sine), n=3 is even, etc.",
          topic: "Wave Function Symmetry"
        }
      ]
    }
  ],

  // Study Planner Schedule & Daily Tasks
  planner: {
    pomodoro: {
      workDuration: 25,
      shortBreak: 5,
      longBreak: 15,
      sessionsCompletedToday: 4,
      targetSessions: 6,
      currentMode: "work" // "work", "shortBreak", "longBreak"
    },
    todayTasks: [
      {
        id: "task-1",
        title: "Solve 5 Dynamic Programming (Grid Paths & Knapsack) problems",
        subject: "Algorithms",
        dueTime: "11:30 AM",
        priority: "high",
        completed: true,
        xp: 40
      },
      {
        id: "task-2",
        title: "Review Bellman-Ford algorithm & negative cycle proofs",
        subject: "Algorithms",
        dueTime: "2:00 PM",
        priority: "high",
        completed: true,
        xp: 35
      },
      {
        id: "task-3",
        title: "Complete 1 Mock Test on CS-302 Graph Theory",
        subject: "Algorithms",
        dueTime: "5:30 PM",
        priority: "high",
        completed: false,
        xp: 60
      },
      {
        id: "task-4",
        title: "Read Chapter 3 notes: Quantum Harmonic Oscillator",
        subject: "Physics",
        dueTime: "8:00 PM",
        priority: "medium",
        completed: false,
        xp: 30
      },
      {
        id: "task-5",
        title: "Spaced Repetition review of 18 Organic Chemistry Flashcards",
        subject: "Chemistry",
        dueTime: "10:15 PM",
        priority: "low",
        completed: false,
        xp: 25
      }
    ],
    weeklySchedule: [
      { day: "Mon", slots: [{ time: "09:00 - 11:00", subject: "Data Structures", room: "Lab 3" }, { time: "14:00 - 16:00", subject: "Quantum Physics", room: "Hall B" }] },
      { day: "Tue", slots: [{ time: "10:00 - 12:00", subject: "Linear Algebra", room: "Hall A" }, { time: "15:00 - 17:00", subject: "AI & ML", room: "Lab 1" }] },
      { day: "Wed", slots: [{ time: "09:00 - 11:30", subject: "Operating Systems", room: "Hall C" }, { time: "13:30 - 15:30", subject: "Algorithms Sprint", room: "Library" }] },
      { day: "Thu", slots: [{ time: "10:00 - 12:00", subject: "Quantum Physics", room: "Hall B" }, { time: "14:00 - 16:30", subject: "Chemistry Lab", room: "Chem 2" }] },
      { day: "Fri", slots: [{ time: "09:00 - 12:00", subject: "AI Project Lab", room: "Lab 4" }, { time: "16:00 - 18:00", subject: "Mock Exam Prep", room: "Self Study" }] },
      { day: "Sat", slots: [{ time: "11:00 - 14:00", subject: "Full Mock Test Sprint", room: "Home" }, { time: "17:00 - 19:00", subject: "Flashcard Revision", room: "Home" }] },
      { day: "Sun", slots: [{ time: "10:00 - 13:00", subject: "Weekly Review & Schedule", room: "Home" }] }
    ]
  },

  // Performance Analytics Data for Charts
  analytics: {
    subjectMastery: {
      labels: ["Algorithms & DS", "Linear Algebra", "Machine Learning", "Quantum Physics", "Organic Chem", "Operating Systems"],
      scores: [92, 88, 76, 74, 68, 82],
      benchmarks: [80, 75, 70, 70, 70, 75]
    },
    weeklyStudyHours: {
      labels: ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"],
      hours: [4.2, 5.1, 3.8, 4.9, 5.5, 6.2, 4.5],
      target: [4.5, 4.5, 4.5, 4.5, 4.5, 5.0, 4.0]
    },
    testAccuracyTrend: {
      labels: ["Test #1", "Test #2", "Test #3", "Test #4", "Test #5", "Test #6"],
      scores: [74, 79, 83, 80, 88, 94]
    },
    strengths: [
      { topic: "Graph Shortest Path & Dijkstra", accuracy: "96%", subject: "Algorithms", badge: "Mastered" },
      { topic: "Time & Space Asymptotic Complexity", accuracy: "94%", subject: "Algorithms", badge: "Mastered" },
      { topic: "Matrix Inversion & Determinants", accuracy: "91%", subject: "Mathematics", badge: "Mastered" },
      { topic: "Schrödinger 1D Well Solutions", accuracy: "89%", subject: "Physics", badge: "Proficient" }
    ],
    weaknesses: [
      { topic: "Negative Weight Edge Cases & Cycles", accuracy: "64%", subject: "Algorithms", badge: "Needs Drill", advice: "Practice 10 Bellman-Ford variant problems before Thursday's exam." },
      { topic: "Electrophilic Substitution Regioselectivity", accuracy: "61%", subject: "Chemistry", badge: "Critical", advice: "Review ortho/para vs meta directing resonance contributors." },
      { topic: "Backpropagation Matrix Calculus", accuracy: "68%", subject: "AI & ML", badge: "Review", advice: "Trace gradient tensors in a 2-layer MLP by hand." }
    ]
  },

  // Interactive Mind Map Data
  mindMaps: {
    "quantum": {
      title: "Quantum Mechanics Core Tree",
      root: {
        id: "root",
        label: "Quantum Mechanics",
        category: "root",
        children: [
          {
            id: "wf",
            label: "Wave Functions & States",
            category: "branch",
            children: [
              { id: "born", label: "Born Interpretation (|ψ|² probability)", category: "leaf" },
              { id: "norm", label: "Normalization (∫|ψ|² dx = 1)", category: "leaf" },
              { id: "super", label: "Superposition Principle", category: "leaf" }
            ]
          },
          {
            id: "schrod",
            label: "Schrödinger Dynamics",
            category: "branch",
            children: [
              { id: "tise", label: "Time-Independent (TISE)", category: "leaf" },
              { id: "tdse", label: "Time-Dependent (TDSE)", category: "leaf" },
              { id: "hamil", label: "Hamiltonian Operator Ĥ", category: "leaf" }
            ]
          },
          {
            id: "models",
            label: "Canonical Systems",
            category: "branch",
            children: [
              { id: "sqwell", label: "Infinite Square Well", category: "leaf" },
              { id: "sho", label: "Harmonic Oscillator (Ladder)", category: "leaf" },
              { id: "tunnel", label: "Quantum Tunneling Barrier", category: "leaf" }
            ]
          },
          {
            id: "princ",
            label: "Fundamental Axioms",
            category: "branch",
            children: [
              { id: "heisen", label: "Heisenberg Uncertainty ΔxΔp ≥ ℏ/2", category: "leaf" },
              { id: "hermit", label: "Hermitian Operators & Real Values", category: "leaf" },
              { id: "commute", label: "Commutation [X, P] = iℏ", category: "leaf" }
            ]
          }
        ]
      }
    },
    "algorithms": {
      title: "Graph Algorithms & Optimization",
      root: {
        id: "root",
        label: "Graph Algorithms",
        category: "root",
        children: [
          {
            id: "shortest",
            label: "Shortest Path",
            category: "branch",
            children: [
              { id: "dijkstra", label: "Dijkstra (O((V+E)logV))", category: "leaf" },
              { id: "bellman", label: "Bellman-Ford (O(VE))", category: "leaf" },
              { id: "floyd", label: "Floyd-Warshall (O(V³))", category: "leaf" }
            ]
          },
          {
            id: "mst",
            label: "Minimum Spanning Tree",
            category: "branch",
            children: [
              { id: "kruskal", label: "Kruskal + DSU", category: "leaf" },
              { id: "prim", label: "Prim's Algorithm", category: "leaf" }
            ]
          },
          {
            id: "traversal",
            label: "Graph Traversal",
            category: "branch",
            children: [
              { id: "bfs", label: "BFS (Shortest unweighted)", category: "leaf" },
              { id: "dfs", label: "DFS (Connected & Cycles)", category: "leaf" },
              { id: "topo", label: "Topological Sort (DAG)", category: "leaf" }
            ]
          }
        ]
      }
    }
  }
};
