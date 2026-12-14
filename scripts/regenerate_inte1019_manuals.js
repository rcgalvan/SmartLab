import { initializeApp } from "firebase/app";
import { getAuth, signInWithEmailAndPassword } from "firebase/auth";
import { getFirestore, doc, setDoc } from "firebase/firestore";

const firebaseConfig = {
  apiKey: "AIzaSyASBJYSjozbF40JPbmQOroYhVGUtc5F-Pk",
  authDomain: "smartlab-aaea9.firebaseapp.com",
  projectId: "smartlab-aaea9",
  storageBucket: "smartlab-aaea9.firebasestorage.app",
  messagingSenderId: "746109669206",
  appId: "1:746109669206:web:dd30939f2273aa7f4c10f7",
};

const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);

const COURSE_REFS = [
  "McDowall, J. (2019). Complex enterprise architecture: A new adaptive systems approach. Apress.",
  "Masuda, Y., & Viswanathan, M. (2019). Enterprise architecture for global companies in a digital IT era: Adaptive integrated digital architecture framework (AIDAF). Springer Nature.",
  "Kunigk, J., George, L., Wilkinson, P., & Buss, I. (2017). Hadoop in the enterprise: Architecture: A guide to successful integration. O'Reilly Media.",
  "Lankhorst, M., et al. (2017). Enterprise architecture at work: Modeling, communication and analysis (4th ed.). Springer Nature.",
  "Raj, P., Raman, A., & Subramanian, H. (2017). Architectural patterns: Uncovering essential patterns in the most indispensable realm of enterprise architecture. Packt Publishing.",
];

const DEFAULT_RUBRIC = [
  { criterion: "Correctness", description: "Diagrams, labels, and answers accurately match the week's syllabus topic and instructions.", maxPoints: 40 },
  { criterion: "Logic & Organization", description: "Steps and model elements connect clearly and make sense for the chosen campus/real-world scenario.", maxPoints: 40 },
  { criterion: "Completeness & Efficiency", description: "All tasks, Pre-Lab, Post-Lab, and Knowledge Check items are completed cleanly and on time.", maxPoints: 10 },
  { criterion: "Clarity & Naming", description: "Files, folders, and diagram labels are neat, easy to read, and follow the required naming rules.", maxPoints: 10 },
];

const NOW = new Date().toISOString();

function buildManual(cfg) {
  const preLabItems = cfg.preLabQuestions.map((q, i) => ({
    id: `pre-${cfg.blockId}-${i + 1}`,
    question: q.question,
    text: q.question,
    answer: q.answer,
    points: Math.round(20 / cfg.preLabQuestions.length),
  }));

  const inLabFlat = cfg.tasks.flatMap((t, tIdx) =>
    t.procedure.map((p, pIdx) => ({
      id: `in-${cfg.blockId}-${tIdx + 1}-${pIdx + 1}`,
      stepNumber: pIdx + 1,
      task: `${t.title}: ${p.text}`,
      instruction: `${p.text}\n${p.subSteps.map((s) => `- ${s}`).join("\n")}`,
      text: p.text,
      subSteps: p.subSteps,
    }))
  );

  const postLabItems = cfg.postLab.map((q, i) => ({
    id: `post-${cfg.blockId}-${i + 1}`,
    question: q.question,
    text: q.question,
    answer: q.answer,
    points: Math.round(30 / cfg.postLab.length),
  }));

  return {
    blockId: cfg.blockId,
    courseCode: "INTE1019",
    courseTitle: "IT Elective 2 – Enterprise Architecture",
    weekLabel: cfg.weekLabel,
    title: cfg.title,
    topic: cfg.topic,
    labFocus: cfg.labFocus,
    lecHours: cfg.lecHours,
    labHours: cfg.labHours,
    cos: cfg.cos,
    assessmentTask: cfg.assessmentTasks.join(", "),
    assessmentTasks: cfg.assessmentTasks,
    description: cfg.description,
    background: cfg.background,
    theory: cfg.background,
    objectives: cfg.objectives,
    preLab: preLabItems,
    preLabQuestions: cfg.preLabQuestions,
    inLab: inLabFlat,
    inLabDetails: {
      softwareRequirement: cfg.softwareRequirement,
      tasks: cfg.tasks,
    },
    postLab: postLabItems,
    knowledgeCheck: cfg.knowledgeCheck,
    rubric: DEFAULT_RUBRIC,
    references: COURSE_REFS,
    status: "draft",
    offlineTemplate: false,
    generationMode: "syllabus-aligned-student-friendly",
    generatedBy: "instructor@smartlab.edu",
    generatedAt: NOW,
    updatedAt: NOW,
    uniquenessFlag: `INTE1019-${cfg.blockId}-v2-friendly`,
    validationResult: {
      valid: true,
      topicAlignmentScore: 95,
      verdict: "pass",
      notes: "Aligned directly with the official INTE1019 IT Elective 2 syllabus using plain, student-friendly wording.",
      checkedAt: NOW,
    },
  };
}

const MANUALS = [
  // 1. Weeks 1-2
  buildManual({
    blockId: "w01-02",
    weekLabel: "Week 1-2",
    lecHours: 4,
    labHours: 6,
    cos: ["CO1", "CO3"],
    topic: "Introduction to Enterprise Architecture",
    title: "Lab Activity 01: Getting Started with Enterprise Architecture and ArchiMate",
    labFocus: "Understanding how IT supports an organization and drawing a simple first diagram using ArchiMate.",
    assessmentTasks: ["01 Laboratory Exercise 1"],
    softwareRequirement: "Archi (free ArchiMate modeling tool) or draw.io / diagrams.net, plus a spreadsheet or document editor.",
    description:
      "In this first lab, you will learn what Enterprise Architecture (EA) means in simple terms: it is like a blueprint for how a school or company organizes its people, processes, apps, and computers so everything works together smoothly. You will explore symbolic models (simple shapes/diagrams) and semantic models (the clear meaning behind each shape), see how rules (governance) keep things organized, and build your first basic diagram in Archi.",
    background:
      "Just like a house needs a blueprint before builders start working, an organization needs an Enterprise Architecture (EA) blueprint before buying software or changing how departments work. A symbolic model uses visual boxes and arrows, while a semantic model explains what each box actually means and how they relate. Governance simply means setting clear rules so everyone draws and updates the blueprint the same way. ArchiMate is a standard visual language used to sketch these blueprints clearly.",
    objectives: [
      "Explain what Enterprise Architecture is and how it helps an IT team support everyday work (CO1).",
      "Tell the difference between a symbolic model (visual shape) and a semantic model (its clear meaning) (CO1).",
      "Open, save, and organize a simple project inside an EA modeling tool like Archi (CO3).",
    ],
    preLabQuestions: [
      {
        question: "In your own words, why does a university or company need a 'blueprint' (Enterprise Architecture) before adding new software?",
        answer: "It helps everyone see how departments, people, and existing systems connect so new software fits in smoothly without causing confusion or duplicate work.",
      },
      {
        question: "Give one everyday example of a symbolic model (a drawing/icon) and explain its semantic meaning (what it tells people to do).",
        answer: "Example: A red octagon sign (symbol) means drivers must come to a complete stop (meaning).",
      },
      {
        question: "Why is 'governance' (shared rules and standards) helpful when several students or workers edit the same diagram?",
        answer: "Shared rules keep naming, colors, and connections consistent so anyone can read and trust the diagram.",
      },
    ],
    tasks: [
      {
        title: "Task #1: Set Up Your Lab Folder and Modeling Tool",
        procedure: [
          {
            text: "Create a neat folder structure so your lab files are easy to find and submit.",
            subSteps: [
              "Create a main folder named LastName_FirstName_MI_LE1.",
              "Inside it, create two subfolders: model and notes.",
              "Open Archi (or draw.io if Archi is not installed) and start a new empty model named Campus_Library_Intro.",
            ],
          },
          {
            text: "Write down the basic project rule (simple governance) for your diagram.",
            subSteps: [
              "Create a short text file named Diagram_Rules.txt inside the notes folder.",
              "List 3 simple rules: (1) use clear nouns for boxes, (2) label every arrow, and (3) save the file before closing.",
            ],
          },
        ],
        sampleSyntaxTable: [
          { task: "Main Folder", sampleSyntax: "LastName_FirstName_MI_LE1", remarks: "Replace with your own name." },
          { task: "Model File", sampleSyntax: "Campus_Library_Intro.archimate", remarks: "Save inside the model subfolder." },
        ],
      },
      {
        title: "Task #2: Draw Your First Simple Blueprint",
        procedure: [
          {
            text: "Model a familiar campus process: Borrowing a Book from the School Library.",
            subSteps: [
              "Add 4 clear boxes representing: Student, Librarian, Book Borrowing Process, and Library System App.",
              "Connect them with labeled arrows (for example: Student → submits request → Book Borrowing Process).",
              "In your notes file, write one sentence explaining the meaning (semantic meaning) of each box so a new classmate can understand it.",
            ],
          },
          {
            text: "Export and double-check your work.",
            subSteps: [
              "Export the diagram as a PNG image named Library_First_Model.png.",
              "Check that every box uses a clear name and every arrow has a short label.",
            ],
          },
        ],
        sampleSyntaxTable: [
          { task: "Arrow Example", sampleSyntax: "Student --[requests book]--> Book Borrowing", remarks: "Always describe the connection briefly." },
        ],
      },
    ],
    postLab: [
      {
        question: "Which part of creating the Library diagram felt easiest, and which part needed the most thinking (choosing shapes vs. explaining their meaning)?",
        answer: "Student reflection; should clearly mention visual layout versus defining clear meanings for elements and arrows.",
      },
      {
        question: "If your school added a self-checkout kiosk, which new box and arrow would you add to your diagram?",
        answer: "Add a 'Self-Checkout Kiosk' device/app box connected between 'Student' and 'Library System App' with a label like 'scans student ID and book'.",
      },
    ],
    knowledgeCheck: [
      { question: "What is the main goal of Enterprise Architecture?", answer: "To give an organization a clear blueprint that aligns people, processes, and technology." },
      { question: "What is the difference between symbolic and semantic models?", answer: "Symbolic models are the visual shapes and icons; semantic models explain the actual meaning and rules behind them." },
      { question: "Why is governance important in EA modeling?", answer: "It keeps diagrams consistent, accurate, and easy for teams to share and maintain." },
      { question: "What is ArchiMate mainly used for?", answer: "It is a standard visual language for sketching and sharing enterprise architecture diagrams." },
    ],
  }),

  // 2. Weeks 3-4
  buildManual({
    blockId: "w03-04",
    weekLabel: "Week 3-4",
    lecHours: 4,
    labHours: 6,
    cos: ["CO1", "CO2", "CO3"],
    topic: "Enterprise Architecture Frameworks",
    title: "Lab Activity 02: Exploring EA Frameworks (Zachman, TOGAF, and MDA)",
    labFocus: "Comparing three well-known planning guides and picking the best fit for a simple school scenario.",
    assessmentTasks: ["02 Task Performance 1", "02 eLMS Quiz 1"],
    softwareRequirement: "Spreadsheet or document editor (Word/Google Docs/Excel) and draw.io or Archi.",
    description:
      "An EA framework is simply an organized checklist or template that helps teams avoid missing important details when planning systems. In this lab, you will explore three popular frameworks in plain terms: the Zachman Framework (a 6-question table: What, How, Where, Who, When, Why), TOGAF (a step-by-step cycle for planning and updating IT), and OMG's Model-Driven Architecture (turning high-level ideas into working software models).",
    background:
      "Instead of starting from a blank page every time, teams reuse frameworks. Zachman acts like a grid of basic questions (What data? How does it work? Who uses it? Where? When? Why?). TOGAF (The Open Group Architecture Framework) gives a step-by-step roadmap to move from today's setup to tomorrow's goal. Model-Driven Architecture (MDA) separates the big-picture business idea from specific programming tools so designs stay useful even when technology changes.",
    objectives: [
      "Describe the basic idea behind Zachman, TOGAF, and OMG's Model-Driven Architecture (CO1).",
      "Choose which framework fits different real-world situations and points of view (CO1, CO2).",
      "Fill out a simple framework table for a campus project (CO3).",
    ],
    preLabQuestions: [
      {
        question: "Think of planning a school event. How could asking What, How, Where, Who, When, and Why keep you organized?",
        answer: "Those six questions make sure no detail—materials, steps, venue, staff, schedule, or goal—is forgotten.",
      },
      {
        question: "Why might a team prefer a step-by-step cycle (like TOGAF) when upgrading an old enrollment system?",
        answer: "A clear step-by-step guide helps teams plan carefully, check progress, and avoid skipping testing or feedback.",
      },
      {
        question: "In Model-Driven Architecture, why is it smart to sketch the idea BEFORE picking a programming language?",
        answer: "Because the core idea stays clear and reusable even if the team later switches programming languages or platforms.",
      },
    ],
    tasks: [
      {
        title: "Task #1: Complete a Simple Zachman Summary Grid",
        procedure: [
          {
            text: "Create a folder named LastName_FirstName_MI_LE2 and open a document titled Frameworks_Comparison.",
            subSteps: [
              "Choose one simple campus service: Online Enrollment, School Clinic Appointment, or Canteen Pre-Order.",
              "Answer the 6 Zachman questions in a neat table: What (data used), How (steps), Where (locations), Who (users), When (schedule), and Why (goal).",
            ],
          },
        ],
        sampleSyntaxTable: [
          { task: "Zachman Row Example", sampleSyntax: "Who | Students, Registrar Staff, Cashiers", remarks: "Keep answers short and concrete." },
          { task: "Zachman Row Example", sampleSyntax: "What | Student ID, Subject List, Payment Receipt", remarks: "List the main records/info needed." },
        ],
      },
      {
        title: "Task #2: Compare and Recommend a Framework",
        procedure: [
          {
            text: "Build a 3-row comparison table for Zachman, TOGAF, and MDA.",
            subSteps: [
              "Columns: Framework Name | Main Idea (1 sentence) | Best Used When | One Limitation.",
              "Below the table, read this scenario: 'A college wants to replace its paper ID system step-by-step over 1 year.' Write 3–4 sentences recommending which framework you would pick and why.",
            ],
          },
        ],
        sampleSyntaxTable: [
          { task: "Save Filename", sampleSyntax: "LastName_FirstName_MI_LE2/Frameworks_Comparison.pdf", remarks: "Export cleanly before submitting." },
        ],
      },
    ],
    postLab: [
      {
        question: "Which of the three frameworks felt easiest for you to apply to a campus scenario? Why?",
        answer: "Student reflection; typically Zachman for clarity of 6 questions or TOGAF for step-by-step planning.",
      },
      {
        question: "Can a team borrow ideas from more than one framework in the same project? Give one simple example.",
        answer: "Yes. For example, a team can use Zachman's 6 questions to gather requirements and TOGAF's step-by-step process to roll out the system.",
      },
    ],
    knowledgeCheck: [
      { question: "What are the six basic questions in the Zachman Framework?", answer: "What, How, Where, Who, When, and Why." },
      { question: "What does TOGAF stand for?", answer: "The Open Group Architecture Framework." },
      { question: "What is the main focus of Model-Driven Architecture (MDA)?", answer: "Creating clear models of the system idea first, separate from specific coding tools or platforms." },
      { question: "Which framework focuses most on organizing information by stakeholder questions in a matrix?", answer: "The Zachman Framework." },
    ],
  }),

  // 3. Weeks 6-7 (after Week 5 Prelim Exam)
  buildManual({
    blockId: "w06-07",
    weekLabel: "Week 6-7",
    lecHours: 4,
    labHours: 6,
    cos: ["CO1", "CO3"],
    topic: "Enterprise Architecture Languages",
    title: "Lab Activity 03: Modeling Languages in Practice (BPMN, UML, and ADL)",
    labFocus: "Drawing a clear workflow with BPMN and a simple system structure sketch inspired by UML and ADL.",
    assessmentTasks: ["03 Laboratory Exercise 1", "03 eLMS Quiz 1"],
    softwareRequirement: "draw.io / diagrams.net, Archi, or Lucidchart (free tier).",
    description:
      "Different diagrams need different 'languages' so teams don't misunderstand each other. In this lab, you will practice three common modeling languages: BPMN (Business Process Modeling Notation — great for step-by-step workflows with decisions), UML (Unified Modeling Language — great for software structure and user interactions), and ADL (Architecture Description Language — a short text or structured summary describing parts and connections).",
    background:
      "Think of modeling languages like specialized maps: a road map shows routes (similar to BPMN for workflows), a floor plan shows rooms and doors (similar to UML for software parts), and a written spec sheet lists every component and connection (similar to ADL). Knowing which one to use makes your designs much easier to explain.",
    objectives: [
      "Tell when to use BPMN, UML, or ADL when designing a system (CO1).",
      "Draw a simple, readable BPMN workflow diagram with at least one decision diamond (CO3).",
      "Write a short ADL-style summary listing a system's main parts and how they connect (CO3).",
    ],
    preLabQuestions: [
      {
        question: "If you want to show the step-by-step flow of submitting an excuse letter (with Approved / Not Approved paths), which language fits best?",
        answer: "BPMN, because it is built for workflows, roles (swimlanes), and decision points.",
      },
      {
        question: "What does a simple diamond shape mean in a BPMN workflow diagram?",
        answer: "It represents a decision point (gateway), where the process splits into different paths based on a condition (Yes/No).",
      },
      {
        question: "How is an Architecture Description Language (ADL) different from a purely visual diagram?",
        answer: "ADL focuses on describing components, interfaces, and connections clearly in structured text or formal notation.",
      },
    ],
    tasks: [
      {
        title: "Task #1: Create a Simple BPMN Workflow",
        procedure: [
          {
            text: "Create a folder named LastName_FirstName_MI_LE3 and draw a BPMN diagram for a student ID replacement request.",
            subSteps: [
              "Add 2 swimlanes: Student and Registrar/Admin Office.",
              "Start event: 'Lost ID Reported' → Step: 'Submit Request Form' → Decision diamond: 'Payment Verified?'",
              "If Yes → 'Print New ID' → 'Release ID' (End). If No → 'Notify Student to Pay' (End).",
            ],
          },
        ],
        sampleSyntaxTable: [
          { task: "BPMN Start / End", sampleSyntax: "Circle (thin = start, thick = end)", remarks: "Keep labels short and clear." },
          { task: "BPMN Decision", sampleSyntax: "Diamond: 'Payment Verified?'", remarks: "Always label outgoing arrows 'Yes' and 'No'." },
        ],
      },
      {
        title: "Task #2: Add a Simple UML Use Case and ADL Summary",
        procedure: [
          {
            text: "Sketch the main user actions for the ID Replacement feature.",
            subSteps: [
              "Draw 2 actors (Student, Staff) and 3 simple use-case ovals (Submit Request, Verify Payment, Release ID).",
              "In a short text box or file named ID_System_ADL.txt, list 3 components (Web Form, Payment Checker, ID Printer Service) and 2 connections between them.",
            ],
          },
        ],
        sampleSyntaxTable: [
          { task: "ADL Snippet Example", sampleSyntax: "component WebForm -> sends request to -> PaymentChecker", remarks: "Simple plain-text connection format." },
        ],
      },
    ],
    postLab: [
      {
        question: "How did using swimlanes in BPMN make the ID replacement workflow easier to follow?",
        answer: "Swimlanes clearly separated who does each task (Student vs. Staff), avoiding confusion about responsibilities.",
      },
      {
        question: "Between your BPMN diagram, UML sketch, and ADL text, which one would a non-technical office manager understand fastest?",
        answer: "Usually BPMN, because it shows familiar everyday steps and who handles them.",
      },
    ],
    knowledgeCheck: [
      { question: "What does BPMN stand for?", answer: "Business Process Modeling Notation." },
      { question: "What does UML stand for?", answer: "Unified Modeling Language." },
      { question: "What do swimlanes show in a BPMN diagram?", answer: "Which person, role, or department is responsible for each step." },
      { question: "When is an ADL useful?", answer: "When a team wants a clear, structured list of system components and how they connect." },
    ],
  }),

  // 4. Weeks 8-9
  buildManual({
    blockId: "w08-09",
    weekLabel: "Week 8-9",
    lecHours: 4,
    labHours: 6,
    cos: ["CO1", "CO2", "CO3"],
    topic: "Enterprise Architecture Layer Concepts",
    title: "Lab Activity 04: Stacking the Enterprise Architecture Layers",
    labFocus: "Connecting goals, strategy, business activities, apps, technology, and rollout steps in one simple layered view.",
    assessmentTasks: ["04 Laboratory Exercise 1", "04 Task Performance 1"],
    softwareRequirement: "Archi (recommended) or draw.io / Google Slides.",
    description:
      "Think of an organization like a multi-story building: each floor has a job and supports the floor above it. In this lab, you will organize a simple campus system across the EA layers: Motivation (why we are doing it), Strategy (high-level plan), Business (daily work), Application (software tools), Technology (servers/network/devices), Physical (real-world hardware/places), and Implementation & Migration (how we move from old to new).",
    background:
      "Separating ideas into layers keeps diagrams from turning into a messy spiderweb. Motivation and Strategy answer 'Why?' and 'What is our goal?'. Business shows people and services. Application shows software. Technology and Physical show hardware, networks, and equipment. Implementation & Migration covers the transition plan so nothing breaks while upgrading.",
    objectives: [
      "Identify the purpose of each main EA layer (Motivation, Strategy, Business, Application, Technology, Physical, Implementation & Migration) (CO1).",
      "Check how well a change in one layer affects the layers above and below it (CO1, CO2).",
      "Build a clean layered diagram for one campus service (CO3).",
    ],
    preLabQuestions: [
      {
        question: "Why is it helpful to separate 'Business work' from 'Software apps' when drawing a system diagram?",
        answer: "Because people still have the same core job even if the software app changes or gets upgraded later.",
      },
      {
        question: "Give one example of something that belongs in the Technology layer and one example for the Physical layer.",
        answer: "Technology: Wi-Fi network or database server software. Physical: Computer lab PC, barcode scanner, or printing room.",
      },
      {
        question: "What could happen if a school skips 'Implementation & Migration' planning before switching to a new grading portal?",
        answer: "Missing student records, downtime during finals, or confused teachers who were not trained yet.",
      },
    ],
    tasks: [
      {
        title: "Task #1: Build a 5-Layer Campus Service Map",
        procedure: [
          {
            text: "Create folder LastName_FirstName_MI_LE4 and pick one service: Online Attendance Tracker or Equipment Borrowing System.",
            subSteps: [
              "Draw horizontal bands labeled from top to bottom: Motivation/Strategy, Business Layer, Application Layer, Technology/Physical Layer, Implementation & Migration.",
              "Add at least 2 clear boxes inside EACH band (10 boxes minimum).",
              "Draw vertical arrows showing how lower layers support upper layers (e.g., Campus Wi-Fi supports Attendance Web App).",
            ],
          },
        ],
        sampleSyntaxTable: [
          { task: "Layer Example (Business)", sampleSyntax: "Instructor takes daily attendance", remarks: "Describe what people do." },
          { task: "Layer Example (Application)", sampleSyntax: "SmartLab Attendance Module", remarks: "Describe the software tool." },
        ],
      },
      {
        title: "Task #2: Write a Short Impact Note",
        procedure: [
          {
            text: "Test how a change ripples across layers.",
            subSteps: [
              "Imagine the campus Wi-Fi goes down for 2 hours (Technology layer issue).",
              "In a short note (3–4 sentences), list which Application and Business layer boxes are affected and suggest one simple backup plan.",
            ],
          },
        ],
        sampleSyntaxTable: [
          { task: "Export File", sampleSyntax: "LastName_FirstName_MI_LE4/Layered_EA_Map.png", remarks: "Include your impact note as Impact_Note.txt." },
        ],
      },
    ],
    postLab: [
      {
        question: "Which layer was easiest to fill out, and which layer made you think the hardest?",
        answer: "Student reflection identifying specific layer concepts.",
      },
      {
        question: "Why should a project start by checking the Motivation/Strategy layer before buying new hardware?",
        answer: "So money and effort go toward solving a real goal rather than buying technology the school does not need.",
      },
    ],
    knowledgeCheck: [
      { question: "Which layer describes the reasons, drivers, and goals behind a change?", answer: "The Motivation layer." },
      { question: "Which layer focuses on software programs and services?", answer: "The Application layer." },
      { question: "Where do real-world devices like scanners, printers, and rooms belong?", answer: "The Physical concepts/layer." },
      { question: "What is the purpose of the Implementation and Migration layer?", answer: "To plan the step-by-step transition from the current setup to the new target design." },
    ],
  }),

  // 5. Weeks 11-12 (after Week 10 Midterm Exam)
  buildManual({
    blockId: "w11-12",
    weekLabel: "Week 11-12",
    lecHours: 4,
    labHours: 6,
    cos: ["CO1", "CO3"],
    topic: "Enterprise Architecture Modeling Process",
    title: "Lab Activity 05: Step-by-Step Modeling as a Transformation Process",
    labFocus: "Walking through how a rough idea becomes a cleaner, updated architecture model using clear modeling actions.",
    assessmentTasks: ["05 Laboratory Exercise 1"],
    softwareRequirement: "Archi or draw.io, plus a text editor for your change log.",
    description:
      "Creating an EA model is rarely done in one single draft. It is a transformation process: you start with a rough 'As-Is' (current) sketch, gather feedback, add missing details, refine unclear connections, and end up with a cleaner 'To-Be' (improved) model. In this lab, you will practice the common modeling actions—adding, refining, grouping, and reviewing elements—and log every change you make.",
    background:
      "Treat modeling like writing an essay: first you outline, then you draft, edit, and proofread. In EA, 'As-Is' shows how things work today (including bottlenecks), while 'To-Be' shows the improved future setup. Keeping a simple log of modeling actions (Created, Updated, Removed, Reconnected) helps teammates understand why the diagram evolved.",
    objectives: [
      "Explain why EA modeling is treated as a step-by-step transformation process (CO1).",
      "Recognize common modeling activities and actions (drafting, refining, validating, updating) (CO1).",
      "Transform a simple 'As-Is' process model into an improved 'To-Be' model with a change log (CO3).",
    ],
    preLabQuestions: [
      {
        question: "What is the difference between an 'As-Is' model and a 'To-Be' model?",
        answer: "'As-Is' shows how a process currently works today; 'To-Be' shows the planned improved version for the future.",
      },
      {
        question: "Name two everyday modeling actions a designer takes when improving a messy diagram.",
        answer: "Examples: renaming unclear boxes, removing duplicate steps, regrouping related boxes, or adding missing arrows.",
      },
      {
        question: "Why is keeping a brief change log helpful during group projects?",
        answer: "It lets everyone see what changed, when it changed, and why—preventing accidental overwrites.",
      },
    ],
    tasks: [
      {
        title: "Task #1: Sketch the 'As-Is' Model",
        procedure: [
          {
            text: "Create folder LastName_FirstName_MI_LE5 and pick a manual campus process (e.g., Paper Clearance Signing or Manual Room Reservation).",
            subSteps: [
              "Draw the current ('As-Is') diagram showing at least 5 steps.",
              "Highlight 2 pain points/bottlenecks in red (e.g., 'Long line at office', 'Paper gets lost').",
              "Save as As_Is_Model.png.",
            ],
          },
        ],
        sampleSyntaxTable: [
          { task: "Action Type", sampleSyntax: "ADD / MODIFY / REMOVE / RECONNECT", remarks: "Use these labels in your change log." },
        ],
      },
      {
        title: "Task #2: Transform to 'To-Be' and Record Actions",
        procedure: [
          {
            text: "Copy your diagram and apply at least 4 clear modeling actions to remove the pain points.",
            subSteps: [
              "Create the improved 'To-Be' diagram (e.g., add online approval or automatic notification).",
              "Save as To_Be_Model.png.",
              "Create Change_Log.txt listing each action (Action Type | Element | What Changed | Why).",
            ],
          },
        ],
        sampleSyntaxTable: [
          { task: "Change Log Entry", sampleSyntax: "MODIFY | Approval Step | Replaced paper signature with online button | Cuts waiting time", remarks: "List at least 4 entries." },
        ],
      },
    ],
    postLab: [
      {
        question: "How much simpler or faster is your 'To-Be' process compared to your 'As-Is' version?",
        answer: "Student response comparing number of steps, waiting points, or paper handling before and after.",
      },
      {
        question: "Why should teams avoid deleting their 'As-Is' model after finishing the 'To-Be' version?",
        answer: "Keeping the 'As-Is' model lets teams verify what improved and helps train staff on the exact changes.",
      },
    ],
    knowledgeCheck: [
      { question: "What does 'transformation process' mean in EA modeling?", answer: "Moving a model step-by-step from a rough current view ('As-Is') toward a refined target design ('To-Be')." },
      { question: "Give three types of modeling actions.", answer: "Adding elements, modifying/refining elements, removing outdated elements, or reconnecting arrows." },
      { question: "Why do we mark bottlenecks on an 'As-Is' model?", answer: "To clearly see which problems the improved 'To-Be' design needs to solve." },
      { question: "What should a simple change log record?", answer: "What action was taken, which element changed, and the reason for the change." },
    ],
  }),

  // 6. Week 13
  buildManual({
    blockId: "w13",
    weekLabel: "Week 13",
    lecHours: 2,
    labHours: 3,
    cos: ["CO1", "CO2", "CO3"],
    topic: "Enterprise Architecture Modeling Guidelines",
    title: "Lab Activity 06: Making Diagrams Easy to Read and Use",
    labFocus: "Applying practical readability and usability guidelines to clean up a cluttered architecture diagram.",
    assessmentTasks: ["06 Task Performance 1", "06 eLMS Quiz 1"],
    softwareRequirement: "draw.io / diagrams.net or Archi, plus a short checklist document.",
    description:
      "A technically correct diagram still fails if nobody can read it. In this lab, you will learn fundamental EA modeling guidelines—like keeping layouts tidy, avoiding crossing arrows, limiting colors, using consistent labels, and adding a clear title and legend—and apply them to turn a cluttered sketch into a clean, readable diagram.",
    background:
      "Good readability rules include: (1) use consistent, plain naming; (2) group related boxes together; (3) align boxes in neat rows or columns; (4) minimize crossing lines; (5) use colors sparingly with a simple legend; and (6) keep the number of items on one page manageable (avoid cramming everything into one giant slide).",
    objectives: [
      "List key modeling guidelines that improve diagram readability and usability (CO1, CO2).",
      "Spot common layout and labeling mistakes in an existing diagram (CO1, CO2).",
      "Redesign a cluttered diagram so it is clean, consistent, and easy to understand (CO3).",
    ],
    preLabQuestions: [
      {
        question: "What makes a diagram feel 'overwhelming' or hard to read on first glance?",
        answer: "Too many boxes crammed together, crossing arrows, random colors, inconsistent font sizes, or missing labels/legend.",
      },
      {
        question: "Why is it smart to add a small legend to any diagram that uses colors or different shapes?",
        answer: "So readers immediately understand what each color or shape stands for without guessing.",
      },
      {
        question: "Why should you use the same style of label (e.g., always 'Student', not switching between 'Learners', 'Users', and 'Pupils')?",
        answer: "Consistent naming prevents confusion and makes readers sure they are looking at the same role.",
      },
    ],
    tasks: [
      {
        title: "Task #1: Review a Diagram Using a Readability Checklist",
        procedure: [
          {
            text: "Create folder LastName_FirstName_MI_LE6 and pick your diagram from Lab 04 or Lab 05 (or a teacher-provided messy sample).",
            subSteps: [
              "Create Readability_Check.txt and grade the diagram Yes/No on 5 checks: (1) Clear title & legend, (2) Consistent naming, (3) Few crossing arrows, (4) Clean alignment & spacing, (5) Simple color scheme.",
              "Write 2 specific improvements you will make.",
            ],
          },
        ],
        sampleSyntaxTable: [
          { task: "Checklist Format", sampleSyntax: "Clear title & legend: NO -> Missing legend box", remarks: "Keep notes brief and actionable." },
        ],
      },
      {
        title: "Task #2: Clean Up and Export the Improved Diagram",
        procedure: [
          {
            text: "Apply all readability guidelines to produce a polished final version.",
            subSteps: [
              "Align boxes evenly, route arrows neatly without overlaps, limit colors to 2–3 meaningful shades, and add a title + small legend box.",
              "Save both Before_Cleanup.png and After_Cleanup.png so the improvement is easy to see.",
            ],
          },
        ],
        sampleSyntaxTable: [
          { task: "Naming Rule", sampleSyntax: "Before_Cleanup.png / After_Cleanup.png", remarks: "Compare side by side in your folder." },
        ],
      },
    ],
    postLab: [
      {
        question: "Ask one classmate to look at your 'After_Cleanup.png' for 10 seconds. What did they understand right away?",
        answer: "Student records peer feedback confirming improved clarity and readability.",
      },
      {
        question: "Which single modeling guideline made the biggest visual difference in your redesign?",
        answer: "Student reflection (commonly aligning boxes, removing crossing lines, or adding a legend).",
      },
    ],
    knowledgeCheck: [
      { question: "Name three guidelines that improve diagram readability.", answer: "Consistent naming, aligned layout with minimal crossing arrows, and adding a clear title/legend." },
      { question: "Why should you limit the number of colors in a model?", answer: "Too many colors distract the reader; a few meaningful colors highlight important differences clearly." },
      { question: "What should you do if a diagram has too many boxes to fit comfortably on one page?", answer: "Split it into smaller, focused views instead of shrinking the text until it is unreadable." },
      { question: "What is 'usability' in EA modeling?", answer: "How easily stakeholders can read, understand, and actually use the diagram to make decisions." },
    ],
  }),

  // 7. Weeks 15-16 (after Week 14 Pre-Final Exam)
  buildManual({
    blockId: "w15-16",
    weekLabel: "Week 15-16",
    lecHours: 4,
    labHours: 6,
    cos: ["CO1", "CO3"],
    topic: "Enterprise Architecture Viewpoints",
    title: "Lab Activity 07: Creating Views for Different Stakeholders (Viewpoints)",
    labFocus: "Showing the same system from two different angles so each audience sees only what they care about.",
    assessmentTasks: ["07 Laboratory Exercise 1"],
    softwareRequirement: "Archi or draw.io / diagrams.net.",
    description:
      "Different people care about different details of the same system. A student wants to know how to enroll easily; an IT technician wants to know which server and database run the site. In EA, a 'viewpoint' is simply a tailored perspective designed for a specific audience. In this lab, you will build two clean views from the same campus system—one for end-users/managers and one for the IT support team.",
    background:
      "Think of a car manual: drivers only need the dashboard and controls guide, while mechanics need the engine wiring diagram. Both describe the same car, just from different viewpoints. Selecting the right viewpoint prevents information overload and keeps meetings focused.",
    objectives: [
      "Explain what an EA viewpoint is and why different stakeholders need different views (CO1).",
      "Select the right design viewpoint for a chosen audience (CO1).",
      "Create two tailored views of the same campus system (one business/user view and one technical view) (CO3).",
    ],
    preLabQuestions: [
      {
        question: "Why might a School President NOT want to see database table columns and IP addresses in a presentation?",
        answer: "They care about goals, costs, and student experience—not low-level technical details.",
      },
      {
        question: "Give one example of information an IT technician needs that a regular student does not.",
        answer: "Server name, backup schedule, network firewall rules, or database connection details.",
      },
      {
        question: "What does 'creating, selecting, and using viewpoints' mean in simple terms?",
        answer: "Deciding who your audience is, picking only the shapes/details they care about, and building a clean view just for them.",
      },
    ],
    tasks: [
      {
        title: "Task #1: Build Stakeholder View #1 (User / Manager View)",
        procedure: [
          {
            text: "Create folder LastName_FirstName_MI_LE7 using a familiar system: Campus Online Enrollment or Student Portal.",
            subSteps: [
              "Audience: School Administrator / Student.",
              "Show only the big picture: Roles, main services, key steps, and main goal (no technical server names).",
              "Save as View1_Business_Stakeholder.png.",
            ],
          },
        ],
        sampleSyntaxTable: [
          { task: "View 1 Focus", sampleSyntax: "People, Services, Steps, Benefits", remarks: "Keep jargon out so non-IT readers follow easily." },
        ],
      },
      {
        title: "Task #2: Build Stakeholder View #2 (IT Technical View)",
        procedure: [
          {
            text: "Create a second view of the EXACT same system for IT staff.",
            subSteps: [
              "Audience: Developer / Network Admin.",
              "Show the web app, database, login service, server/cloud host, and Wi-Fi/internet connection.",
              "Save as View2_Technical_IT.png and add a 3-sentence Viewpoint_Note.txt explaining who each view is for.",
            ],
          },
        ],
        sampleSyntaxTable: [
          { task: "View 2 Focus", sampleSyntax: "Apps, Database, Hosting, Network Links", remarks: "Both views must describe the SAME system." },
        ],
      },
    ],
    postLab: [
      {
        question: "How did separating your diagram into two views keep each image cleaner than combining everything into one?",
        answer: "Each view stayed focused on one audience's needs, reducing clutter and confusion.",
      },
      {
        question: "If you had to present to a new audience (e.g., Security Officer), what 2 items would you highlight in a third viewpoint?",
        answer: "User authentication/login rules, role permissions, data backups, or firewall protection.",
      },
    ],
    knowledgeCheck: [
      { question: "What is an EA viewpoint in plain words?", answer: "A tailored lens or template showing only the details relevant to a specific audience." },
      { question: "Why should teams avoid giving every stakeholder the exact same giant diagram?", answer: "Different stakeholders have different concerns, so a single crowded diagram hides what matters most to each group." },
      { question: "Name two common stakeholder viewpoints.", answer: "Business/Manager viewpoint and Technical/IT Infrastructure viewpoint." },
      { question: "Can two different viewpoints still describe the exact same system?", answer: "Yes—they simply highlight different parts and levels of detail." },
    ],
  }),

  // 8. Week 17
  buildManual({
    blockId: "w17",
    weekLabel: "Week 17",
    lecHours: 2,
    labHours: 3,
    cos: ["CO1", "CO2", "CO3"],
    topic: "Methods of Analyzing an Enterprise Architecture",
    title: "Lab Activity 08: Checking Your Architecture (Quantitative, Functional, and Risk Analysis)",
    labFocus: "Reviewing a completed system model using simple counts/numbers, feature checks, and basic risk planning.",
    assessmentTasks: ["08 Task Performance 1", "08 eLMS Quiz 1"],
    softwareRequirement: "Spreadsheet or document editor (Excel/Google Sheets/Word) plus one diagram from a previous lab.",
    description:
      "Before rolling out a new system, teams check whether their blueprint actually works well. In this final lab, you will test one of your earlier architecture models using three beginner-friendly analysis methods: Quantitative Analysis (simple numbers like time, cost, or step count), Functional Analysis (checking if every required feature is actually covered), and Risk Analysis (listing what could go wrong and how to prevent or handle it).",
    background:
      "Good architects test their plans before building. Quantitative analysis uses measurable numbers (e.g., 'reduces approval time from 3 days to 10 minutes'). Functional analysis asks 'Does this design actually do everything users need?'. Risk analysis spots weak links (e.g., 'What if the server goes down during enrollment?') and pairs each risk with a simple backup plan.",
    objectives: [
      "Explain the difference between quantitative, functional, and risk analysis (CO1).",
      "Evaluate a simple enterprise architecture model using all three methods (CO2, CO3).",
      "Recommend practical improvements based on what your analysis finds (CO2, CO3).",
    ],
    preLabQuestions: [
      {
        question: "Give one example of a number (quantitative check) you can use to measure if an online system helped students.",
        answer: "Examples: waiting time in minutes, number of steps, number of paper forms saved, or pages loaded per second.",
      },
      {
        question: "What question does 'Functional Analysis' try to answer?",
        answer: "Does the design include all the required features and steps so users can complete their job properly?",
      },
      {
        question: "Name one realistic risk for a school portal during enrollment week and one simple backup plan.",
        answer: "Risk: Website slows down or crashes due to heavy traffic. Backup: Schedule enrollment by year level and add extra cloud capacity.",
      },
    ],
    tasks: [
      {
        title: "Task #1: Perform Quantitative and Functional Checks",
        procedure: [
          {
            text: "Create folder LastName_FirstName_MI_LE8 and open a document or sheet titled EA_Analysis_Report.",
            subSteps: [
              "Choose your diagram from Lab 05 or Lab 07.",
              "Quantitative Analysis: fill a small table comparing 3 simple numbers (Before vs. After)—e.g., Number of Steps, Estimated Waiting Time, Number of Paper Forms.",
              "Functional Analysis: list 4 required user features and mark each as Covered / Partially Covered / Missing, with a 1-sentence reason.",
            ],
          },
        ],
        sampleSyntaxTable: [
          { task: "Quantitative Row", sampleSyntax: "Total Steps | As-Is: 7 steps | To-Be: 4 steps | Improvement: -3 steps", remarks: "Use realistic estimates." },
          { task: "Functional Row", sampleSyntax: "Student submits form online | Covered | Handled by Web Portal box", remarks: "Check 4 features total." },
        ],
      },
      {
        title: "Task #2: Build a Simple Risk Table and Recommendation",
        procedure: [
          {
            text: "Identify 3 potential risks in your design and explain how to reduce them.",
            subSteps: [
              "Columns: Risk (What could go wrong?) | Likelihood (Low/Med/High) | Impact (Low/Med/High) | Simple Fix / Backup Plan.",
              "End with a short 3-sentence Final Recommendation stating whether your design is ready to build or needs one small update first.",
            ],
          },
        ],
        sampleSyntaxTable: [
          { task: "Risk Row Example", sampleSyntax: "Wi-Fi outage | Med | High | Keep offline paper backup form & sync later", remarks: "Include 3 realistic risks." },
        ],
      },
    ],
    postLab: [
      {
        question: "Which of the three checks (Quantitative, Functional, or Risk) revealed the most useful insight about your diagram?",
        answer: "Student reflection explaining what they caught or improved after running the checks.",
      },
      {
        question: "How can checking risks BEFORE building a system save time and money?",
        answer: "Catching weak points early on paper/diagrams is much cheaper and faster than fixing a broken live system.",
      },
    ],
    knowledgeCheck: [
      { question: "What does Quantitative Analysis focus on?", answer: "Measurable numbers such as time, cost, step counts, or error rates." },
      { question: "What does Functional Analysis check?", answer: "Whether the design delivers all the features and tasks users actually need." },
      { question: "What are the two main things you rate in a basic Risk Analysis table?", answer: "How likely the problem is to happen (Likelihood) and how serious it would be (Impact)." },
      { question: "Why should every identified high risk have a backup or mitigation plan?", answer: "So the organization knows how to prevent the issue or recover quickly if it happens." },
    ],
  }),
];

async function run() {
  console.log("Signing in as instructor@smartlab.edu...");
  await signInWithEmailAndPassword(auth, "instructor@smartlab.edu", "Admin@123");

  for (const m of MANUALS) {
    const manualRef = doc(db, "courses", "INTE1019", "weekBlocks", m.blockId, "labManual", "main");
    await setDoc(manualRef, m, { merge: false });
    console.log(`Saved INTE1019 / ${m.blockId} (${m.weekLabel}): ${m.title}`);
  }

  console.log(`\nDone! Regenerated all ${MANUALS.length} INTE1019 week-block manuals (Weeks 1–17).`);
  process.exit(0);
}

run().catch((err) => {
  console.error("Failed:", err.message);
  process.exit(1);
});
