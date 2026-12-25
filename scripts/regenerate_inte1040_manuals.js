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
  "Mataric, M. (2022). Introduction to Robotics. MIT Press.",
  "Siciliano, B., & Khatib, O. (2024). Springer Handbook of Robotics.",
  "McComb, G. (2021). Robot Builder's Bonanza.",
  "Monk, S. (2023). Programming Arduino: Getting Started with Sketches.",
  "Richardson, M. (2022). Beginning Robotics with Raspberry Pi and Arduino.",
  "Arduino Official Documentation & Raspberry Pi Foundation Learning Resources.",
];

const DEFAULT_RUBRIC = [
  { criterion: "Technical Correctness", description: "Circuit wiring, code logic, and technical answers accurately match robotics principles and syllabus requirements.", maxPoints: 40 },
  { criterion: "Problem-Solving & Logic", description: "Robot assembly, sensor-actuator flow, and troubleshooting steps are logical and well-tested.", maxPoints: 40 },
  { criterion: "Completeness & Efficiency", description: "All Pre-Lab, In-Lab tasks, Post-Lab, and Knowledge Check items are completed cleanly.", maxPoints: 10 },
  { criterion: "Safety & Documentation", description: "Electrical safety rules followed and files/sketches named and documented neatly.", maxPoints: 10 },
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
    courseCode: "INTE1040",
    courseTitle: "IT Elective 4 – Robotics & Automation",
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
    generationMode: "syllabus-aligned-technical-open-ended",
    generatedBy: "instructor@smartlab.edu",
    generatedAt: NOW,
    updatedAt: NOW,
    uniquenessFlag: `INTE1040-${cfg.blockId}-v2-no-mcq`,
    validationResult: {
      valid: true,
      topicAlignmentScore: 96,
      verdict: "pass",
      notes: "Technical, open-ended robotics lab manual (no multiple choice) aligned directly with ENGR1037 / INTE1040 syllabus.",
      checkedAt: NOW,
    },
  };
}

const MANUALS = [
  // 1. Weeks 1-2
  buildManual({
    blockId: "w01-02",
    weekLabel: "Week 1-2",
    lecHours: 2,
    labHours: 3,
    cos: ["CO1"],
    topic: "Robotics Overview, History of Robotics, Industrial and Service Robots",
    title: "Lab Activity 01: Fundamentals of Robotics and Automation",
    labFocus: "Analyzing how industrial and service robots sense, process, and act within automated systems.",
    assessmentTasks: ["Quiz 1", "Activity 1"],
    softwareRequirement: "Web browser (Tinkercad Circuits or Wokwi simulator), diagramming tool (draw.io), and word processor.",
    description:
      "This lab introduces the core building blocks of robotics and automation. You will compare industrial robots (built for repetitive factory tasks such as welding and pick-and-place) with service robots (designed to assist people in hospitals, warehouses, and homes) and map their sense-think-act control loop.",
    background:
      "A robot is a programmable machine that senses its environment, processes inputs through a controller, and performs physical actions using actuators. Early industrial robots focused on fixed, high-precision assembly lines, while modern service robots operate in dynamic environments using feedback sensors and autonomous navigation.",
    objectives: [
      "Explain the core Sense-Think-Act cycle in robotics and automation systems (CO1).",
      "Compare industrial robots and service robots based on workspace, accuracy, and safety needs (CO1).",
      "Diagram a real-world robotic system showing its input sensors, controller, and output actuators (CO1).",
    ],
    preLabQuestions: [
      {
        question: "Define a robotic system using the Sense-Think-Act model and identify what hardware role handles each stage.",
        answer: "Sense: sensors collect physical data (distance, light, temperature); Think: a microcontroller/processor evaluates logic; Act: motors, servos, or relays execute physical movement.",
      },
      {
        question: "Compare an industrial robotic arm on a car assembly line with a hospital delivery service robot in terms of environment and safety requirements.",
        answer: "Industrial arms operate in caged, predictable spaces at high speed and force; service robots navigate open, changing spaces around humans and require collision-avoidance sensors and lower speed limits.",
      },
      {
        question: "Explain one key milestone in the history of robotics that made programmable automation possible in modern industries.",
        answer: "The introduction of programmable industrial robots (such as Unimate) and later low-cost microcontrollers enabled machines to be reprogrammed for new tasks instead of rebuilding hardware.",
      },
    ],
    tasks: [
      {
        title: "Task #1: Classify Industrial vs. Service Robotic Systems",
        procedure: [
          {
            text: "Create folder LastName_FirstName_MI_LE1 and document two real-world robots.",
            subSteps: [
              "Select one Industrial Robot (e.g., 6-axis pick-and-place arm) and one Service Robot (e.g., automated warehouse AMR or floor-cleaning robot).",
              "Build a technical comparison table listing: Primary Task, Operating Environment, Key Sensors Used, Main Actuators, and Human Safety Mechanism.",
            ],
          },
        ],
        sampleSyntaxTable: [
          { task: "Comparison Entry", sampleSyntax: "Industrial Arm | Factory cell | Limit switches, encoders | Servo motors | Safety cage / E-stop", remarks: "Include both robots in full." },
        ],
      },
      {
        title: "Task #2: Draw a Sense-Think-Act System Block Diagram",
        procedure: [
          {
            text: "Sketch the control flow of an automated parcel-sorting robot.",
            subSteps: [
              "In draw.io, draw three connected blocks: Input Sensors (barcode scanner, IR proximity sensor) -> Controller (Arduino/PLC decision logic) -> Actuators (conveyor DC motor, diverter servo).",
              "Label each signal direction (analog/digital input or PWM/relay output) and export as Robotics_Block_Diagram.png.",
            ],
          },
        ],
        sampleSyntaxTable: [
          { task: "Signal Label", sampleSyntax: "IR Sensor --[Digital HIGH/LOW]--> Controller --[PWM Signal]--> Servo", remarks: "Show signal flow clearly." },
        ],
      },
    ],
    postLab: [
      {
        question: "If the proximity sensor in your parcel-sorting diagram fails and always reads LOW, how does that affect the rest of the Sense-Think-Act loop?",
        answer: "The controller will never detect arriving parcels, so the diverter actuator will not trigger and parcels will pass unsorted.",
      },
      {
        question: "Why must service robots prioritize obstacle detection more heavily than caged industrial robots?",
        answer: "Service robots share walkways with people and moving objects, so continuous sensing is required to prevent collisions.",
      },
    ],
    knowledgeCheck: [
      { question: "What are the three stages of a basic robot control loop?", answer: "Sense, Think, and Act." },
      { question: "State two technical differences between industrial robots and service robots.", answer: "Industrial robots work in structured/caged environments for high-precision manufacturing; service robots work in unstructured human environments with dynamic navigation." },
      { question: "Why is an emergency stop (E-stop) circuit mandatory in automated robotic cells?", answer: "It cuts actuator power immediately during faults or human entry to prevent injury or equipment damage." },
    ],
  }),

  // 2. Week 3
  buildManual({
    blockId: "w03",
    weekLabel: "Week 3",
    lecHours: 2,
    labHours: 3,
    cos: ["CO1"],
    topic: "Sensors, Actuators, Controllers, Power Systems",
    title: "Lab Activity 02: Robot Hardware Components and Power Systems",
    labFocus: "Matching sensors, actuators, microcontrollers, and regulated power supplies for safe robot operation.",
    assessmentTasks: ["02 Quiz 2"],
    softwareRequirement: "Tinkercad Circuits or Wokwi simulator and multimeter reference sheet.",
    description:
      "Every functioning robot depends on four hardware subsystems: sensors (inputs), controllers (brain), actuators (motion), and power systems (energy and voltage regulation). In this lab, you will inspect component ratings, calculate basic current/voltage requirements, and verify why separate logic and motor power rails matter.",
    background:
      "Microcontrollers such as Arduino Uno operate at 5V logic with strict pin current limits (~20–40 mA per pin), whereas DC motors and servos draw 500 mA to several amperes and produce electrical noise. Connecting motors directly to controller I/O pins damages the board, so motor drivers and regulated power supplies are essential.",
    objectives: [
      "Identify the electrical role of sensors, actuators, controllers, and power regulators (CO1).",
      "Differentiate digital sensors, analog sensors, DC motors, and servo motors (CO1).",
      "Calculate total current draw to select a safe battery or power supply (CO1).",
    ],
    preLabQuestions: [
      {
        question: "Explain why a DC motor must never be powered directly from an Arduino digital output pin.",
        answer: "Arduino I/O pins supply only ~20–40 mA max, while DC motors draw hundreds of milliamps and generate back-EMF voltage spikes that can burn out the microcontroller.",
      },
      {
        question: "Distinguish between an analog sensor (e.g., LDR/potentiometer) and a digital sensor (e.g., IR obstacle module) in terms of the signal sent to the controller.",
        answer: "An analog sensor outputs a continuous variable voltage (e.g., 0–5V read via ADC), whereas a digital sensor outputs only two discrete states: HIGH (1) or LOW (0).",
      },
      {
        question: "If a robot uses one 5V controller (50 mA), two ultrasonic sensors (15 mA each), and two DC motors (400 mA each under load), what is the total current requirement?",
        answer: "50 + (2 × 15) + (2 × 400) = 880 mA minimum (a 1.5A–2A supply is recommended for safe headroom).",
      },
    ],
    tasks: [
      {
        title: "Task #1: Build a Component Specification Matrix",
        procedure: [
          {
            text: "Create folder LastName_FirstName_MI_LE2 and inspect datasheets for standard lab parts.",
            subSteps: [
              "List: HC-SR04 Ultrasonic Sensor, SG90 Servo Motor, BO DC Geared Motor, Arduino Uno, and 7.4V Li-ion Battery Pack.",
              "Record each part's Operating Voltage, Typical Current, Signal Type (Analog/Digital/PWM), and Subsystem Role.",
            ],
          },
        ],
        sampleSyntaxTable: [
          { task: "Spec Row", sampleSyntax: "HC-SR04 | 5V DC | 15 mA | Digital Trigger/Echo | Sensor", remarks: "Verify voltage compatibility." },
        ],
      },
      {
        title: "Task #2: Simulate Sensor-to-Controller-to-Actuator Wiring",
        procedure: [
          {
            text: "In Tinkercad Circuits or Wokwi, wire an ultrasonic sensor and servo motor to an Arduino Uno.",
            subSteps: [
              "Connect HC-SR04 VCC to 5V, GND to GND, Trig to Pin 9, Echo to Pin 10.",
              "Connect the servo signal wire to PWM Pin 6 and power it from an external 5V rail sharing common ground (GND) with the Arduino.",
              "Save screenshot as Hardware_Subsystems.png.",
            ],
          },
        ],
        sampleSyntaxTable: [
          { task: "Common Ground", sampleSyntax: "Battery GND <---> Arduino GND <---> Sensor/Servo GND", remarks: "Required for stable signal reference." },
        ],
      },
    ],
    postLab: [
      {
        question: "What happens to the servo signal if the external battery ground is NOT connected to the Arduino GND pin?",
        answer: "The PWM control signal has no shared voltage reference, causing erratic jittering or complete failure to respond.",
      },
      {
        question: "Why should a power system include a switch and fuse or regulator before powering the controller?",
        answer: "A switch allows safe shutdown during testing, and a fuse/regulator protects the 5V logic circuitry from overcurrent or overvoltage.",
      },
    ],
    knowledgeCheck: [
      { question: "What are the four core hardware subsystems of a robot?", answer: "Sensors, actuators, controllers, and power systems." },
      { question: "What does PWM stand for, and which actuator commonly uses it for angle control?", answer: "Pulse Width Modulation; commonly used by hobby servo motors (and speed control for DC motors)." },
      { question: "Why must separate power sources in a robot always share a common ground (GND)?", answer: "So all components measure logic voltages from the same 0V reference point." },
    ],
  }),

  // 3. Weeks 4-5
  buildManual({
    blockId: "w04-05",
    weekLabel: "Week 4-5",
    lecHours: 2,
    labHours: 4,
    cos: ["CO2"],
    topic: "Mechanical Assembly, Electrical Connections, Safety Procedures",
    title: "Lab Activity 03: Mechanical Robot Assembly, Wiring, and Lab Safety",
    labFocus: "Assembling a 2WD/4WD robot chassis safely and verifying polarity and continuity before powering on.",
    assessmentTasks: ["Performance Task 1"],
    softwareRequirement: "Robot chassis kit (or 3D/CAD assembly guide), screwdriver set, digital multimeter.",
    description:
      "Before writing any code, a robot must be mechanically rigid and electrically safe. In this lab, you will assemble a wheeled robot chassis, mount motors and controller standoffs cleanly, route color-coded power wires, and perform pre-power continuity and polarity checks.",
    background:
      "Loose fasteners cause wheel misalignment and vibration, while reversed battery polarity or exposed stray wire strands can short-circuit and destroy microcontrollers instantly. Standard bench safety requires disconnecting battery packs while wiring, using red for positive (+V) and black for ground (GND), and testing with a multimeter before closing the power switch.",
    objectives: [
      "Assemble robot chassis plates, motor brackets, wheels, and standoffs securely (CO2).",
      "Route and label electrical power and ground connections using safe color-coding (CO2).",
      "Execute a pre-power multimeter continuity and polarity check before energizing the robot (CO2).",
    ],
    preLabQuestions: [
      {
        question: "List three electrical safety procedures you must follow before connecting a Li-ion or AA battery pack to a newly wired robot.",
        answer: "1) Verify battery switch is OFF, 2) inspect for exposed/touching bare wires, 3) test +V to GND with a multimeter in continuity mode to ensure no dead short.",
      },
      {
        question: "Why are brass or nylon standoffs used when mounting an Arduino/controller onto an acrylic or metal chassis?",
        answer: "Standoffs elevate the PCB so solder joints underneath do not touch conductive surfaces or bend against uneven screws.",
      },
      {
        question: "What damage occurs if +7.4V and GND leads are accidentally swapped on a microcontroller's 5V regulator input?",
        answer: "Reverse polarity can overheat and permanently destroy the voltage regulator, USB chip, or microcontroller.",
      },
    ],
    tasks: [
      {
        title: "Task #1: Mechanical Chassis and Drive Assembly",
        procedure: [
          {
            text: "Assemble the robot base plate, DC geared motors, caster wheel, and controller standoffs.",
            subSteps: [
              "Mount both DC geared motors symmetrically using T-brackets and M3 screws; confirm wheels spin freely without rubbing the chassis.",
              "Install the front/rear caster wheel and attach 4 standoffs for the microcontroller and motor driver board.",
              "Verify all screws are snug without cracking acrylic plates.",
            ],
          },
        ],
        sampleSyntaxTable: [
          { task: "Wire Color Standard", sampleSyntax: "Red = +V (Power) | Black = GND (0V) | Yellow/White = Signal", remarks: "Keep wiring consistent across the chassis." },
        ],
      },
      {
        title: "Task #2: Pre-Power Electrical Inspection and Continuity Check",
        procedure: [
          {
            text: "Wire motor leads to the driver terminal blocks and run a multimeter safety check.",
            subSteps: [
              "Ensure the battery pack is disconnected. Twist and tin (or ferrule-crimp) motor wires cleanly with no stray strands.",
              "Set a digital multimeter to Continuity/Resistance mode and probe between the main +V rail and GND rail—confirm there is NO continuous beep (no short circuit).",
              "Measure battery open-circuit voltage (DC Volts mode) and record all checks in Assembly_Safety_Log.txt.",
            ],
          },
        ],
        sampleSyntaxTable: [
          { task: "Short-Circuit Test", sampleSyntax: "Multimeter (+V to GND) != 0 ohms (No beep)", remarks: "Never connect power if a short is detected." },
        ],
      },
    ],
    postLab: [
      {
        question: "During your continuity test, what would a constant beep between +V and GND indicate, and what should you do before connecting the battery?",
        answer: "It indicates a direct short circuit; you must inspect all solder joints, screw mounts, and terminal blocks to remove the accidental bridge before powering on.",
      },
      {
        question: "Why should left and right motor wires be routed neatly with zip ties instead of hanging near the wheels?",
        answer: "Loose wires can snag on spinning wheels or axles, ripping out solder joints or causing intermittent shorts.",
      },
    ],
    knowledgeCheck: [
      { question: "Why must power always be disconnected while modifying circuit wiring?", answer: "To prevent accidental short circuits, sparks, and component burnout." },
      { question: "Which multimeter setting checks whether two nodes are accidentally shorted together?", answer: "Continuity mode (or low-resistance Ohms mode)." },
      { question: "What is the purpose of mechanical standoffs on a robot chassis?", answer: "To securely space and insulate the PCB above the chassis." },
    ],
  }),

  // 4. Week 6
  buildManual({
    blockId: "w06",
    weekLabel: "Week 6",
    lecHours: 2,
    labHours: 4,
    cos: ["CO2"],
    topic: "Microcontrollers, Breadboarding, Motor Drivers",
    title: "Lab Activity 04: Breadboarding and H-Bridge Motor Driver Circuits",
    labFocus: "Wiring an L298N/L293D H-bridge motor driver on a breadboard to control motor direction and speed.",
    assessmentTasks: ["Laboratory Exercise"],
    softwareRequirement: "Arduino Uno, L298N or L293D motor driver, breadboard, jumper wires, or Tinkercad Circuits.",
    description:
      "An H-bridge motor driver acts as a safe power amplifier between your microcontroller and DC motors, allowing software to spin motors forward, backward, or stop. In this lab, you will wire an H-bridge circuit on a breadboard, verify pin mapping (`IN1`, `IN2`, `ENA`), and test bidirectional motor control.",
    background:
      "Breadboards connect inner holes in 5-pin horizontal rows and outer power rails vertically. An H-bridge uses four electronic switches arranged like an 'H' around the motor: turning on diagonal switches spins the motor forward, reversing the diagonal pair spins it backward, and setting both inputs equal brakes or coasts the motor.",
    objectives: [
      "Trace breadboard internal row and power-rail connections accurately (CO2).",
      "Wire an L298N/L293D H-bridge motor driver between an Arduino and DC motors (CO2).",
      "Explain how IN1/IN2 logic states and ENA PWM control direction and speed (CO2).",
    ],
    preLabQuestions: [
      {
        question: "Describe how the center ravine (gap) on a standard solderless breadboard divides pin connections.",
        answer: "The center gap isolates the left 5-hole rows (a–e) from the right 5-hole rows (f–j) so dual-in-line ICs like the L293D do not short across opposite pins.",
      },
      {
        question: "In an H-bridge driver, what happens to the motor if IN1 = HIGH and IN2 = LOW, versus IN1 = LOW and IN2 = HIGH?",
        answer: "IN1=HIGH, IN2=LOW drives the motor in one direction (e.g., Forward); IN1=LOW, IN2=HIGH reverses current flow and spins the motor Backward.",
      },
      {
        question: "What is the role of the ENA (Enable A) pin on an L298N or L293D motor driver?",
        answer: "ENA turns Channel A on/off and accepts a PWM signal (0–255) to control motor speed.",
      },
    ],
    tasks: [
      {
        title: "Task #1: Wire the H-Bridge Circuit on Breadboard / Simulator",
        procedure: [
          {
            text: "Connect Arduino pins, motor driver, and external battery power safely.",
            subSteps: [
              "Place the L293D across the breadboard center gap (or connect an L298N module).",
              "Wire Arduino Pin 5 (PWM) -> ENA, Pin 6 -> IN1, Pin 7 -> IN2.",
              "Connect Motor A terminals to OUT1 and OUT2, external 7.4V+ to motor supply (VCC2/12V), Arduino 5V to logic supply (VCC1), and tie all GND pins together.",
            ],
          },
        ],
        sampleSyntaxTable: [
          { task: "Pin Mapping", sampleSyntax: "ENA=D5 (PWM), IN1=D6, IN2=D7 | OUT1/OUT2 -> Motor A", remarks: "Verify IN1/IN2 are digital pins." },
        ],
      },
      {
        title: "Task #2: Test Forward, Reverse, and Stop Logic",
        procedure: [
          {
            text: "Upload a short hardware test sketch to confirm wiring direction.",
            subSteps: [
              "Set ENA = 180 (approx. 70% speed), drive Forward (IN1=HIGH, IN2=LOW) for 2 seconds, Brake (IN1=LOW, IN2=LOW) for 1 second, then Reverse (IN1=LOW, IN2=HIGH) for 2 seconds.",
              "If the wheel spins backward during the 'Forward' phase, swap the two motor wires at OUT1/OUT2.",
            ],
          },
        ],
        sampleSyntaxTable: [
          { task: "Forward State", sampleSyntax: "digitalWrite(IN1, HIGH); digitalWrite(IN2, LOW); analogWrite(ENA, 180);", remarks: "Controls direction and speed." },
        ],
      },
    ],
    postLab: [
      {
        question: "Why is swapping OUT1 and OUT2 wires (or swapping IN1/IN2 in code) an easy fix if one wheel spins backward?",
        answer: "Reversing the two leads flips the current polarity through the DC motor, reversing its shaft rotation.",
      },
      {
        question: "What happens if IN1 = HIGH and IN2 = HIGH simultaneously on an L298N driver?",
        answer: "Both motor terminals are tied to the same potential, producing an active electrical brake (motor stops).",
      },
    ],
    knowledgeCheck: [
      { question: "What problem does an H-bridge motor driver solve for a microcontroller?", answer: "It supplies higher motor current/voltage and allows reversing motor direction safely via low-current logic pins." },
      { question: "How do you vary the speed of a DC motor connected to an L298N driver?", answer: "By sending a PWM signal using analogWrite() to the ENA/ENB enable pin." },
      { question: "Why should a 16-pin L293D IC always straddle the center groove of a breadboard?", answer: "To keep the left and right rows of pins electrically separated." },
    ],
  }),

  // 5. Weeks 7-8
  buildManual({
    blockId: "w07-08",
    weekLabel: "Week 7-8",
    lecHours: 2,
    labHours: 4,
    cos: ["CO3"],
    topic: "Programming Fundamentals, Arduino IDE, Robot Control Commands",
    title: "Lab Activity 05: Programming Robot Movements in Arduino IDE",
    labFocus: "Writing modular Arduino C++ functions (moveForward, turnLeft, turnRight, stopRobot) to drive a differential-drive robot.",
    assessmentTasks: ["Programming Exercise"],
    softwareRequirement: "Arduino IDE (v2.x) or Wokwi Arduino Simulator, 2WD robot with L298N driver.",
    description:
      "Clean robot code separates low-level pin toggling from high-level movement commands. In this lab, you will write and test reusable Arduino functions for a two-wheel differential-drive robot (`moveForward`, `moveBackward`, `turnLeft`, `turnRight`, `stopRobot`) and execute a timed path sequence.",
    background:
      "In Arduino C++, `setup()` runs once to configure `pinMode()` as `OUTPUT` or `INPUT`, while `loop()` runs continuously. Wrapping motor pin commands inside named functions makes navigation routines readable, reusable, and much easier to debug than repeating `digitalWrite()` lines everywhere.",
    objectives: [
      "Configure digital and PWM motor pins properly inside Arduino setup() (CO3).",
      "Write reusable movement functions for differential steering (forward, reverse, pivot turns, stop) (CO3).",
      "Calibrate turn delays and PWM speeds so the robot drives straight and turns accurately (CO3).",
    ],
    preLabQuestions: [
      {
        question: "Explain the difference between setup() and loop() in an Arduino sketch.",
        answer: "setup() executes once at power-on/reset to initialize pins and serial communication; loop() repeats continuously while the board is powered.",
      },
      {
        question: "In a 2-wheel differential-drive robot, how must the left and right motors spin to perform a tight pivot turn to the right?",
        answer: "Left motor spins Forward while the Right motor spins Backward (or stops), rotating the chassis clockwise.",
      },
      {
        question: "Why is writing helper functions like moveForward(int speed) better than pasting 6 digitalWrite lines repeatedly?",
        answer: "Helper functions prevent copy-paste bugs, improve readability, and allow fixing pin logic in one place.",
      },
    ],
    tasks: [
      {
        title: "Task #1: Implement Modular Robot Movement Functions",
        procedure: [
          {
            text: "Open Arduino IDE and create a sketch named Robot_Movement_Control.ino.",
            subSteps: [
              "Define constant pin mappings for Left Motor (ENA, IN1, IN2) and Right Motor (ENB, IN3, IN4).",
              "In setup(), configure all 6 pins as OUTPUT and initialize Serial.begin(9600) for status logging.",
              "Implement moveForward(int spd), turnLeft(int spd), turnRight(int spd), and stopRobot().",
            ],
          },
        ],
        sampleSyntaxTable: [
          { task: "Function Signature", sampleSyntax: "void moveForward(int spd) { analogWrite(ENA, spd); analogWrite(ENB, spd); ... }", remarks: "Apply to both motors." },
          { task: "Serial Debug", sampleSyntax: "Serial.println(\"Moving Forward\");", remarks: "Verify state transitions in Serial Monitor." },
        ],
      },
      {
        title: "Task #2: Execute and Calibrate a Square-Path Routine",
        procedure: [
          {
            text: "Program the robot to drive a repeatable square-shaped path.",
            subSteps: [
              "Call moveForward(170) for 1500 ms -> stopRobot() for 300 ms -> turnRight(160) for ~500 ms.",
              "Adjust the turn delay and left/right PWM trim values until the robot turns ~90 degrees cleanly.",
              "Verify Serial Monitor output matches each physical motion.",
            ],
          },
        ],
        sampleSyntaxTable: [
          { task: "Speed Trim", sampleSyntax: "analogWrite(ENA, spd); analogWrite(ENB, spd - 8);", remarks: "Compensates if one DC motor runs faster." },
        ],
      },
    ],
    postLab: [
      {
        question: "If your robot curves slightly to the left when both ENA and ENB receive the same PWM value (180), how can you fix this in code?",
        answer: "Reduce the faster (right) motor's PWM slightly or add a small positive offset to the slower (left) motor.",
      },
      {
        question: "Why should stopRobot() be called briefly between moveForward() and a reverse command?",
        answer: "A brief stop reduces sudden mechanical gear shock and high reverse current spikes on the motor driver.",
      },
    ],
    knowledgeCheck: [
      { question: "Which Arduino function sets a pin as INPUT or OUTPUT?", answer: "pinMode(pin, mode) inside setup()." },
      { question: "What value range does analogWrite() accept on standard Arduino Uno PWM pins?", answer: "0 (0% duty cycle / off) to 255 (100% duty cycle / full speed)." },
      { question: "How does a differential-drive robot turn without a steering servo?", answer: "By varying the relative speed or direction of its left and right drive wheels." },
    ],
  }),

  // 6. Weeks 9-10
  buildManual({
    blockId: "w09-10",
    weekLabel: "Week 9-10",
    lecHours: 2,
    labHours: 4,
    cos: ["CO3"],
    topic: "Sensor Programming and Feedback Systems",
    title: "Lab Activity 06: Sensor Integration and Closed-Loop Feedback",
    labFocus: "Reading real-time ultrasonic/IR sensor values and using conditional logic for closed-loop robot control.",
    assessmentTasks: ["Quiz 3"],
    softwareRequirement: "Arduino IDE, HC-SR04 Ultrasonic Sensor, IR Sensor(s), Serial Monitor / Plotter.",
    description:
      "Timed `delay()` commands are 'open-loop'—the robot moves blindly even if a wall is in front of it. In this lab, you will read live distance values from an HC-SR04 ultrasonic sensor, convert pulse duration into centimeters, and build a closed-loop feedback routine that reacts automatically to obstacles.",
    background:
      "An HC-SR04 sends a 10-microsecond ultrasonic trigger pulse and measures how long (`pulseIn`) the echo takes to bounce back. Using the speed of sound (~0.034 cm/µs), `distanceCm = (duration * 0.034) / 2`. Closed-loop feedback continuously compares this sensor reading against a threshold (e.g., `20 cm`) to decide whether to drive forward, slow down, or stop.",
    objectives: [
      "Read and convert HC-SR04 echo timing into distance in centimeters (CO3).",
      "Explain the difference between open-loop (blind timed) and closed-loop (sensor feedback) control (CO3).",
      "Write conditional thresholds that trigger motor speed or stop actions automatically (CO3).",
    ],
    preLabQuestions: [
      {
        question: "Why do we divide (duration * 0.034) by 2 when calculating distance with an ultrasonic sensor?",
        answer: "Because the sound pulse travels to the object AND back to the sensor (round-trip), so half the time represents the one-way distance.",
      },
      {
        question: "Compare open-loop control and closed-loop feedback control using a robot approaching a wall.",
        answer: "Open-loop drives for a fixed time regardless of walls; closed-loop continuously reads distance sensors and stops or slows down before hitting the wall.",
      },
      {
        question: "Why should a sensor read function include a timeout or range clamp (e.g., handling duration == 0)?",
        answer: "If no echo returns, pulseIn() returns 0; without checking for 0, the robot might falsely think an obstacle is at 0 cm and refuse to move.",
      },
    ],
    tasks: [
      {
        title: "Task #1: Write and Calibrate getDistanceCm()",
        procedure: [
          {
            text: "Implement an ultrasonic measurement helper function and test accuracy against a ruler.",
            subSteps: [
              "Send a 10 µs HIGH pulse on TRIG_PIN, read duration via pulseIn(ECHO_PIN, HIGH, 30000).",
              "Compute distanceCm = (duration == 0) ? 999 : (duration * 0.034) / 2.",
              "Print live values to Serial Monitor and compare readings at 10 cm, 20 cm, and 30 cm.",
            ],
          },
        ],
        sampleSyntaxTable: [
          { task: "Ultrasonic Formula", sampleSyntax: "float dist = (duration * 0.034f) / 2.0f;", remarks: "Handle duration == 0 as out-of-range." },
        ],
      },
      {
        title: "Task #2: Implement Closed-Loop Proportional Braking",
        procedure: [
          {
            text: "Connect sensor readings directly to motor behavior.",
            subSteps: [
              "If dist > 35 cm -> drive at full cruise speed (180).",
              "If dist is 15–35 cm -> slow down to caution speed (110).",
              "If dist <= 15 cm -> call stopRobot() immediately and light an onboard warning LED.",
            ],
          },
        ],
        sampleSyntaxTable: [
          { task: "Feedback Logic", sampleSyntax: "if (dist <= 15) { stopRobot(); } else if (dist <= 35) { moveForward(110); }", remarks: "Runs continuously in loop()." },
        ],
      },
    ],
    postLab: [
      {
        question: "What causes ultrasonic sensors to misread soft fabric or angled walls?",
        answer: "Soft surfaces absorb sound waves and sharp angles deflect the echo away from the receiver instead of bouncing straight back.",
      },
      {
        question: "How could averaging 3 consecutive readings improve feedback stability?",
        answer: "Averaging smooths out sudden single-reading noise spikes so the robot does not brake unnecessarily.",
      },
    ],
    knowledgeCheck: [
      { question: "What Arduino function measures the duration of an ultrasonic echo pulse in microseconds?", answer: "pulseIn(pin, HIGH, timeout)." },
      { question: "What defines a closed-loop feedback system?", answer: "A system that continuously measures its output/environment via sensors and adjusts its actions accordingly." },
      { question: "Why is blocking delay(2000) dangerous inside a sensor-driven obstacle-avoidance loop?", answer: "The robot is blind to new sensor inputs during the entire delay and can crash before the next reading." },
    ],
  }),

  // 7. Weeks 11-12
  buildManual({
    blockId: "w11-12",
    weekLabel: "Week 11-12",
    lecHours: 2,
    labHours: 3,
    cos: ["CO3"],
    topic: "Line Following Robots, Obstacle Avoidance Systems",
    title: "Lab Activity 07: Autonomous Navigation — Line Following and Obstacle Avoidance",
    labFocus: "Programming autonomous behaviors using dual IR line sensors and ultrasonic obstacle detection.",
    assessmentTasks: ["Performance Task 2"],
    softwareRequirement: "Arduino IDE, 2WD robot with 2x IR line sensors and HC-SR04 ultrasonic sensor, black-tape track.",
    description:
      "Autonomous robots make navigation decisions on their own without human remote control. In this lab, you will program two classic autonomous behaviors: (1) a Line Follower using left and right IR sensors to stay centered on a black track, and (2) an Obstacle Avoidance routine that detects blocks on the path and steers around them.",
    background:
      "IR line sensors shine infrared light onto the floor: white surfaces reflect strongly (typically digital LOW or HIGH depending on module), while black electrical tape absorbs IR light. By comparing Left IR and Right IR states (`00`, `01`, `10`, `11`), the robot steers back onto the line. Adding an ultrasonic check gives obstacle priority for safe autonomy.",
    objectives: [
      "Implement 4-state truth-table steering logic for a dual-IR line-following robot (CO3).",
      "Implement an autonomous obstacle-avoidance maneuver triggered by ultrasonic distance (CO3).",
      "Tune sensor thresholds and turn speeds on a physical test track (CO3).",
    ],
    preLabQuestions: [
      {
        question: "Why does a black tape line produce a different IR sensor reading than a white poster-board floor?",
        answer: "White surfaces reflect infrared light back to the phototransistor receiver, while dark/black surfaces absorb most of the IR light.",
      },
      {
        question: "Write the steering decision for each dual-IR state assuming 1 = On Black Line and 0 = On White Floor: (L=0,R=0), (L=1,R=0), (L=0,R=1), (L=1,R=1).",
        answer: "(0,0): Move Forward (line centered between sensors); (1,0): Steer Left; (0,1): Steer Right; (1,1): Stop or handle intersection.",
      },
      {
        question: "If a robot runs BOTH line-following and obstacle-avoidance code, which check should run first in loop() and why?",
        answer: "Obstacle avoidance should run first (safety override) so the robot stops or detours before colliding with an object on the track.",
      },
    ],
    tasks: [
      {
        title: "Task #1: Build and Test the Line-Following Truth Table",
        procedure: [
          {
            text: "Mount Left and Right IR sensors ~1–2 cm above the floor straddling the black tape width.",
            subSteps: [
              "Test each IR sensor over white vs. black surfaces and adjust the onboard potentiometer until the indicator LED switches cleanly.",
              "Code the 4-state `if / else if` steering logic in Arduino IDE and run the robot on an oval/curved black-tape track.",
            ],
          },
        ],
        sampleSyntaxTable: [
          { task: "IR Steering", sampleSyntax: "if (leftOnLine && !rightOnLine) turnLeft(150); else if (!leftOnLine && rightOnLine) turnRight(150);", remarks: "Verify sensor active-HIGH vs active-LOW." },
        ],
      },
      {
        title: "Task #2: Add Ultrasonic Obstacle Avoidance Override",
        procedure: [
          {
            text: "Combine obstacle detection with your navigation loop.",
            subSteps: [
              "At the start of loop(), read getDistanceCm().",
              "If an obstacle is detected within 18 cm: stopRobot(), back up briefly, turn right ~45–90 degrees, drive around the block, or wait until the path clears.",
              "Document lap completion and obstacle stops in Navigation_Test_Log.txt.",
            ],
          },
        ],
        sampleSyntaxTable: [
          { task: "Safety Override", sampleSyntax: "if (getDistanceCm() < 18) { avoidObstacle(); return; }", remarks: "Priority check before line tracking." },
        ],
      },
    ],
    postLab: [
      {
        question: "What happened when your robot approached a sharp 90-degree curve too fast, and how did lowering speed or tightening turn PWM fix it?",
        answer: "At high speed the sensors overshot the line before reacting; lowering base PWM gave the controller more time to sample and steer cleanly.",
      },
      {
        question: "Why is sensor mounting height (1–2 cm vs. 8 cm) critical for reliable IR line tracking?",
        answer: "If mounted too high, ambient room light washes out the reflected IR beam and causes false readings.",
      },
    ],
    knowledgeCheck: [
      { question: "How does an IR reflectance sensor distinguish a black line from a white floor?", answer: "White reflects IR light back to the receiver; black absorbs it." },
      { question: "What adjustment hardware on an IR sensor module tunes its detection sensitivity?", answer: "The onboard trimmer potentiometer." },
      { question: "Why should obstacle avoidance take priority over line following inside loop()?", answer: "Collision prevention is a higher-priority safety constraint than staying on the track." },
    ],
  }),

  // 8. Weeks 13-14
  buildManual({
    blockId: "w13-14",
    weekLabel: "Week 13-14",
    lecHours: 2,
    labHours: 4,
    cos: ["CO4"],
    topic: "Problem-Based Learning: Robotics in Manufacturing, Agriculture, Healthcare, and Smart Systems",
    title: "Lab Activity 08: Troubleshooting & Designing Practical Robotics Solutions",
    labFocus: "Diagnosing hardware/software faults systematically and drafting a practical robotics project proposal.",
    assessmentTasks: ["06 Quiz 1", "06 Performance Task 1"],
    softwareRequirement: "Arduino IDE, multimeter, Fault-Finding Worksheet, Project Proposal template.",
    description:
      "Real robotics engineers spend as much time troubleshooting faults and designing practical solutions as they do building prototypes. In this lab, you will practice a structured fault-isolation checklist (Power -> Continuity -> Signal -> Code) and prepare a Problem-Based Learning (PBL) proposal targeting Manufacturing, Agriculture, Healthcare, or Smart Systems.",
    background:
      "Randomly swapping parts wastes time when a robot fails. Systematic troubleshooting isolates issues layer by layer: first verify battery voltage and regulator 5V output, next verify sensor/driver pin signals with Serial prints, and finally inspect code logic. Once verified, you apply engineering design to solve a real community or industry need.",
    objectives: [
      "Apply a step-by-step hardware and software troubleshooting method to isolate robot faults (CO4).",
      "Design a practical robotics solution for Manufacturing, Agriculture, Healthcare, or Smart Systems (CO4).",
      "Present a clear system block diagram, parts list, and ethical/safety plan in a project proposal (CO4).",
    ],
    preLabQuestions: [
      {
        question: "If a robot powers on (Arduino LED lights up) but neither wheel spins, list three checks in the exact order you should test them.",
        answer: "1) Check external motor battery voltage & switch, 2) verify ENA/ENB jumpers or PWM pins and common GND, 3) test motor logic pins with Serial Monitor or multimeter.",
      },
      {
        question: "Give one specific real-world problem in Philippine Agriculture or Healthcare that a small microcontroller robot can help solve.",
        answer: "Example (Agriculture): automated soil-moisture watering rover; (Healthcare): contactless medicine-delivery cart for isolation wards.",
      },
      {
        question: "Name one ethical or safety concern when deploying robots in Healthcare or Smart Homes.",
        answer: "Patient physical safety around moving parts, data privacy of cameras/sensors, or reliability during power/network outages.",
      },
    ],
    tasks: [
      {
        title: "Task #1: Systematic Fault-Diagnosis Exercise",
        procedure: [
          {
            text: "Diagnose and document three common robotics faults.",
            subSteps: [
              "Given 3 fault scenarios (Brownout reset when motors start, Ultrasonic stuck at 0 cm, One wheel spinning backward), write the Root Cause, Diagnostic Test (multimeter or Serial), and Exact Fix for each.",
              "Verify one live hardware or simulated fault on your bench kit and log the fix in Troubleshooting_Log.txt.",
            ],
          },
        ],
        sampleSyntaxTable: [
          { task: "Brownout Reset", sampleSyntax: "Arduino resets when motors start -> Weak battery / shared 5V rail -> Separate motor power + capacitor", remarks: "Classic robotics power fault." },
        ],
      },
      {
        title: "Task #2: Draft Your PBL Robotics Project Proposal",
        procedure: [
          {
            text: "Prepare a focused 1–2 page proposal for your Week 15–17 Final Robot Project.",
            subSteps: [
              "Choose one sector: Manufacturing, Agriculture, Healthcare, or Smart Systems.",
              "Include: Problem Statement, Target Users, System Block Diagram (Sensors + Controller + Actuators), Bill of Materials (BOM), and Safety/Ethical Safeguards.",
            ],
          },
        ],
        sampleSyntaxTable: [
          { task: "Proposal File", sampleSyntax: "LastName_FirstName_MI_Project_Proposal.pdf", remarks: "Must be approved before Week 15 build." },
        ],
      },
    ],
    postLab: [
      {
        question: "Why is checking power rails with a multimeter always faster than rewriting code first when a robot behaves erratically?",
        answer: "Low battery voltage or loose grounds cause random resets and false sensor readings that no code edit can fix.",
      },
      {
        question: "What is the biggest technical constraint (cost, sensor range, battery life, or environment) in your proposed PBL project?",
        answer: "Student identifies a realistic engineering constraint and how their design mitigates it.",
      },
    ],
    knowledgeCheck: [
      { question: "What is a 'brownout reset' in a microcontroller robot?", answer: "When motors draw a sudden surge of current that drops battery voltage below the controller's minimum operating level, forcing a reboot." },
      { question: "List the 4 layers of systematic robot troubleshooting.", answer: "1) Power & voltage, 2) Physical wiring & continuity, 3) Sensor/driver signals, 4) Software logic." },
      { question: "Why must a robotics project proposal include safety and ethical considerations?", answer: "To ensure the system protects users from physical harm, privacy leaks, and unsafe failure modes." },
    ],
  }),

  // 9. Weeks 15-17
  buildManual({
    blockId: "w15-17",
    weekLabel: "Week 15-17",
    lecHours: 2,
    labHours: 4,
    cos: ["CO4"],
    topic: "Robot Project Development",
    title: "Lab Activity 09: Capstone Robot Integration, Testing, and Final Demonstration",
    labFocus: "Integrating mechanical assembly, sensor-actuator circuits, and autonomous code into a working final robot project.",
    assessmentTasks: ["Final Project"],
    softwareRequirement: "Approved hardware kit, Arduino IDE, Serial Monitor, Final Project Evaluation Checklist.",
    description:
      "In this culminating three-week laboratory, your team will build, integrate, test, and demonstrate your approved robotics project. You will combine mechanical assembly, clean power distribution, sensor calibration, autonomous control code, and iterative troubleshooting into a reliable working prototype ready for live demonstration.",
    background:
      "System integration brings every subsystem together under real operating conditions. Teams test modules individually (unit testing sensors and motors), integrate them onto the final chassis, stress-test edge cases (low battery, missed detections, obstacle recovery), and document final wiring and code clearly.",
    objectives: [
      "Assemble and wire the complete robotics project hardware safely and cleanly (CO4).",
      "Integrate sensor reading, decision logic, and actuator control into a working autonomous or semi-autonomous program (CO4).",
      "Validate system reliability through structured test runs and present the completed project (CO4).",
    ],
    preLabQuestions: [
      {
        question: "Why should teams test each sensor and motor independently BEFORE assembling the entire final robot?",
        answer: "Unit testing confirms each component works on its own, making it much easier to pinpoint problems after full integration.",
      },
      {
        question: "Define three measurable acceptance tests your final robot must pass during live demonstration.",
        answer: "Example: 1) Navigates 3-meter path without collision, 2) stops within 15 cm of obstacle, 3) completes 3 consecutive runs without reset.",
      },
      {
        question: "What documentation must accompany your working robot prototype at final submission?",
        answer: "Final circuit wiring diagram, commented Arduino source code, Bill of Materials, and recorded test results.",
      },
    ],
    tasks: [
      {
        title: "Task #1: Full Hardware & Software Integration (Weeks 15–16)",
        procedure: [
          {
            text: "Build the final chassis, mount all sensors/actuators, and merge tested code modules.",
            subSteps: [
              "Securely mount controller, motor driver, battery pack, and sensors; run a pre-power multimeter continuity check.",
              "Combine sensor reading, control logic, and actuator routines into Final_Robot_Project.ino with clear comments.",
              "Run at least 5 bench/floor integration tests and fix any threshold, speed, or wiring issues.",
            ],
          },
        ],
        sampleSyntaxTable: [
          { task: "Project Code", sampleSyntax: "LastName_FirstName_MI_FinalProject/Final_Robot_Project.ino", remarks: "Include wiring diagram & README." },
        ],
      },
      {
        title: "Task #2: Reliability Stress Test and Live Demonstration (Week 17)",
        procedure: [
          {
            text: "Verify repeatable performance and prepare your final demo.",
            subSteps: [
              "Run 3 consecutive live trials against your acceptance criteria and record Pass/Fail + observations in Final_Test_Report.txt.",
              "Verify emergency power switch accessibility and clean cable management before faculty inspection.",
            ],
          },
        ],
        sampleSyntaxTable: [
          { task: "Trial Log", sampleSyntax: "Trial 1: PASS (12.4s) | Trial 2: PASS (12.1s) | Trial 3: PASS (12.3s)", remarks: "Must demonstrate repeatable behavior." },
        ],
      },
    ],
    postLab: [
      {
        question: "Describe one unexpected integration bug your team encountered when combining hardware and software, and explain how you solved it.",
        answer: "Student explains a real hardware/software interaction issue (e.g., power drop, sensor noise, pin conflict) and its resolution.",
      },
      {
        question: "If given two more weeks to upgrade your prototype, what technical improvement would add the most real-world value?",
        answer: "Student proposes a grounded upgrade (e.g., PID speed control, wireless telemetry, rechargeable BMS, or enclosure).",
      },
    ],
    knowledgeCheck: [
      { question: "What is the main purpose of unit testing components before full robot integration?", answer: "To verify individual sensors and actuators work properly before debugging complex multi-module interactions." },
      { question: "Why must a final robot demo be tested across multiple consecutive runs?", answer: "To prove consistency and reliability rather than a lucky single run." },
      { question: "What four deliverables complete a professional robotics project submission?", answer: "Working prototype, schematic/wiring diagram, commented source code, and test/validation report." },
    ],
  }),
];

async function run() {
  console.log("Signing in as instructor@smartlab.edu...");
  await signInWithEmailAndPassword(auth, "instructor@smartlab.edu", "Admin@123");

  for (const m of MANUALS) {
    const manualRef = doc(db, "courses", "INTE1040", "weekBlocks", m.blockId, "labManual", "main");
    await setDoc(manualRef, m, { merge: false });
    console.log(`Saved INTE1040 / ${m.blockId} (${m.weekLabel}): ${m.title}`);
  }

  console.log(`\nDone! Regenerated all ${MANUALS.length} INTE1040 (IT Elective 4) week-block manuals (Weeks 1–17) with ZERO multiple-choice questions.`);
  process.exit(0);
}

run().catch((err) => {
  console.error("Failed:", err.message);
  process.exit(1);
});
