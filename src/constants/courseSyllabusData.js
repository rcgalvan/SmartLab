/**
 * Official STI West Negros University - CICT Syllabus Course Content & Week-Blocks Catalog
 * Authoritative data model for SmartLab:
 * courses/{code}: code, title, units, prerequisite
 * courses/{code}/weekBlocks/{blockId}: order, weekLabel, weekStart, weekEnd, topic, subtopics[], cos[], lecHours, labHours, assessmentTasks[]
 * courses/{code}/weekBlocks/{blockId}/labManual/main: labFocus, preLab, inLab, postLab, status, updatedAt, uniquenessFlag
 */

export const COURSES_DATA = [
  // ==========================================================================
  // 1. INTE1015: Computer Systems Architecture
  // ==========================================================================
  {
    code: "INTE1015",
    title: "Computer Systems Architecture",
    units: "2 units lec, 1 unit lab",
    prerequisite: "Computer Programming 2",
    description: "Study of the evolution of computer architecture and factors influencing the design of hardware and software elements of computer systems.",
    weekBlocks: [
      {
        blockId: "w01-02",
        order: 1,
        weekLabel: "Week 1-2",
        weekStart: 1,
        weekEnd: 2,
        topic: "Architecture Basics",
        subtopics: ["Computer Systems", "Computer System Elements", "Classification of Computers", "Computer Operations", "Moore's Law", "Architecture Complexity"],
        cos: ["CO1"],
        lecHours: 4,
        labHours: 6,
        assessmentTasks: ["Seatwork", "eLMS Assignment01 Quiz 1", "01 Laboratory Exercise 1"],
        labFocus: "Von Neumann architectural tracing and CPU clock frequency vs transistor density Moore's Law benchmarking",
      },
      {
        blockId: "w03-04",
        order: 2,
        weekLabel: "Week 3-4",
        weekStart: 3,
        weekEnd: 4,
        topic: "Data Formats",
        subtopics: ["Classifications of Data", "Internal Computer Data", "Data Compression"],
        cos: ["CO2"],
        lecHours: 4,
        labHours: 6,
        assessmentTasks: ["Seatwork", "eLMS Assignment02 Quiz 1", "02 Laboratory Exercise 1", "02 Task Performance 1"],
        labFocus: "IEEE-754 binary floating-point conversion and Run-Length/Huffman data compression benchmarking",
      },
      {
        blockId: "w06-07",
        order: 3,
        weekLabel: "Week 6-7",
        weekStart: 6,
        weekEnd: 7,
        topic: "Hardware Architecture",
        subtopics: ["Generations & Advancements", "Microprocessor Components", "Registers", "CPU Architecture", "Instruction Set Architecture", "Microprocessor Operations"],
        cos: ["CO3"],
        lecHours: 4,
        labHours: 6,
        assessmentTasks: ["Seatwork", "eLMS Assignment03 Quiz 1", "03 Laboratory Exercise 1"],
        labFocus: "Assembly register tracing and 5-stage pipeline instruction hazard analysis",
      },
      {
        blockId: "w08-09",
        order: 4,
        weekLabel: "Week 8-9",
        weekStart: 8,
        weekEnd: 9,
        topic: "Memory",
        subtopics: ["Memory Characteristics", "Semiconductor Memory", "RAM & ROM", "Memory Hierarchy", "Memory Partitioning"],
        cos: ["CO1", "CO3"],
        lecHours: 4,
        labHours: 6,
        assessmentTasks: ["Seatwork", "eLMS Assignment04 Quiz 1", "04 Laboratory Exercise 1", "04 Task Performance 1"],
        labFocus: "Hierarchical memory latency benchmark measuring L1/L2/L3 cache hit/miss penalties and RAM access times",
      },
      {
        blockId: "w11",
        order: 5,
        weekLabel: "Week 11",
        weekStart: 11,
        weekEnd: 11,
        topic: "Computer Bus",
        subtopics: ["Methods of Data Transmission", "Bus Communications Protocols", "Bus Arbitration", "Bus Characteristics", "Motherboard Chipset", "Computer Bus Technologies"],
        cos: ["CO1", "CO3"],
        lecHours: 2,
        labHours: 3,
        assessmentTasks: ["Seatwork", "eLMS Assignment", "05 Quiz 1", "05 Laboratory Exercise 1"],
        labFocus: "PCIe and USB transmission bus bandwidth calculation and daisy-chain arbitration simulation",
      },
      {
        blockId: "w12-13",
        order: 6,
        weekLabel: "Week 12-13",
        weekStart: 12,
        weekEnd: 13,
        topic: "I/O Architecture",
        subtopics: ["I/O Devices", "I/O Characteristics", "I/O Performance", "Modes of I/O Data Transfer", "I/O Controllers", "Computer Drivers"],
        cos: ["CO3"],
        lecHours: 4,
        labHours: 6,
        assessmentTasks: ["Seatwork", "eLMS Assignment06 Quiz 1", "06 Laboratory Exercise 1", "06 Task Performance 1"],
        labFocus: "Programmed I/O vs Interrupt-Driven I/O vs DMA throughput comparison and driver ring buffer profiling",
      },
      {
        blockId: "w15-16",
        order: 7,
        weekLabel: "Week 15-16",
        weekStart: 15,
        weekEnd: 16,
        topic: "Computer Storage",
        subtopics: ["Hierarchy of Storage", "Kinds of Storage", "Disk Controllers", "Performance Enhancements", "Storage Access Algorithms", "Disk Arrays", "Cloud Storage Technology"],
        cos: ["CO1", "CO3"],
        lecHours: 4,
        labHours: 6,
        assessmentTasks: ["Seatwork", "eLMS Assignment07 Quiz 1", "07 Laboratory Exercise 1"],
        labFocus: "Disk scheduling algorithm simulation (FCFS, SSTF, SCAN, C-LOOK) and RAID 0/1/5 fault tolerance calculation",
      },
      {
        blockId: "w17",
        order: 8,
        weekLabel: "Week 17",
        weekStart: 17,
        weekEnd: 17,
        topic: "Advanced Architectures",
        subtopics: ["Virtualization", "Parallel Computing", "Multiprocessor and Multicore Systems", "Multithreading", "Vector/Array Processing", "High Performance Computing", "GPU Architecture"],
        cos: ["CO3"],
        lecHours: 2,
        labHours: 3,
        assessmentTasks: ["Seatwork", "eLMS Assignment08 Quiz 1", "08 Laboratory Exercise 1", "08 Task Performance 1"],
        labFocus: "OpenMP multicore CPU parallel thread scaling vs SIMD array processing speedup benchmark",
      },
    ],
  },

  // ==========================================================================
  // 2. INTE1019: IT Elective 2 – Enterprise Architecture
  // ==========================================================================
  {
    code: "INTE1019",
    title: "IT Elective 2 – Enterprise Architecture",
    units: "2 units lec, 1 unit lab",
    prerequisite: "None",
    description: "Study of enterprise architecture frameworks, modeling languages, and strategic transformation methodologies.",
    weekBlocks: [
      {
        blockId: "w01-02",
        order: 1,
        weekLabel: "Week 1-2",
        weekStart: 1,
        weekEnd: 2,
        topic: "Intro to EA",
        subtopics: ["Symbolic Models", "Semantic Models", "EA Governance", "ArchiMate Framework"],
        cos: ["CO1"],
        lecHours: 4,
        labHours: 6,
        assessmentTasks: ["01 Seatwork 1", "01 Laboratory Exercise 1"],
        labFocus: "Constructing an initial ArchiMate 3.1 core metamodel connecting business motivation to governance roles",
      },
      {
        blockId: "w03-04",
        order: 2,
        weekLabel: "Week 3-4",
        weekStart: 3,
        weekEnd: 4,
        topic: "EA Frameworks",
        subtopics: ["Zachman Framework", "TOGAF Architecture Development Method", "OMG Model Driven Architecture (MDA)"],
        cos: ["CO1", "CO2"],
        lecHours: 4,
        labHours: 6,
        assessmentTasks: ["02 Quiz 1", "02 Laboratory Exercise 1"],
        labFocus: "Mapping enterprise university systems into a 6x6 Zachman matrix and drafting a TOGAF ADM Phase A Statement of Work",
      },
      {
        blockId: "w06-07",
        order: 3,
        weekLabel: "Week 6-7",
        weekStart: 6,
        weekEnd: 7,
        topic: "EA Languages",
        subtopics: ["BPMN", "UML", "ADL"],
        cos: ["CO2"],
        lecHours: 4,
        labHours: 6,
        assessmentTasks: ["03 Seatwork 1", "03 Laboratory Exercise 1"],
        labFocus: "End-to-end BPMN 2.0 executable business process modeling with parallel swimlanes and UML component wiring",
      },
      {
        blockId: "w08-09",
        order: 4,
        weekLabel: "Week 8-9",
        weekStart: 8,
        weekEnd: 9,
        topic: "EA Layer Concepts",
        subtopics: ["Motivation", "Strategy", "Business", "Application", "Technology and Physical", "Migration"],
        cos: ["CO2", "CO3"],
        lecHours: 4,
        labHours: 6,
        assessmentTasks: ["04 Quiz 1", "04 Laboratory Exercise 1"],
        labFocus: "Cross-layer traceability mapping: linking strategic goals through business services to AWS cloud physical infrastructure",
      },
      {
        blockId: "w11-12",
        order: 5,
        weekLabel: "Week 11-12",
        weekStart: 11,
        weekEnd: 12,
        topic: "EA Modeling Process",
        subtopics: ["Architecture Transformation", "Modeling Activities", "Modeling Actions", "Model Quality Assurance"],
        cos: ["CO3"],
        lecHours: 4,
        labHours: 6,
        assessmentTasks: ["05 Seatwork 1", "05 Laboratory Exercise 1"],
        labFocus: "Baseline-to-target enterprise transformation modeling with gap analysis and migration work packages",
      },
      {
        blockId: "w13",
        order: 6,
        weekLabel: "Week 13",
        weekStart: 13,
        weekEnd: 13,
        topic: "EA Modeling Guidelines",
        subtopics: ["Fundamental Guidelines", "Model Readability", "Model Usability", "Viewpoint Simplicity"],
        cos: ["CO2", "CO3"],
        lecHours: 2,
        labHours: 3,
        assessmentTasks: ["06 Quiz 1", "06 Laboratory Exercise 1"],
        labFocus: "Auditing and refactoring cluttered enterprise architecture diagrams using visual readability and cognitive load guidelines",
      },
      {
        blockId: "w15-16",
        order: 7,
        weekLabel: "Week 15-16",
        weekStart: 15,
        weekEnd: 16,
        topic: "EA Viewpoints",
        subtopics: ["Creating Viewpoints", "Selecting Viewpoints", "Using Viewpoints", "Design Viewpoints"],
        cos: ["CO3"],
        lecHours: 4,
        labHours: 6,
        assessmentTasks: ["07 Seatwork 1", "07 Laboratory Exercise 1"],
        labFocus: "Synthesizing stakeholder-specific viewpoints: C-Level Strategy Viewpoint vs System Developer Implementation Viewpoint",
      },
      {
        blockId: "w17",
        order: 8,
        weekLabel: "Week 17",
        weekStart: 17,
        weekEnd: 17,
        topic: "Analyzing an EA",
        subtopics: ["Quantitative Analysis", "Functional Analysis", "Risk Analysis"],
        cos: ["CO3"],
        lecHours: 2,
        labHours: 3,
        assessmentTasks: ["08 Final Laboratory Project", "08 Task Performance 1"],
        labFocus: "Quantitative reliability calculation and single-point-of-failure risk matrix evaluation on an enterprise portal architecture",
      },
    ],
  },

  // ==========================================================================
  // 3. INTE1027: IT Elective 3 – Programming Languages
  // ==========================================================================
  {
    code: "INTE1027",
    title: "IT Elective 3 – Programming Languages",
    units: "2 units lec, 1 unit lab",
    prerequisite: "None",
    description: "Comparative study of programming language design paradigms, formal syntax, semantics, and execution models.",
    weekBlocks: [
      {
        blockId: "w01-03",
        order: 1,
        weekLabel: "Week 1-3",
        weekStart: 1,
        weekEnd: 3,
        topic: "Intro to Programming Languages",
        subtopics: ["Reasons for Studying Concepts", "Programming Domains", "Language Evaluation Criteria", "Language Categories", "Implementation Methods", "Programming Environments"],
        cos: ["CO1"],
        lecHours: 6,
        labHours: 9,
        assessmentTasks: ["01 Seatwork 1", "01 Laboratory Exercise 1"],
        labFocus: "Benchmark language evaluation criteria (readability, writability, reliability, cost) across C, Java, and Python scripts",
      },
      {
        blockId: "w04",
        order: 2,
        weekLabel: "Week 4",
        weekStart: 4,
        weekEnd: 4,
        topic: "Evolution of Major Languages",
        subtopics: ["Early Programming Languages", "ALGOL-Based Languages", "Object-Oriented Languages"],
        cos: ["CO1"],
        lecHours: 2,
        labHours: 3,
        assessmentTasks: ["02 Quiz 1", "02 Laboratory Exercise 1"],
        labFocus: "Tracing lexical and structured programming evolution by implementing an algorithm in Fortran/ALGOL semantics vs Modern OOP",
      },
      {
        blockId: "w06-07",
        order: 3,
        weekLabel: "Week 6-7",
        weekStart: 6,
        weekEnd: 7,
        topic: "Syntax and Semantics",
        subtopics: ["Describing Syntax", "Attribute Grammars", "Dynamic Semantics"],
        cos: ["CO2"],
        lecHours: 4,
        labHours: 6,
        assessmentTasks: ["03 Seatwork 1", "03 Laboratory Exercise 1"],
        labFocus: "Formulating BNF/EBNF context-free grammars and constructing concrete parse trees with synthesized attribute evaluations",
      },
      {
        blockId: "w08",
        order: 4,
        weekLabel: "Week 8",
        weekStart: 8,
        weekEnd: 8,
        topic: "Lexical and Syntax Analysis",
        subtopics: ["Lexical Analysis", "Parsing Problem", "Recursive-Descent Parsing", "Bottom-Up Parsing"],
        cos: ["CO2", "CO3"],
        lecHours: 2,
        labHours: 3,
        assessmentTasks: ["04 Quiz 1", "04 Laboratory Exercise 1"],
        labFocus: "Building a recursive-descent parser and tokenizer for mathematical expressions with operator precedence",
      },
      {
        blockId: "w09",
        order: 5,
        weekLabel: "Week 9",
        weekStart: 9,
        weekEnd: 9,
        topic: "Names, Bindings, Scopes",
        subtopics: ["Names and Variables", "Concept of Binding", "Scope Rules", "Lifetime and Referencing Environments"],
        cos: ["CO3"],
        lecHours: 2,
        labHours: 3,
        assessmentTasks: ["05 Seatwork 1", "05 Laboratory Exercise 1"],
        labFocus: "Investigating static vs dynamic scoping and variable memory lifetimes using symbol table inspection and call stack trace",
      },
      {
        blockId: "w11-12",
        order: 6,
        weekLabel: "Week 11-12",
        weekStart: 11,
        weekEnd: 12,
        topic: "Data Types and Memory Management",
        subtopics: ["Primitive Data Types", "Character String Types", "User-Defined Ordinal Types", "Array Types", "Associative Arrays", "Record Types", "Pointer and Reference Types", "Type Checking and Strong Typing"],
        cos: ["CO1", "CO2"],
        lecHours: 4,
        labHours: 6,
        assessmentTasks: ["06 Seatwork 1", "06 Laboratory Exercise 1"],
        labFocus: "Memory allocation analysis, pointer arithmetic, and type compatibility checking across statically typed and dynamically typed languages",
      },
      {
        blockId: "w13-14",
        order: 7,
        weekLabel: "Week 13-14",
        weekStart: 13,
        weekEnd: 14,
        topic: "Expressions and Statement-Level Control",
        subtopics: ["Arithmetic Expressions", "Overloaded Operators", "Type Conversions", "Relational and Boolean Expressions", "Short-Circuit Evaluation", "Assignment Statements", "Selection Statements", "Iterative Statements"],
        cos: ["CO2"],
        lecHours: 4,
        labHours: 6,
        assessmentTasks: ["07 Seatwork 1", "07 Laboratory Exercise 1", "07 Task Performance 1"],
        labFocus: "Evaluating expression evaluation order, operator precedence, short-circuit optimization, and loop execution benchmarks",
      },
      {
        blockId: "w16-17",
        order: 8,
        weekLabel: "Week 16-17",
        weekStart: 16,
        weekEnd: 17,
        topic: "Subprograms and Runtime Execution",
        subtopics: ["Fundamentals of Subprograms", "Design Issues for Subprograms", "Local Referencing Environments", "Parameter-Passing Methods", "Overloaded Subprograms", "Generic Subprograms", "Semantics of Calls and Returns", "Stack-Dynamic Local Variables"],
        cos: ["CO2", "CO3"],
        lecHours: 4,
        labHours: 6,
        assessmentTasks: ["08 Seatwork 1", "08 Laboratory Exercise 1"],
        labFocus: "Stack frame tracing, parameter passing mechanics (by-value, by-reference, by-result), and recursion activation record inspection",
      },
      {
        blockId: "w18",
        order: 9,
        weekLabel: "Week 18",
        weekStart: 18,
        weekEnd: 18,
        topic: "Object-Oriented and Functional Paradigms",
        subtopics: ["Object-Oriented Programming Concepts", "Design Issues for OOP Languages", "Polymorphism and Dynamic Dispatch", "Mathematical Functions", "Fundamentals of Functional Programming", "Introduction to Logic Programming"],
        cos: ["CO3"],
        lecHours: 2,
        labHours: 3,
        assessmentTasks: ["09 Final Project", "09 Laboratory Exercise 1"],
        labFocus: "Comparative implementation of a polymorphic algorithm across Object-Oriented (Java/C++), Functional (Haskell/Python), and Logic (Prolog) paradigms",
      },
    ],
  },

  // ==========================================================================
  // 4. INTE1049: IT Elective 3 – Robotics
  // ==========================================================================
  {
    code: "INTE1049",
    title: "IT Elective 3 – Robotics",
    units: "2 units lec, 1 unit lab",
    prerequisite: "None",
    description: "Fundamentals of mobile robotics, actuators, sensors, wireless teleoperation, and automated embedded control.",
    weekBlocks: [
      {
        blockId: "w01-02",
        order: 1,
        weekLabel: "Week 1-2",
        weekStart: 1,
        weekEnd: 2,
        topic: "Orientation + Robotics Fundamentals",
        subtopics: ["History and Laws of Robotics", "Robot Classification", "Robot Components"],
        cos: ["CO1", "CO2"],
        lecHours: 4,
        labHours: 6,
        assessmentTasks: ["Seatwork", "Group Activity"],
        labFocus: "Identifying and bench-testing robotics power rails, sensor pinouts, and microcontroller PWM channels with digital multimeter",
      },
      {
        blockId: "w03-04",
        order: 2,
        weekLabel: "Week 3-4",
        weekStart: 3,
        weekEnd: 4,
        topic: "Line Following Robot",
        subtopics: ["Coordinates and Frames", "Programming Modes and Applications", "L298N Motor Driver", "IR Sensor Calibration"],
        cos: ["CO1", "CO2"],
        lecHours: 4,
        labHours: 6,
        assessmentTasks: ["02 Quiz 1", "02 Quiz 2", "02 Quiz 3", "02 Performance Task 1"],
        labFocus: "Wiring an L298N dual H-bridge motor driver with dual TCRT5000 IR reflectance sensors and tuning analog surface thresholds",
      },
      {
        blockId: "w06-07",
        order: 3,
        weekLabel: "Week 6-7",
        weekStart: 6,
        weekEnd: 7,
        topic: "Automation and Autonomy",
        subtopics: ["Closed-Loop Control", "Levels of Autonomy"],
        cos: ["CO1", "CO2"],
        lecHours: 4,
        labHours: 6,
        assessmentTasks: ["05 Quiz 4", "06 Performance Task 2"],
        labFocus: "Developing a closed-loop bang-bang / proportional feedback speed controller with optical wheel encoders",
      },
      {
        blockId: "w08-09",
        order: 4,
        weekLabel: "Week 8-9",
        weekStart: 8,
        weekEnd: 9,
        topic: "Obstacle Avoiding Robot",
        subtopics: ["Robot Navigation", "Decision-Making", "Sensor Calibration"],
        cos: ["CO1", "CO2"],
        lecHours: 4,
        labHours: 6,
        assessmentTasks: ["07 Quiz 5", "07 Performance Task 3"],
        labFocus: "Calibrating an HC-SR04 ultrasonic rangefinder on a micro-servo turret and coding a reactive obstacle avoidance state machine",
      },
      {
        blockId: "w11",
        order: 5,
        weekLabel: "Week 11",
        weekStart: 11,
        weekEnd: 11,
        topic: "Bluetooth Controlled Car",
        subtopics: ["Bluetooth Basics", "HC-05/HC-06 Bluetooth Module"],
        cos: ["CO1", "CO3"],
        lecHours: 4,
        labHours: 6,
        assessmentTasks: ["09 Quiz 6"],
        labFocus: "Configuring AT command modes and baud rates on HC-05 module and establishing serial communication loopback with mobile terminal",
      },
      {
        blockId: "w12-13",
        order: 6,
        weekLabel: "Week 12-13",
        weekStart: 12,
        weekEnd: 13,
        topic: "Reception and Detection",
        subtopics: ["Bluetooth + Arduino Interfacing", "Dabble App Integration"],
        cos: ["CO1", "CO3"],
        lecHours: 4,
        labHours: 6,
        assessmentTasks: ["10 Quiz 7", "10 Quiz 8", "12 Performance Task 4"],
        labFocus: "Interfacing Dabble gamepad module via Bluetooth to control variable differential steering and headlight actuation",
      },
      {
        blockId: "w15-17",
        order: 7,
        weekLabel: "Week 15-17",
        weekStart: 15,
        weekEnd: 17,
        topic: "RFID",
        subtopics: ["RFID Components", "Tags and Readers", "RC522 + Arduino", "Access/Attendance System"],
        cos: ["CO1", "CO4"],
        lecHours: null,
        labHours: 9,
        assessmentTasks: ["13 Quiz 9", "14 Performance Task 5"],
        labFocus: "Wiring an MFRC522 SPI reader with Arduino to parse UID tags and building a secure automated laboratory door lock system",
      },
    ],
  },

  // ==========================================================================
  // 5. IT1919: Robot Dynamics Fundamentals
  // ==========================================================================
  {
    code: "IT1919",
    title: "Robot Dynamics Fundamentals",
    units: "2 units lec, 1 unit lab",
    prerequisite: "Computer Systems Architecture",
    description: "Foundational physics, mechanics, electronics, and microcontroller programming for autonomous and dynamic systems.",
    weekBlocks: [
      {
        blockId: "w01-02",
        order: 1,
        weekLabel: "Week 1-2",
        weekStart: 1,
        weekEnd: 2,
        topic: "Orientation + Embedded Systems Basics",
        subtopics: ["Components and Characteristics", "Basic Structure of an Embedded System", "Steps in Developing an Embedded System"],
        cos: ["CO1", "CO2"],
        lecHours: 4,
        labHours: 6,
        assessmentTasks: ["Performance task", "01 Activity 1", "01 Assignment 1"],
        labFocus: "Embedded architecture analysis: breadboarding bare ATmega328P power, reset, and 16MHz crystal clock oscillator subcircuits",
      },
      {
        blockId: "w03-04",
        order: 2,
        weekLabel: "Week 3-4",
        weekStart: 3,
        weekEnd: 4,
        topic: "Robotics Overview",
        subtopics: ["Fundamentals", "History of Robotics", "Types of Robots", "Components of a Robot", "AI & Robotics", "Asimov's Laws of Robotics"],
        cos: ["CO1", "CO2"],
        lecHours: 4,
        labHours: 6,
        assessmentTasks: ["02 eLMS Quiz 1", "02 Task Performance 1"],
        labFocus: "Disassembling and cataloging the physical components, degrees of freedom, and safety interlocks of an articulation arm",
      },
      {
        blockId: "w05",
        order: 3,
        weekLabel: "Week 5",
        weekStart: 5,
        weekEnd: 5,
        topic: "Kinematic Modeling and Linkages",
        subtopics: ["Kinematic Chains and Links", "Forward Kinematics Formulation", "Denavit-Hartenberg (DH) Parameters", "Coordinate Transformations"],
        cos: ["CO1", "CO3", "CO4"],
        lecHours: 2,
        labHours: 3,
        assessmentTasks: ["03 Quiz 1", "03 Laboratory Exercise 1"],
        labFocus: "Forward kinematics transformation matrix derivation and 2-DOF planar manipulator coordinate calculation",
      },
      {
        blockId: "w06-07",
        order: 4,
        weekLabel: "Week 6-7",
        weekStart: 6,
        weekEnd: 7,
        topic: "Simple Machines",
        subtopics: ["Simple Machines Fundamentals", "Mechanical Advantage", "Mechanical Efficiency"],
        cos: ["CO1", "CO2"],
        lecHours: 4,
        labHours: 6,
        assessmentTasks: ["03 Seatwork 1", "03 Laboratory Exercise 1"],
        labFocus: "Empirical calculation of gear train mechanical advantage, torque multiplication, and transmission efficiency using load weights",
      },
      {
        blockId: "w08-09",
        order: 5,
        weekLabel: "Week 8-9",
        weekStart: 8,
        weekEnd: 9,
        topic: "Electricity and Electronics",
        subtopics: ["Systems of Units", "Charge and Current", "Voltage", "Energy and Power", "Circuit Elements"],
        cos: ["CO1", "CO2"],
        lecHours: 4,
        labHours: 6,
        assessmentTasks: ["04 Activity 1", "04 Quiz 1", "04 Laboratory Exercise 1"],
        labFocus: "Ohm's Law and Kirchhoff's Laws verification: measuring voltage drops and current consumption across resistor and LED series-parallel circuits",
      },
      {
        blockId: "w11-12",
        order: 6,
        weekLabel: "Week 11-12",
        weekStart: 11,
        weekEnd: 12,
        topic: "Microcontrollers",
        subtopics: ["Microcontroller Fundamentals", "Arduino Board Architecture", "Uploading Programs"],
        cos: ["CO2", "CO4"],
        lecHours: 4,
        labHours: 6,
        assessmentTasks: ["05 Activity 1", "05 Task Performance 1", "05 Laboratory Exercise 1"],
        labFocus: "Arduino Uno board anatomy, GPIO voltage level analysis with oscilloscope, and bootloader program flashing",
      },
      {
        blockId: "w13",
        order: 7,
        weekLabel: "Week 13",
        weekStart: 13,
        weekEnd: 13,
        topic: "Microcontroller Programming",
        subtopics: ["The Arduino Language", "LED Programming", "Digital I/O Control"],
        cos: ["CO4"],
        lecHours: 2,
        labHours: 3,
        assessmentTasks: ["06 eLMS Quiz 1", "06 Task Performance 1"],
        labFocus: "Non-blocking LED sequences using millis() timing and push-button debouncing logic without delay() freeze",
      },
      // TODO: Weeks 15-18 pending source syllabus completion
    ],
  },

  // ==========================================================================
  // 6. ENGR1037: IT Elective 4 – Robotics, Assembly & Automation
  // ==========================================================================
  {
    code: "ENGR1037",
    title: "IT Elective 4 – Robotics, Assembly & Automation",
    units: "3 Units (2 Hours Lecture, 3 Hours Laboratory per Week)",
    prerequisite: "None",
    description: "Hands-on assembly, circuit construction, sensor integration, autonomous behaviors, and project development for industrial automation.",
    weekBlocks: [
      {
        blockId: "w01-02",
        order: 1,
        weekLabel: "Week 1-2",
        weekStart: 1,
        weekEnd: 2,
        topic: "Robotics Overview",
        subtopics: ["Class Orientation", "Robotics Overview", "History of Robotics", "Industrial and Service Robots"],
        cos: ["CO1"],
        lecHours: 3,
        labHours: 6,
        assessmentTasks: ["Quiz 1", "Activity 1"],
        labFocus: "Comparative audit of industrial SCARA vs Cartesian robot specifications and factory floor safety zone design",
      },
      {
        blockId: "w03",
        order: 2,
        weekLabel: "Week 3",
        weekStart: 3,
        weekEnd: 3,
        topic: "Sensors, Actuators, Controllers, Power Systems",
        subtopics: ["Sensors", "Actuators", "Controllers", "Power Systems"],
        cos: ["CO1"],
        lecHours: 3,
        labHours: 3,
        assessmentTasks: ["02 Quiz 2"],
        labFocus: "Characterizing actuator stall current and testing regulated buck converter voltage stabilization under motor load",
      },
      {
        blockId: "w04-05",
        order: 3,
        weekLabel: "Week 4-5",
        weekStart: 4,
        weekEnd: 5,
        topic: "Assembly",
        subtopics: ["Mechanical Assembly", "Electrical Connections", "Safety Procedures"],
        cos: ["CO2"],
        lecHours: 4,
        labHours: 6,
        assessmentTasks: ["Performance Task 1"],
        labFocus: "Mechanical chassis assembly, motor mount alignment, harness wiring with crimped terminals, and chassis ground testing",
      },
      {
        blockId: "w06",
        order: 4,
        weekLabel: "Week 6",
        weekStart: 6,
        weekEnd: 6,
        topic: "Microcontrollers, Breadboarding, Motor Drivers",
        subtopics: ["Microcontrollers", "Breadboarding", "Motor Drivers"],
        cos: ["CO2"],
        lecHours: 4,
        labHours: 3,
        assessmentTasks: ["Laboratory Exercise"],
        labFocus: "Breadboarding an optoisolated MOSFET motor driver and measuring flyback diode transient suppression",
      },
      {
        blockId: "w07-08",
        order: 5,
        weekLabel: "Week 7-8",
        weekStart: 7,
        weekEnd: 8,
        topic: "Programming Fundamentals",
        subtopics: ["Programming Fundamentals", "Arduino IDE", "Robot Control Commands"],
        cos: ["CO3"],
        lecHours: 4,
        labHours: 6,
        assessmentTasks: ["Programming Exercise"],
        labFocus: "Coding modular motion primitives: forward, reverse, pivot turn, and smooth acceleration curves using PWM duty cycles",
      },
      {
        blockId: "w09-10",
        order: 6,
        weekLabel: "Week 9-10",
        weekStart: 9,
        weekEnd: 10,
        topic: "Sensor Programming and Feedback Systems",
        subtopics: ["Sensor Programming", "Feedback Systems"],
        cos: ["CO3"],
        lecHours: 4,
        labHours: 6,
        assessmentTasks: ["Quiz 3"],
        labFocus: "Programming an analog infrared distance sensor with moving-average noise filtering and threshold trigger interrupts",
      },
      {
        blockId: "w11-12",
        order: 7,
        weekLabel: "Week 11-12",
        weekStart: 11,
        weekEnd: 12,
        topic: "Autonomous Behaviors",
        subtopics: ["Line Following Robots", "Obstacle Avoidance Systems"],
        cos: ["CO3"],
        lecHours: 3,
        labHours: 6,
        assessmentTasks: ["Performance Task 2"],
        labFocus: "Integrating an 8-channel line array with proportional steering logic and ultrasonic safety override in course maze",
      },
      {
        blockId: "w13-14",
        order: 8,
        weekLabel: "Week 13-14",
        weekStart: 13,
        weekEnd: 14,
        topic: "Troubleshooting + Practical Applications",
        subtopics: ["Problem-Based Learning", "Robotics Applications", "Project Proposal"],
        cos: ["CO4"],
        lecHours: 4,
        labHours: 6,
        assessmentTasks: ["06 Quiz 1", "06 Performance Task 1"],
        labFocus: "Hardware fault injection troubleshooting (loose grounds, brownouts, sensor crosstalk) and drafting an automated warehouse AGV proposal",
      },
      {
        blockId: "w15-17",
        order: 9,
        weekLabel: "Week 15-17",
        weekStart: 15,
        weekEnd: 17,
        topic: "Robot Project Development",
        subtopics: ["Team Project", "Final Project Integration"],
        cos: ["CO4"],
        lecHours: 4,
        labHours: 9,
        assessmentTasks: ["Final Project"],
        labFocus: "Full lifecycle assembly and calibration of an autonomous material-handling robotic rover with multi-stage verification",
      },
    ],
  },

  // ==========================================================================
  // 7. INTE1051: Robot Assembly and Programming
  // ==========================================================================
  {
    code: "INTE1051",
    title: "Robot Assembly and Programming",
    units: "2 units lec, 1 unit lab",
    prerequisite: "Robot Dynamic Fundamentals",
    description: "Advanced kinematics, autonomous capabilities, multi-sensor integration, locomotion schemas, and sensor fusion.",
    weekBlocks: [
      {
        blockId: "w01-02",
        order: 1,
        weekLabel: "Week 1-2",
        weekStart: 1,
        weekEnd: 2,
        topic: "Review of Robotics Fundamentals",
        subtopics: ["History and Laws", "Classification and Components"],
        cos: ["CO1", "CO2"],
        lecHours: 4,
        labHours: 6,
        assessmentTasks: ["Seatwork", "Laboratory Exercise"],
        labFocus: "Kinematic joint analysis and structural load distribution verification on multi-joint robotic links",
      },
      {
        blockId: "w03-04",
        order: 2,
        weekLabel: "Week 3-4",
        weekStart: 3,
        weekEnd: 4,
        topic: "Basic Robot Movements",
        subtopics: ["Robotic Joints", "Coordinates and Frames", "Programming Modes and Applications"],
        cos: ["CO1", "CO2"],
        lecHours: 4,
        labHours: 6,
        assessmentTasks: ["eLMS Quiz", "Laboratory Exercise", "Performance Task"],
        labFocus: "Denavit-Hartenberg (D-H) coordinate frame transformations and forward kinematics calculation in 2D workspace",
      },
      {
        blockId: "w06-07",
        order: 3,
        weekLabel: "Week 6-7",
        weekStart: 6,
        weekEnd: 7,
        topic: "Automation and Autonomy",
        subtopics: ["Four Sliders of Autonomous Capabilities", "Operational Architecture and Telesystems"],
        cos: ["CO1", "CO2"],
        lecHours: 4,
        labHours: 6,
        assessmentTasks: ["Seatwork", "Laboratory Exercise"],
        labFocus: "Implementing the four sliders of autonomy: human teleoperation vs shared control vs supervisor override state transitions",
      },
      {
        blockId: "w08-09",
        order: 4,
        weekLabel: "Week 8-9",
        weekStart: 8,
        weekEnd: 9,
        topic: "Reactive Functionality",
        subtopics: ["Theories and Cycles", "Robot Locomotion"],
        cos: ["CO1", "CO2"],
        lecHours: 4,
        labHours: 6,
        assessmentTasks: ["eLMS Quiz", "Performance Task"],
        labFocus: "Developing Braitenberg vehicle reactive schemas (aggression, fear, curiosity) using differential light sensors",
      },
      {
        blockId: "w11-13",
        order: 5,
        weekLabel: "Week 11-13",
        weekStart: 11,
        weekEnd: 13,
        topic: "Sensors and Actuators",
        subtopics: ["Sensor Modalities", "Actuators", "Sensor-Actuator Integration"],
        cos: ["CO1", "CO3"],
        lecHours: 6,
        labHours: 9,
        assessmentTasks: ["Seatwork", "eLMS Quiz", "Laboratory Exercise", "Performance Task"],
        labFocus: "Multi-actuator servo position synchronization with optical encoder feedback loop in a 3-DOF robotic arm",
      },
      {
        blockId: "w15-17",
        order: 6,
        weekLabel: "Week 15-17",
        weekStart: 15,
        weekEnd: 17,
        topic: "Sensor Fusion",
        subtopics: ["Basic Combination and Behaviors in Sensors", "Sensor Suite Attributes", "Range Sensing", "Sensor Modalities Prototype"],
        cos: ["CO1", "CO3"],
        lecHours: 6,
        labHours: 9,
        assessmentTasks: ["Seatwork", "eLMS Quiz", "Performance Task"],
        labFocus: "Sensor fusion implementation: combining ultrasonic time-of-flight with IR triangulation using complementary filter algorithm",
      },
    ],
  },
];

// Helper functions
export function getAllCourses() {
  return COURSES_DATA;
}

export function getCourseByCode(code) {
  if (!code) return null;
  const cClean = String(code).trim().toUpperCase();
  const cAlpha = cClean.replace(/[^A-Z0-9]/g, "");
  return (
    COURSES_DATA.find((c) => {
      const codeClean = c.code.toUpperCase();
      const codeAlpha = codeClean.replace(/[^A-Z0-9]/g, "");
      return (
        codeClean === cClean ||
        codeAlpha === cAlpha ||
        cClean.includes(codeClean) ||
        codeClean.includes(cClean)
      );
    }) || null
  );
}

export function getWeekBlock(courseCode, blockId) {
  const course = getCourseByCode(courseCode);
  if (!course) return null;
  const bClean = String(blockId).trim().toLowerCase();
  return course.weekBlocks.find(b => b.blockId.toLowerCase() === bClean) || null;
}

export function getWeekBlocksForCourse(courseCode) {
  const course = getCourseByCode(courseCode);
  return course ? [...course.weekBlocks].sort((a, b) => a.order - b.order) : [];
}

/**
 * Stopwords for question stem similarity comparison
 */
const STOP_WORDS = new Set([
  "the", "a", "an", "is", "are", "was", "were", "be", "been", "being",
  "in", "on", "at", "to", "for", "of", "with", "by", "from", "up", "about",
  "into", "over", "after", "and", "or", "but", "so", "as", "if", "then",
  "that", "this", "these", "those", "what", "which", "who", "whom", "whose",
  "how", "why", "where", "when", "does", "do", "did", "can", "could", "will",
  "would", "should", "shall", "student", "explain", "describe", "identify",
  "laboratory", "session", "experiment", "defined", "applied", "study", "conceptually",
  "observations", "empirical", "validate", "theoretical", "expectations", "results",
  "discrepancies", "factors", "occurred", "procedure", "activity", "exercise",
  "principles", "considerations", "prerequisites", "understanding", "knowledge",
  "outline", "configure", "perform", "system", "using", "carry", "actionable", "step"
]);

export function tokenizeStem(text) {
  if (!text || typeof text !== "string") return new Set();
  return new Set(
    text
      .toLowerCase()
      .replace(/[^a-z0-9\s]/g, " ")
      .split(/\s+/)
      .filter((w) => w.length > 2 && !STOP_WORDS.has(w))
  );
}

export function calculateStemJaccard(tokensA, tokensB) {
  if (!tokensA.size || !tokensB.size) return 0;
  let intersection = 0;
  for (const t of tokensA) {
    if (tokensB.has(t)) intersection++;
  }
  const union = tokensA.size + tokensB.size - intersection;
  return union === 0 ? 0 : intersection / union;
}

/**
 * Compares candidate manual against existing course manuals.
 * Returns { isUnique: boolean, overlapRatio: number, titleOverlap: boolean, reasons: string[] }
 */
export function checkManualUniqueness(candidateManual, existingManuals = []) {
  if (!existingManuals || existingManuals.length === 0) {
    return { isUnique: true, overlapRatio: 0, titleOverlap: false, reasons: [] };
  }

  const reasons = [];
  const candTitleTokens = tokenizeStem(candidateManual?.title || candidateManual?.labFocus || "");

  // 1. Check title similarity
  let titleOverlap = false;
  for (const em of existingManuals) {
    const emTitleTokens = tokenizeStem(em.title || em.labFocus || "");
    const titleSim = calculateStemJaccard(candTitleTokens, emTitleTokens);
    if (titleSim > 0.65) {
      titleOverlap = true;
      reasons.push(`Title has high similarity (${(titleSim * 100).toFixed(0)}%) with manual "${em.title || em.weekLabel}"`);
      break;
    }
  }

  // 2. Collect candidate question stems
  const candidateStems = [
    ...(candidateManual.preLab || []).map((q) => q.question || ""),
    ...(candidateManual.inLab || []).map((t) => t.task || t.instruction || ""),
    ...(candidateManual.postLab || []).map((q) => q.question || ""),
  ].filter(Boolean);

  if (candidateStems.length === 0) {
    return { isUnique: true, overlapRatio: 0, titleOverlap, reasons };
  }

  // 3. Collect all existing question stems
  const existingStemsTokens = [];
  for (const em of existingManuals) {
    const stems = [
      ...(em.preLab || []).map((q) => q.question || ""),
      ...(em.inLab || []).map((t) => t.task || t.instruction || ""),
      ...(em.postLab || []).map((q) => q.question || ""),
      ...(em.questions || []),
    ].filter(Boolean);

    for (const s of stems) {
      existingStemsTokens.push(tokenizeStem(s));
    }
  }

  let overlappingQuestionsCount = 0;
  for (const candStem of candidateStems) {
    const candTokens = tokenizeStem(candStem);
    for (const extTokens of existingStemsTokens) {
      const sim = calculateStemJaccard(candTokens, extTokens);
      if (sim > 0.55) {
        overlappingQuestionsCount++;
        break;
      }
    }
  }

  const overlapRatio = overlappingQuestionsCount / candidateStems.length;
  if (overlapRatio > 0.30) {
    reasons.push(
      `Question stems overlap is ${(overlapRatio * 100).toFixed(1)}% (exceeds 30% threshold: ${overlappingQuestionsCount} of ${candidateStems.length} items)`
    );
  }

  const isUnique = !titleOverlap && overlapRatio <= 0.30;
  return {
    isUnique,
    overlapRatio,
    titleOverlap,
    overlappingQuestionsCount,
    totalQuestions: candidateStems.length,
    reasons,
  };
}

/**
 * Automatically detects whether an uploaded reference file corresponds to a single week-block.
 * If single-topic match with confidence: returns { block, confidence: "high"|"medium", reason }
 * If multi-topic or ambiguous: returns { isMultiTopic: true, block: null } or null
 * If course has only 1 block: returns { block: weekBlocks[0], confidence: "high", reason: "Single block in course" }
 */
export function detectWeekBlockFromReference(weekBlocks, fileName = "", fileContent = "") {
  if (!weekBlocks || weekBlocks.length === 0) return null;

  // Single-block course preselect rule
  if (weekBlocks.length === 1) {
    return {
      block: weekBlocks[0],
      confidence: "high",
      reason: "Single block in course",
      isMultiTopic: false,
    };
  }

  const nameLower = (fileName || "").toLowerCase();
  const nameNormalized = nameLower.replace(/[_\-.]+/g, " ");
  const contentLower = (fileContent || "").slice(0, 100000).toLowerCase();

  if (!nameLower && !contentLower) return null;

  const headerSnippet = (nameNormalized + " " + nameLower + " " + contentLower.slice(0, 3000));

  const scored = weekBlocks.map((blk) => {
    let score = 0;
    const topicLower = (blk.topic || "").toLowerCase();
    const topicKeywords = topicLower
      .split(/[\s,/:;()—–-]+/)
      .map((w) => w.trim())
      .filter((w) => w.length >= 4);

    // 1. Week label matching in filename or header (e.g. "Week 8-9", "w08-09", "Week 8", "w11")
    const wStart = blk.weekStart;
    const wEnd = blk.weekEnd;
    const weekRegex = new RegExp(`week\\s*0?${wStart}(?:\\s*[-–toand]+\\s*0?${wEnd})?|w0?${wStart}(?:[-_]0?${wEnd})?`, "i");
    if (weekRegex.test(nameLower) || weekRegex.test(nameNormalized)) {
      score += 20;
    } else if (weekRegex.test(headerSnippet)) {
      score += 12;
    }

    // 2. Exact or near-exact topic title match
    if (nameLower.includes(topicLower) || nameNormalized.includes(topicLower) || headerSnippet.includes(topicLower)) {
      score += 18;
    }

    // 3. Keyword matches from topic
    for (const kw of topicKeywords) {
      if (nameLower.includes(kw) || nameNormalized.includes(kw)) {
        score += 6;
      } else if (headerSnippet.includes(kw)) {
        score += 3;
      } else if (contentLower.includes(kw)) {
        score += 1;
      }
    }

    // 4. Subtopics matching
    for (const sub of (blk.subtopics || [])) {
      const subLower = sub.toLowerCase();
      const subWords = subLower.split(/[\s,/:;()—–-]+/).map(w => w.trim()).filter(w => w.length >= 4);
      if (headerSnippet.includes(subLower) || nameLower.includes(subLower) || nameNormalized.includes(subLower)) {
        score += 8;
      } else {
        const matched = subWords.filter(w => contentLower.includes(w) || headerSnippet.includes(w));
        if (matched.length >= 2) {
          score += 4;
        } else if (matched.length === 1) {
          score += 1;
        }
      }
    }

    return { block: blk, score };
  });

  scored.sort((a, b) => b.score - a.score);
  const top = scored[0];
  const runnerUp = scored[1];

  if (!top || top.score < 8) {
    return null;
  }

  // Multi-topic detection: If 2 or more blocks have strong scores (>= 12) that are close to each other (>= 60% of top)
  const strongMatches = scored.filter((s) => s.score >= 12 && s.score >= top.score * 0.60);
  if (strongMatches.length >= 2) {
    return {
      block: null,
      confidence: "low",
      isMultiTopic: true,
      reason: "Multiple syllabus topics detected across different week-blocks",
    };
  }

  return {
    block: top.block,
    confidence: top.score >= 18 ? "high" : "medium",
    score: top.score,
    reason: `Matched ${top.block.weekLabel} - ${top.block.topic}`,
    isMultiTopic: false,
  };
}

