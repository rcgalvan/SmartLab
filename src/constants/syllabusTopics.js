/**
 * Official STI West Negros University - CICT Syllabus Topics Catalog
 * Extracted directly from official STI WNU Course Syllabi:
 * - INTE1015: Computer Systems Architecture (IT Elective 1)
 * - IT1919: Robot Dynamics Fundamentals (IT Elective 2)
 * - INTE1051: Robot Assembly and Programming (IT Elective 3)
 * - ENGR1037: Robotics & Automation (IT Elective 4)
 *
 * Serves as the authoritative source for Topic Contracts and Topic Locking.
 */

export const OFFICIAL_SYLLABUS_TOPICS = [
  // ==========================================================================
  // --- INTE1015: COMPUTER SYSTEMS ARCHITECTURE (IT ELECTIVE 1) ---
  // ==========================================================================
  {
    id: "inte1015_01",
    subjectCode: "INTE1015",
    subjectName: "Computer Systems Architecture",
    courseLevel: "Undergraduate (BSIT 3rd Year)",
    topicTitle: "Architecture Basics and Computer Operations",
    week: "1-2",
    labHours: "6 hrs",
    assessmentTask: "01 Laboratory Exercise 1",
    learningObjectives: [
      "Assess the basic knowledge and understanding regarding computer architecture through the use of objects and diagrams (CO1)",
      "Interpret the model concepts of Moore's Law in computer systems (CO1)",
      "Categorize computer system elements and operational complexity (CO1)"
    ],
    courseOutcomes: ["CO1"],
    subtopics: ["Computer Systems", "Computer System Elements", "Classification of Computers", "Computer Operations", "Moore's Law", "Architecture Complexity"],
    prerequisites: "Computer Programming 2",
    allowedScope: "Von Neumann architecture model, hardware vs software roles, Moore's Law trend analysis, system performance metrics."
  },
  {
    id: "inte1015_02",
    subjectCode: "INTE1015",
    subjectName: "Computer Systems Architecture",
    courseLevel: "Undergraduate (BSIT 3rd Year)",
    topicTitle: "Data Formats, Representations, and Compression",
    week: "3-4",
    labHours: "6 hrs",
    assessmentTask: "02 Laboratory Exercise 1",
    learningObjectives: [
      "Compare the data represented in the system stored in registers and in the memory (CO2)",
      "Assess data compression and data conversion using different algorithm techniques and methods (CO2)"
    ],
    courseOutcomes: ["CO2"],
    subtopics: ["General Considerations", "Classifications of Data", "Internal Computer Data", "Data Compression"],
    prerequisites: "Binary Arithmetic and Number Systems",
    allowedScope: "Integer and floating-point IEEE-754 representation, character encodings, lossless and lossy data compression algorithms."
  },
  {
    id: "inte1015_03",
    subjectCode: "INTE1015",
    subjectName: "Computer Systems Architecture",
    courseLevel: "Undergraduate (BSIT 3rd Year)",
    topicTitle: "Hardware Architecture, CPU Registers, and Pipelining",
    week: "6-7",
    labHours: "6 hrs",
    assessmentTask: "03 Laboratory Exercise 1",
    learningObjectives: [
      "Classify the common hardware architectures and their processing power (CO3)",
      "Analyze the terms 'parallelism' and 'pipelining' in computer hardware (CO3)",
      "Evaluate instruction set architecture (ISA) operations and register transfers (CO3)"
    ],
    courseOutcomes: ["CO3"],
    subtopics: ["Generations & Advancements", "Microprocessor Components", "Registers", "CPU Architecture", "Instruction Set Architecture", "Microprocessor Operations"],
    prerequisites: "Computer Logic and Digital Electronics",
    allowedScope: "ALU and Control Unit, pipeline hazard detection, register bank organization, RISC vs CISC execution cycles."
  },
  {
    id: "inte1015_04",
    subjectCode: "INTE1015",
    subjectName: "Computer Systems Architecture",
    courseLevel: "Undergraduate (BSIT 3rd Year)",
    topicTitle: "Memory Hierarchy, Cache, and Memory Partitioning",
    week: "8-9",
    labHours: "6 hrs",
    assessmentTask: "04 Laboratory Exercise 1",
    learningObjectives: [
      "Incorporate the importance of using memory with data transfer techniques (CO1)",
      "Interpret the use of memory caching in computer systems (CO3)",
      "Assess memory partitioning and access latency tradeoffs (CO1, CO3)"
    ],
    courseOutcomes: ["CO1", "CO3"],
    subtopics: ["Memory Characteristics", "Semiconductor Memory", "RAM & ROM", "Memory Hierarchy", "Memory Partitioning"],
    prerequisites: "Operating System Concepts and Architecture Basics",
    allowedScope: "L1/L2/L3 cache hit/miss ratio, SRAM vs DRAM, virtual memory paging, memory interleaving and partitioning."
  },
  {
    id: "inte1015_05",
    subjectCode: "INTE1015",
    subjectName: "Computer Systems Architecture",
    courseLevel: "Undergraduate (BSIT 3rd Year)",
    topicTitle: "Computer Bus Technologies, Protocols, and Data Transmission",
    week: "11",
    labHours: "3 hrs",
    assessmentTask: "05 Laboratory Exercise 1",
    learningObjectives: [
      "Examine why buses are needed in the computer system (CO1)",
      "Compare the different kinds of data buses in computer systems (CO3)",
      "Evaluate bus communication protocols, arbitration, and chipset routing (CO3)"
    ],
    courseOutcomes: ["CO1", "CO3"],
    subtopics: ["Methods of Data Transmission", "Bus Communications Protocols", "Bus Arbitration", "Bus Characteristics", "Motherboard Chipset", "Computer Bus Technologies"],
    prerequisites: "Hardware Architecture Fundamentals",
    allowedScope: "System bus, PCI Express, USB, bus arbitration techniques (daisy-chain, centralized, distributed), serial vs parallel bus transfer."
  },
  {
    id: "inte1015_06",
    subjectCode: "INTE1015",
    subjectName: "Computer Systems Architecture",
    courseLevel: "Undergraduate (BSIT 3rd Year)",
    topicTitle: "I/O Architecture, Buffering, and Device Controllers",
    week: "12-13",
    labHours: "6 hrs",
    assessmentTask: "06 Laboratory Exercise 1",
    learningObjectives: [
      "Compare the methods and techniques used in I/O devices (CO3)",
      "Contrast I/O buffering and I/O performance (CO3)",
      "Analyze modes of I/O data transfer including programmed I/O, interrupt-driven I/O, and DMA (CO3)"
    ],
    courseOutcomes: ["CO3"],
    subtopics: ["I/O Devices", "I/O Characteristics", "I/O Performance", "Modes of I/O Data Transfer", "I/O Controllers", "Computer Drivers"],
    prerequisites: "Operating System Basics",
    allowedScope: "Direct Memory Access (DMA), interrupt controller operation, device driver communication layers, double buffering."
  },
  {
    id: "inte1015_07",
    subjectCode: "INTE1015",
    subjectName: "Computer Systems Architecture",
    courseLevel: "Undergraduate (BSIT 3rd Year)",
    topicTitle: "Computer Storage, Disk Access Algorithms, and Cloud Storage",
    week: "15-16",
    labHours: "6 hrs",
    assessmentTask: "07 Laboratory Exercise 1",
    learningObjectives: [
      "Differentiate each access algorithm that is used by a storage disk (CO1)",
      "Compare the different hardware devices used in implementing storage (CO3)",
      "Evaluate disk array architectures (RAID) and cloud storage performance (CO3)"
    ],
    courseOutcomes: ["CO1", "CO3"],
    subtopics: ["Hierarchy of Storage", "Kinds of Storage", "Disk Controllers", "Performance Enhancements", "Storage Access Algorithms", "Disk Arrays", "Cloud Storage Technology"],
    prerequisites: "Data Storage Concepts",
    allowedScope: "FCFS, SSTF, SCAN, C-SCAN disk scheduling algorithms, solid state storage (NVMe/SSD), RAID levels 0, 1, 5, 10."
  },
  {
    id: "inte1015_08",
    subjectCode: "INTE1015",
    subjectName: "Computer Systems Architecture",
    courseLevel: "Undergraduate (BSIT 3rd Year)",
    topicTitle: "Advanced Architectures, Multiprocessing, and GPU Computing",
    week: "17",
    labHours: "3 hrs",
    assessmentTask: "08 Laboratory Exercise 1",
    learningObjectives: [
      "Classify the different special architectures and interpret their functions (CO3)",
      "Analyze parallel computing, multicore systems, and multithreading paradigms (CO3)",
      "Evaluate vector/array processing and high performance GPU architectures (CO3)"
    ],
    courseOutcomes: ["CO3"],
    subtopics: ["Virtualization", "Parallel Computing", "Multiprocessor and Multicore Systems", "Multithreading", "Vector/Array Processing", "High Performance Computing", "GPU Architecture"],
    prerequisites: "CPU Architecture and Operating Systems",
    allowedScope: "SIMD/MIMD Flynn taxonomy, cache coherence protocols (MESI), hyperthreading, CUDA/GPU parallel execution cores."
  },

  // ==========================================================================
  // --- IT1919: ROBOT DYNAMICS FUNDAMENTALS (IT ELECTIVE 2) ---
  // ==========================================================================
  {
    id: "it1919_01",
    subjectCode: "IT1919",
    subjectName: "Robot Dynamics Fundamentals",
    courseLevel: "Undergraduate (BSIT 3rd Year)",
    topicTitle: "Embedded Systems Basics and Architecture",
    week: "1-2",
    labHours: "6 hrs",
    assessmentTask: "01 Laboratory Exercise 1",
    learningObjectives: [
      "List and describe the major components of an embedded system (CO1)",
      "Identify the characteristics and architecture of an embedded system (CO1, CO2)",
      "Cite the steps in developing an embedded system solution (CO2)"
    ],
    courseOutcomes: ["CO1", "CO2"],
    subtopics: ["Embedded Systems Basics", "Components and Characteristics", "Basic Structure of an Embedded System", "Steps in Developing an Embedded System"],
    prerequisites: "Computer Systems Architecture (INTE1015)",
    allowedScope: "Embedded processor cores, real-time operating constraints, firmware boot flow, hardware-software partitioning."
  },
  {
    id: "it1919_02",
    subjectCode: "IT1919",
    subjectName: "Robot Dynamics Fundamentals",
    courseLevel: "Undergraduate (BSIT 3rd Year)",
    topicTitle: "Overview of Robotics Fundamentals and Components",
    week: "3-4",
    labHours: "6 hrs",
    assessmentTask: "02 Laboratory Exercise 1",
    learningObjectives: [
      "Determine the relationship between artificial intelligence and robotics (CO1)",
      "Expound on Asimov's Laws of Robotics (CO1)",
      "Differentiate the types of robots and list major robot components (CO2)"
    ],
    courseOutcomes: ["CO1", "CO2"],
    subtopics: ["Overview of Robotics Fundamentals", "History of Robotics", "Types of Robots", "Components of a Robot"],
    prerequisites: "Embedded Systems Basics",
    allowedScope: "Robotic actuators, sensors, controllers, chassis kinematics, industrial vs service robot classifications."
  },
  {
    id: "it1919_w05",
    subjectCode: "IT1919",
    subjectName: "Robot Dynamics Fundamentals",
    courseLevel: "Undergraduate (BSIT 3rd Year)",
    topicTitle: "Kinematic Modeling, Forward Kinematics, and Linkages",
    week: "5",
    labHours: "3 hrs",
    assessmentTask: "03 Laboratory Exercise 1",
    learningObjectives: [
      "Formulate forward kinematics equations for planar robot linkages (CO1, CO3)",
      "Derive Denavit-Hartenberg (DH) parameter tables for multi-joint manipulators (CO3)",
      "Calculate end-effector position and orientation from joint angles (CO3, CO4)"
    ],
    courseOutcomes: ["CO1", "CO3", "CO4"],
    subtopics: ["Kinematic Chains and Links", "Forward Kinematics Formulation", "Denavit-Hartenberg (DH) Parameters", "Coordinate Transformations"],
    prerequisites: "Embedded Systems Basics and Robotics Fundamentals",
    allowedScope: "Forward kinematics, link lengths, joint coordinate frames, DH convention, planar 2-DOF and 3-DOF manipulator arm calculations."
  },
  {
    id: "it1919_03",
    subjectCode: "IT1919",
    subjectName: "Robot Dynamics Fundamentals",
    courseLevel: "Undergraduate (BSIT 3rd Year)",
    topicTitle: "Simple Machines, Mechanical Advantage, and Efficiency",
    week: "6-7",
    labHours: "6 hrs",
    assessmentTask: "03 Laboratory Exercise 1",
    learningObjectives: [
      "Compare the types of simple machines used in robotics (CO2)",
      "Provide practical examples of robotic mechanical linkages (CO2, CO3)",
      "Solve for the mechanical advantage and mechanical efficiency of a machine (CO3, CO4)"
    ],
    courseOutcomes: ["CO2", "CO3", "CO4"],
    subtopics: ["Simple Machines Fundamentals", "Mechanical Advantage", "Mechanical Efficiency"],
    prerequisites: "General Physics and Vector Mathematics",
    allowedScope: "Levers, gear trains, torque ratio calculations, transmission efficiency, robotic joint torque equilibrium."
  },
  {
    id: "it1919_04",
    subjectCode: "IT1919",
    subjectName: "Robot Dynamics Fundamentals",
    courseLevel: "Undergraduate (BSIT 3rd Year)",
    topicTitle: "Fundamentals of Electricity, Electronics, and Circuit Elements",
    week: "8-9",
    labHours: "6 hrs",
    assessmentTask: "04 Laboratory Exercise 1",
    learningObjectives: [
      "Determine the relationship between charge, current, voltage, and power (CO3)",
      "Describe how electrical energy is regulated in robotic applications (CO3, CO4)",
      "Identify basic schematic symbols and wire circuit elements correctly (CO4)"
    ],
    courseOutcomes: ["CO3", "CO4"],
    subtopics: ["Systems of Units", "Charge and Current", "Voltage", "Energy and Power", "Circuit Elements"],
    prerequisites: "Basic Circuit Theory",
    allowedScope: "Ohm's Law, Kirchhoff's Laws, breadboard power buses, passive components (resistors, capacitors, diodes), multimeter measurement."
  },
  {
    id: "it1919_05",
    subjectCode: "IT1919",
    subjectName: "Robot Dynamics Fundamentals",
    courseLevel: "Undergraduate (BSIT 3rd Year)",
    topicTitle: "Microcontrollers, Arduino Architecture, and Interfacing",
    week: "11-12",
    labHours: "6 hrs",
    assessmentTask: "05 Laboratory Exercise 1",
    learningObjectives: [
      "Identify the characteristics and components of a microcontroller (CO3)",
      "Differentiate the parts of an Arduino board and pinout mappings (CO3)",
      "Upload programs to an Arduino board and verify execution (CO4)"
    ],
    courseOutcomes: ["CO3", "CO4"],
    subtopics: ["Microcontrollers Fundamentals", "Arduino Board Architecture", "GPIO and Power Pins"],
    prerequisites: "Basic Electronics and Hookup Wiring",
    allowedScope: "ATmega328P architecture, USB serial bootloader, digital I/O pins, analog ADC pins, hardware interrupt pins."
  },
  {
    id: "it1919_06",
    subjectCode: "IT1919",
    subjectName: "Robot Dynamics Fundamentals",
    courseLevel: "Undergraduate (BSIT 3rd Year)",
    topicTitle: "Microcontroller Programming and Actuator Control",
    week: "13",
    labHours: "3 hrs",
    assessmentTask: "06 Laboratory Exercise 1",
    learningObjectives: [
      "Write sketches using the Arduino programming language structure (setup/loop) (CO4)",
      "Control digital output pins and built-in LED blinking sequences (CO4)",
      "Implement delay and timer-based actuator state transitions (CO4)"
    ],
    courseOutcomes: ["CO4"],
    subtopics: ["Microcontroller Programming", "The Arduino Language", "LED Programming"],
    prerequisites: "C/C++ Programming Basics",
    allowedScope: "pinMode(), digitalWrite(), delay(), digitalRead(), serial baud communication debugging."
  },

  // ==========================================================================
  // --- INTE1051: ROBOT ASSEMBLY AND PROGRAMMING (IT ELECTIVE 3) ---
  // ==========================================================================
  {
    id: "inte1051_01",
    subjectCode: "INTE1051",
    subjectName: "Robot Assembly and Programming",
    courseLevel: "Undergraduate (BSIT 4th Year)",
    topicTitle: "Review of Robotics Fundamentals, History, and Classification",
    week: "1-2",
    labHours: "6 hrs",
    assessmentTask: "01 Laboratory Exercise 1",
    learningObjectives: [
      "Distinguish the basic concepts involved in robot components (CO1)",
      "Differentiate the functions of a robot depending on its use and scenario (CO2)"
    ],
    courseOutcomes: ["CO1", "CO2"],
    subtopics: ["Review of Robotics Fundamentals", "History and Laws", "Classification and Components"],
    prerequisites: "Robot Dynamics Fundamentals (IT1919)",
    allowedScope: "Degrees of freedom, serial vs parallel manipulators, mobile platform taxonomy, forward vs inverse kinematics."
  },
  {
    id: "inte1051_02",
    subjectCode: "INTE1051",
    subjectName: "Robot Assembly and Programming",
    courseLevel: "Undergraduate (BSIT 4th Year)",
    topicTitle: "Basic Robot Movements, Coordinates, and Joint Frames",
    week: "3-4",
    labHours: "6 hrs",
    assessmentTask: "02 Laboratory Exercise 1",
    learningObjectives: [
      "Demonstrate movement in robotic configurations via motion calibration (CO1)",
      "Analyze basic dynamics of joints via prototyping (CO2)"
    ],
    courseOutcomes: ["CO1", "CO2"],
    subtopics: ["Basic Robot Movements", "Robotic Joints, Coordinates and Frames", "Programming Modes and Applications"],
    prerequisites: "Trigonometry and Coordinate Systems",
    allowedScope: "Cartesian, cylindrical, and articulated frames, joint velocity limits, motion planning, servo calibration."
  },
  {
    id: "inte1051_03",
    subjectCode: "INTE1051",
    subjectName: "Robot Assembly and Programming",
    courseLevel: "Undergraduate (BSIT 4th Year)",
    topicTitle: "Automation and Autonomy: Architecture and Telesystems",
    week: "6-7",
    labHours: "6 hrs",
    assessmentTask: "03 Laboratory Exercise 1",
    learningObjectives: [
      "Differentiate automation and autonomy in implementing robots (CO1)",
      "Create a robot that demonstrates operational loops (CO2)"
    ],
    courseOutcomes: ["CO1", "CO2"],
    subtopics: ["Automation and Autonomy", "Four Sliders of Autonomous Capabilities", "Operational Architecture and Telesystems"],
    prerequisites: "Control Systems Basics",
    allowedScope: "Sense-Plan-Act architecture, open-loop vs closed-loop feedback, teleoperation vs supervisory autonomy."
  },
  {
    id: "inte1051_04",
    subjectCode: "INTE1051",
    subjectName: "Robot Assembly and Programming",
    courseLevel: "Undergraduate (BSIT 4th Year)",
    topicTitle: "Reactive Functionality and Robot Locomotion",
    week: "8-9",
    labHours: "6 hrs",
    assessmentTask: "04 Laboratory Exercise 1",
    learningObjectives: [
      "Create a basic schema based on simple robot behaviors (CO2)",
      "Create a robot that demonstrates robotic locomotion (CO1, CO2)"
    ],
    courseOutcomes: ["CO1", "CO2"],
    subtopics: ["Reactive Functionality", "Theories and Cycles", "Robot Locomotion"],
    prerequisites: "State Machine Programming",
    allowedScope: "Subsumption architecture, Braitenberg vehicles, differential drive locomotion, wheeled robot gait cycles."
  },
  {
    id: "inte1051_05",
    subjectCode: "INTE1051",
    subjectName: "Robot Assembly and Programming",
    courseLevel: "Undergraduate (BSIT 4th Year)",
    topicTitle: "Sensors and Actuators Interfacing in Moving Robots",
    week: "11-13",
    labHours: "9 hrs",
    assessmentTask: "05 Laboratory Exercise 1",
    learningObjectives: [
      "Distinguish sensor and actuator according to their type (CO3)",
      "Design a moving robot that integrates sensors into autonomous loops (CO1, CO3)"
    ],
    courseOutcomes: ["CO1", "CO3"],
    subtopics: ["Sensors and Actuators", "Sensor Principles", "Actuators Control"],
    prerequisites: "Microcontroller Interfacing",
    allowedScope: "Optical reflectance sensors, sonar ranging, DC motors with encoders, H-bridge PWM driver interfacing."
  },
  {
    id: "inte1051_06",
    subjectCode: "INTE1051",
    subjectName: "Robot Assembly and Programming",
    courseLevel: "Undergraduate (BSIT 4th Year)",
    topicTitle: "Sensor Fusion, Multi-Sensor Suites, and Range Sensing",
    week: "15-17",
    labHours: "9 hrs",
    assessmentTask: "06 Laboratory Exercise 1",
    learningObjectives: [
      "Distinguish different behaviors in having multiple sensors in a robot (CO3)",
      "Build a working robot prototype that shows sensor modalities (CO1, CO3)"
    ],
    courseOutcomes: ["CO1", "CO3"],
    subtopics: ["Sensor Fusion", "Basic Combination and Behaviors in Sensors", "Sensor Suite Attributes and Range Sensing"],
    prerequisites: "Sensor Interfacing",
    allowedScope: "Complementary sensor filtering, obstacle avoidance decision arbitration, dead reckoning, range verification."
  },

  // ==========================================================================
  // --- ENGR1037: ROBOTICS & AUTOMATION (IT ELECTIVE 4) ---
  // ==========================================================================
  {
    id: "engr1037_01",
    subjectCode: "ENGR1037",
    subjectName: "Robotics & Automation",
    courseLevel: "Undergraduate (BSIT 4th Year)",
    topicTitle: "Class Orientation, Robotics Overview, and Industrial Applications",
    week: "1-2",
    labHours: "3 hrs",
    assessmentTask: "01 Laboratory Exercise 1",
    learningObjectives: [
      "Explain the fundamentals of robotics and automation (CO1)",
      "Trace the history of robotics and compare industrial vs service robots (CO1)"
    ],
    courseOutcomes: ["CO1"],
    subtopics: ["Class Orientation", "Robotics Overview", "History of Robotics", "Industrial and Service Robots"],
    prerequisites: "None",
    allowedScope: "Robotics standards, industrial robotic workcells, automation hierarchies, workplace safety regulations."
  },
  {
    id: "engr1037_02",
    subjectCode: "ENGR1037",
    subjectName: "Robotics & Automation",
    courseLevel: "Undergraduate (BSIT 4th Year)",
    topicTitle: "Sensors, Actuators, Controllers, and Power Systems",
    week: "3",
    labHours: "3 hrs",
    assessmentTask: "02 Laboratory Exercise 1",
    learningObjectives: [
      "Identify robot components and functions including sensors, actuators, and controllers (CO1)",
      "Analyze power system requirements and regulation for mobile robotic platforms (CO1)"
    ],
    courseOutcomes: ["CO1"],
    subtopics: ["Sensors", "Actuators", "Controllers", "Power Systems"],
    prerequisites: "Basic Physics",
    allowedScope: "Battery technologies (LiPo/18650), voltage regulators (buck/boost), motor power requirements, microcontroller current limits."
  },
  {
    id: "engr1037_03",
    subjectCode: "ENGR1037",
    subjectName: "Robotics & Automation",
    courseLevel: "Undergraduate (BSIT 4th Year)",
    topicTitle: "Mechanical Assembly, Electrical Connections, and Safety Procedures",
    week: "4-5",
    labHours: "4 hrs",
    assessmentTask: "03 Laboratory Exercise 1",
    learningObjectives: [
      "Assemble robotic hardware components safely following ESD protocols (CO2)",
      "Construct secure electrical connections and power distribution rails (CO2)"
    ],
    courseOutcomes: ["CO2"],
    subtopics: ["Mechanical Assembly", "Electrical Connections", "Safety Procedures"],
    prerequisites: "Workshop Tool Safety",
    allowedScope: "Chassis assembly, terminal block wiring, fusing, anti-static wrist strap usage, short-circuit prevention."
  },
  {
    id: "engr1037_04",
    subjectCode: "ENGR1037",
    subjectName: "Robotics & Automation",
    courseLevel: "Undergraduate (BSIT 4th Year)",
    topicTitle: "Microcontrollers, Breadboarding, and Motor Drivers",
    week: "6",
    labHours: "4 hrs",
    assessmentTask: "04 Laboratory Exercise 1",
    learningObjectives: [
      "Construct basic robotic circuits on breadboards with microcontrollers (CO2)",
      "Interface L298N/L293D motor drivers to control bidirectional motor operation (CO2)"
    ],
    courseOutcomes: ["CO2"],
    subtopics: ["Microcontrollers", "Breadboarding", "Motor Drivers"],
    prerequisites: "Mechanical Assembly",
    allowedScope: "Dual H-bridge operation, logic vs motor power isolation, common ground bonding, flyback diode protection."
  },
  {
    id: "engr1037_05",
    subjectCode: "ENGR1037",
    subjectName: "Robotics & Automation",
    courseLevel: "Undergraduate (BSIT 4th Year)",
    topicTitle: "Programming Fundamentals, Arduino IDE, and Robot Control Commands",
    week: "7-8",
    labHours: "4 hrs",
    assessmentTask: "05 Laboratory Exercise 1",
    learningObjectives: [
      "Program robotic movements using programming logic (CO3)",
      "Develop control commands for forward, reverse, and pivot steering in Arduino IDE (CO3)"
    ],
    courseOutcomes: ["CO3"],
    subtopics: ["Programming Fundamentals", "Arduino IDE", "Robot Control Commands"],
    prerequisites: "C/C++ Basics",
    allowedScope: "Motor speed modulation via analogWrite() PWM, differential steering routines, command functions."
  },
  {
    id: "engr1037_06",
    subjectCode: "ENGR1037",
    subjectName: "Robotics & Automation",
    courseLevel: "Undergraduate (BSIT 4th Year)",
    topicTitle: "Sensor Programming and Feedback Systems",
    week: "9-10",
    labHours: "4 hrs",
    assessmentTask: "06 Laboratory Exercise 1",
    learningObjectives: [
      "Develop programs integrating sensors and actuators into real-time feedback loops (CO3)",
      "Calibrate analog and digital sensors for environmental thresholding (CO3)"
    ],
    courseOutcomes: ["CO3"],
    subtopics: ["Sensor Programming", "Feedback Systems", "Threshold Calibration"],
    prerequisites: "Robot Control Commands",
    allowedScope: "IR reflectance calibration, ultrasonic echo timing pulseIn(), closed-loop speed adjust."
  },
  {
    id: "engr1037_07",
    subjectCode: "ENGR1037",
    subjectName: "Robotics & Automation",
    courseLevel: "Undergraduate (BSIT 4th Year)",
    topicTitle: "Autonomous Line-Following and Obstacle Avoidance Systems",
    week: "11-12",
    labHours: "3 hrs",
    assessmentTask: "07 Laboratory Exercise 1",
    learningObjectives: [
      "Implement autonomous robot behaviors including optical line tracking (CO3)",
      "Integrate obstacle detection distance thresholds and collision-avoidance state transitions (CO3)"
    ],
    courseOutcomes: ["CO3"],
    subtopics: ["Line Following Robots", "Obstacle Avoidance Systems"],
    prerequisites: "Feedback Systems",
    allowedScope: "Dual/triple IR line tracking algorithm, ultrasonic obstacle scanning, emergency stop and detour navigation."
  },
  {
    id: "engr1037_08",
    subjectCode: "ENGR1037",
    subjectName: "Robotics & Automation",
    courseLevel: "Undergraduate (BSIT 4th Year)",
    topicTitle: "Problem-Based Learning and Practical Robotics Applications",
    week: "13-14",
    labHours: "4 hrs",
    assessmentTask: "08 Laboratory Exercise 1",
    learningObjectives: [
      "Troubleshoot robot hardware and software issues systematically (CO4)",
      "Design robotic solutions for manufacturing, agriculture, healthcare, or smart systems (CO4)"
    ],
    courseOutcomes: ["CO4"],
    subtopics: ["Problem-Based Learning", "Robotics in Manufacturing, Agriculture, Healthcare, and Smart Systems"],
    prerequisites: "Autonomous Robot Behaviors",
    allowedScope: "Fault isolation, signal measurement, power drop debugging, application requirements analysis."
  },
  {
    id: "engr1037_09",
    subjectCode: "ENGR1037",
    subjectName: "Robotics & Automation",
    courseLevel: "Undergraduate (BSIT 4th Year)",
    topicTitle: "Integrated Robot Project Development",
    week: "15-17",
    labHours: "4 hrs",
    assessmentTask: "09 Laboratory Exercise 1",
    learningObjectives: [
      "Integrate robot assembly and programming concepts into a complete prototype project (CO4)",
      "Validate autonomous task execution and present engineering documentation (CO4)"
    ],
    courseOutcomes: ["CO4"],
    subtopics: ["Robot Project Development", "System Integration", "Testing and Documentation"],
    prerequisites: "Problem-Based Learning",
    allowedScope: "Complete system testing, performance optimization, project report presentation, demonstration."
  }
];

export function findSyllabusTopic(subjectCode, topicTitle) {
  if (!topicTitle) return null;
  const cleanTitle = topicTitle.toLowerCase().replace(/[^a-z0-9]/g, "");
  return OFFICIAL_SYLLABUS_TOPICS.find((t) => {
    if (subjectCode && t.subjectCode !== subjectCode) return false;
    const itemTitle = t.topicTitle.toLowerCase().replace(/[^a-z0-9]/g, "");
    return itemTitle.includes(cleanTitle) || cleanTitle.includes(itemTitle);
  });
}
