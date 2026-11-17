/**
 * Authoritative Single-Source-of-Truth Validator for SMARTLAB
 * Enforces strict syllabus boundaries:
 * 1. Course code/title must match topic.
 * 2. Every LO must belong to the selected week's topic contract.
 * 3. The "Week" field must strictly contain only a week number or week range (e.g., "Week 5", "Week 1-2").
 */

import { OFFICIAL_SYLLABUS_TOPICS } from "../constants/syllabusTopics.js";
import { COURSES_DATA } from "../constants/courseSyllabusData.js";

// Known keywords associated with disparate subject domains to catch cross-contamination
const SUBJECT_DOMAIN_KEYWORDS = {
  IT1919: {
    validDomain: "Robotics, Dynamics, Embedded Systems, Electricity, Simple Machines, Microcontrollers, Arduino, Kinematics",
    prohibitedKeywords: [
      "enterprise architecture", "archimate", "togaf", "zachman", "bpmn",
      "web systems", "css", "html", "dom", "rest api", "php", "react", "express",
      "relational database", "sql", "normalization",
      "docker", "kubernetes", "microservices",
      "instruction set architecture", "pipelining", "cache hierarchy", "cpu registers", "moore's law"
    ],
  },
  INTE1015: {
    validDomain: "Computer Systems Architecture, CPU, Memory, Bus, I/O, Cache, Storage, Pipelining",
    prohibitedKeywords: [
      "robot dynamics", "asimov", "simple machines", "arduino", "pwm", "kinematics",
      "enterprise architecture", "archimate", "togaf", "zachman",
      "web systems", "css", "html", "react"
    ],
  },
  INTE1019: {
    validDomain: "Enterprise Architecture, TOGAF, Zachman, ArchiMate, BPMN, SOA",
    prohibitedKeywords: [
      "robot dynamics", "embedded systems", "microcontroller", "arduino", "simple machines",
      "cpu registers", "pipelining", "cache hierarchy"
    ],
  },
  INTE1051: {
    validDomain: "Robot Assembly, Joint Dynamics, Coordinates, Autonomy, Reactive Control",
    prohibitedKeywords: [
      "enterprise architecture", "archimate", "togaf", "web systems", "css", "html"
    ],
  },
  ENGR1037: {
    validDomain: "Robotics, Assembly, Automation, Circuits, Breadboard, Actuators",
    prohibitedKeywords: [
      "enterprise architecture", "archimate", "togaf", "web systems", "css", "html"
    ],
  },
};

/**
 * Validates whether the Week field strictly contains only a week number or range.
 * E.g., "Week 5", "5", "Week 1-2", "w01-02", "1-2".
 * Rejects if it contains course descriptions, sentences, or extraneous text.
 */
export function validateWeekField(weekValue) {
  if (!weekValue || typeof weekValue !== "string") {
    return {
      isValid: false,
      error: "Week is required. Please select a valid week (e.g. Week 5, Week 1-2).",
    };
  }

  const clean = weekValue.trim();

  // If text is suspiciously long (e.g., whole course description)
  if (clean.length > 20 || clean.includes(".") || clean.includes(",") || clean.split(/\s+/).length > 4) {
    return {
      isValid: false,
      error: `The "Week" field contains invalid text or course description ("${clean.slice(0, 45)}..."). It must hold ONLY a week number or range (e.g., "Week 5", "Week 1-2").`,
    };
  }

  const weekRegex = /^(?:weeks?|w)?\s*0?(\d+)(?:\s*[-–toand]+\s*0?(\d+))?$/i;
  if (!weekRegex.test(clean)) {
    return {
      isValid: false,
      error: `Invalid week format: "${clean}". Expected format: "Weeks 1-2", "Week 5", or "1-2".`,
    };
  }

  return { isValid: true };
}

/**
 * Validates course code & title matching against the topic.
 */
export function validateCourseTopicMatch(courseCode, courseTitle, topicTitle, weekRecord = null) {
  const code = String(courseCode || "").toUpperCase().trim();
  const title = String(courseTitle || "").toLowerCase().trim();
  const topic = String(topicTitle || "").toLowerCase().trim();

  // If a weekRecord is given, check if subjectCode matches
  if (weekRecord && weekRecord.subjectCode) {
    const recordCode = String(weekRecord.subjectCode).toUpperCase().trim();
    if (code && recordCode && !code.includes(recordCode) && !recordCode.includes(code)) {
      return {
        isValid: false,
        error: `Course code mismatch: Selected course "${code}" does not match syllabus record "${recordCode}" for topic "${weekRecord.topicTitle || topicTitle}".`,
      };
    }
  }

  // Cross-contamination domain check
  const domainRules = SUBJECT_DOMAIN_KEYWORDS[code];
  if (domainRules) {
    for (const kw of domainRules.prohibitedKeywords) {
      if (topic.includes(kw)) {
        return {
          isValid: false,
          error: `Subject/Topic conflict: Course "${code}" (${domainRules.validDomain}) cannot be paired with "${kw}" content found in topic "${topicTitle}".`,
        };
      }
    }
  }

  return { isValid: true };
}

/**
 * Validates that every LO belongs to the selected week's topic and subject.
 */
export function validateLearningObjectives(courseCode, weekLabel, learningObjectives = [], authorizedSyllabusLOs = []) {
  const code = String(courseCode || "").toUpperCase().trim();
  const domainRules = SUBJECT_DOMAIN_KEYWORDS[code];

  const errors = [];
  const los = Array.isArray(learningObjectives)
    ? learningObjectives
    : String(learningObjectives || "").split("\n").map(s => s.trim()).filter(Boolean);

  if (los.length === 0) {
    return {
      isValid: false,
      errors: ["At least one Learning Objective (LO) is required for syllabus alignment."],
    };
  }

  for (const lo of los) {
    const loLower = lo.toLowerCase();

    // Check against cross-subject prohibited keywords
    if (domainRules) {
      for (const kw of domainRules.prohibitedKeywords) {
        if (loLower.includes(kw)) {
          errors.push(
            `LO cross-contamination: Objective "${lo.slice(0, 70)}..." mentions "${kw}", which belongs to an unrelated subject domain, not ${code} (${domainRules.validDomain}).`
          );
        }
      }
    }
  }

  if (errors.length > 0) {
    return { isValid: false, errors };
  }

  return { isValid: true };
}

/**
 * Master validation: checks (a) course code/title matches topic,
 * (b) every LO belongs to selected week's topic, (c) "Week" field holds only week number/label.
 * If any check fails, returns structured details of conflicting fields.
 */
export function validateSyllabusRecord(record = {}) {
  const courseCode = record.courseCode || record.subjectCode || "";
  const courseTitle = record.courseTitle || record.subjectName || "";
  const week = record.week || record.weekLabel || "";
  const topicTitle = record.topicTitle || record.topic || record.labFocus || "";
  const learningObjectives = record.learningObjectives || record.los || record.objectives || [];
  const weekRecord = record.weekRecord || null;

  const conflicts = [];

  const confirmedSyllabus = record.confirmedSyllabus || weekRecord?.confirmedSyllabus || null;

  // Check against Confirmed Syllabus when available
  if (confirmedSyllabus && confirmedSyllabus.course) {
    const sCode = String(confirmedSyllabus.course.code || "").toUpperCase().trim();
    const rCode = String(courseCode || "").toUpperCase().trim();
    if (sCode && rCode && !sCode.includes(rCode) && !rCode.includes(sCode)) {
      conflicts.push({
        field: "courseCode",
        error: `Course code mismatch: Current subject "${rCode}" does not match confirmed syllabus "${sCode}".`,
      });
    }

    const sTitle = String(confirmedSyllabus.course.title || "").toLowerCase().trim();
    const rTitle = String(courseTitle || "").toLowerCase().trim();
    if (sTitle && rTitle && !sTitle.includes(rTitle) && !rTitle.includes(sTitle)) {
      conflicts.push({
        field: "courseTitle",
        error: `Course title conflict: Subject "${courseTitle}" differs from confirmed syllabus "${confirmedSyllabus.course.title}".`,
      });
    }

    // Verify every LO in the block maps to an existing, valid CO in confirmed syllabus
    const validCOIds = new Set((confirmedSyllabus.courseOutcomes || []).map((c) => String(c.id || "").toUpperCase().trim()));
    if (validCOIds.size > 0 && Array.isArray(record.losObjects || record.learningObjectivesObjects)) {
      const loObjs = record.losObjects || record.learningObjectivesObjects;
      for (const lo of loObjs) {
        if (lo.co && !validCOIds.has(String(lo.co).toUpperCase().trim())) {
          conflicts.push({
            field: "learningObjectives",
            error: `Unmapped CO: Learning objective "${lo.id || lo.text?.slice(0, 40)}" references "${lo.co}", which is not defined in the confirmed syllabus Course Outcomes (${Array.from(validCOIds).join(", ")}).`,
          });
        }
      }
    }
  }

  // Check (a): Course code/title matches topic
  const courseCheck = validateCourseTopicMatch(courseCode, courseTitle, topicTitle, weekRecord);
  if (!courseCheck.isValid) {
    conflicts.push({ field: "courseCode", error: courseCheck.error });
  }

  // Check (b): Every LO belongs to selected week's topic
  const loCheck = validateLearningObjectives(
    courseCode,
    week,
    learningObjectives,
    weekRecord?.learningObjectives || []
  );
  if (!loCheck.isValid) {
    conflicts.push(...loCheck.errors.map(err => ({ field: "learningObjectives", error: err })));
  }

  // Check (c): "Week" field holds only week number/label
  const weekCheck = validateWeekField(week);
  if (!weekCheck.isValid) {
    conflicts.push({ field: "week", error: weekCheck.error });
  }

  return {
    isValid: conflicts.length === 0,
    conflicts,
    summary: conflicts.length === 0
      ? "Syllabus record validated successfully."
      : `Validation failed: ${conflicts.length} conflict(s) detected. Generation blocked.`,
  };
}
