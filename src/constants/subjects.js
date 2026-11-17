/**
 * Central Subject Data Source for SMARTLAB
 * Official STI West Negros University - College of Information and Communications Technology
 * BS Information Technology Curriculum: IT Electives 1 through 4
 */
export const CENTRAL_SUBJECTS = [
  {
    id: 101,
    code: "IT Elective 1",
    courseCode: "INTE1015",
    name: "Computer Systems Architecture (INTE1015)",
    description: "This course includes the study of the evolution of computer architecture and the factors influencing the design of hardware and software elements of computer systems. The focus is on the understanding of the design issues specifically the instruction set architecture and hardware architecture.",
    accessCode: "ITE1-1015",
    yearSemester: "3rd Year, 1st Semester",
    credit: "2 units lec, 1 unit lab",
    contactHours: 54,
    prerequisite: "Computer Programming 2",
    learningOutcomes: [
      "CO1. Categorize the basic hardware and software components of a computer system;",
      "CO2. Classify the representations of each data types represented in a computer system; and",
      "CO3. Assess the efficiency of each hardware or software implemented in a modern computer system through the use of programs such as benchmarking tools and process managers."
    ],
    learningObjectives: [
      "Assess basic knowledge and understanding regarding computer architecture through objects and diagrams (CO1)",
      "Compare data represented in the system stored in registers and in memory (CO2)",
      "Classify common hardware architectures, parallelism, and pipelining (CO3)",
      "Incorporate memory characteristics, caching, and data transfer techniques (CO1, CO3)",
      "Examine computer bus technologies, protocols, and data transmission methods (CO1, CO3)",
      "Compare I/O architecture, devices, controllers, and buffering performance (CO3)",
      "Differentiate storage access algorithms, disk arrays, and cloud storage (CO1, CO3)",
      "Classify advanced architectures including multiprocessing, vector processing, and GPU (CO3)"
    ]
  },
  {
    id: 102,
    code: "IT Elective 2",
    courseCode: "INTE1019",
    name: "Enterprise Architecture (INTE1019)",
    description: "This course trains students to create enterprise architecture models and sketches.",
    accessCode: "ITE2-1019",
    yearSemester: "3rd Year, 2nd Semester",
    credit: "2 units lec, 1 unit lab",
    contactHours: 54,
    prerequisite: "IT Elective 1 (INTE1015)",
    learningOutcomes: [
      "CO1. Evaluate concepts, methods, frameworks and approaches related to enterprise architecture, that could aid strategic planning and/or problem solving in an enterprise;",
      "CO2. Analyze and validate the functionality and effectivity of enterprise architecture modeling; and",
      "CO3. Create, design or evaluate simple enterprise architectural models and/or planning strategies."
    ],
    learningObjectives: [
      "Establish a clear understanding of enterprise architecture and its relation to information technology (CO1)",
      "Analyze the symbolic and semantic models in enterprise architecture modeling (CO1)",
      "Navigate the features and functionalities of an enterprise architecture modeling tool (CO3)",
      "Examine the different frameworks that are used in enterprise architecture modeling (CO1)",
      "Analyze some languages, including their concepts that are used in developing an enterprise architecture model (CO1)",
      "Dissect the concepts incorporated in different enterprise architecture layers (CO1)",
      "Discuss different actions and activities related to enterprise architecture modeling (CO1)",
      "Analyze different modeling guidelines that would aid enterprise architecture model development (CO1, CO2)",
      "Analyze the different viewpoints that can be used in enterprise architecture modeling (CO1)",
      "Examine methods of analyzing an enterprise architectural model (CO1)"
    ]
  },
  {
    id: 105,
    code: "IT1919",
    courseCode: "IT1919",
    name: "Robot Dynamics Fundamentals (IT1919)",
    description: "This course provides an introduction to the concepts, theories, and components that serve as the bases for the design of classical and modern operating systems and robotic foundations. Topics include process and memory management, embedded systems, simple machines, electricity and electronics, and microcontroller fundamentals.",
    accessCode: "IT1919-01",
    yearSemester: "3rd Year, 2nd Semester",
    credit: "2 units lec, 1 unit lab",
    contactHours: 54,
    prerequisite: "Computer Systems Architecture (INTE1015)",
    learningOutcomes: [
      "CO1: Determine the relationship among concepts involved in robotics;",
      "CO2: Analyze the purpose of the major components of a robot;",
      "CO3: Design robots for specific activities and scenarios; and",
      "CO4: Apply programming techniques in building robots."
    ],
    learningObjectives: [
      "List and describe the major components, architecture, and development steps of an embedded system",
      "Determine the relationship between AI and robotics, and expound on Asimov's Laws of Robotics",
      "Compare types of simple machines, and calculate mechanical advantage and mechanical efficiency",
      "Determine relationships between charge, current, voltage, energy, and power in circuit elements",
      "Identify characteristics and components of microcontrollers and Arduino boards",
      "Write sketches in the Arduino language to program microcontrollers and control LED indicators"
    ]
  },
  {
    id: 103,
    code: "IT Elective 3",
    courseCode: "INTE1051",
    name: "Robot Assembly and Programming (INTE1051)",
    description: "This course covers robot assembly, programming, kinematics, and control. Topics include basic robot movements, robotic joints, coordinates and frames, automation vs autonomy, reactive functionality, sensors and actuators, and sensor fusion.",
    accessCode: "ITE3-1051",
    yearSemester: "4th Year, 1st Semester",
    credit: "2 units lec, 1 unit lab",
    contactHours: 54,
    prerequisite: "Robot Dynamics Fundamentals (IT1919)",
    learningOutcomes: [
      "CO1. Program a robot that performs algorithms related to kinematics and control;",
      "CO2. Analyze robot movements and characteristics;",
      "CO3. Demonstrate how robot sensors function."
    ],
    learningObjectives: [
      "Distinguish basic concepts, history, laws, and components involved in robotics (CO1, CO2)",
      "Demonstrate movement in robotic configurations via motion calibration and joint dynamics (CO1, CO2)",
      "Differentiate automation and autonomy in implementing operational loops and telesystems (CO1, CO2)",
      "Create reactive schemas based on simple robot behaviors and locomotion cycles (CO1, CO2)",
      "Distinguish sensor and actuator modalities and design moving robot platforms (CO1, CO3)",
      "Implement sensor fusion combining multiple sensor suite attributes and range sensing (CO1, CO3)"
    ]
  },
  {
    id: 104,
    code: "IT Elective 4",
    courseCode: "ENGR1037",
    name: "Robotics & Automation (ENGR1037)",
    description: "This course introduces students to the fundamentals of robotics, robot assembly, programming, and automation systems. It covers robot components, sensors, actuators, controllers, mechanical assembly, programming logic, troubleshooting, and real-world robotic applications.",
    accessCode: "ITE4-1037",
    yearSemester: "4th Year, 2nd Semester",
    credit: "3 Units (2 Hours Lecture, 3 Hours Laboratory per Week)",
    contactHours: 90,
    prerequisite: "None",
    learningOutcomes: [
      "CO1: Explain robotics and automation concepts.",
      "CO2: Assemble robotic hardware and construct circuits.",
      "CO3: Program robots and integrate sensors/actuators.",
      "CO4: Troubleshoot, design solutions, and develop complete robotic projects."
    ],
    learningObjectives: [
      "Explain the fundamentals of robotics, history, and industrial/service applications (CO1)",
      "Identify robot components including sensors, actuators, controllers, and power systems (CO1)",
      "Assemble robotic hardware safely, construct breadboard circuits, and interface motor drivers (CO2)",
      "Program robotic movements using programming logic and Arduino IDE control commands (CO3)",
      "Develop programs integrating sensor feedback systems, line following, and obstacle avoidance (CO3)",
      "Troubleshoot robot hardware/software issues and integrate concepts into a complete final project (CO4)"
    ]
  },
  {
    id: 106,
    code: "INTE1027",
    courseCode: "INTE1027",
    name: "Programming Languages (INTE1027)",
    description: "Study of practical paradigms and structural design of modern programming languages. Covers syntax analysis, semantic verification, type checking, imperative, functional, and object-oriented paradigms.",
    accessCode: "ITE3-1027",
    yearSemester: "4th Year, 1st Semester",
    credit: "2 units lec, 1 unit lab",
    contactHours: 54,
    prerequisite: "IT Elective 2 (INTE1019)",
    learningOutcomes: [
      "CO1: Analyze lexical and syntactic structures across programming paradigms.",
      "CO2: Implement grammar parsers, AST trees, and runtime evaluators.",
      "CO3: Compare memory management, type inference, and concurrency mechanisms."
    ],
    learningObjectives: [
      "Examine language translation pipelines from source tokens to binary execution",
      "Construct recursive-descent parsers and evaluate abstract syntax trees",
      "Evaluate dynamic versus static type systems and scope resolution rules"
    ]
  },
  {
    id: 107,
    code: "INTE1049",
    courseCode: "INTE1049",
    name: "Robotics Foundations (INTE1049)",
    description: "Introduction to autonomous robotics, spatial coordinates, differential drive kinematics, sensing pipelines, and embedded real-time robotics operating environments.",
    accessCode: "ITE3-1049",
    yearSemester: "4th Year, 1st Semester",
    credit: "2 units lec, 1 unit lab",
    contactHours: 54,
    prerequisite: "Robot Dynamics Fundamentals (IT1919)",
    learningOutcomes: [
      "CO1: Formulate forward and inverse kinematics models for planar manipulators.",
      "CO2: Interface optical encoders, IMU telemetry, and proximity sensors.",
      "CO3: Implement closed-loop PID control loops for mobile robotics."
    ],
    learningObjectives: [
      "Derive transformation matrices and kinematic equations for robotic arms",
      "Calibrate ultrasonic and infrared rangefinder sensors for environment mapping",
      "Tweak proportional-integral-derivative velocity profiles for tracked mobile platforms"
    ]
  },
  {
    id: 108,
    code: "INTE1060",
    courseCode: "INTE1060",
    name: "Software Engineering & Quality Assurance (INTE1060)",
    description: "Covers disciplined methodologies for specification, architectural design, automated testing, continuous integration, and quality assurance in mission-critical applications.",
    accessCode: "ITE4-1060",
    yearSemester: "4th Year, 2nd Semester",
    credit: "2 units lec, 1 unit lab",
    contactHours: 54,
    prerequisite: "Enterprise Architecture (INTE1019)",
    learningOutcomes: [
      "CO1: Design software architectural blueprints following modern design patterns.",
      "CO2: Construct automated unit, integration, and end-to-end testing suites.",
      "CO3: Apply code quality audits, static analysis metrics, and CI/CD pipelines."
    ],
    learningObjectives: [
      "Diagram domain models, sequence interactions, and component boundaries",
      "Author test harnesses verifying regression prevention and edge case coverage",
      "Formulate CI/CD release verification gates measuring cyclomatic complexity"
    ]
  },
];

export const SUPPORTED_ELECTIVES = CENTRAL_SUBJECTS.map((s) => ({
  code: s.code,
  courseCode: s.courseCode,
  name: s.name,
  id: s.id,
  learningOutcomes: s.learningOutcomes,
  learningObjectives: s.learningObjectives,
}));
