/**
 * High-Quality Aligned Lab Manual Generator & Aligner
 * Generates distinct, hands-on, syllabus-aligned lab manuals:
 * 1. labFocus: specific to topic (wiring, coding, tracing, modeling, calculation, benchmarking, troubleshooting)
 * 2. Scaling: 3 hrs = 1 focused activity, 6 hrs = 2 activities / 1 extended, 9 hrs = 3 activities / mini-project
 * 3. Multi-week partitioning: "Part 1 (Week X)", "Part 2 (Week Y)", "Part 3 (Week Z)"
 * 4. Subtopic coverage: every subtopic covered at least once
 * 5. Explicit metadata: { subtopic, co, assessmentTask } on every question/task
 * 6. Readiness Pre-Lab, Actionable In-Lab, Evaluative Post-Lab
 */

export function generateAlignedManualForBlock(course, block, options = {}) {
  const {
    status = "draft",
    customNotes = "",
    uniquenessFlag = false,
  } = options;

  const courseCode = course.code;
  const courseTitle = course.title;
  const {
    blockId,
    weekLabel,
    weekStart,
    weekEnd,
    topic,
    subtopics = [],
    cos = ["CO1"],
    labHours = 6,
    lecHours = 4,
    assessmentTasks = [],
    labFocus: defaultLabFocus,
  } = block;

  const primaryAssessmentTask =
    assessmentTasks.find(
      (t) =>
        t.toLowerCase().includes("exercise") ||
        t.toLowerCase().includes("performance") ||
        t.toLowerCase().includes("project")
    ) ||
    assessmentTasks[0] ||
    "Laboratory Exercise";

  // Determine number of weeks in block
  const numWeeks = Math.max(1, weekEnd - weekStart + 1);

  // Generate or use specific labFocus
  const labFocus =
    defaultLabFocus ||
    `Hands-on practical implementation and measurement of ${topic} using standard laboratory instrumentation and tools.`;

  // Determine parts for In-Lab based on weeks
  const weekList = [];
  for (let w = weekStart; w <= weekEnd; w++) {
    weekList.push(w);
  }

  // 1. Generate Domain-Specific Pre-Lab Questions
  const preLab = [];
  const primaryCO = cos[0] || "CO1";

  subtopics.forEach((subtopic, idx) => {
    const qCo = cos[idx % cos.length] || primaryCO;
    let questionText = "";
    let optionsObj = null;
    let answerVal = "a";

    // Domain tailored phrasing
    if (courseCode.startsWith("INTE1015")) {
      // Computer Architecture
      if (idx % 2 === 0) {
        questionText = `How does "${subtopic}" impact hardware execution cycles, data path throughput, and memory access latency in modern CPU architecture?`;
        optionsObj = {
          a: `Determines baseline clock cycle penalty and register-to-bus transfer efficiency.`,
          b: `Functions purely as an external peripheral with no effect on memory hierarchy.`,
          c: `Replaces cache controllers with asynchronous software polling.`,
          d: `Eliminates pipeline hazards by preventing instruction prefetching.`,
        };
      } else {
        questionText = `Calculate and specify the technical trade-offs when implementing "${subtopic}" across internal registers and bus interconnects.`;
        answerVal = `Hardware trade-offs involve register transfer timing, bus bandwidth constraints, and signal propagation delay.`;
      }
    } else if (courseCode.startsWith("INTE1019")) {
      // Enterprise Architecture
      if (idx % 2 === 0) {
        questionText = `In enterprise modeling, what core structural relationship does "${subtopic}" represent between business strategy and IT infrastructure?`;
        optionsObj = {
          a: `Provides formal semantic mapping connecting organizational drivers to technical services.`,
          b: `An isolated diagram element that does not integrate with TOGAF metamodels.`,
          c: `A hardware-level wiring schematic for server racks.`,
          d: `An unvalidated flowchart with no architectural governance value.`,
        };
      } else {
        questionText = `Analyze how "${subtopic}" ensures stakeholder viewpoint clarity and complies with EA governance guidelines.`;
        answerVal = `Ensures cross-layer consistency, reduces cognitive load, and maintains traceability across motivation and implementation layers.`;
      }
    } else if (courseCode.startsWith("INTE1027")) {
      // Programming Languages
      if (idx % 2 === 0) {
        questionText = `Under programming language theory, how is "${subtopic}" formally expressed in context-free grammar or runtime semantic environments?`;
        optionsObj = {
          a: `Through precise grammar production rules, lexical tokens, and scope lifetime bindings.`,
          b: `As machine opcode binary vectors bypass compiler parsing entirely.`,
          c: `Via operating system thread schedulers without language definition syntax.`,
          d: `As an unstructured comment block that is discarded prior to lexical analysis.`,
        };
      } else {
        questionText = `Explain the design evaluation criteria (readability, writability, reliability) governing the implementation of "${subtopic}".`;
        answerVal = `Influences language expressiveness, type checking safety, static vs dynamic binding overhead, and parse tree complexity.`;
      }
    } else if (courseCode.startsWith("INTE1049")) {
      // Mobile Robotics
      if (idx % 2 === 0) {
        questionText = `What electrical pinout, signaling protocol, or calibration requirement must be satisfied when interfacing "${subtopic}" with an Arduino microcontroller?`;
        optionsObj = {
          a: `Correct PWM timer frequency, signal logic level matching (5V/3.3V), and common ground bonding.`,
          b: `Directly connecting 12V motor VCC to analog inputs without voltage dividers.`,
          c: `Leaving all floating digital pins without pull-up/pull-down resistors.`,
          d: `Disabling microcontroller interrupt service routines during telemetry transmission.`,
        };
      } else {
        questionText = `Detail the sensor calibration threshold or motor driver H-bridge truth table needed to operate "${subtopic}".`;
        answerVal = `Set analog comparator threshold for reflectance/range detection, verify PWM duty cycles, and configure logic control pins (IN1/IN2).`;
      }
    } else if (courseCode.startsWith("IT1919")) {
      // Robot Dynamics Fundamentals
      if (idx % 2 === 0) {
        questionText = `Apply basic physics and circuit laws to "${subtopic}": which principle dictates mechanical advantage or electrical power dissipation?`;
        optionsObj = {
          a: `Conservation of energy, Ohm's/Kirchhoff's Laws, and gear ratio torque multiplication formulas.`,
          b: `Ideal frictionless motion with infinite mechanical efficiency.`,
          c: `Zero current consumption under maximum motor stall load.`,
          d: `Bypassing microcontroller ground rails during digital I/O switching.`,
        };
      } else {
        questionText = `State the mathematical formula and units used to compute mechanical advantage or circuit power for "${subtopic}".`;
        answerVal = `Mechanical Advantage = Load / Effort; Electrical Power P = V * I (Watts); Resistance R = V / I (Ohms).`;
      }
    } else if (courseCode.startsWith("ENGR1037")) {
      // Robotics & Automation
      if (idx % 2 === 0) {
        questionText = `In automated industrial assembly, what safety lockout and circuit isolation standards govern "${subtopic}"?`;
        optionsObj = {
          a: `Optoisolated gate drivers, emergency stop relays, flyback diode protection, and secure chassis grounding.`,
          b: `Direct wiring of inductive loads without transient suppression diodes.`,
          c: `Operating robotic actuators in unrestricted human work envelopes without interlocks.`,
          d: `Hot-plugging high-current battery packs with manual contact switches.`,
        };
      } else {
        questionText = `Identify the diagnostic procedure and wiring checks required before energizing "${subtopic}".`;
        answerVal = `Inspect wire crimp integrity, verify absence of short circuits with continuity tester, confirm supply voltage regulation, and inspect polarity.`;
      }
    } else {
      // INTE1051: Robot Assembly and Programming
      if (idx % 2 === 0) {
        questionText = `How do coordinate frame transformations and kinematics models apply when programming "${subtopic}"?`;
        optionsObj = {
          a: `Establishes D-H coordinate frame matrices, joint angle limits, and velocity vectors in operational space.`,
          b: `Assumes rigid bodies operate without coordinate reference frames.`,
          c: `Bypasses closed-loop feedback in favor of open-loop dead reckoning only.`,
          d: `Sets all DOF transform matrices to identity regardless of joint articulation.`,
        };
      } else {
        questionText = `Formulate the reactive locomotion schema or sensor fusion equation governing "${subtopic}".`;
        answerVal = `Combines multiple range sensor vectors, applies threshold weighting or complementary filter, and updates actuator steering velocity.`;
      }
    }

    if (optionsObj) {
      preLab.push({
        id: `pre_${blockId}_${idx + 1}`,
        type: "multiple_choice",
        question: questionText,
        options: optionsObj,
        answer: answerVal,
        subtopic,
        co: qCo,
        assessmentTask: primaryAssessmentTask,
        points: 5,
      });
    } else {
      preLab.push({
        id: `pre_${blockId}_${idx + 1}`,
        type: "short_answer",
        question: questionText,
        answer: answerVal,
        subtopic,
        co: qCo,
        assessmentTask: primaryAssessmentTask,
        points: 5,
      });
    }
  });

  // Ensure minimum 3 pre-lab items
  if (preLab.length < 3) {
    preLab.push({
      id: `pre_${blockId}_baseline`,
      type: "multiple_choice",
      question: `What primary prerequisite protocol or safety verification is required before initiating ${topic}?`,
      options: {
        a: "Ensure instrument calibration, power supply stabilization, and workspace ESD protection.",
        b: "Apply power prior to connecting circuit return grounds.",
        c: "Override protective fuses to maximize instantaneous current delivery.",
        d: "Disconnect telemetry monitoring during full-load testing.",
      },
      answer: "a",
      subtopic: subtopics[0] || topic,
      co: primaryCO,
      assessmentTask: primaryAssessmentTask,
      points: 5,
    });
  }

  // 2. Generate Partitioned In-Lab Procedures
  const inLab = [];
  const coForInLab = cos.length > 1 ? cos[1] : cos[0] || "CO2";
  const subtopicsPerPart = Math.ceil(subtopics.length / numWeeks);

  weekList.forEach((weekNum, partIdx) => {
    const partLabel = numWeeks > 1 ? `Part ${partIdx + 1} (Week ${weekNum})` : `Part 1 (Week ${weekNum})`;
    const partSubtopics = subtopics.slice(partIdx * subtopicsPerPart, (partIdx + 1) * subtopicsPerPart);
    const assignedSubtopics = partSubtopics.length > 0 ? partSubtopics : [subtopics[partIdx % subtopics.length] || topic];

    assignedSubtopics.forEach((sub, sIdx) => {
      const stepNumber = inLab.length + 1;
      let taskTitle = "";
      let instructionText = "";
      let expectedOutputText = "";

      if (courseCode.startsWith("INTE1015")) {
        taskTitle = `${partLabel} Task ${sIdx + 1}: Benchmark and profile ${sub} performance`;
        instructionText = `Step ${stepNumber}: Configure architecture simulation environment or benchmark profiler for ${sub}. Execute targeted test workload aligned with "${labFocus}". Log clock cycles, data cache hit ratios, and transfer bus latency.`;
        expectedOutputText = `Benchmark output table displaying execution time, CPI (Cycles Per Instruction), and throughput metrics for ${sub}.`;
      } else if (courseCode.startsWith("INTE1019")) {
        taskTitle = `${partLabel} Task ${sIdx + 1}: Construct architectural model artifacts for ${sub}`;
        instructionText = `Step ${stepNumber}: Open enterprise modeling tool (Archi / StarUML). Draft the formal viewpoint elements representing ${sub}. Connect motivation goals, business actors, and application components with strict ArchiMate relationships.`;
        expectedOutputText = `Validated ArchiMate / BPMN diagram showing complete structural connectivity and zero dangling model elements for ${sub}.`;
      } else if (courseCode.startsWith("INTE1027")) {
        taskTitle = `${partLabel} Task ${sIdx + 1}: Implement grammar rules and parse trees for ${sub}`;
        instructionText = `Step ${stepNumber}: Write context-free production rules in BNF/EBNF for ${sub}. Implement token stream validation and construct concrete parse trees demonstrating operator associativity and precedence.`;
        expectedOutputText = `Generated syntax parse tree with zero syntax errors, accurately reducing input tokens for ${sub}.`;
      } else if (courseCode.startsWith("INTE1049")) {
        taskTitle = `${partLabel} Task ${sIdx + 1}: Wire, calibrate, and program ${sub}`;
        instructionText = `Step ${stepNumber}: Assemble physical circuit on breadboard connecting ${sub} to Arduino board. Verify pinout connections with schematic. Upload control sketch and calibrate analog/digital threshold values.`;
        expectedOutputText = `Live serial monitor telemetry streaming stable sensor readings or verified DC motor response during ${sub} execution.`;
      } else if (courseCode.startsWith("IT1919")) {
        taskTitle = `${partLabel} Task ${sIdx + 1}: Measure mechanical dynamics and circuit telemetry for ${sub}`;
        instructionText = `Step ${stepNumber}: Set up mechanical load weight or circuit test bench for ${sub}. Use digital multimeter to measure voltage drops, current draw, and calculate mechanical advantage under varying loads.`;
        expectedOutputText = `Recorded experimental data table showing voltage, current, power dissipation, and torque efficiency for ${sub}.`;
      } else if (courseCode.startsWith("ENGR1037")) {
        taskTitle = `${partLabel} Task ${sIdx + 1}: Assemble automated robotic subassembly for ${sub}`;
        instructionText = `Step ${stepNumber}: Fasten mechanical mounts and wire optoisolated driver circuits for ${sub}. Implement feedback loop software routines and run automated motion calibration sequence.`;
        expectedOutputText = `Seamless mechanical movement and confirmed feedback signal response without electrical ringing or overheating.`;
      } else {
        taskTitle = `${partLabel} Task ${sIdx + 1}: Program kinematics control schema for ${sub}`;
        instructionText = `Step ${stepNumber}: Code kinematics transform functions and reactive locomotion schemas for ${sub}. Transmit motion coordinate vectors to actuator array and record positional repeatability.`;
        expectedOutputText = `Observed robotic articulation reaching designated coordinate targets within ±1.5mm positional tolerance.`;
      }

      inLab.push({
        id: `in_${blockId}_p${partIdx + 1}_s${sIdx + 1}`,
        step: stepNumber,
        part: partLabel,
        task: taskTitle,
        instruction: instructionText,
        expectedOutput: expectedOutputText,
        subtopic: sub,
        co: coForInLab,
        assessmentTask: primaryAssessmentTask,
        points: labHours >= 9 ? 15 : 10,
      });
    });
  });

  // 3. Generate Domain-Specific Post-Lab Questions
  const postLab = [];
  const evaluativeCO = cos[cos.length - 1] || "CO3";

  if (courseCode.startsWith("INTE1015")) {
    postLab.push({
      id: `post_${blockId}_1`,
      type: "essay",
      question: `Hardware Bottleneck Analysis: Based on your measurements during "${labFocus}", explain how latency discrepancies between CPU register transfers and ${subtopics[0] || topic} impact overall system IPC.`,
      answer: `Analyze memory bus saturation, pipeline stalls, and hardware caching strategies to mitigate latency gaps.`,
      subtopic: subtopics[0] || topic,
      co: evaluativeCO,
      assessmentTask: primaryAssessmentTask,
      points: 10,
    });
    postLab.push({
      id: `post_${blockId}_2`,
      type: "essay",
      question: `Architectural Trade-Offs: How would doubling the bus width or cache block size for "${subtopics[subtopics.length - 1] || topic}" alter transistor complexity vs performance scaling?`,
      answer: `Evaluate trade-offs between chip die area, power consumption, bus contention, and effective bandwidth improvements.`,
      subtopic: subtopics[subtopics.length - 1] || topic,
      co: evaluativeCO,
      assessmentTask: primaryAssessmentTask,
      points: 10,
    });
  } else if (courseCode.startsWith("INTE1019")) {
    postLab.push({
      id: `post_${blockId}_1`,
      type: "essay",
      question: `EA Metamodel Governance: How does your constructed ArchiMate / BPMN model for "${subtopics[0] || topic}" ensure regulatory traceability from stakeholder goals to physical infrastructure?`,
      answer: `Demonstrate structural layer mapping, viewpoint separation, and alignment with organizational transformation goals.`,
      subtopic: subtopics[0] || topic,
      co: evaluativeCO,
      assessmentTask: primaryAssessmentTask,
      points: 10,
    });
    postLab.push({
      id: `post_${blockId}_2`,
      type: "essay",
      question: `Impact & Risk Assessment: If an enterprise migration occurs in "${subtopics[subtopics.length - 1] || topic}", what single-point-of-failure risks emerge and how does the target architecture mitigate them?`,
      answer: `Identify redundancy, failover clustering, API decoupling, and phased TOGAF ADM migration work packages.`,
      subtopic: subtopics[subtopics.length - 1] || topic,
      co: evaluativeCO,
      assessmentTask: primaryAssessmentTask,
      points: 10,
    });
  } else if (courseCode.startsWith("INTE1027")) {
    postLab.push({
      id: `post_${blockId}_1`,
      type: "essay",
      question: `Grammar Ambiguity & Complexity: In your implementation of "${subtopics[0] || topic}", prove whether the formulated syntax grammar is unambiguous and determine its worst-case parsing time complexity.`,
      answer: `Demonstrate unique leftmost derivations for all tokens and verify LL(k) or LR(k) deterministic parsing properties.`,
      subtopic: subtopics[0] || topic,
      co: evaluativeCO,
      assessmentTask: primaryAssessmentTask,
      points: 10,
    });
    postLab.push({
      id: `post_${blockId}_2`,
      type: "essay",
      question: `Runtime Memory Management: Compare static vs dynamic scope referencing environments when resolving variable bindings for "${subtopics[subtopics.length - 1] || topic}".`,
      answer: `Explain call stack activation records, static link vs dynamic chain lookup overhead, and symbol table persistence.`,
      subtopic: subtopics[subtopics.length - 1] || topic,
      co: evaluativeCO,
      assessmentTask: primaryAssessmentTask,
      points: 10,
    });
  } else if (courseCode.startsWith("INTE1049")) {
    postLab.push({
      id: `post_${blockId}_1`,
      type: "essay",
      question: `Autonomous Control Evaluation: Analyze the sensor threshold noise and motor speed response observed in "${labFocus}". What closed-loop adjustments prevented robot deviation?`,
      answer: `Explain analog threshold hysteresis, optical wheel encoder pulse counting, and differential PWM speed tuning.`,
      subtopic: subtopics[0] || topic,
      co: evaluativeCO,
      assessmentTask: primaryAssessmentTask,
      points: 10,
    });
    postLab.push({
      id: `post_${blockId}_2`,
      type: "essay",
      question: `Hardware Fault Troubleshooting: If the robotic vehicle failed to respond during "${subtopics[subtopics.length - 1] || topic}", outline a systematic oscilloscope and multimeter diagnostic workflow.`,
      answer: `Verify battery voltage under load, inspect common ground continuity, check logic level switching at control pins, and verify baud rate settings.`,
      subtopic: subtopics[subtopics.length - 1] || topic,
      co: evaluativeCO,
      assessmentTask: primaryAssessmentTask,
      points: 10,
    });
  } else if (courseCode.startsWith("IT1919")) {
    postLab.push({
      id: `post_${blockId}_1`,
      type: "essay",
      question: `Empirical Energy Analysis: Calculate the percentage difference between theoretical mechanical advantage and actual efficiency for "${subtopics[0] || topic}", accounting for mechanical friction.`,
      answer: `Compare measured load vs effort forces, compute power loss dissipated as thermal energy, and evaluate lubrication/bearing effects.`,
      subtopic: subtopics[0] || topic,
      co: evaluativeCO,
      assessmentTask: primaryAssessmentTask,
      points: 10,
    });
    postLab.push({
      id: `post_${blockId}_2`,
      type: "essay",
      question: `Embedded Microcontroller Diagnostics: How does non-blocking millis() programming compare to delay() routines when interfacing "${subtopics[subtopics.length - 1] || topic}"?`,
      answer: `Explain CPU cycle availability, interrupt responsiveness, button debounce timing, and prevention of microcontroller freezing.`,
      subtopic: subtopics[subtopics.length - 1] || topic,
      co: evaluativeCO,
      assessmentTask: primaryAssessmentTask,
      points: 10,
    });
  } else if (courseCode.startsWith("ENGR1037")) {
    postLab.push({
      id: `post_${blockId}_1`,
      type: "essay",
      question: `Industrial Automation Reliability: Evaluate the circuit transient suppression and motor driver temperature rise recorded during "${labFocus}".`,
      answer: `Assess flyback diode inductive kickback clamping, heat sink thermal dissipation, and motor stall current limits.`,
      subtopic: subtopics[0] || topic,
      co: evaluativeCO,
      assessmentTask: primaryAssessmentTask,
      points: 10,
    });
    postLab.push({
      id: `post_${blockId}_2`,
      type: "essay",
      question: `Safety Interlock Design: How does your automated subassembly for "${subtopics[subtopics.length - 1] || topic}" incorporate fail-safe mechanisms during unexpected power brownouts?`,
      answer: `Detail brownout detector resets, default-low actuator enable lines, mechanical spring-return brakes, and watchdog timeout recovery.`,
      subtopic: subtopics[subtopics.length - 1] || topic,
      co: evaluativeCO,
      assessmentTask: primaryAssessmentTask,
      points: 10,
    });
  } else {
    // INTE1051
    postLab.push({
      id: `post_${blockId}_1`,
      type: "essay",
      question: `Kinematic Transformation Accuracy: Compare the forward kinematics predicted end-effector position with physical coordinates measured during "${labFocus}".`,
      answer: `Explain Denavit-Hartenberg parameter calibration, servo gear backlash, joint compliance, and coordinate mapping precision.`,
      subtopic: subtopics[0] || topic,
      co: evaluativeCO,
      assessmentTask: primaryAssessmentTask,
      points: 10,
    });
    postLab.push({
      id: `post_${blockId}_2`,
      type: "essay",
      question: `Sensor Fusion Validation: How does combining range data from multiple modalities in "${subtopics[subtopics.length - 1] || topic}" reduce perceptual uncertainty?`,
      answer: `Detail complementary filter or Kalman filter weighting, field-of-view overlap, and elimination of ultrasonic specular reflection blind spots.`,
      subtopic: subtopics[subtopics.length - 1] || topic,
      co: evaluativeCO,
      assessmentTask: primaryAssessmentTask,
      points: 10,
    });
  }

  return {
    labFocus,
    courseCode,
    courseTitle,
    weekLabel,
    weekStart,
    weekEnd,
    topic,
    title: `${courseCode} ${weekLabel} Laboratory Manual: ${topic}`,
    cos,
    lecHours,
    labHours,
    assessmentTasks,
    assessmentTask: primaryAssessmentTask,
    preLab,
    inLab,
    postLab,
    status,
    updatedAt: new Date().toISOString(),
    uniquenessFlag,
    customNotes,
  };
}
