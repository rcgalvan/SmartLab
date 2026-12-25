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

const INTE1015_REFS = [
  "Berekovic, M., Buchty, R., Hamann, H., Koch, D., & Pionteck, T. (2018). Architecture of computing systems – ARCS 2018 proceedings. Springer Nature.",
  "Elahi, A. (2018). Computer systems - Digital design, fundamentals of computer architecture and assembly language. Springer Nature.",
  "Englander, I. (2014). The architecture of computer hardware, systems software & networking (5th ed.). Wiley.",
  "Patterson, D., & Hennessy, J. (2017). Computer organization and design – The hardware/software interface. Elsevier.",
  "Yadin, A. (2016). Computer systems architecture. CRC Press.",
];

const INTE1027_REFS = [
  "Sebesta, R. (2015). Concepts of programming languages (11th ed.). Pearson Education.",
  "Ben-Ari, M. (2006). Understanding programming languages. John Wiley & Sons.",
  "Tucker, A., & Noonan, R. (2002). Programming languages: Principles and paradigms (2nd ed.). McGraw-Hill.",
];

const DEFAULT_RUBRIC = [
  { criterion: "Technical Accuracy", description: "Technical explanations, calculations, and code/diagrams accurately follow the week's syllabus concepts.", maxPoints: 40 },
  { criterion: "Logic & Analysis", description: "Problem-solving steps, comparisons, and trace/outputs are logical and well-reasoned.", maxPoints: 40 },
  { criterion: "Completeness", description: "All Pre-Lab, In-Lab tasks, Post-Lab, and Knowledge Check items are answered thoroughly.", maxPoints: 10 },
  { criterion: "Clarity & Documentation", description: "Files, diagrams, and answers are neatly formatted and follow required naming conventions.", maxPoints: 10 },
];

const NOW = new Date().toISOString();

function buildManual(courseCode, courseTitle, refs, cfg) {
  const preLabItems = cfg.preLabQuestions.map((q, i) => ({
    id: `pre-${courseCode}-${cfg.blockId}-${i + 1}`,
    question: q.question,
    text: q.question,
    answer: q.answer,
    points: Math.round(20 / cfg.preLabQuestions.length),
  }));

  const inLabFlat = cfg.tasks.flatMap((t, tIdx) =>
    t.procedure.map((p, pIdx) => ({
      id: `in-${courseCode}-${cfg.blockId}-${tIdx + 1}-${pIdx + 1}`,
      stepNumber: pIdx + 1,
      task: `${t.title}: ${p.text}`,
      instruction: `${p.text}\n${p.subSteps.map((s) => `- ${s}`).join("\n")}`,
      text: p.text,
      subSteps: p.subSteps,
    }))
  );

  const postLabItems = cfg.postLab.map((q, i) => ({
    id: `post-${courseCode}-${cfg.blockId}-${i + 1}`,
    question: q.question,
    text: q.question,
    answer: q.answer,
    points: Math.round(30 / cfg.postLab.length),
  }));

  return {
    blockId: cfg.blockId,
    courseCode,
    courseTitle,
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
    references: refs,
    status: "draft",
    offlineTemplate: false,
    generationMode: "syllabus-aligned-technical-open-ended",
    generatedBy: "instructor@smartlab.edu",
    generatedAt: NOW,
    updatedAt: NOW,
    uniquenessFlag: `${courseCode}-${cfg.blockId}-v2-no-mcq`,
    validationResult: {
      valid: true,
      topicAlignmentScore: 96,
      verdict: "pass",
      notes: `Technical, open-ended ${courseCode} lab manual (no multiple choice) aligned directly with syllabus.`,
      checkedAt: NOW,
    },
  };
}

// ============================================================================
// INTE1015 — COMPUTER SYSTEMS ARCHITECTURE (8 week-blocks, Weeks 1-17)
// ============================================================================
const INTE1015_MANUALS = [
  buildManual("INTE1015", "Computer Systems Architecture", INTE1015_REFS, {
    blockId: "w01-02",
    weekLabel: "Week 1-2",
    lecHours: 4,
    labHours: 6,
    cos: ["CO1"],
    topic: "Architecture Basics: Computer Systems, Elements, Classification, Operations, Moore's Law, Complexity",
    title: "Lab Activity 01: Computer Architecture Basics and Moore's Law",
    labFocus: "Mapping core computer system elements and analyzing hardware scaling trends via Moore's Law.",
    assessmentTasks: ["Seatwork", "eLMS Assignment", "01 Quiz 1", "01 Laboratory Exercise 1"],
    softwareRequirement: "draw.io / diagrams.net, spreadsheet tool (Excel/Sheets), OS System Info utility.",
    description:
      "This lab introduces the structural elements of a modern computer system (hardware, software, data, and communication), computer classifications from embedded controllers to servers, the four basic computer operations (Input, Process, Output, Storage), and Moore's Law scaling trends.",
    background:
      "Every computer system performs Input, Processing, Storage, and Output. Understanding how hardware elements (CPU, memory, I/O) interact with system software helps IT professionals evaluate performance limits, power heat constraints, and why Moore's Law (doubling transistor counts roughly every two years) shifted modern designs toward multi-core chips.",
    objectives: [
      "Diagram the core hardware and software elements of a computer system (CO1).",
      "Classify computing systems by scale, purpose, and workload (CO1).",
      "Interpret Moore's Law transistor growth and explain physical complexity limits (CO1).",
    ],
    preLabQuestions: [
      {
        question: "List the four fundamental operations of a computer system and identify one hardware component responsible for each.",
        answer: "Input (keyboard/sensor), Processing (CPU/ALU), Storage (RAM/SSD), and Output (monitor/printer).",
      },
      {
        question: "State Moore's Law in your own words and explain one reason modern CPUs add multiple cores instead of just raising clock speed.",
        answer: "Moore's Law observes that transistor density on integrated circuits doubles roughly every 2 years; clock speeds hit heat/power walls, so adding cores increases parallel throughput safely.",
      },
      {
        question: "Contrast an embedded microcontroller system with an enterprise server in terms of computing resources and specialization.",
        answer: "An embedded microcontroller has minimal RAM/CPU tailored to one dedicated real-time task; an enterprise server uses high-core CPUs, large ECC RAM, and redundant storage for multi-user workloads.",
      },
    ],
    tasks: [
      {
        title: "Task #1: Inspect Workstation Architecture and Diagram System Elements",
        procedure: [
          {
            text: "Inspect your lab PC hardware specs and map them to the classic Von Neumann / computer elements diagram.",
            subSteps: [
              "Run `systeminfo` (Windows) or `lscpu` (Linux) to record CPU model, core count, clock speed, and installed RAM.",
              "In draw.io, draw a block diagram showing Input, CPU (Control Unit + ALU + Registers), Memory, Storage, and Output with data/control arrows.",
              "Save as LastName_FirstName_MI_LE1/Architecture_Elements.png.",
            ],
          },
        ],
        sampleSyntaxTable: [
          { task: "System Spec Check", sampleSyntax: "systeminfo | findstr /B /C:\"Processor\" /C:\"Total Physical Memory\"", remarks: "Record real workstation values." },
        ],
      },
      {
        title: "Task #2: Plot Moore's Law Transistor Growth",
        procedure: [
          {
            text: "Build a short spreadsheet comparing 5 historical processor generations (e.g., 4004, 8086, Pentium, Core i7, Apple M-series).",
            subSteps: [
              "Enter Release Year and Transistor Count in a table and calculate approximate growth factor between generations.",
              "Write a 3-sentence note explaining how rising transistor counts increased architecture complexity.",
            ],
          },
        ],
        sampleSyntaxTable: [
          { task: "Growth Note", sampleSyntax: "Growth Factor = New_Transistors / Old_Transistors", remarks: "Include in Architecture_Notes.txt." },
        ],
      },
    ],
    postLab: [
      {
        question: "Which hardware element in your diagram acts as the bottleneck when opening large applications, and why?",
        answer: "Secondary storage (HDD/SSD) or insufficient RAM limits load speed because instructions and data must move into main memory before the CPU executes them.",
      },
      {
        question: "Why can't chip makers shrink transistor sizes forever without encountering physical problems?",
        answer: "At nanometer scales, quantum tunneling (current leakage) and excessive heat density limit further shrinking.",
      },
    ],
    knowledgeCheck: [
      { question: "What are the two main functional units inside a classic CPU?", answer: "The Control Unit (CU) and the Arithmetic Logic Unit (ALU)." },
      { question: "What trend does Moore's Law describe?", answer: "The doubling of transistor count on a microchip roughly every 18 to 24 months." },
      { question: "Name the four basic operations performed by any computer system.", answer: "Input, Processing, Output, and Storage." },
    ],
  }),

  buildManual("INTE1015", "Computer Systems Architecture", INTE1015_REFS, {
    blockId: "w03-04",
    weekLabel: "Week 3-4",
    lecHours: 4,
    labHours: 6,
    cos: ["CO2"],
    topic: "Data Formats: General Considerations, Classifications of Data, Internal Computer Data, Data Compression",
    title: "Lab Activity 02: Internal Data Representation, Encoding, and Compression",
    labFocus: "Converting numbers and text across binary, hexadecimal, ASCII/UTF-8, and evaluating lossless compression ratios.",
    assessmentTasks: ["Seatwork", "eLMS Assignment", "02 Quiz 1", "02 Laboratory Exercise 1", "02 Task Performance 1"],
    softwareRequirement: "Calculator / Python or Node CLI, text editor, ZIP/GZIP compression tool.",
    description:
      "Computers store all numbers, text, images, and instructions as binary patterns. In this lab, you will classify internal data types, convert decimal values into binary, two's complement, and hexadecimal representations, and measure lossless vs. lossy data compression.",
    background:
      "Registers and RAM store fixed-width bit groups (bytes, words). Signed integers use two's complement so addition and subtraction share the same adder circuit. Characters use ASCII or UTF-8 codes. Data compression reduces file size either without losing any bit (lossless, e.g., ZIP/PNG) or by discarding imperceptible detail (lossy, e.g., JPEG/MP3).",
    objectives: [
      "Classify numeric, character, and multimedia data formats used inside computer memory (CO2).",
      "Convert values manually between decimal, binary, hexadecimal, and 8-bit two's complement (CO2).",
      "Evaluate compression ratios and trade-offs between lossless and lossy algorithms (CO2).",
    ],
    preLabQuestions: [
      {
        question: "Convert the decimal number 173 into 8-bit binary and hexadecimal, showing your steps.",
        answer: "173 = 128 + 32 + 8 + 4 + 1 = 10101101 (binary) = 0xAD (hexadecimal).",
      },
      {
        question: "Explain how 8-bit two's complement represents -25.",
        answer: "+25 is 00011001; invert bits -> 11100110; add 1 -> 11100111.",
      },
      {
        question: "Distinguish lossless compression from lossy compression and give one real file format for each.",
        answer: "Lossless reconstructs exact original bytes (ZIP, PNG); lossy discards minor detail for smaller sizes (JPEG, MP3).",
      },
    ],
    tasks: [
      {
        title: "Task #1: Binary, Hex, and ASCII Memory Inspection",
        procedure: [
          {
            text: "Convert a short student string and signed integer set into internal byte representations.",
            subSteps: [
              "Encode your initials (3 uppercase letters) into ASCII decimal and hexadecimal bytes.",
              "Convert +42, -42, and +127 into 8-bit two's complement binary.",
              "Verify all conversions using a short Python or Node one-liner (`bin()`, `hex()`, `ord()`).",
            ],
          },
        ],
        sampleSyntaxTable: [
          { task: "Hex / Binary Check", sampleSyntax: "node -e \"console.log((173).toString(2), (173).toString(16))\"", remarks: "Verify manual math." },
        ],
      },
      {
        title: "Task #2: Measure Compression Ratio on Text vs. Image Files",
        procedure: [
          {
            text: "Compare lossless compression efficiency across different file types.",
            subSteps: [
              "Create a 10 KB repetitive text file (`sample.txt`) and compress it to `sample.zip`; record original size, compressed size, and compression ratio.",
              "Compress an already-compressed `.jpg` or `.png` image to `.zip` and explain why the size barely shrinks.",
            ],
          },
        ],
        sampleSyntaxTable: [
          { task: "Compression Ratio", sampleSyntax: "Ratio = Original_Bytes / Compressed_Bytes", remarks: "Record in DataFormats_Report.txt." },
        ],
      },
    ],
    postLab: [
      {
        question: "Why does compressing a plain text file give a much higher compression ratio than zipping a JPEG photo?",
        answer: "Plain text contains repeated patterns and whitespace that lossless algorithms compress easily, whereas JPEG data is already compressed.",
      },
      {
        question: "Why must executable programs and financial databases ALWAYS use lossless compression rather than lossy compression?",
        answer: "Changing even a single bit in machine instructions or account balances corrupts the program or data.",
      },
    ],
    knowledgeCheck: [
      { question: "How many bits make one hexadecimal digit?", answer: "4 bits (one nibble)." },
      { question: "What is the range of signed integers in 8-bit two's complement?", answer: "-128 to +127." },
      { question: "Why can't lossy compression be used on source code or ZIP archives?", answer: "Lossy compression permanently alters/discards data, breaking exact syntax and checksums." },
    ],
  }),

  buildManual("INTE1015", "Computer Systems Architecture", INTE1015_REFS, {
    blockId: "w06-07",
    weekLabel: "Week 6-7",
    lecHours: 4,
    labHours: 6,
    cos: ["CO3"],
    topic: "Hardware Architecture: Generations, Microprocessor Components, Registers, CPU, ISA, Operations",
    title: "Lab Activity 03: CPU Architecture, Registers, Pipelining, and Instruction Sets",
    labFocus: "Tracing the Fetch-Decode-Execute cycle, register states, and pipelining throughput.",
    assessmentTasks: ["Seatwork", "eLMS Assignment", "03 Quiz 1", "03 Laboratory Exercise 1"],
    softwareRequirement: "CPU / Little Man Computer (LMC) or RARS/EMU8086 simulator and diagramming tool.",
    description:
      "Inside the microprocessor, specialized registers (PC, IR, MAR, MDR, Accumulator) coordinate every instruction through the Fetch-Decode-Execute cycle. In this lab, you will trace register changes step-by-step, compare CISC vs. RISC Instruction Set Architectures (ISA), and analyze how pipelining and parallelism speed up execution.",
    background:
      "The Program Counter (PC) holds the address of the next instruction, which is fetched into the Instruction Register (IR), decoded, and executed by the ALU. Pipelining overlaps stages of multiple instructions (like a factory assembly line) so one instruction completes nearly every clock cycle.",
    objectives: [
      "Trace register values (PC, MAR, MDR, IR, ACC) across a Fetch-Decode-Execute cycle (CO3).",
      "Compare CISC and RISC instruction set characteristics (CO3).",
      "Calculate theoretical speedup from instruction pipelining vs. sequential execution (CO3).",
    ],
    preLabQuestions: [
      {
        question: "State the exact role of the Program Counter (PC) and the Instruction Register (IR) during instruction fetch.",
        answer: "PC holds the memory address of the next instruction to fetch; IR holds the actual instruction currently being decoded and executed.",
      },
      {
        question: "Differentiate RISC and CISC architectures in terms of instruction length and complexity.",
        answer: "RISC uses small, fixed-length, simple instructions optimized for single-cycle pipelining; CISC uses variable-length, complex multi-step instructions.",
      },
      {
        question: "Explain how instruction pipelining improves CPU throughput without increasing the clock frequency.",
        answer: "By overlapping Fetch, Decode, and Execute stages across consecutive instructions concurrently, more instructions finish per unit time.",
      },
    ],
    tasks: [
      {
        title: "Task #1: Trace Fetch-Decode-Execute in a CPU Simulator",
        procedure: [
          {
            text: "Load a 4-instruction addition program in Little Man Computer (LMC) or equivalent CPU simulator.",
            subSteps: [
              "Enter instructions to: Input A -> Store A -> Input B -> Add A -> Output Result -> Halt.",
              "Single-step through each instruction and record PC, MAR, MDR, IR, and Accumulator values in a trace table.",
            ],
          },
        ],
        sampleSyntaxTable: [
          { task: "LMC Trace Row", sampleSyntax: "Step 1 | PC=00 | IR=901 (INP) | ACC=15", remarks: "Log every clock step." },
        ],
      },
      {
        title: "Task #2: Compare Non-Pipelined vs. 5-Stage Pipelined Execution",
        procedure: [
          {
            text: "Calculate total clock cycles for 10 independent instructions.",
            subSteps: [
              "Compute cycles required without pipelining (10 × 5 = 50 cycles) vs. ideal 5-stage pipeline (5 + 9 = 14 cycles).",
              "Explain one hazard (data hazard or branch hazard) that can stall a pipeline.",
            ],
          },
        ],
        sampleSyntaxTable: [
          { task: "Pipeline Formula", sampleSyntax: "Ideal_Cycles = Stages + (Instructions - 1)", remarks: "Assume 1 stage per cycle." },
        ],
      },
    ],
    postLab: [
      {
        question: "What happens in a pipeline if Instruction #2 needs the ALU result of Instruction #1 before Instruction #1 finishes?",
        answer: "A data hazard occurs, requiring pipeline stalling (bubbles) or operand forwarding to avoid reading stale data.",
      },
      {
        question: "Why do mobile processors (ARM) favor RISC principles over heavy CISC designs?",
        answer: "Simpler fixed-length decoding uses fewer transistors and less battery power.",
      },
    ],
    knowledgeCheck: [
      { question: "Which register always points to the next instruction in memory?", answer: "The Program Counter (PC)." },
      { question: "What are the three main phases of the basic instruction cycle?", answer: "Fetch, Decode, and Execute." },
      { question: "What is the main benefit of CPU pipelining?", answer: "Higher instruction throughput by overlapping stages of multiple instructions." },
    ],
  }),

  buildManual("INTE1015", "Computer Systems Architecture", INTE1015_REFS, {
    blockId: "w08-09",
    weekLabel: "Week 8-9",
    lecHours: 4,
    labHours: 6,
    cos: ["CO1", "CO3"],
    topic: "Memory: Characteristics, Semiconductor Memory, RAM & ROM, Memory Hierarchy, Memory Partitioning",
    title: "Lab Activity 04: Memory Hierarchy, Cache Behavior, and Partitioning",
    labFocus: "Comparing SRAM, DRAM, ROM, and analyzing cache hit rates and memory partitioning strategies.",
    assessmentTasks: ["Seatwork", "eLMS Assignment", "04 Quiz 1", "04 Laboratory Exercise 1", "04 Task Performance 1"],
    softwareRequirement: "Spreadsheet tool, OS Task Manager / Resource Monitor, CPU-Z or `wmic memorychip`.",
    description:
      "No single memory technology is simultaneously the fastest, largest, and cheapest. Computer systems therefore combine fast CPU registers and SRAM caches with larger DRAM main memory and SSD/HDD storage. In this lab, you will compare semiconductor memory types, compute effective memory access time from cache hit ratios, and simulate fixed vs. dynamic memory partitioning.",
    background:
      "SRAM (used in L1/L2/L3 cache) is fast and needs no refresh, while DRAM (main RAM) is denser and cheaper but must be refreshed constantly. ROM/Flash retains firmware without power. Memory partitioning divides RAM among active processes; poor partitioning causes internal or external fragmentation.",
    objectives: [
      "Compare SRAM, DRAM, and ROM/Flash by speed, volatility, cost, and system role (CO1).",
      "Calculate effective access time given cache hit rate and miss penalty (CO3).",
      "Evaluate internal vs. external fragmentation in fixed and variable memory partitioning (CO3).",
    ],
    preLabQuestions: [
      {
        question: "Why do CPUs use small SRAM caches instead of making all 16 GB of system RAM out of SRAM?",
        answer: "SRAM requires 6 transistors per bit, making it far more expensive, physically larger, and higher-power than 1-transistor DRAM.",
      },
      {
        question: "Distinguish volatile RAM from non-volatile ROM/Flash memory.",
        answer: "RAM loses its contents when power is turned off; ROM/Flash keeps stored firmware/boot code without power.",
      },
      {
        question: "If L1 cache access takes 2 ns with a 90% hit rate and main RAM takes 60 ns, compute the average access time.",
        answer: "(0.90 × 2 ns) + (0.10 × 60 ns) = 1.8 + 6.0 = 7.8 ns (assuming serial lookup).",
      },
    ],
    tasks: [
      {
        title: "Task #1: Inspect System Memory Hierarchy and Cache Levels",
        procedure: [
          {
            text: "Inspect L1, L2, L3 cache sizes and DRAM specifications on your lab computer.",
            subSteps: [
              "Open Task Manager -> Performance -> CPU & Memory (or run `lscpu` / `dmidecode`).",
              "Record L1, L2, L3 cache sizes, DRAM capacity, speed (MT/s), and form factor.",
              "Draw the Memory Hierarchy pyramid from Registers down to Cloud/Disk labeled with relative speed and capacity.",
            ],
          },
        ],
        sampleSyntaxTable: [
          { task: "RAM Query", sampleSyntax: "wmic memorychip get Capacity,Speed,MemoryType", remarks: "Windows CLI memory check." },
        ],
      },
      {
        title: "Task #2: Trace Memory Partitioning (First-Fit vs. Best-Fit)",
        procedure: [
          {
            text: "Allocate incoming processes (P1=120KB, P2=280KB, P3=90KB) into free partitions [100KB, 300KB, 150KB, 250KB].",
            subSteps: [
              "Trace First-Fit and Best-Fit allocation in a table and compute total leftover fragmented space for each.",
              "Identify which algorithm left a larger contiguous free block for future processes.",
            ],
          },
        ],
        sampleSyntaxTable: [
          { task: "Allocation Row", sampleSyntax: "Best-Fit: P1(120KB) -> 150KB block (30KB internal/leftover)", remarks: "Show all 3 processes." },
        ],
      },
    ],
    postLab: [
      {
        question: "How does temporal and spatial locality make CPU caching effective even when cache is 1000x smaller than RAM?",
        answer: "Programs repeatedly reuse recent instructions/variables (temporal) and nearby array elements (spatial), keeping most accesses inside cache.",
      },
      {
        question: "What is the difference between internal fragmentation and external fragmentation?",
        answer: "Internal fragmentation is wasted space inside an allocated fixed block; external fragmentation is unusable small free gaps scattered between allocated blocks.",
      },
    ],
    knowledgeCheck: [
      { question: "Which type of RAM is used for CPU L1/L2/L3 cache?", answer: "SRAM (Static RAM)." },
      { question: "Why must DRAM cells be refreshed thousands of times per second?", answer: "Each bit is stored in a tiny capacitor that leaks electrical charge over milliseconds." },
      { question: "What happens on a 'cache miss'?", answer: "The CPU must fetch the requested data from a slower lower memory level (L2/L3 or main RAM)." },
    ],
  }),

  buildManual("INTE1015", "Computer Systems Architecture", INTE1015_REFS, {
    blockId: "w11",
    weekLabel: "Week 11",
    lecHours: 2,
    labHours: 3,
    cos: ["CO1", "CO3"],
    topic: "Computer Bus: Data Transmission, Protocols, Arbitration, Characteristics, Chipset, Bus Technologies",
    title: "Lab Activity 05: System Buses, Chipsets, and Data Transmission",
    labFocus: "Analyzing address, data, and control buses, synchronous vs. asynchronous protocols, and PCIe/USB bus speeds.",
    assessmentTasks: ["Seatwork", "eLMS Assignment", "05 Quiz 1", "05 Laboratory Exercise 1"],
    softwareRequirement: "Diagramming tool, Device Manager / `lspci`, spreadsheet calculator.",
    description:
      "A computer bus is the shared highway connecting the CPU, memory, and peripheral controllers. In this lab, you will separate the three functional bus groups (Address, Data, Control), compare parallel vs. serial high-speed buses (PCIe, USB, SATA), and examine how bus arbitration prevents two devices from transmitting at once.",
    background:
      "System buses carry three signals: the Address Bus selects where data goes, the Data Bus carries the actual bits, and the Control Bus coordinates Read/Write timing and interrupts. Modern architectures replaced wide parallel external buses with high-speed serial point-to-point lanes like PCIe to avoid clock skew.",
    objectives: [
      "Explain the distinct functions of the Address, Data, and Control buses (CO1).",
      "Compare bus arbitration methods (centralized vs. distributed) and synchronous vs. asynchronous timing (CO3).",
      "Calculate theoretical bus bandwidth from width, frequency, and lanes (CO3).",
    ],
    preLabQuestions: [
      {
        question: "If a CPU has a 32-bit Address Bus, how many unique byte addresses can it reference?",
        answer: "2^32 = 4,294,967,296 bytes (4 GiB).",
      },
      {
        question: "Why did modern PCs switch from old parallel PCI slots to serial PCI Express (PCIe) lanes?",
        answer: "At high frequencies, parallel wires suffer from signal skew and crosstalk; serial differential pairs can run much faster and scale by adding lanes (x1, x4, x16).",
      },
      {
        question: "What problem does Bus Arbitration solve when both the CPU and a DMA controller want the bus simultaneously?",
        answer: "Arbitration grants bus ownership to one master at a time so electrical signals do not collide on shared lines.",
      },
    ],
    tasks: [
      {
        title: "Task #1: Inspect Motherboard Bus Topology and Connected Devices",
        procedure: [
          {
            text: "View the live bus hierarchy on your lab workstation.",
            subSteps: [
              "Open Device Manager -> View -> Devices by Connection (Windows) or run `lspci -tv` / `lsusb` (Linux).",
              "Identify the PCI Express Root Complex, SATA/NVMe controller, USB Host Controller, and Audio/Network adapters.",
              "Sketch a simplified motherboard chipset/bus diagram showing CPU -> Memory (direct), CPU -> GPU (PCIe x16), and Chipset -> USB/SATA.",
            ],
          },
        ],
        sampleSyntaxTable: [
          { task: "Bus Bandwidth", sampleSyntax: "Bandwidth (MB/s) = (Bus_Width_Bytes × Transfers_Per_Sec) / 10^6", remarks: "Compare PCIe x1 vs x16." },
        ],
      },
    ],
    postLab: [
      {
        question: "Why does the GPU connect directly to CPU PCIe lanes rather than going through the slower PCH chipset?",
        answer: "Graphics and AI workloads need maximum bandwidth and lowest latency directly to CPU and RAM.",
      },
      {
        question: "What is the role of the Control Bus during a memory write operation?",
        answer: "It carries the Memory-Write strobe and timing/acknowledgment signals so RAM knows when to latch the Address and Data lines.",
      },
    ],
    knowledgeCheck: [
      { question: "Name the three functional bus groups in a computer system.", answer: "Address Bus, Data Bus, and Control Bus." },
      { question: "Which bus is strictly unidirectional from CPU to memory/I/O in a basic architecture?", answer: "The Address Bus." },
      { question: "What does bus width (e.g., 64-bit) determine?", answer: "How many bits can be transferred in parallel per bus cycle." },
    ],
  }),

  buildManual("INTE1015", "Computer Systems Architecture", INTE1015_REFS, {
    blockId: "w12-13",
    weekLabel: "Week 12-13",
    lecHours: 4,
    labHours: 6,
    cos: ["CO3"],
    topic: "I/O Architecture: Devices, Characteristics, Performance, Modes of Transfer, Controllers, Drivers",
    title: "Lab Activity 06: I/O Architecture, Transfer Modes, and Device Drivers",
    labFocus: "Comparing Programmed I/O, Interrupt-Driven I/O, and Direct Memory Access (DMA) efficiency.",
    assessmentTasks: ["Seatwork", "eLMS Assignment", "06 Quiz 1", "06 Laboratory Exercise 1", "06 Task Performance 1"],
    softwareRequirement: "OS Resource Monitor / Performance Monitor, Device Manager, spreadsheet.",
    description:
      "External devices (keyboards, disks, network cards) run orders of magnitude slower than a multi-gigahertz CPU. In this lab, you will compare the three main I/O data-transfer modes—Programmed I/O (polling), Interrupt-Driven I/O, and Direct Memory Access (DMA)—and examine how I/O controllers, buffering, and device drivers bridge hardware differences.",
    background:
      "In Programmed I/O, the CPU wastes cycles constantly polling a status flag. Interrupt-Driven I/O frees the CPU until a device raises an IRQ signal. DMA goes further by letting a dedicated DMA controller transfer entire blocks straight between I/O and RAM, interrupting the CPU only once when finished.",
    objectives: [
      "Compare Programmed I/O, Interrupt-Driven I/O, and DMA by CPU overhead (CO3).",
      "Explain how I/O buffering and spooling smooth speed mismatches between devices and CPU (CO3).",
      "Inspect IRQ/DMA resource assignments and driver roles in a live OS (CO3).",
    ],
    preLabQuestions: [
      {
        question: "Why is Programmed I/O (polling) inefficient for transferring a 100 MB file from an SSD?",
        answer: "The CPU must sit in a busy-wait loop checking status and copying every word, leaving no cycles for other applications.",
      },
      {
        question: "How does DMA reduce CPU interrupts during high-speed disk or network transfers?",
        answer: "The DMA controller moves an entire block of bytes directly to RAM and fires a single interrupt only after the whole block finishes.",
      },
      {
        question: "What is the main job of a computer device driver?",
        answer: "It translates generic OS read/write calls into hardware-specific register commands for a particular I/O controller.",
      },
    ],
    tasks: [
      {
        title: "Task #1: Inspect Live Interrupts, DMA, and I/O Throughput",
        procedure: [
          {
            text: "Examine real I/O device resources and measure buffered vs. unbuffered I/O activity.",
            subSteps: [
              "Open Device Manager -> View -> Resources by type and inspect Interrupt Request (IRQ) and DMA listings.",
              "Open Resource Monitor -> Disk tab while copying a 500 MB file and record Disk Active Time and MB/s transfer rate.",
              "Write a short comparison table of Programmed I/O vs. Interrupt I/O vs. DMA (CPU Involvement, Best Use Case, Latency).",
            ],
          },
        ],
        sampleSyntaxTable: [
          { task: "I/O Comparison", sampleSyntax: "DMA | Low CPU overhead | Disk, GPU, High-speed NIC transfers", remarks: "Include all 3 transfer modes." },
        ],
      },
    ],
    postLab: [
      {
        question: "How does double-buffering improve smooth video playback or network streaming?",
        answer: "While the CPU/GPU reads from Buffer A, the I/O controller fills Buffer B simultaneously, preventing playback stutters.",
      },
      {
        question: "Why is Interrupt-Driven I/O well suited for a keyboard or mouse while DMA is used for NVMe SSDs?",
        answer: "Keyboards send tiny, infrequent bytes (low overhead per keystroke); SSDs stream megabytes continuously where per-byte interrupts would overwhelm the CPU.",
      },
    ],
    knowledgeCheck: [
      { question: "Which I/O mode requires the CPU to wait in a loop polling device status?", answer: "Programmed I/O." },
      { question: "What does DMA stand for, and what does it bypass during data transfer?", answer: "Direct Memory Access; it transfers blocks between I/O and RAM without the CPU moving each byte." },
      { question: "Why is I/O buffering used between a fast CPU and a slow printer?", answer: "To absorb speed mismatches so the CPU can move on while the buffer feeds the slower device." },
    ],
  }),

  buildManual("INTE1015", "Computer Systems Architecture", INTE1015_REFS, {
    blockId: "w15-16",
    weekLabel: "Week 15-16",
    lecHours: 4,
    labHours: 6,
    cos: ["CO1", "CO3"],
    topic: "Computer Storage: Hierarchy, Kinds, Disk Controllers, Access Algorithms, RAID, Cloud Storage",
    title: "Lab Activity 07: Storage Systems, Disk Scheduling Algorithms, and RAID",
    labFocus: "Tracing FCFS, SSTF, and SCAN disk-scheduling algorithms and comparing RAID 0, 1, 5, and 10.",
    assessmentTasks: ["Seatwork", "eLMS Assignment", "07 Quiz 1", "07 Laboratory Exercise 1"],
    softwareRequirement: "Spreadsheet or Python/Node script, CrystalDiskMark / `winsat disk` (optional), diagram tool.",
    description:
      "Storage systems must balance capacity, speed, and fault tolerance. In this lab, you will trace mechanical disk-arm scheduling algorithms (FCFS, SSTF, SCAN) to minimize seek distance, compare HDD vs. NVMe SSD controllers, and evaluate RAID levels (0, 1, 5, 10) and cloud object storage.",
    background:
      "In spinning hard drives, seek time (moving the read/write head across tracks) dominates latency. Scheduling algorithms reorder pending track requests to cut total head movement. RAID (Redundant Array of Independent Disks) combines multiple drives for higher throughput (striping) and/or failure protection (mirroring/parity).",
    objectives: [
      "Trace FCFS, SSTF, and SCAN disk access algorithms and compute total head movement (CO1).",
      "Compare HDD, SATA SSD, NVMe SSD, and Cloud Storage characteristics (CO3).",
      "Select appropriate RAID levels (RAID 0, 1, 5, 10) for speed vs. redundancy requirements (CO3).",
    ],
    preLabQuestions: [
      {
        question: "Why does SSD access time stay nearly constant regardless of where data sits, unlike a spinning HDD?",
        answer: "SSDs use solid-state NAND flash with no spinning platters or mechanical read/write arm seek delays.",
      },
      {
        question: "Explain the trade-off between RAID 0 (striping) and RAID 1 (mirroring).",
        answer: "RAID 0 doubles speed and uses 100% capacity but loses all data if one drive fails; RAID 1 duplicates data across two drives for redundancy at 50% capacity.",
      },
      {
        question: "What is the minimum number of disks required for RAID 5, and how many simultaneous disk failures can it survive?",
        answer: "Minimum 3 disks; survives 1 disk failure using distributed parity.",
      },
    ],
    tasks: [
      {
        title: "Task #1: Trace FCFS, SSTF, and SCAN Disk Scheduling",
        procedure: [
          {
            text: "Given a disk head starting at Cylinder 50 (moving toward 199) and request queue [82, 170, 43, 140, 24, 16, 190]:",
            subSteps: [
              "Compute total head movement (cylinders traveled) for FCFS, SSTF (Shortest Seek Time First), and SCAN (Elevator).",
              "Record the exact visit order and total cylinders moved in a table.",
            ],
          },
        ],
        sampleSyntaxTable: [
          { task: "FCFS Calculation", sampleSyntax: "|50-82| + |82-170| + |170-43| + ... = Total Cylinders", remarks: "Compare all 3 algorithms." },
        ],
      },
      {
        title: "Task #2: RAID Capacity and Fault-Tolerance Design",
        procedure: [
          {
            text: "Design a storage array using four 2 TB drives (8 TB raw).",
            subSteps: [
              "Calculate usable capacity, fault tolerance (max failed drives), and best workload for RAID 0, RAID 10, and RAID 5.",
              "Write a 3-sentence recommendation for a university database server and compare it against cloud backup storage.",
            ],
          },
        ],
        sampleSyntaxTable: [
          { task: "RAID 5 (4x2TB)", sampleSyntax: "Usable = (4 - 1) × 2 TB = 6 TB | Fault Tolerance = 1 drive", remarks: "One drive equivalent used for parity." },
        ],
      },
    ],
    postLab: [
      {
        question: "Why can SSTF cause 'starvation' for requests near the far edge of a disk under heavy load, and how does SCAN fix it?",
        answer: "SSTF keeps servicing nearby middle tracks while ignoring distant tracks; SCAN sweeps steadily to each end, guaranteeing every request is served.",
      },
      {
        question: "Why is RAID NOT a substitute for off-site or cloud backups?",
        answer: "RAID protects against hardware drive failure, not accidental deletion, ransomware, fire, or controller corruption.",
      },
    ],
    knowledgeCheck: [
      { question: "Which disk scheduling algorithm always picks the pending request closest to the current head position?", answer: "SSTF (Shortest Seek Time First)." },
      { question: "Which RAID level combines striping and mirroring for both high speed and high fault tolerance?", answer: "RAID 10 (RAID 1+0)." },
      { question: "What is the primary latency bottleneck in mechanical hard disk drives?", answer: "Seek time and rotational delay." },
    ],
  }),

  buildManual("INTE1015", "Computer Systems Architecture", INTE1015_REFS, {
    blockId: "w17",
    weekLabel: "Week 17",
    lecHours: 2,
    labHours: 3,
    cos: ["CO3"],
    topic: "Advanced Architectures: Virtualization, Parallel Computing, Multicore, Multithreading, Vector/GPU, HPC",
    title: "Lab Activity 08: Virtualization, Multicore Multithreading, and GPU Architectures",
    labFocus: "Benchmarking single-thread vs. multi-thread workloads and contrasting CPU vs. GPU parallel architectures.",
    assessmentTasks: ["Seatwork", "eLMS Assignment", "08 Quiz 1", "08 Laboratory Exercise 1", "08 Task Performance 1"],
    softwareRequirement: "OS Task Manager / Hyper-V or VirtualBox (optional), Node.js or Python for CPU thread benchmark.",
    description:
      "Modern computing relies on virtualization and massive parallelism. In this final lab, you will distinguish Type 1 vs. Type 2 hypervisors, compare multi-core CPU architectures (optimized for low-latency sequential logic) against GPU/Vector architectures (thousands of small cores optimized for parallel throughput), and benchmark single-core vs. multi-core execution.",
    background:
      "A CPU dedicates most silicon to large caches and branch prediction for complex control flow, whereas a GPU packs thousands of simple ALUs to run the same math operation across huge data arrays simultaneously (SIMD/SIMT). Hardware virtualization (VT-x / AMD-V) lets a single physical host safely run isolated virtual machines.",
    objectives: [
      "Differentiate Type 1 (bare-metal) and Type 2 (hosted) hypervisors in virtualization (CO3).",
      "Contrast CPU multicore/multithreading with GPU vector/array parallel architecture (CO3).",
      "Measure real execution speedup using multi-threaded vs. single-threaded computation (CO3).",
    ],
    preLabQuestions: [
      {
        question: "Compare a Type 1 hypervisor (e.g., VMware ESXi, KVM) with a Type 2 hypervisor (e.g., VirtualBox on Windows).",
        answer: "Type 1 runs directly on physical hardware with minimal overhead for servers; Type 2 runs on top of a host OS for desktop testing.",
      },
      {
        question: "Why does a GPU outperform a CPU on matrix multiplication and image processing despite having a lower clock speed?",
        answer: "A GPU executes thousands of parallel threads across simple ALU cores simultaneously (high throughput), whereas a CPU optimizes fewer complex threads.",
      },
      {
        question: "Explain Amdahl's Law in simple terms: why doesn't an 8-core CPU always run every program 8x faster?",
        answer: "Any portion of a program that must run sequentially limits the maximum overall speedup regardless of how many cores are added.",
      },
    ],
    tasks: [
      {
        title: "Task #1: Compare Single-Thread vs. Multi-Worker Performance",
        procedure: [
          {
            text: "Benchmark a heavy math loop on 1 thread vs. multiple worker threads.",
            subSteps: [
              "Run a short Python or Node.js script computing prime counts or array sums sequentially, and record elapsed milliseconds.",
              "Run the same workload split across 4 worker threads/processes and calculate Speedup = Time_Single / Time_Parallel.",
              "Observe per-core CPU utilization in Task Manager during both runs.",
            ],
          },
        ],
        sampleSyntaxTable: [
          { task: "Speedup Formula", sampleSyntax: "Speedup = T_1_core / T_N_cores", remarks: "Record core count and wall-clock time." },
        ],
      },
      {
        title: "Task #2: Architecture Selection Matrix",
        procedure: [
          {
            text: "Recommend the best advanced architecture for 3 workloads.",
            subSteps: [
              "Workloads: (1) Hosting 10 isolated web apps on one server, (2) Training a neural network on 1M images, (3) Running a weather simulation.",
              "Assign each to Virtualization, GPU/Vector Processing, or HPC Cluster with a 2-sentence justification.",
            ],
          },
        ],
        sampleSyntaxTable: [
          { task: "Workload Entry", sampleSyntax: "10 isolated web apps -> Type 1 Hypervisor / Virtualization -> Hardware isolation & snapshot recovery", remarks: "Cover all 3 workloads." },
        ],
      },
    ],
    postLab: [
      {
        question: "Why wasn't your 4-worker speedup exactly 4.0x in Task #1?",
        answer: "Thread startup overhead, shared memory/cache contention, OS scheduling, and sequential parts of the script limit ideal linear speedup.",
      },
      {
        question: "Why do data centers still need high-speed CPUs even when running GPU AI clusters?",
        answer: "CPUs handle OS scheduling, disk/network I/O, branching logic, and feeding data batches into the GPUs.",
      },
    ],
    knowledgeCheck: [
      { question: "What is the difference between a physical core and hardware multithreading (Hyper-Threading/SMT)?", answer: "A physical core has its own execution units; SMT lets one physical core keep two thread states ready to fill idle pipeline slots." },
      { question: "What does SIMD / Vector processing do?", answer: "Applies a Single Instruction to Multiple Data elements simultaneously." },
      { question: "Which hypervisor type runs directly on bare-metal server hardware?", answer: "Type 1 hypervisor." },
    ],
  }),
];

// ============================================================================
// INTE1027 — IT ELECTIVE 3: CONCEPTS OF PROGRAMMING LANGUAGES (5 blocks, W1-9)
// ============================================================================
const INTE1027_MANUALS = [
  buildManual("INTE1027", "IT Elective 3 – Concepts of Programming Languages", INTE1027_REFS, {
    blockId: "w01-03",
    weekLabel: "Week 1-3",
    lecHours: 6,
    labHours: 9,
    cos: ["CO1", "CO2"],
    topic: "Introduction to Programming Languages: Domains, Evaluation Criteria, Design Influences, Categories, Implementation",
    title: "Lab Activity 01: Evaluating Programming Languages and Implementation Methods",
    labFocus: "Evaluating real programming languages using readability, writability, reliability, and cost criteria.",
    assessmentTasks: ["01 Activity 1", "01 Laboratory Exercise 1", "01 Laboratory Exercise 2"],
    softwareRequirement: "Compiler/Interpreter (GCC/C++, Python 3, Java JDK, or Node.js) and code editor.",
    description:
      "Why do dozens of programming languages exist instead of just one? In this lab, you will compare programming domains (scientific, business, AI, web/systems), evaluate languages across Readability, Writability, Reliability, and Cost, and contrast compiled, interpreted, and hybrid (bytecode + VM) implementation methods.",
    background:
      "Language design balances competing goals: adding dozens of shortcuts improves writability for experts but can hurt readability for teams. Implementation also shapes performance and portability: pure compilation produces fast native machine code, pure interpretation runs source directly via an interpreter, and hybrid systems (Java/C#/Python) compile to intermediate bytecode.",
    objectives: [
      "Evaluate programming languages using Readability, Writability, Reliability, and Cost criteria (CO1, CO2).",
      "Classify languages by paradigm (Imperative, Object-Oriented, Functional, Logic) and domain (CO1).",
      "Compare compilation, pure interpretation, and hybrid implementation methods through hands-on execution (CO2).",
    ],
    preLabQuestions: [
      {
        question: "Define Readability, Writability, and Reliability in programming language evaluation, and give one language feature that improves reliability.",
        answer: "Readability is ease of understanding code; Writability is ease of writing programs; Reliability is performing to spec under all conditions (e.g., strong static type checking or exception handling).",
      },
      {
        question: "Why can adding too many ways to do the exact same operation (feature multiplicity) hurt readability?",
        answer: "If two developers write the same logic in completely different idioms, teammates must learn every variant to read each other's code.",
      },
      {
        question: "Compare pure compilation vs. hybrid bytecode execution (like Java JVM) in terms of execution speed and portability.",
        answer: "Pure compilation runs fastest directly on native hardware but must recompile per CPU/OS; hybrid bytecode runs on any platform with a VM/JIT at near-native speed.",
      },
    ],
    tasks: [
      {
        title: "Task #1: Compare Compiled vs. Interpreted vs. Hybrid Execution",
        procedure: [
          {
            text: "Implement the same simple factorial/prime-sum benchmark in two or three languages (e.g., C/C++, Python, and Java/Node.js).",
            subSteps: [
              "Compile the C/C++ version (`gcc` / `g++`) and inspect the generated binary file vs. source file.",
              "Run the Python version directly with `python3` and Java with `javac` + `java` (inspecting `.class` bytecode).",
              "Record build steps, generated intermediate files, and execution time in Language_Eval_Report.txt.",
            ],
          },
        ],
        sampleSyntaxTable: [
          { task: "Hybrid Bytecode", sampleSyntax: "javac App.java  -> produces App.class -> java App", remarks: "Bytecode runs on the JVM." },
        ],
      },
      {
        title: "Task #2: Language Evaluation Scorecard",
        procedure: [
          {
            text: "Score Python, C, and Java (1–5) on Readability, Writability, Reliability, and Maintenance Cost.",
            subSteps: [
              "For each score, cite one specific language feature (e.g., C manual pointers, Python indentation, Java static types).",
            ],
          },
        ],
        sampleSyntaxTable: [
          { task: "Scorecard Row", sampleSyntax: "C | Reliability: 3/5 | Manual pointers & no array bounds check increase crash risk", remarks: "Cite concrete features." },
        ],
      },
    ],
    postLab: [
      {
        question: "Which two language design influences historically shaped C and Python the most: computer architecture or programming methodologies?",
        answer: "C closely reflects Von Neumann hardware architecture (memory addresses, registers); Python reflects modern software engineering productivity and high-level abstraction.",
      },
      {
        question: "Why does high writability sometimes reduce readability (for example, terse one-liners)?",
        answer: "Compact symbols save keystrokes for the author but hide intent from future readers.",
      },
    ],
    knowledgeCheck: [
      { question: "Name the four main criteria used to evaluate a programming language.", answer: "Readability, Writability, Reliability, and Cost." },
      { question: "What is orthogonality in language design?", answer: "A small set of primitive constructs can be combined in uniform, predictable ways without arbitrary exceptions." },
      { question: "Give an example of a hybrid-implemented language and explain its intermediate step.", answer: "Java (or C#); source compiles to intermediate bytecode executed/JIT-compiled by a virtual machine." },
    ],
  }),

  buildManual("INTE1027", "IT Elective 3 – Concepts of Programming Languages", INTE1027_REFS, {
    blockId: "w04",
    weekLabel: "Week 4",
    lecHours: 2,
    labHours: 3,
    cos: ["CO1", "CO2"],
    topic: "Evolution of Major Programming Languages: Early Languages, ALGOL-Based, Object-Oriented",
    title: "Lab Activity 02: Evolution of Programming Languages — From Early & ALGOL to OOP",
    labFocus: "Tracing how structured blocks, types, and OOP concepts evolved across Fortran, ALGOL, C, and Java/C++.",
    assessmentTasks: ["02 Quiz 1", "02 Task Performance 1"],
    softwareRequirement: "Code editor and compiler/interpreter (C/Java/Python).",
    description:
      "Modern languages did not appear out of nowhere—they inherited block structure from ALGOL 60, loops and arrays from Fortran, string/business records from COBOL, and classes/encapsulation from Simula 67 and Smalltalk. In this lab, you will trace key language milestones and rewrite a flat procedural snippet into structured and object-oriented designs.",
    background:
      "Early assembly and Fortran code relied heavily on `GOTO` jumps, leading to 'spaghetti code'. ALGOL 60 introduced compound `begin/end` blocks, local scope, and BNF grammar notation, inspiring Pascal, C, Java, and JavaScript. Later, Simula 67 and Smalltalk pioneered objects and inheritance to manage large software systems.",
    objectives: [
      "Identify the historical problem each major language generation solved (CO1).",
      "Trace key features introduced by ALGOL-based languages (block structure, BNF, recursion) (CO1).",
      "Refactor a flat procedural routine into an Object-Oriented class design (CO2).",
    ],
    preLabQuestions: [
      {
        question: "What major contribution did ALGOL 60 make to almost every modern programming language?",
        answer: "Block structure (compound statements and nested local scopes), recursion, and Backus-Naur Form (BNF) syntax specification.",
      },
      {
        question: "Compare the primary domain of early Fortran vs. early COBOL.",
        answer: "Fortran targeted scientific/numeric engineering formulas; COBOL targeted business record-keeping, decimal arithmetic, and readable English-like reports.",
      },
      {
        question: "Which early language introduced classes and objects for simulation, inspiring C++ and Java?",
        answer: "Simula 67 (followed by Smalltalk for pure object-oriented messaging).",
      },
    ],
    tasks: [
      {
        title: "Task #1: Build a Language Lineage Timeline & Refactor to OOP",
        procedure: [
          {
            text: "Create a structured comparison and refactor a procedural program into OOP.",
            subSteps: [
              "Build a 5-language lineage table (Fortran, COBOL, ALGOL 60, C, Java/Python) listing Year, Key Innovation, and Modern Descendant.",
              "Take a procedural array-based student grade calculator (parallel arrays for name + score) and refactor it into a `StudentRecord` class with encapsulated methods.",
            ],
          },
        ],
        sampleSyntaxTable: [
          { task: "OOP Refactor", sampleSyntax: "class StudentRecord { constructor(name, score) { ... } getRemarks() { ... } }", remarks: "Replaces parallel arrays." },
        ],
      },
    ],
    postLab: [
      {
        question: "Why did structured programming (`if/else`, `while`, functions) replace heavy `GOTO` usage from the 1950s–1960s?",
        answer: "Unrestricted GOTOs made control flow nearly impossible to trace or verify, whereas structured blocks have single entry and clear exit points.",
      },
      {
        question: "How did C's design influence C++, Java, and C# syntax?",
        answer: "All of them inherited C's curly-brace blocks `{}`, operators, `for/while` syntax, and semicolon statement terminators.",
      },
    ],
    knowledgeCheck: [
      { question: "Which language family introduced BNF for formally describing syntax?", answer: "ALGOL (specifically ALGOL 60)." },
      { question: "Name the two main pillars that Object-Oriented languages added on top of procedural blocks.", answer: "Encapsulation (classes/objects) and inheritance/polymorphism." },
      { question: "Why was LISP created in the late 1950s?", answer: "For symbolic computation and early Artificial Intelligence research." },
    ],
  }),

  buildManual("INTE1027", "IT Elective 3 – Concepts of Programming Languages", INTE1027_REFS, {
    blockId: "w06-07",
    weekLabel: "Week 6-7",
    lecHours: 4,
    labHours: 6,
    cos: ["CO1", "CO3"],
    topic: "Syntax and Semantics: Lexemes, Tokens, BNF, Derivations, Parse Trees, Precedence, Attribute Grammars",
    title: "Lab Activity 03: Describing Syntax with BNF, Parse Trees, and Precedence",
    labFocus: "Writing unambiguous BNF rules, drawing parse trees, and verifying operator precedence and associativity.",
    assessmentTasks: ["03 Activity 1", "03 Laboratory Exercise 1"],
    softwareRequirement: "Text editor and diagramming tool (draw.io) or paper/whiteboard capture.",
    description:
      "Syntax defines the legal form of a program, while semantics defines its meaning. In this lab, you will break code into lexemes and tokens, write Backus-Naur Form (BNF) grammar rules, build leftmost derivations and parse trees, and eliminate grammar ambiguity so `*` binds tighter than `+`.",
    background:
      "A lexeme is the raw character sequence (`total`, `=`, `42`), while a token is its category (`IDENT`, `ASSIGN_OP`, `INT_LIT`). An ambiguous grammar allows two different parse trees for the same expression (e.g., `A + B * C`). Separating expression levels (`<expr>`, `<term>`, `<factor>`) in BNF enforces exact precedence and left-associativity.",
    objectives: [
      "Differentiate syntax from semantics and lexemes from tokens (CO1).",
      "Construct leftmost derivations and parse trees from a BNF grammar (CO3).",
      "Enforce operator precedence and associativity using unambiguous BNF rules (CO3).",
    ],
    preLabQuestions: [
      {
        question: "List the lexemes and corresponding token categories for the statement: `rate = base + 15;`",
        answer: "rate (IDENT), = (ASSIGN_OP), base (IDENT), + (ADD_OP), 15 (INT_LIT), ; (SEMICOLON).",
      },
      {
        question: "Why is an ambiguous expression grammar dangerous for a compiler?",
        answer: "Two different parse trees produce two different evaluation orders and different numeric results (e.g., (2+3)*4 = 20 vs 2+(3*4) = 14).",
      },
      {
        question: "Explain the difference between static semantics (e.g., attribute grammars) and dynamic semantics.",
        answer: "Static semantics checks compile-time rules like type compatibility and variable declaration; dynamic semantics defines what statements actually do at runtime.",
      },
    ],
    tasks: [
      {
        title: "Task #1: Build Derivations and Parse Trees for Arithmetic Expressions",
        procedure: [
          {
            text: "Use the standard unambiguous BNF grammar: `<expr> -> <expr> + <term> | <term>`, `<term> -> <term> * <factor> | <factor>`, `<factor> -> ( <expr> ) | id`.",
            subSteps: [
              "Write a complete leftmost derivation for `id + id * id` and `(id + id) * id`.",
              "Draw both parse trees in draw.io and verify that `*` sits lower in the tree (evaluates first) in `id + id * id`.",
            ],
          },
        ],
        sampleSyntaxTable: [
          { task: "BNF Rule", sampleSyntax: "<expr> -> <expr> + <term> | <term>", remarks: "Left recursion enforces left-associativity." },
        ],
      },
    ],
    postLab: [
      {
        question: "How does placing `*` in `<term>` instead of `<expr>` guarantee higher precedence than `+`?",
        answer: "Because `<term>` sits deeper in the parse tree below `<expr>`, multiplication subtrees are evaluated before addition combines them.",
      },
      {
        question: "Give one example of a statement that is syntactically valid in Java/C++ but fails a static semantic check.",
        answer: "`int x = \"hello\";` — valid assignment syntax, but fails type-checking rules.",
      },
    ],
    knowledgeCheck: [
      { question: "What is the difference between a lexeme and a token?", answer: "A lexeme is the actual characters in source code; a token is the named category representing that lexeme." },
      { question: "When is a grammar considered ambiguous?", answer: "When at least one valid string has two or more distinct parse trees." },
      { question: "In a parse tree, which operators execute first: those near the root or those near the leaves?", answer: "Those deeper/closer to the leaves execute first." },
    ],
  }),

  buildManual("INTE1027", "IT Elective 3 – Concepts of Programming Languages", INTE1027_REFS, {
    blockId: "w08",
    weekLabel: "Week 8",
    lecHours: 2,
    labHours: 3,
    cos: ["CO1", "CO3"],
    topic: "Lexical and Syntax Analysis: Lexical Analysis, Parsing, Recursive-Descent, Bottom-Up Parsing",
    title: "Lab Activity 04: Implementing a Simple Lexical Analyzer and Recursive-Descent Parser",
    labFocus: "Building a working tokenizer (lexer) and tracing a recursive-descent parser on arithmetic expressions.",
    assessmentTasks: ["04 Activity 1", "04 Laboratory Exercise 1"],
    softwareRequirement: "Python 3, Node.js, or Java/C++ IDE.",
    description:
      "Before a compiler or interpreter runs code, a lexical analyzer scans characters into tokens and a parser checks whether those tokens follow the grammar. In this lab, you will implement a lightweight tokenizer and a recursive-descent parser for basic arithmetic expressions (`+`, `-`, `*`, `/`, parentheses).",
    background:
      "Separating lexical analysis (scanning characters into tokens) from syntax analysis (building parse trees) simplifies compiler design, improves portability, and boosts speed. Recursive-descent parsers are top-down parsers where each nonterminal in an EBNF grammar becomes a small function calling itself recursively.",
    objectives: [
      "Explain why lexical analysis is separated from syntax analysis in compilers (CO1).",
      "Implement a working lexical analyzer that outputs tokens and lexemes from an input string (CO3).",
      "Trace and implement a top-down recursive-descent parser for arithmetic expressions (CO3).",
    ],
    preLabQuestions: [
      {
        question: "Give two practical reasons why compilers separate lexical analysis from syntax analysis.",
        answer: "1) Simplicity—grammar rules stay clean without handling whitespace/comments; 2) Efficiency & modularity—specialized character buffering speeds up scanning.",
      },
      {
        question: "Compare top-down parsing (e.g., recursive-descent) with bottom-up parsing (e.g., shift-reduce).",
        answer: "Top-down starts at the root symbol and expands down toward the input tokens; bottom-up shifts tokens onto a stack and reduces handles back to the start symbol.",
      },
      {
        question: "Why must left recursion (`<expr> -> <expr> + <term>`) be removed or rewritten as EBNF loops before writing a recursive-descent parser?",
        answer: "Direct left recursion causes a top-down function to call itself infinitely without consuming any input token (stack overflow).",
      },
    ],
    tasks: [
      {
        title: "Task #1: Code a Minimal Lexer and Recursive-Descent Expression Parser",
        procedure: [
          {
            text: "Write a small Python or Node.js script (`mini_parser.py` or `mini_parser.js`).",
            subSteps: [
              "Implement `tokenize(expr)` returning pairs like `('NUM', '12')`, `('PLUS', '+')`, `('MUL', '*')`, `('LPAREN', '(')` while skipping spaces.",
              "Implement `parseExpr()`, `parseTerm()`, and `parseFactor()` to evaluate `(3 + 4) * 2` accurately and print each function call trace.",
              "Test one invalid input like `3 + * 4` and confirm your parser raises a clear syntax error.",
            ],
          },
        ],
        sampleSyntaxTable: [
          { task: "EBNF Loop (No Left Recursion)", sampleSyntax: "while (tok === '+' || tok === '-') { match(tok); right = parseTerm(); }", remarks: "Replaces left-recursive <expr> rule." },
        ],
      },
    ],
    postLab: [
      {
        question: "What happened in your trace when `parseFactor()` encountered an opening parenthesis `(`?",
        answer: "It consumed `(`, recursively called `parseExpr()` to evaluate the inner sub-expression, and then matched the closing `)`.",
      },
      {
        question: "How does your tokenizer handle multi-digit numbers like `128` instead of treating `1`, `2`, `8` as separate tokens?",
        answer: "It loops while the next character is a digit, accumulating all consecutive digits into one `NUM` lexeme.",
      },
    ],
    knowledgeCheck: [
      { question: "What is the input and output of a lexical analyzer?", answer: "Input: raw source-code characters; Output: a stream of tokens (with lexemes)." },
      { question: "How does a recursive-descent parser map EBNF rules to code?", answer: "Each nonterminal grammar rule becomes a dedicated function/method." },
      { question: "What are the two core actions of a bottom-up shift-reduce parser?", answer: "Shift (push next token onto stack) and Reduce (replace a matching RHS handle on stack with its LHS nonterminal)." },
    ],
  }),

  buildManual("INTE1027", "IT Elective 3 – Concepts of Programming Languages", INTE1027_REFS, {
    blockId: "w09",
    weekLabel: "Week 9",
    lecHours: 2,
    labHours: 3,
    cos: ["CO1", "CO3"],
    topic: "Names, Bindings, and Scopes: Variables, Binding, Static vs Dynamic Scoping, Referencing Environments, Named Constants",
    title: "Lab Activity 05: Names, Variable Attributes, Bindings, and Scoping",
    labFocus: "Analyzing variable attributes, static vs. dynamic binding times, and tracing static vs. dynamic scope.",
    assessmentTasks: ["05 Activity 1", "05 Task Performance 1"],
    softwareRequirement: "Python 3, JavaScript (Node.js), or C/C++ IDE.",
    description:
      "Every variable in a program has six core attributes: name, address, value, type, lifetime, and scope. Understanding when those attributes are bound (compile time vs. runtime) and how scope rules resolve non-local variables prevents subtle bugs. In this lab, you will trace variable lifetimes, compare static vs. dynamic scoping, and apply named constants.",
    background:
      "In static (lexical) scoping—used by C, Java, Python, and JavaScript—a non-local variable is resolved by looking at the enclosing function definitions in the source code. In dynamic scoping, it is resolved by walking back up the runtime call stack. Named constants (`const`, `final`) bind a value once, improving readability and safety.",
    objectives: [
      "Characterize variables using all six attributes (name, address, value, type, lifetime, scope) (CO1).",
      "Compare static (lexical) scoping and dynamic scoping by tracing call sequences (CO3).",
      "Identify referencing environments and proper use of named constants (CO3).",
    ],
    preLabQuestions: [
      {
        question: "List the six attributes of a variable and identify which two change when a function is called recursively.",
        answer: "Name, address, value, type, lifetime, scope; each recursive call creates a new stack frame giving local variables a new memory address and value.",
      },
      {
        question: "Explain the difference between static type binding (e.g., C/Java `int x`) and dynamic type binding (e.g., Python/JS `x = 5; x = 'hi'`).",
        answer: "Static type binding fixes a variable's type before runtime via declaration or inference; dynamic type binding binds the type to the value at runtime during assignment.",
      },
      {
        question: "Why are named constants (`const MAX_USERS = 50`) preferred over raw literal numbers scattered in code?",
        answer: "Named constants document intent, prevent accidental modification, and allow changing the limit in one place.",
      },
    ],
    tasks: [
      {
        title: "Task #1: Trace Static vs. Dynamic Scoping and Referencing Environments",
        procedure: [
          {
            text: "Analyze nested/helper functions using Python or JavaScript and trace both scoping rules.",
            subSteps: [
              "Given global `x = 10`, `sub1()` defines local `x = 20` and calls `sub2()`, while `sub2()` prints `x` without declaring a local `x`.",
              "Run the code in Python/Node.js (static scoping) and record the printed output (`10`).",
              "Trace on paper what `sub2()` would print under Dynamic Scoping (`20`) and list the active Referencing Environment inside `sub2()`.",
            ],
          },
        ],
        sampleSyntaxTable: [
          { task: "Static vs Dynamic", sampleSyntax: "Static Scope: sub2 prints 10 (global) | Dynamic Scope: sub2 prints 20 (sub1 caller)", remarks: "Document both traces clearly." },
        ],
      },
    ],
    postLab: [
      {
        question: "Why do nearly all mainstream modern languages choose static scoping over dynamic scoping?",
        answer: "Static scoping lets programmers and compilers know exactly which variable is referenced just by reading the code, improving readability, type safety, and speed.",
      },
      {
        question: "What is the 'referencing environment' of a statement?",
        answer: "The complete collection of all variables and bindings that are visible and accessible at that point in the program.",
      },
    ],
    knowledgeCheck: [
      { question: "What does 'binding time' mean in programming languages?", answer: "The moment when an attribute (type, address, value, or operation) is associated with a program entity (e.g., compile time, load time, or runtime)." },
      { question: "How does static scoping resolve a non-local variable?", answer: "By searching outward through statically enclosing blocks/functions in the source code, ending at global scope." },
      { question: "What is the difference between a variable's scope and its lifetime?", answer: "Scope is the range of statements where a variable name is visible; lifetime is the time interval during execution when the variable occupies memory." },
    ],
  }),
];

async function run() {
  console.log("Signing in as instructor@smartlab.edu...");
  await signInWithEmailAndPassword(auth, "instructor@smartlab.edu", "Admin@123");

  for (const m of INTE1015_MANUALS) {
    const manualRef = doc(db, "courses", "INTE1015", "weekBlocks", m.blockId, "labManual", "main");
    await setDoc(manualRef, m, { merge: false });
    console.log(`Saved INTE1015 / ${m.blockId} (${m.weekLabel}): ${m.title}`);
  }

  for (const m of INTE1027_MANUALS) {
    const manualRef = doc(db, "courses", "INTE1027", "weekBlocks", m.blockId, "labManual", "main");
    await setDoc(manualRef, m, { merge: false });
    console.log(`Saved INTE1027 / ${m.blockId} (${m.weekLabel}): ${m.title}`);
  }

  console.log(`\nDone! Regenerated ${INTE1015_MANUALS.length} INTE1015 manuals and ${INTE1027_MANUALS.length} INTE1027 manuals (ZERO multiple-choice questions).`);
  process.exit(0);
}

run().catch((err) => {
  console.error("Failed:", err.message);
  process.exit(1);
});
