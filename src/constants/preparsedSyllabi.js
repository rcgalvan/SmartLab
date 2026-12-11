/**
 * Authoritative Pre-parsed Syllabi from Reference Files
 * Source of truth extracted directly from uploaded PDF syllabi
 */

export const PREPARSED_SYLLABI = {
  "INTE1015": {
    "course": {
      "code": "INTE1015",
      "title": "COMPUTER SYSTEMS ARCHITECTURE",
      "units": "2 Units (2 Hours Lecture, 1 Hour Laboratory per Week)",
      "prerequisite": "COMPUTER PROGRAMMING",
      "description": "This course includes the study of the evolution of computer architecture and the factors influencing the design of hardware and software elements of computer systems. The focus is on the understanding of the design issues specifically the instruction set architecture and hardware architecture.",
      "lectureHours": 2,
      "labHours": 1
    },
    "courseOutcomes": [
      {
        "id": "CO1",
        "text": "Categorize the basic hardware and software components of a computer system;"
      },
      {
        "id": "CO2",
        "text": "Classify the representations of each data types represented in a computer system;"
      },
      {
        "id": "CO3",
        "text": "Assess the efficiency of each hardware or software implemented in a modern computer system through the use of programs such as benchmarking tools and process managers."
      }
    ],
    "weekBlocks": [
      {
        "id": "w01-02",
        "weeksLabel": "Weeks 1-2",
        "weekStart": 1,
        "weekEnd": 2,
        "learningObjectives": [
          {
            "id": "LO1",
            "text": "Assess the basic knowledge and understanding regarding computer architecture through the use of objects and diagrams",
            "co": "CO1"
          },
          {
            "id": "LO2",
            "text": "Interpret the model concepts of Moore’s Law in computer systems",
            "co": "CO1"
          }
        ],
        "topics": [
          "Architecture Basics",
          "Computer Systems",
          "Computer System Elements",
          "Classification of Computers",
          "Computer Operations",
          "Moore’s Law",
          "Architecture Complexity"
        ],
        "teachingActivities": [
          "Lecture",
          "Demonstration",
          "Digital Learning",
          "Seatwork"
        ],
        "assessmentTasks": [
          "Quiz 1",
          "Laboratory Exercise 1"
        ],
        "hours": 6,
        "type": "laboratory"
      },
      {
        "id": "w03-04",
        "weeksLabel": "Weeks 3-4",
        "weekStart": 3,
        "weekEnd": 4,
        "learningObjectives": [
          {
            "id": "LO3",
            "text": "Compare the data represented in the system stored in registers and in the memory",
            "co": "CO2"
          },
          {
            "id": "LO4",
            "text": "Assess the data compression and data conversion using different algorithm techniques and methods",
            "co": "CO2"
          }
        ],
        "topics": [
          "Data Formats",
          "General Considerations",
          "Classifications of Data",
          "Internal Computer Data",
          "Data Compression"
        ],
        "teachingActivities": [
          "Lecture",
          "Demonstration",
          "Seatwork"
        ],
        "assessmentTasks": [
          "Quiz 1",
          "Laboratory Exercise 1",
          "Task Performance 1"
        ],
        "hours": 6,
        "type": "laboratory"
      },
      {
        "id": "w06-07",
        "weeksLabel": "Weeks 6-7",
        "weekStart": 6,
        "weekEnd": 7,
        "learningObjectives": [
          {
            "id": "LO5",
            "text": "Classify the common hardware architectures and their processing power",
            "co": "CO3"
          },
          {
            "id": "LO6",
            "text": "Analyze the terms 'parallelism' and 'pipelining' in computer hardware",
            "co": "CO3"
          }
        ],
        "topics": [
          "Hardware Architecture",
          "Generations & Advancements",
          "Microprocessor Components",
          "Registers",
          "CPU Architecture",
          "Instruction Set Architecture",
          "Microprocessor Operations"
        ],
        "teachingActivities": [
          "Lecture",
          "Demonstration",
          "Seatwork"
        ],
        "assessmentTasks": [
          "Quiz 1",
          "Laboratory Exercise 1"
        ],
        "hours": 6,
        "type": "laboratory"
      },
      {
        "id": "w08-09",
        "weeksLabel": "Weeks 8-9",
        "weekStart": 8,
        "weekEnd": 9,
        "learningObjectives": [
          {
            "id": "LO7",
            "text": "Incorporate the importance using memory with data transfer techniques",
            "co": "CO1"
          },
          {
            "id": "LO8",
            "text": "Interpret the use of memory caching in computer systems",
            "co": "CO3"
          }
        ],
        "topics": [
          "Memory",
          "Memory Characteristics",
          "Semiconductor Memory",
          "RAM & ROM",
          "Memory Hierarchy",
          "Memory Partitioning"
        ],
        "teachingActivities": [
          "Lecture",
          "Demonstration",
          "Seatwork"
        ],
        "assessmentTasks": [
          "Quiz 1",
          "Laboratory Exercise 1",
          "Task Performance 1"
        ],
        "hours": 6,
        "type": "laboratory"
      },
      {
        "id": "w11-12",
        "weeksLabel": "Weeks 11-12",
        "weekStart": 11,
        "weekEnd": 12,
        "learningObjectives": [
          {
            "id": "LO9",
            "text": "Compare the methods and techniques used in I/O devices",
            "co": "CO3"
          },
          {
            "id": "LO10",
            "text": "Contrast I/O buffering and I/O performance",
            "co": "CO3"
          }
        ],
        "topics": [
          "I/O Architecture",
          "I/O Devices",
          "I/O Characteristics",
          "I/O Performance",
          "Modes of I/O Data Transfer",
          "I/O Controllers",
          "Computer Drivers"
        ],
        "teachingActivities": [
          "Lecture",
          "Demonstration",
          "Seatwork"
        ],
        "assessmentTasks": [
          "Quiz 1",
          "Laboratory Exercise 1",
          "Task Performance 1"
        ],
        "hours": 6,
        "type": "laboratory"
      },
      {
        "id": "w13-14",
        "weeksLabel": "Weeks 13-14",
        "weekStart": 13,
        "weekEnd": 14,
        "learningObjectives": [
          {
            "id": "LO11",
            "text": "Differentiate each access algorithm that is used by a storage disk",
            "co": "CO1"
          },
          {
            "id": "LO12",
            "text": "Compare the different hardware devices used in implementing storage",
            "co": "CO3"
          }
        ],
        "topics": [
          "Computer Storage",
          "Hierarchy of Storage",
          "Kinds of Storage",
          "Disk Controllers",
          "Performance Enhancements",
          "Storage Access Algorithms",
          "Disk Arrays",
          "Cloud Storage Technology"
        ],
        "teachingActivities": [
          "Lecture",
          "Demonstration",
          "Digital Learning",
          "Seatwork"
        ],
        "assessmentTasks": [
          "Quiz 1",
          "Laboratory Exercise 1"
        ],
        "hours": 6,
        "type": "laboratory"
      },
      {
        "id": "w15",
        "weeksLabel": "Week 15",
        "weekStart": 15,
        "weekEnd": 15,
        "learningObjectives": [
          {
            "id": "LO13",
            "text": "Classify the different special architectures and interpret their functions",
            "co": "CO3"
          }
        ],
        "topics": [
          "Advanced Architectures",
          "Virtualization",
          "Parallel Computing",
          "Multiprocessor and Multicore Systems",
          "Multithreading",
          "Vector/Array Processing",
          "High Performance Computing",
          "GPU Architecture"
        ],
        "teachingActivities": [
          "Lecture",
          "Demonstration",
          "Seatwork"
        ],
        "assessmentTasks": [
          "Quiz 1",
          "Laboratory Exercise 1",
          "Task Performance 1"
        ],
        "hours": 6,
        "type": "laboratory"
      }
    ],
    "exams": [
      {
        "name": "Preliminary Examination",
        "afterBlockId": "w04"
      },
      {
        "name": "Midterm Examination",
        "afterBlockId": "w10"
      },
      {
        "name": "Pre-Final Examination",
        "afterBlockId": "w14"
      },
      {
        "name": "Final Examination",
        "afterBlockId": "w16"
      }
    ],
    "references": [
      "Berekovic, M., Buchty, R., Hamann, H., Koch, D., & Pionteck, T. (2018). Architecture of computing systems – ARCS 2018 proceedings. Switzerland: Springer Nature.",
      "Elahi, A. (2018). Computer systems - Digital design, fundamentals of computer architecture and assembly language. Switzerland: SpringerNature.",
      "Englander, I. (2014). The architecture of computer hardware, systems software & networking (5th ed.). New Jersey: Wiley.",
      "Patterson, D. & Hennessy, J. (2017). Computer organization and design – The hardware/software interface. Massachusetts: Elsevier.",
      "Yadin, A. (2016). Computer systems architecture. Florida: CRC Press.",
      "Internet sources (See Instructor’s Guides)"
    ],
    "signatories": {
      "preparedBy": "",
      "reviewedBy": "Mae B. Lodana, PhD TM",
      "verifiedBy": "Dr. Nicholas Caballero",
      "approvedBy": "Dr. Mima M. Villanueva, PhD"
    },
    "warnings": [
      {
        "field": "assessmentTasks",
        "issue": "Weeks 13-14 has garbled or merged assessment task text ('06 Quiz 1', '06 Performance Task 1'). Marked for verification."
      }
    ],
    "fileName": "INTE1015-IT-ELECTIVE-1.pdf",
    "version": 1,
    "confirmedAt": "2026-10-27T20:38:59.762Z"
  },
  "INTE1019": {
    "course": {
      "code": "INTE1019",
      "title": "IT ELECTIVE 2",
      "units": "2 Units (2 Hours Lecture, 1 Hour Laboratory per Week)",
      "prerequisite": "IT ELECTIVE 1",
      "description": "This course trains students to create enterprise architecture models and sketches.",
      "lectureHours": 2,
      "labHours": 1
    },
    "courseOutcomes": [
      {
        "id": "CO1",
        "text": "Evaluate concepts, methods, frameworks and approaches related to enterprise architecture, that could aid strategic planning and/or problem solving in an enterprise;"
      },
      {
        "id": "CO2",
        "text": "Analyze and validate the functionality and effectivity of enterprise architecture modeling;"
      },
      {
        "id": "CO3",
        "text": "Create, design or evaluate simple enterprise architectural models and/or planning strategies."
      }
    ],
    "weekBlocks": [
      {
        "id": "w01-02",
        "weeksLabel": "Weeks 1-2",
        "weekStart": 1,
        "weekEnd": 2,
        "learningObjectives": [
          {
            "id": "LO1",
            "text": "Establish a clear understanding of enterprise architecture and its relation to information technology",
            "co": "CO1"
          }
        ],
        "topics": [
          "Introduction to Enterprise Architecture",
          "Enterprise Architecture Symbolic and Semantic Models",
          "Overview of Enterprise Architecture"
        ],
        "teachingActivities": [
          "Lecture",
          "Demonstration"
        ],
        "assessmentTasks": [
          "Laboratory Exercise 1"
        ],
        "hours": 10,
        "type": "laboratory"
      },
      {
        "id": "w03-04",
        "weeksLabel": "Weeks 3-4",
        "weekStart": 3,
        "weekEnd": 4,
        "learningObjectives": [
          {
            "id": "LO2",
            "text": "Analyze the symbolic and semantic models in enterprise architecture modeling",
            "co": "CO1"
          },
          {
            "id": "LO3",
            "text": "Navigate the features and functionalities of an enterprise architecture modeling tool",
            "co": "CO3"
          },
          {
            "id": "LO4",
            "text": "Examine the different frameworks that are used in enterprise architecture modeling",
            "co": "CO1"
          }
        ],
        "topics": [
          "Enterprise Architecture Frameworks",
          "Zachman Framework",
          "Open Group Architecture Framework",
          "Model-Driven Architecture of Object Management Group (OMG)"
        ],
        "teachingActivities": [
          "Lecture",
          "Demonstration"
        ],
        "assessmentTasks": [
          "Task Performance 1",
          "eLMS Quiz 1"
        ],
        "hours": 10,
        "type": "lecture"
      },
      {
        "id": "w05",
        "weeksLabel": "Week 5",
        "weekStart": 5,
        "weekEnd": 5,
        "learningObjectives": [
          {
            "id": "LO5",
            "text": "Choose the appropriate enterprise architecture framework for different points of views and scenarios",
            "co": "CO1"
          },
          {
            "id": "LO6",
            "text": "Incorporate an enterprise architecture framework on a simple architectural model",
            "co": "CO3"
          }
        ],
        "topics": [],
        "teachingActivities": [],
        "assessmentTasks": [
          "PRELIMINARY EXAMINATION"
        ],
        "hours": 0,
        "type": "lecture"
      },
      {
        "id": "w06-07",
        "weeksLabel": "Weeks 6-7",
        "weekStart": 6,
        "weekEnd": 7,
        "learningObjectives": [
          {
            "id": "LO7",
            "text": "Analyze some languages, including their concepts that are used in developing an enterprise architecture model",
            "co": "CO1"
          },
          {
            "id": "LO8",
            "text": "Apply the concept of an enterprise architecture language to an architectural model or a strategic plan",
            "co": "CO3"
          }
        ],
        "topics": [
          "Enterprise Architecture Languages",
          "Modeling Notation (BPMN)",
          "Unified Modeling Language (UML)",
          "Architecture Description Language (ADL)"
        ],
        "teachingActivities": [
          "Lecture",
          "Demonstration"
        ],
        "assessmentTasks": [
          "Laboratory Exercise 1",
          "eLMS Quiz 1"
        ],
        "hours": 10,
        "type": "laboratory"
      },
      {
        "id": "w08-09",
        "weeksLabel": "Weeks 8-9",
        "weekStart": 8,
        "weekEnd": 9,
        "learningObjectives": [
          {
            "id": "LO9",
            "text": "Dissect the concepts incorporated in different enterprise architecture layers",
            "co": "CO1"
          },
          {
            "id": "LO10",
            "text": "Analyze the effectivity of applying different layer concepts to enterprise architecture",
            "co": "CO1"
          },
          {
            "id": "LO11",
            "text": "Design a simple enterprise architecture model that adheres to the different strategies and layer concepts",
            "co": "CO3"
          }
        ],
        "topics": [
          "Enterprise Architecture Layer Concepts",
          "Motivation Concepts",
          "Strategy Concepts",
          "Business Layer",
          "Application Layer",
          "Technology Layer",
          "Physical Concepts",
          "Implementation and Migration Concepts"
        ],
        "teachingActivities": [
          "Lecture"
        ],
        "assessmentTasks": [
          "Laboratory Exercise 1",
          "Task Performance 1"
        ],
        "hours": 10,
        "type": "laboratory"
      },
      {
        "id": "w10",
        "weeksLabel": "Week 10",
        "weekStart": 10,
        "weekEnd": 10,
        "learningObjectives": [
          {
            "id": "LO12",
            "text": "Discuss different actions and activities related to enterprise architecture modeling",
            "co": "CO1"
          }
        ],
        "topics": [],
        "teachingActivities": [],
        "assessmentTasks": [
          "MIDTERM EXAMINATION"
        ],
        "hours": 0,
        "type": "lecture"
      },
      {
        "id": "w11-12",
        "weeksLabel": "Weeks 11-12",
        "weekStart": 11,
        "weekEnd": 12,
        "learningObjectives": [
          {
            "id": "LO13",
            "text": "Examine the modeling of an enterprise architecture as a transformation process",
            "co": "CO1"
          },
          {
            "id": "LO14",
            "text": "Implement modeling actions and activities in an enterprise architecture model",
            "co": "CO3"
          }
        ],
        "topics": [
          "Enterprise Architecture Modeling Process",
          "Modeling as a Transformation Process",
          "Different Modeling Activities",
          "Types of Modeling Actions"
        ],
        "teachingActivities": [
          "Lecture",
          "Demonstration"
        ],
        "assessmentTasks": [
          "Laboratory Exercise 1"
        ],
        "hours": 10,
        "type": "laboratory"
      },
      {
        "id": "w13",
        "weeksLabel": "Week 13",
        "weekStart": 13,
        "weekEnd": 13,
        "learningObjectives": [
          {
            "id": "LO15",
            "text": "Analyze different modeling guidelines that would aid enterprise architecture model development",
            "co": "CO1"
          },
          {
            "id": "LO16",
            "text": "Rationalize the use and effectivity of modeling guidelines by examining an existing enterprise architecture model",
            "co": "CO2"
          },
          {
            "id": "LO17",
            "text": "Design a strategic model based on the fundamental guidelines in enterprise architecture",
            "co": "CO3"
          }
        ],
        "topics": [
          "Enterprise Architecture Modeling Guidelines",
          "Fundamental Guidelines in Enterprise Architecture",
          "Guidelines for Readability and Usability of Models"
        ],
        "teachingActivities": [
          "Lecture"
        ],
        "assessmentTasks": [
          "PRE-FINAL EXAMINATION"
        ],
        "hours": 0,
        "type": "lecture"
      },
      {
        "id": "w14-15",
        "weeksLabel": "Weeks 14-15",
        "weekStart": 14,
        "weekEnd": 15,
        "learningObjectives": [
          {
            "id": "LO18",
            "text": "Analyze the different viewpoints that can be used in enterprise architecture modeling",
            "co": "CO1"
          },
          {
            "id": "LO19",
            "text": "Assess the importance of using different enterprise architecture viewpoints in a design",
            "co": "CO1"
          },
          {
            "id": "LO20",
            "text": "Create a simple enterprise architectural model using different viewpoints",
            "co": "CO3"
          }
        ],
        "topics": [
          "Enterprise Architecture Viewpoints",
          "Creating, Selecting, and Using Viewpoints",
          "Different Design Viewpoints"
        ],
        "teachingActivities": [
          "Lecture",
          "Demonstration"
        ],
        "assessmentTasks": [
          "Laboratory Exercise 1"
        ],
        "hours": 10,
        "type": "laboratory"
      },
      {
        "id": "w16",
        "weeksLabel": "Week 16",
        "weekStart": 16,
        "weekEnd": 16,
        "learningObjectives": [
          {
            "id": "LO21",
            "text": "Examine methods of analyzing an enterprise architectural model",
            "co": "CO1"
          }
        ],
        "topics": [
          "Methods of Analyzing an Enterprise Architecture",
          "Quantitative Analysis"
        ],
        "teachingActivities": [
          "Lecture",
          "Demonstration"
        ],
        "assessmentTasks": [
          "Task Performance 1",
          "eLMS Quiz 1"
        ],
        "hours": 5,
        "type": "lecture"
      },
      {
        "id": "w17",
        "weeksLabel": "Week 17",
        "weekStart": 17,
        "weekEnd": 17,
        "learningObjectives": [
          {
            "id": "LO22",
            "text": "Evaluate an enterprise architectural model using quantitative, functional, or risk analysis",
            "co": "CO2"
          }
        ],
        "topics": [
          "Functional Analysis",
          "Risk Analysis"
        ],
        "teachingActivities": [],
        "assessmentTasks": [
          "FINAL EXAMINATION"
        ],
        "hours": 0,
        "type": "lecture"
      }
    ],
    "exams": [
      {
        "name": "Preliminary Examination",
        "afterBlockId": "w05"
      },
      {
        "name": "Midterm Examination",
        "afterBlockId": "w10"
      },
      {
        "name": "Pre-Final Examination",
        "afterBlockId": "w13"
      },
      {
        "name": "Final Examination",
        "afterBlockId": "w17"
      }
    ],
    "references": [
      "McDowall, J. (2019). Complex enterprise architecture: A new adaptive systems approach. Virginia, USA: Apress",
      "Masuda, Y., & Viswanathan, M. (2019). Enterprise architecture for global companies in a digital IT era: Adaptive integrated digital architecture framework (AIDAF). Singapore: Springer Nature Pte Ltd.",
      "Kunigk, J., George, L., Wilkinson, P. & Buss, I. (2017). Hadoop in the enterprise: Architecture: A guide to successful integration. Sebastopol, California: O'Reilly Media, Inc.",
      "Lankhorst, M., et al. (2017). Enterprise architecture at work: Modeling, communication and analysis (4th ed.). Berlin, Germany: Springer Nature.",
      "Raj, P., Raman, A. & Subramanian, H. (2017). Architectural patterns: Uncovering essential patterns in the most indispensable realm of enterprise architecture. Birmingham, Mumbai: Packt Publishing Ltd."
    ],
    "signatories": {
      "preparedBy": "",
      "reviewedBy": "Mae B. Lodana, PhD TM",
      "verifiedBy": "Dr. Nicholas Caballero",
      "approvedBy": "Dr. Mima M. Villanueva, PhD"
    },
    "warnings": [],
    "fileName": "INTE1019-IT-ELECTIVE-2.pdf",
    "version": 1,
    "confirmedAt": "2026-10-27T20:38:59.911Z"
  },
  "INTE1051": {
    "course": {
      "code": "INTE1051",
      "title": "ROBOT ASSEMBLY AND PROGRAMMING",
      "units": "2 Units (2 Hours Lecture, 3 Hours Laboratory per Week)",
      "prerequisite": "ROBOT DYNAMIC FUNDAMENTALS",
      "description": "This course includes the study of the evolution of computer architecture and the factors influencing the design of hardware and software elements of computer systems. The focus is on the understanding of the design issues specifically the instruction set architecture and hardware architecture.",
      "lectureHours": 2,
      "labHours": 3
    },
    "courseOutcomes": [
      {
        "id": "CO1",
        "text": "Program a robot that performs algorithms related to kinematics and control;"
      },
      {
        "id": "CO2",
        "text": "Analyze a robot movements and characteristics"
      },
      {
        "id": "CO3",
        "text": "Demonstrate how robot sensors function."
      }
    ],
    "weekBlocks": [
      {
        "id": "w01-02",
        "weeksLabel": "Weeks 1-2",
        "weekStart": 1,
        "weekEnd": 2,
        "learningObjectives": [
          {
            "id": "LO1",
            "text": "Distinguish the basic concepts involved in robot components",
            "co": "CO1"
          },
          {
            "id": "LO2",
            "text": "Differentiate the functions of a robot depending on its use and situation",
            "co": "CO2"
          }
        ],
        "topics": [
          "Review of Robotics Fundamentals",
          "History and Laws",
          "Classification and Components"
        ],
        "teachingActivities": [
          "Lecture-Demonstration",
          "Seatwork",
          "Laboratory Exercise"
        ],
        "assessmentTasks": [
          "Seatwork",
          "Laboratory Exercise"
        ],
        "hours": 6,
        "type": "laboratory"
      },
      {
        "id": "w03-04",
        "weeksLabel": "Weeks 3-4",
        "weekStart": 3,
        "weekEnd": 4,
        "learningObjectives": [
          {
            "id": "LO3",
            "text": "Demonstrate movement in robotic configuration via motion calibration",
            "co": "CO1"
          },
          {
            "id": "LO4",
            "text": "Analyze basic dynamics of joints via prototyping",
            "co": "CO2"
          }
        ],
        "topics": [
          "Basic Robot Movements",
          "Robotic Joints, Coordinates and Frames",
          "Programming Modes and Applications"
        ],
        "teachingActivities": [
          "Lecture-Demonstration"
        ],
        "assessmentTasks": [
          "eLMS Quiz",
          "Laboratory Exercise",
          "Performance Task"
        ],
        "hours": 6,
        "type": "laboratory"
      },
      {
        "id": "w05",
        "weeksLabel": "Week 5",
        "weekStart": 5,
        "weekEnd": 5,
        "learningObjectives": [
          {
            "id": "LO5",
            "text": "Differentiate automation and autonomy in implementing robots",
            "co": "CO1"
          }
        ],
        "topics": [
          "Automation and Autonomy",
          "Four Sliders of Autonomous Capabilities",
          "Operational Architecture and Telesystems"
        ],
        "teachingActivities": [
          "Lecture-Demonstration",
          "Seatwork",
          "Laboratory Exercise"
        ],
        "assessmentTasks": [
          "Seatwork",
          "Laboratory Exercise"
        ],
        "hours": 6,
        "type": "laboratory"
      },
      {
        "id": "w06-07",
        "weeksLabel": "Weeks 6-7",
        "weekStart": 6,
        "weekEnd": 7,
        "learningObjectives": [
          {
            "id": "LO6",
            "text": "Create a robot that demonstrates operational loops",
            "co": "CO2"
          }
        ],
        "topics": [
          "Reactive Functionality"
        ],
        "teachingActivities": [
          "Lecture-Demonstration"
        ],
        "assessmentTasks": [
          "eLMS Quiz"
        ],
        "hours": 6,
        "type": "lecture"
      },
      {
        "id": "w08",
        "weeksLabel": "Week 8",
        "weekStart": 8,
        "weekEnd": 8,
        "learningObjectives": [
          {
            "id": "LO7",
            "text": "Create a basic schema based on simple robot behaviors",
            "co": "CO2"
          }
        ],
        "topics": [
          "Robot Locomotion"
        ],
        "teachingActivities": [
          "Lecture-Demonstration"
        ],
        "assessmentTasks": [
          "Performance Task"
        ],
        "hours": 6,
        "type": "lecture"
      },
      {
        "id": "w09-10",
        "weeksLabel": "Weeks 9-10",
        "weekStart": 9,
        "weekEnd": 10,
        "learningObjectives": [
          {
            "id": "LO8",
            "text": "Distinguish sensor and actuator according to their type.",
            "co": "CO3"
          },
          {
            "id": "LO9",
            "text": "Design a moving robot that integrates sensors in robots",
            "co": "CO1"
          }
        ],
        "topics": [
          "Sensors and Actuators"
        ],
        "teachingActivities": [
          "Lecture-Demonstration",
          "Seatwork",
          "Laboratory Exercise"
        ],
        "assessmentTasks": [
          "eLMS Quiz",
          "Laboratory Exercise",
          "Performance Task"
        ],
        "hours": 9,
        "type": "laboratory"
      },
      {
        "id": "w11-12",
        "weeksLabel": "Weeks 11-12",
        "weekStart": 11,
        "weekEnd": 12,
        "learningObjectives": [
          {
            "id": "LO10",
            "text": "Distinguish different behaviors in having multiple sensors in a robot.",
            "co": "CO3"
          }
        ],
        "topics": [
          "Sensor Fusion",
          "Basic Combination and Behaviors in Sensors",
          "Sensor Suite Attributes and Range Sensing"
        ],
        "teachingActivities": [
          "Lecture-Demonstration",
          "Seatwork"
        ],
        "assessmentTasks": [
          "eLMS Quiz",
          "Performance Task"
        ],
        "hours": 9,
        "type": "lecture"
      },
      {
        "id": "w13-14",
        "weeksLabel": "Weeks 13-14",
        "weekStart": 13,
        "weekEnd": 14,
        "learningObjectives": [
          {
            "id": "LO11",
            "text": "Build a working robot prototype that shows sensor modalities",
            "co": "CO1"
          }
        ],
        "topics": [],
        "teachingActivities": [],
        "assessmentTasks": [],
        "hours": 0,
        "type": "lecture"
      }
    ],
    "exams": [
      {
        "name": "Preliminary Examination",
        "afterBlockId": "w04"
      },
      {
        "name": "Midterm Examination",
        "afterBlockId": "w10"
      },
      {
        "name": "Pre-Final Examination",
        "afterBlockId": "w12"
      },
      {
        "name": "Final Examination",
        "afterBlockId": "w14"
      }
    ],
    "references": [
      "Murphy, R. (2019). Introduction to AI robotics (2nd ed.). MIT Press.",
      "Niku, S. (2020). Introduction to robotics: Analysis, control, applications (3rd ed.). Wiley.",
      "Thomas Bräunl. (2023). Embedded robotics: From mobile robots to autonomous vehicles with Raspberry Pi and Arduino (4th ed.). Springer.",
      "Herath, D. & St-Onge, D. (2022). Foundations of robotics: A multidisciplinary approach with Python and ROS. Springer.",
      "Fingueira, T. (2023). Developmental robotics first edition. New Delphi: Venus Books.",
      "Torres, P. (2023). Elements of robotics. 1st ed. New Delhi: Venus Books.",
      "Weaver, A. (2023). Robotics: design, construction and applications. USA: Willford Press.",
      "Craig, John J. (2005). Introduction to robotics: mechanics and control. New Jersey: Pearson Education."
    ],
    "signatories": {
      "preparedBy": "JOAO ROUMIL G. VERGARA",
      "reviewedBy": "WINNA F. BUCAO",
      "verifiedBy": "DR. MAE B. LODANA",
      "approvedBy": "DR. FREDERICK C. BERROYA"
    },
    "warnings": [],
    "fileName": "INTE1051-IT-ELECTIVE-3.pdf",
    "version": 1,
    "confirmedAt": "2026-10-27T20:39:00.026Z"
  },
  "ENGR1037": {
    "course": {
      "code": "ENGR1037",
      "title": "IT ELECTIVE 4",
      "units": "3 Units (2 Hours Lecture, 3 Hours Laboratory per Week)",
      "prerequisite": "NONE",
      "description": "This course introduces students to the fundamentals of robotics, robot assembly, programming, and automation systems. It covers robot components, sensors, actuators, controllers, mechanical assembly, programming logic, troubleshooting, and real-world robotic applications. Students will assemble robotic systems and develop programs that enable robots to perform autonomous and semi-autonomous tasks. The course emphasizes hands-on laboratory activities, teamwork, problem-solving, and ethical considerations in robotics and automation.",
      "lectureHours": 2,
      "labHours": 3
    },
    "courseOutcomes": [
      {
        "id": "CO1",
        "text": "Apply the concepts of communication systems to how information transmits through several methods and channels."
      },
      {
        "id": "CO2",
        "text": "Interpret amplitude, frequency, and phase waveforms and modulations based on various parts and elements."
      },
      {
        "id": "CO3",
        "text": "Design diagrams, circuits, and signal frequencies with proper structure and correct components."
      },
      {
        "id": "CO4",
        "text": "Perform precise calculations of information and signals using different theorems, formulas, and modulation techniques."
      }
    ],
    "weekBlocks": [
      {
        "id": "w01-02",
        "weeksLabel": "Weeks 1-2",
        "weekStart": 1,
        "weekEnd": 2,
        "learningObjectives": [
          {
            "id": "LO1",
            "text": "Explain the fundamentals of robotics and automation (CO1)",
            "co": "CO1"
          }
        ],
        "topics": [
          "Robotics Overview",
          "History of Robotics",
          "Industrial and Service Robots"
        ],
        "teachingActivities": [
          "Interactive Lecture",
          "Discussion"
        ],
        "assessmentTasks": [
          "Quiz 1",
          "Activity 1"
        ],
        "hours": 3,
        "type": "lecture"
      },
      {
        "id": "w03",
        "weeksLabel": "Week 3",
        "weekStart": 3,
        "weekEnd": 3,
        "learningObjectives": [
          {
            "id": "LO2",
            "text": "Identify robot components and functions (CO1)",
            "co": "CO1"
          }
        ],
        "topics": [
          "Sensors",
          "Actuators",
          "Controllers",
          "Power Systems"
        ],
        "teachingActivities": [
          "Lecture",
          "Demonstration"
        ],
        "assessmentTasks": [
          "Quiz 2"
        ],
        "hours": 3,
        "type": "lecture"
      },
      {
        "id": "w04-05",
        "weeksLabel": "Weeks 4-5",
        "weekStart": 4,
        "weekEnd": 5,
        "learningObjectives": [
          {
            "id": "LO3",
            "text": "Assemble robotic hardware components safely (CO2)",
            "co": "CO2"
          },
          {
            "id": "LO4",
            "text": "Construct basic robotic circuits (CO2)",
            "co": "CO2"
          }
        ],
        "topics": [
          "Mechanical Assembly",
          "Electrical Connections",
          "Safety Procedures",
          "Microcontrollers",
          "Breadboarding",
          "Motor Drivers"
        ],
        "teachingActivities": [
          "Laboratory Exercise",
          "Hands-on Activity"
        ],
        "assessmentTasks": [
          "Performance Task 1"
        ],
        "hours": 6,
        "type": "laboratory"
      },
      {
        "id": "w06",
        "weeksLabel": "Week 6",
        "weekStart": 6,
        "weekEnd": 6,
        "learningObjectives": [
          {
            "id": "LO5",
            "text": "Program robotic movements using programming logic (CO3)",
            "co": "CO3"
          }
        ],
        "topics": [
          "Programming Fundamentals",
          "Arduino IDE",
          "Robot Control Commands"
        ],
        "teachingActivities": [
          "Coding Workshop",
          "Laboratory Programming"
        ],
        "assessmentTasks": [
          "Programming Exercise"
        ],
        "hours": 4,
        "type": "laboratory"
      },
      {
        "id": "w07-08",
        "weeksLabel": "Weeks 7-8",
        "weekStart": 7,
        "weekEnd": 8,
        "learningObjectives": [
          {
            "id": "LO6",
            "text": "Develop programs integrating sensors and actuators (CO3)",
            "co": "CO3"
          }
        ],
        "topics": [
          "Sensor Programming and Feedback Systems"
        ],
        "teachingActivities": [
          "Laboratory Programming"
        ],
        "assessmentTasks": [
          "Quiz 3"
        ],
        "hours": 4,
        "type": "laboratory"
      },
      {
        "id": "w09-10",
        "weeksLabel": "Weeks 9-10",
        "weekStart": 9,
        "weekEnd": 10,
        "learningObjectives": [
          {
            "id": "LO7",
            "text": "Implement autonomous robot behaviors (CO3)",
            "co": "CO3"
          }
        ],
        "topics": [
          "Line Following Robots",
          "Obstacle Avoidance Systems"
        ],
        "teachingActivities": [
          "Laboratories Activities"
        ],
        "assessmentTasks": [
          "Performance Task 2"
        ],
        "hours": 3,
        "type": "lecture"
      },
      {
        "id": "w11-12",
        "weeksLabel": "Weeks 11-12",
        "weekStart": 11,
        "weekEnd": 12,
        "learningObjectives": [
          {
            "id": "LO8",
            "text": "Troubleshoot robot hardware and software issues (CO4)",
            "co": "CO4"
          },
          {
            "id": "LO9",
            "text": "Design robotic solutions for practical applications (CO4)",
            "co": "CO4"
          }
        ],
        "topics": [
          "Problem-Based Learning",
          "Robotics in Manufacturing",
          "Agriculture",
          "Healthcare",
          "Smart Systems"
        ],
        "teachingActivities": [
          "Assignment",
          "Project Proposal"
        ],
        "assessmentTasks": [
          "Quiz 1",
          "Performance Task 1"
        ],
        "hours": 4,
        "type": "lecture"
      },
      {
        "id": "w13-14",
        "weeksLabel": "Weeks 13-14",
        "weekStart": 13,
        "weekEnd": 14,
        "learningObjectives": [
          {
            "id": "LO8",
            "text": "Troubleshoot robot hardware and software issues",
            "co": "CO4"
          },
          {
            "id": "LO9",
            "text": "Design robotic solutions for practical applications",
            "co": "CO4"
          }
        ],
        "topics": [
          "Robot Project Development"
        ],
        "teachingActivities": [
          "Team Project"
        ],
        "assessmentTasks": [
          "Final Project"
        ],
        "hours": 4,
        "type": "lecture"
      }
    ],
    "exams": [
      {
        "name": "Preliminary Examination",
        "afterBlockId": "w03"
      },
      {
        "name": "Midterm Examination",
        "afterBlockId": "w09-10"
      },
      {
        "name": "Pre-Final Examination",
        "afterBlockId": "w13-14"
      },
      {
        "name": "Final Examination",
        "afterBlockId": "w15-17"
      }
    ],
    "references": [
      "Arduino Official Documentation.",
      "Raspberry Pi Foundation Learning Resources.",
      "Open Robotics Documentation.",
      "IEEE Robotics and Automation Society Publications.",
      "Online Robotics Simulation Platforms and Learning Modules.",
      "Mataric, M. (2022). Introduction to Robotics. MIT Press.",
      "Siciliano, B., & Khatib, O. (2024). Springer Handbook of Robotics.",
      "McComb, G. (2021). Robot Builder's Bonanza.",
      "Monk, S. (2023). Programming Arduino: Getting Started with Sketches.",
      "Richardson, M. (2022). Beginning Robotics with Raspberry Pi and Arduino."
    ],
    "signatories": {
      "preparedBy": "ANDREW C. BRAZA",
      "reviewedBy": "ARIEL T. SUMAGAYSAY, MSCS, MAEd",
      "verifiedBy": "DR. MAE B. LODANA",
      "approvedBy": "DR. FREDERICK C. BERROYA"
    },
    "warnings": [
      {
        "field": "courseOutcomes",
        "issue": "Conflicting Course Outcomes detected: document contains a Communication Systems CO table (page 6) conflicting with course title and Course Evaluation Criteria (page 10). Preserved Robotics COs from Course Evaluation Criteria."
      },
      {
        "field": "assessmentTasks",
        "issue": "Weeks 13-14 has garbled or merged assessment task text ('06 Quiz 1', '06 Performance Task 1'). Marked for verification."
      }
    ],
    "fileName": "ENGR1037-IT-ELECTIVE-4.pdf",
    "version": 1,
    "confirmedAt": "2026-10-27T20:39:00.163Z"
  },
  "IT1919": {
    "course": {
      "code": "IT1919",
      "title": "ROBOT DYNAMICS FUNDAMENTALS",
      "units": "2 lec, 1 lab (2 hours lecture per week, 3 hours laboratory per week)",
      "prerequisite": "Computer Systems Architecture",
      "description": "This course provides an introduction to the concepts, theories, and components that serve as the bases for the design of classical and modern operating systems. Topics include process and memory management, process synchronization, and deadlocks.",
      "lectureHours": 2,
      "labHours": 3
    },
    "courseOutcomes": [
      {
        "id": "CO1",
        "text": "determine the relationship among concepts involved in robotics;"
      },
      {
        "id": "CO2",
        "text": "analyze the purpose of the major components of a robot;"
      },
      {
        "id": "CO3",
        "text": "design robots for specific activities and scenarios;"
      },
      {
        "id": "CO4",
        "text": "apply programming techniques in building robots."
      }
    ],
    "weekBlocks": [
      {
        "id": "w01-02",
        "weeksLabel": "Weeks 1-2",
        "weekStart": 1,
        "weekEnd": 2,
        "learningObjectives": [
          {
            "id": "LO1",
            "text": "List and describe the major components of an embedded system",
            "co": "CO1"
          },
          {
            "id": "LO2",
            "text": "Identify the characteristics of embedded systems",
            "co": "CO1"
          },
          {
            "id": "LO3",
            "text": "Analyze the architecture of an embedded system",
            "co": "CO1"
          },
          {
            "id": "LO4",
            "text": "Cite the steps in the development of an embedded system",
            "co": "CO1"
          }
        ],
        "topics": [
          "Embedded Systems Basics",
          "Components and Characteristics",
          "Basic Structure of an Embedded System",
          "Steps in Developing an Embedded System"
        ],
        "teachingActivities": [
          "Lecture",
          "Question and Answer"
        ],
        "assessmentTasks": [
          "Performance task 01",
          "Activity 1",
          "Assignment 1"
        ],
        "hours": 6,
        "type": "lecture"
      },
      {
        "id": "w03-04",
        "weeksLabel": "Weeks 3-4",
        "weekStart": 3,
        "weekEnd": 4,
        "learningObjectives": [
          {
            "id": "LO5",
            "text": "Determine the relationship between artificial intelligence and robotics",
            "co": "CO2"
          },
          {
            "id": "LO6",
            "text": "Expound on Asimov’s Laws of Robotics",
            "co": "CO2"
          },
          {
            "id": "LO7",
            "text": "Differentiate the types of robots",
            "co": "CO2"
          },
          {
            "id": "LO8",
            "text": "List and describe the components of a robot",
            "co": "CO2"
          }
        ],
        "topics": [
          "Overview of Robotics Fundamentals",
          "History of Robotics",
          "Types of Robots",
          "Components of a Robot"
        ],
        "teachingActivities": [
          "Lecture"
        ],
        "assessmentTasks": [
          "eLMS Quiz 1",
          "Task Performance 1"
        ],
        "hours": 6,
        "type": "lecture"
      },
      {
        "id": "w06-07",
        "weeksLabel": "Weeks 6-7",
        "weekStart": 6,
        "weekEnd": 7,
        "learningObjectives": [
          {
            "id": "LO9",
            "text": "Compare the types of simple machines",
            "co": "CO3"
          },
          {
            "id": "LO10",
            "text": "Provide examples of simple machines",
            "co": "CO3"
          },
          {
            "id": "LO11",
            "text": "Solve for the mechanical advantage and mechanical efficiency of a machine (written and programmed)",
            "co": "CO3"
          }
        ],
        "topics": [
          "Simple Machines Fundamentals",
          "Mechanical Advantage",
          "Mechanical Efficiency"
        ],
        "teachingActivities": [
          "Lecture",
          "Paired Activity"
        ],
        "assessmentTasks": [
          "Seatwork 1",
          "Laboratory Exercise 1"
        ],
        "hours": 6,
        "type": "laboratory"
      },
      {
        "id": "w08-09",
        "weeksLabel": "Weeks 8-9",
        "weekStart": 8,
        "weekEnd": 9,
        "learningObjectives": [
          {
            "id": "LO12",
            "text": "Determine the relationship between charge and current",
            "co": "CO4"
          },
          {
            "id": "LO13",
            "text": "Describe how voltage, power, and energy can be used in a variety of applications",
            "co": "CO4"
          },
          {
            "id": "LO14",
            "text": "Identify the basic symbols in a circuit diagram",
            "co": "CO4"
          }
        ],
        "topics": [
          "Fundamentals of Electricity and Electronics",
          "Systems of Units",
          "Charge and Current",
          "Voltage",
          "Energy and Power",
          "Circuit Elements"
        ],
        "teachingActivities": [
          "Lecture"
        ],
        "assessmentTasks": [
          "Activity 1",
          "Quiz 1",
          "Laboratory Exercise 1"
        ],
        "hours": 6,
        "type": "laboratory"
      },
      {
        "id": "w11-12",
        "weeksLabel": "Weeks 11-12",
        "weekStart": 11,
        "weekEnd": 12,
        "learningObjectives": [
          {
            "id": "LO15",
            "text": "Identify the characteristics and components of a microcontroller",
            "co": "CO4"
          },
          {
            "id": "LO16",
            "text": "Cite the advantages of using Arduino",
            "co": "CO4"
          },
          {
            "id": "LO17",
            "text": "Differentiate the parts of an Arduino board",
            "co": "CO4"
          },
          {
            "id": "LO18",
            "text": "Upload programs to an Arduino board",
            "co": "CO4"
          }
        ],
        "topics": [
          "Microcontrollers Fundamentals",
          "Arduino"
        ],
        "teachingActivities": [
          "Lecture with Demo"
        ],
        "assessmentTasks": [
          "Activity 1",
          "Task Performance 1",
          "Laboratory Exercise 1"
        ],
        "hours": 6,
        "type": "laboratory"
      },
      {
        "id": "w13",
        "weeksLabel": "Week 13",
        "weekStart": 13,
        "weekEnd": 13,
        "learningObjectives": [
          {
            "id": "LO19",
            "text": "Write a sketch/program using the Arduino programming language",
            "co": "CO4"
          },
          {
            "id": "LO20",
            "text": "Control the built-in LED of the Arduino board",
            "co": "CO4"
          }
        ],
        "topics": [
          "Microcontroller Programming",
          "The Arduino Language",
          "LED Programming"
        ],
        "teachingActivities": [
          "Lecture with Demo"
        ],
        "assessmentTasks": [
          "eLMS Quiz 1",
          "Task Performance 1"
        ],
        "hours": 3,
        "type": "lecture"
      }
    ],
    "exams": [
      {
        "name": "Preliminary Examination",
        "afterBlockId": "w05"
      },
      {
        "name": "Midterm Examination",
        "afterBlockId": "w10"
      },
      {
        "name": "Pre-Final Examination",
        "afterBlockId": "w14"
      },
      {
        "name": "Final Examination",
        "afterBlockId": "w15-17"
      }
    ],
    "references": [
      "Dey, N. & Mukherjee, A. (2016). Embedded systems and robotics with open source tools. USA: CRC Press, Taylor & Francis Group.",
      "Cook, D. (2015). Robot building for beginners (3rd ed.). USA: Apress Media LLC.",
      "Angeles, J. (2014). Fundamentals of robotic mechanical systems: Theory, methods, and algorithms (4th ed.). Switzerland: Springer International Publishing Switzerland.",
      "Buchla, D. & Floyd, T. (2013). Electronics fundamentals: Circuits, devices, and applications (8th ed.). England: Pearson Education Limited"
    ],
    "signatories": {
      "preparedBy": "",
      "reviewedBy": "WINNA F. BUCAO",
      "verifiedBy": "DR. MAE B. LODANA",
      "approvedBy": "DR. FREDERICK C. BERROYA"
    },
    "warnings": [
      {
        "field": "assessmentTasks",
        "issue": "Weeks 13-14 has garbled or merged assessment task text ('06 Quiz 1', '06 Performance Task 1'). Marked for verification."
      }
    ],
    "fileName": "IT1919-Robot-Dynamics.pdf",
    "version": 1,
    "confirmedAt": "2026-10-27T20:39:00.256Z"
  },
  "INTE1027": {
    "course": {
      "code": "INTE1027",
      "title": "PROGRAMMING LANGUAGES",
      "units": "2 Units (2 Hours Lecture, 1 Hour Laboratory per Week)",
      "prerequisite": "IT ELECTIVE 2 (INTE1019)",
      "description": "Comparative study of programming language design paradigms, formal syntax, semantics, and execution models. Covers syntax analysis, semantic verification, type checking, imperative, functional, and object-oriented paradigms.",
      "lectureHours": 2,
      "labHours": 1
    },
    "courseOutcomes": [
      {
        "id": "CO1",
        "text": "Analyze lexical and syntactic structures across programming paradigms;"
      },
      {
        "id": "CO2",
        "text": "Implement grammar parsers, AST trees, and runtime evaluators;"
      },
      {
        "id": "CO3",
        "text": "Compare memory management, type inference, and concurrency mechanisms."
      }
    ],
    "weekBlocks": [
      {
        "id": "w01-03",
        "weeksLabel": "Weeks 1-3",
        "weekStart": 1,
        "weekEnd": 3,
        "learningObjectives": [
          {
            "id": "LO1",
            "text": "Examine language evaluation criteria including readability, writability, reliability, and cost across languages",
            "co": "CO1"
          },
          {
            "id": "LO2",
            "text": "Distinguish between compilation, pure interpretation, and hybrid implementation systems",
            "co": "CO1"
          }
        ],
        "topics": [
          "Intro to Programming Languages",
          "Reasons for Studying Concepts",
          "Programming Domains",
          "Language Evaluation Criteria",
          "Language Categories",
          "Implementation Methods",
          "Programming Environments"
        ],
        "teachingActivities": ["Lecture", "Demonstration", "Hands-on Evaluation"],
        "assessmentTasks": ["01 Seatwork 1", "01 Laboratory Exercise 1"],
        "hours": 9,
        "type": "laboratory"
      },
      {
        "id": "w04",
        "weeksLabel": "Week 4",
        "weekStart": 4,
        "weekEnd": 4,
        "learningObjectives": [
          {
            "id": "LO3",
            "text": "Trace the lineage and design decisions of early and structured programming languages",
            "co": "CO1"
          }
        ],
        "topics": [
          "Evolution of Major Languages",
          "Early Programming Languages",
          "ALGOL-Based Languages",
          "Object-Oriented Languages"
        ],
        "teachingActivities": ["Interactive Discussion", "Code Paradigm Tracing"],
        "assessmentTasks": ["02 Quiz 1", "02 Laboratory Exercise 1"],
        "hours": 3,
        "type": "laboratory"
      },
      {
        "id": "w06-07",
        "weeksLabel": "Weeks 6-7",
        "weekStart": 6,
        "weekEnd": 7,
        "learningObjectives": [
          {
            "id": "LO4",
            "text": "Formulate formal context-free grammars using Backus-Naur Form (BNF) and Extended BNF",
            "co": "CO2"
          },
          {
            "id": "LO5",
            "text": "Construct concrete syntax trees and evaluate parse ambiguity in grammar productions",
            "co": "CO2"
          }
        ],
        "topics": [
          "Syntax and Semantics",
          "Describing Syntax",
          "Formal Methods of Describing Syntax",
          "Attribute Grammars",
          "Dynamic Semantics"
        ],
        "teachingActivities": ["Grammar Specification Workshop", "Syntax Tree Modeling"],
        "assessmentTasks": ["03 Seatwork 1", "03 Laboratory Exercise 1"],
        "hours": 6,
        "type": "laboratory"
      },
      {
        "id": "w08",
        "weeksLabel": "Week 8",
        "weekStart": 8,
        "weekEnd": 8,
        "learningObjectives": [
          {
            "id": "LO6",
            "text": "Develop recursive-descent lexers and parsers for arithmetic and logical expressions",
            "co": "CO2"
          }
        ],
        "topics": [
          "Lexical and Syntax Analysis",
          "Lexical Analysis",
          "The Parsing Problem",
          "Recursive-Descent Parsing",
          "Bottom-Up Parsing"
        ],
        "teachingActivities": ["Live Coding Demonstration", "Parser Implementation"],
        "assessmentTasks": ["04 Quiz 1", "04 Laboratory Exercise 1"],
        "hours": 3,
        "type": "laboratory"
      },
      {
        "id": "w09",
        "weeksLabel": "Week 9",
        "weekStart": 9,
        "weekEnd": 9,
        "learningObjectives": [
          {
            "id": "LO7",
            "text": "Analyze variable attributes, static vs dynamic binding, and scope resolution rules",
            "co": "CO3"
          }
        ],
        "topics": [
          "Names, Bindings, Scopes",
          "Names and Variables",
          "Concept of Binding",
          "Scope Rules",
          "Lifetime and Referencing Environments"
        ],
        "teachingActivities": ["Symbol Table Tracing", "Scope Resolution Exercises"],
        "assessmentTasks": ["05 Seatwork 1", "05 Laboratory Exercise 1"],
        "hours": 3,
        "type": "laboratory"
      },
      {
        "id": "w11-12",
        "weeksLabel": "Weeks 11-12",
        "weekStart": 11,
        "weekEnd": 12,
        "learningObjectives": [
          {
            "id": "LO8",
            "text": "Evaluate data types, pointer safety, and type compatibility checking",
            "co": "CO1"
          },
          {
            "id": "LO9",
            "text": "Investigate heap and stack memory allocation models and garbage collection algorithms",
            "co": "CO2"
          }
        ],
        "topics": [
          "Data Types and Memory Management",
          "Primitive Data Types",
          "Character String Types",
          "User-Defined Ordinal Types",
          "Array Types and Associative Arrays",
          "Record Types",
          "Pointer and Reference Types",
          "Type Checking and Strong Typing"
        ],
        "teachingActivities": ["Memory Layout Inspection", "Type Checking Laboratory"],
        "assessmentTasks": ["06 Seatwork 1", "06 Laboratory Exercise 1"],
        "hours": 6,
        "type": "laboratory"
      },
      {
        "id": "w13-14",
        "weeksLabel": "Weeks 13-14",
        "weekStart": 13,
        "weekEnd": 14,
        "learningObjectives": [
          {
            "id": "LO10",
            "text": "Analyze expression evaluation order, operator precedence, and short-circuit optimizations",
            "co": "CO2"
          }
        ],
        "topics": [
          "Expressions and Statement-Level Control",
          "Arithmetic Expressions",
          "Overloaded Operators",
          "Type Conversions",
          "Relational and Boolean Expressions",
          "Short-Circuit Evaluation",
          "Assignment Statements",
          "Selection Statements",
          "Iterative Statements"
        ],
        "teachingActivities": ["Control Flow Benchmarking", "Short-Circuit Execution Profiling"],
        "assessmentTasks": ["07 Seatwork 1", "07 Laboratory Exercise 1", "07 Task Performance 1"],
        "hours": 6,
        "type": "laboratory"
      },
      {
        "id": "w16-17",
        "weeksLabel": "Weeks 16-17",
        "weekStart": 16,
        "weekEnd": 17,
        "learningObjectives": [
          {
            "id": "LO11",
            "text": "Trace activation records, stack frames, and parameter-passing methods during subprogram execution",
            "co": "CO2"
          },
          {
            "id": "LO12",
            "text": "Evaluate closures, generic subprograms, and coroutine control transfers",
            "co": "CO3"
          }
        ],
        "topics": [
          "Subprograms and Runtime Execution",
          "Fundamentals of Subprograms",
          "Design Issues for Subprograms",
          "Local Referencing Environments",
          "Parameter-Passing Methods",
          "Overloaded Subprograms",
          "Generic Subprograms",
          "Semantics of Calls and Returns",
          "Stack-Dynamic Local Variables"
        ],
        "teachingActivities": ["Call Stack Tracing", "Subprogram Activation Lab"],
        "assessmentTasks": ["08 Seatwork 1", "08 Laboratory Exercise 1"],
        "hours": 6,
        "type": "laboratory"
      },
      {
        "id": "w18",
        "weeksLabel": "Week 18",
        "weekStart": 18,
        "weekEnd": 18,
        "learningObjectives": [
          {
            "id": "LO13",
            "text": "Compare object-oriented, functional, and logic programming paradigms with hands-on implementation",
            "co": "CO3"
          }
        ],
        "topics": [
          "Object-Oriented and Functional Paradigms",
          "Object-Oriented Programming Concepts",
          "Design Issues for OOP Languages",
          "Polymorphism and Dynamic Dispatch",
          "Mathematical Functions",
          "Fundamentals of Functional Programming",
          "Introduction to Logic Programming"
        ],
        "teachingActivities": ["Multi-Paradigm Implementation Workshop", "Final Project Assessment"],
        "assessmentTasks": ["09 Final Project", "09 Laboratory Exercise 1"],
        "hours": 3,
        "type": "laboratory"
      }
    ],
    "examWeeks": [
      {
        "name": "Preliminary Examination",
        "afterBlockId": "w04"
      },
      {
        "name": "Midterm Examination",
        "afterBlockId": "w09"
      },
      {
        "name": "Pre-Final Examination",
        "afterBlockId": "w13-14"
      },
      {
        "name": "Final Examination",
        "afterBlockId": "w18"
      }
    ],
    "references": [
      "Sebesta, R. W. (2016). Concepts of Programming Languages (11th ed.). Boston: Pearson.",
      "Scott, M. L. (2015). Programming Language Pragmatics (4th ed.). Waltham: Morgan Kaufmann.",
      "Tucker, A. & Noonan, R. (2007). Programming Languages: Principles and Paradigms (2nd ed.). McGraw-Hill."
    ],
    "signatories": {
      "preparedBy": "Faculty, CICT",
      "reviewedBy": "WINNA F. BUCAO",
      "verifiedBy": "DR. MAE B. LODANA",
      "approvedBy": "DR. FREDERICK C. BERROYA"
    },
    "fileName": "INTE1027-Programming-Languages.pdf",
    "version": 1,
    "confirmedAt": "2026-10-27T20:39:00.256Z"
  },
  "COSC1003": {
    "course": {
      "code": "COSC1003",
      "title": "DATA STRUCTURE AND ALGORITHM",
      "units": "3 Units (2 Hours Lecture, 3 Hours Laboratory per Week)",
      "prerequisite": "CITE1006",
      "description": "This course covers linear and hierarchical data structures, classical algorithms including sorting, heap operations, hashing, priority queuing, graphs, decision trees, algorithmic complexity, and basic computability theory.",
      "lectureHours": 2,
      "labHours": 3
    },
    "courseOutcomes": [
      {
        "id": "CO1",
        "text": "Apply linear and hierarchical data structure concepts by designing programs that implement and manipulate arrays, linked lists, stacks, and queues;"
      },
      {
        "id": "CO2",
        "text": "Implement classical algorithms, including sorting, heap operations, hashing, and priority queuing, to evaluate their performance and efficiency in data management; and"
      },
      {
        "id": "CO3",
        "text": "Apply graphs and decision trees to model and solve real-world problems involving relationships and classification tasks."
      }
    ],
    "weekBlocks": [
      {
        "id": "w01",
        "weeksLabel": "Week 1",
        "weekStart": 1,
        "weekEnd": 1,
        "learningObjectives": [
          {
            "id": "LO1",
            "text": "Apply user-defined abstract data types to implement basic stack or queue operations",
            "co": "CO1"
          }
        ],
        "topics": [
          "Introduction to Data Structures and Algorithms",
          "Basic Data Structures",
          "Abstract Data Types (ADT)",
          "Introduction to Algorithms"
        ],
        "teachingActivities": ["Discussion", "Lecture", "01 Seatwork 1"],
        "assessmentTasks": [
          "01 Quiz 1 (Pen-and-paper test)",
          "01 Laboratory Exercise 1 (Apply user defined ADT to implement basic stack and queue operations)"
        ],
        "hours": 3,
        "type": "laboratory"
      },
      {
        "id": "w02",
        "weeksLabel": "Week 2",
        "weekStart": 2,
        "weekEnd": 2,
        "learningObjectives": [
          {
            "id": "LO2",
            "text": "Apply user-defined abstract data types to implement basic stack or queue operations",
            "co": "CO1"
          }
        ],
        "topics": [
          "Introduction to Data Structures and Algorithms",
          "Basic Data Structures",
          "Abstract Data Types (ADT)",
          "Introduction to Algorithms"
        ],
        "teachingActivities": ["Lecture", "01 Seatwork 1"],
        "assessmentTasks": [
          "01 Quiz 1 (Pen-and-paper test)",
          "01 Laboratory Exercise 1 (Apply user defined ADT to implement basic stack and queue operations)"
        ],
        "hours": 3,
        "type": "laboratory"
      },
      {
        "id": "w03",
        "weeksLabel": "Week 3",
        "weekStart": 3,
        "weekEnd": 3,
        "learningObjectives": [
          {
            "id": "LO3",
            "text": "Implement arrays and linked lists to store and process a list of items",
            "co": "CO1"
          }
        ],
        "topics": [
          "Linear Data Structures",
          "Static and Dynamic Arrays"
        ],
        "teachingActivities": ["Lecture"],
        "assessmentTasks": [
          "02 Quiz 1 (Pen-and-paper test)",
          "02 Laboratory Exercise 1 (Arrays)"
        ],
        "hours": 3,
        "type": "laboratory"
      },
      {
        "id": "w04",
        "weeksLabel": "Week 4",
        "weekStart": 4,
        "weekEnd": 4,
        "learningObjectives": [
          {
            "id": "LO4",
            "text": "Create a simple program that performs basic data entry, deletion, and output display operations",
            "co": "CO1"
          }
        ],
        "topics": [
          "Linear Data Structures: Linked Lists",
          "Fundamentals of Linked Lists",
          "Linked List Operations"
        ],
        "teachingActivities": ["Lecture"],
        "assessmentTasks": [
          "02 Performance Task 1 (Linked List Operations)"
        ],
        "hours": 3,
        "type": "laboratory"
      },
      {
        "id": "w06",
        "weeksLabel": "Week 6",
        "weekStart": 6,
        "weekEnd": 6,
        "learningObjectives": [
          {
            "id": "LO5",
            "text": "Illustrate different tree traversal algorithms",
            "co": "CO1"
          }
        ],
        "topics": [
          "Trees and Hierarchical Structures",
          "Binary Trees and Tree Traversals"
        ],
        "teachingActivities": ["Lecture", "03 Seatwork 1"],
        "assessmentTasks": [
          "03 Quiz 1 (Pen and paper)",
          "03 Laboratory Exercise 1 (Binary Tree Traversals)"
        ],
        "hours": 3,
        "type": "laboratory"
      },
      {
        "id": "w07",
        "weeksLabel": "Week 7",
        "weekStart": 7,
        "weekEnd": 7,
        "learningObjectives": [
          {
            "id": "LO6",
            "text": "Construct a binary search tree from a given set of input values",
            "co": "CO1"
          }
        ],
        "topics": [
          "Binary Search Trees (BST)",
          "AVL Trees",
          "Application of Trees"
        ],
        "teachingActivities": ["Lecture"],
        "assessmentTasks": [
          "03 Laboratory Exercise 2 (Binary search Tree (BST) Operations)"
        ],
        "hours": 3,
        "type": "laboratory"
      },
      {
        "id": "w08",
        "weeksLabel": "Week 8",
        "weekStart": 8,
        "weekEnd": 8,
        "learningObjectives": [
          {
            "id": "LO7",
            "text": "Implement min-heaps and max-heaps to perform insertion and deletion operations efficiently",
            "co": "CO2"
          }
        ],
        "topics": [
          "Heaps and Priority Queues",
          "Heap Properties and Types",
          "Heap Operations and Heapify"
        ],
        "teachingActivities": ["Lecture"],
        "assessmentTasks": [
          "04 Quiz 1 (Pen and paper)",
          "04 Laboratory Exercise 1 (Heaps)"
        ],
        "hours": 3,
        "type": "laboratory"
      },
      {
        "id": "w09",
        "weeksLabel": "Week 9",
        "weekStart": 9,
        "weekEnd": 9,
        "learningObjectives": [
          {
            "id": "LO8",
            "text": "Apply heap-based priority queues to manage and process tasks according to priority levels",
            "co": "CO2"
          }
        ],
        "topics": [
          "Priority Queue Implementations",
          "Heap-Based Task Management"
        ],
        "teachingActivities": ["Lecture"],
        "assessmentTasks": [
          "04 Performance Task 1 (Priority Queue)"
        ],
        "hours": 3,
        "type": "laboratory"
      },
      {
        "id": "w11",
        "weeksLabel": "Week 11",
        "weekStart": 11,
        "weekEnd": 11,
        "learningObjectives": [
          {
            "id": "LO9",
            "text": "Use hash tables with appropriate hash functions to store and retrieve key-value pairs",
            "co": "CO2"
          }
        ],
        "topics": [
          "Hashing, Sets, and Maps",
          "Hash Functions and Table Design",
          "Collision Handling Techniques"
        ],
        "teachingActivities": ["Lecture"],
        "assessmentTasks": [
          "05 Quiz 1 (Pen and paper)",
          "05 Laboratory Exercise 1 (Hash Maps)"
        ],
        "hours": 3,
        "type": "laboratory"
      },
      {
        "id": "w12",
        "weeksLabel": "Week 12",
        "weekStart": 12,
        "weekEnd": 12,
        "learningObjectives": [
          {
            "id": "LO10",
            "text": "Apply hashing, sets, and maps to manage and manipulate data efficiently",
            "co": "CO2"
          }
        ],
        "topics": [
          "Set Operations and Implementations",
          "Map Data Structures"
        ],
        "teachingActivities": ["Lecture"],
        "assessmentTasks": [
          "05 Laboratory Exercise 2 (Set and Maps)"
        ],
        "hours": 3,
        "type": "laboratory"
      },
      {
        "id": "w13",
        "weeksLabel": "Week 13",
        "weekStart": 13,
        "weekEnd": 13,
        "learningObjectives": [
          {
            "id": "LO11",
            "text": "Implement graph traversal techniques to solve real-world problems involving network relationships",
            "co": "CO3"
          }
        ],
        "topics": [
          "Graphs and Network Data Structure",
          "Graph Representation",
          "Graph Traversal Techniques",
          "Application of Graphs"
        ],
        "teachingActivities": ["Lecture", "06 Seatwork 1"],
        "assessmentTasks": [
          "06 Quiz 1 (Pen and paper)",
          "06 Performance Task 1 (Graphs)"
        ],
        "hours": 3,
        "type": "laboratory"
      },
      {
        "id": "w15",
        "weeksLabel": "Week 15",
        "weekStart": 15,
        "weekEnd": 15,
        "learningObjectives": [
          {
            "id": "LO12",
            "text": "Solve computational problems involving concurrency and task allocation",
            "co": "CO3"
          }
        ],
        "topics": [
          "Application-Specific Algorithms",
          "Parallel Algorithms and Multithreading"
        ],
        "teachingActivities": ["Lecture", "07 Seatwork 1"],
        "assessmentTasks": [
          "07 Quiz 1 (Pen and Paper)",
          "07 Laboratory Exercise 1 (Multi threading)"
        ],
        "hours": 3,
        "type": "laboratory"
      },
      {
        "id": "w16",
        "weeksLabel": "Week 16",
        "weekStart": 16,
        "weekEnd": 16,
        "learningObjectives": [
          {
            "id": "LO13",
            "text": "Design a basic simulation that addresses performance-related constraints",
            "co": "CO1"
          }
        ],
        "topics": [
          "Algorithmic Complexity",
          "Scheduling Algorithms"
        ],
        "teachingActivities": ["Lecture"],
        "assessmentTasks": [
          "07 Laboratory Exercise 2 (Scheduling Algorithms)"
        ],
        "hours": 3,
        "type": "laboratory"
      },
      {
        "id": "w17",
        "weeksLabel": "Week 17",
        "weekStart": 17,
        "weekEnd": 17,
        "learningObjectives": [
          {
            "id": "LO14",
            "text": "Analyze real-world problems by using the reduction method",
            "co": "CO3"
          }
        ],
        "topics": [
          "Basic Computability Theory",
          "The Concept of Computability",
          "Decidable and Undecidable Problems",
          "Reductions"
        ],
        "teachingActivities": ["Lecture"],
        "assessmentTasks": [
          "08 Quiz 1 (Pen and Paper)",
          "08 Performance Task 1 (Reduction)"
        ],
        "hours": 3,
        "type": "laboratory"
      }
    ],
    "exams": [
      { "name": "PRELIM EXAMINATION", "afterBlockId": "w04" },
      { "name": "MIDTERM EXAMINATION", "afterBlockId": "w09" },
      { "name": "PRE-FINAL EXAMINATION", "afterBlockId": "w13" },
      { "name": "FINAL EXAMINATION", "afterBlockId": "w17" }
    ],
    "references": [
      "COSC1003 Data Structure and Algorithm Official Course Syllabus (STI West Negros University CICT)"
    ],
    "signatories": {
      "preparedBy": "CHERRY ANN A. ANGUS",
      "reviewedBy": "DANICA S. DUAZO",
      "verifiedBy": "DR. MAE B. LODANA",
      "approvedBy": "DR. FREDERICK C. BERROYA"
    },
    "fileName": "Final-Course-Syllabus-COSC1003.pdf",
    "version": 1,
    "confirmedAt": "2026-12-11T09:15:00.000Z"
  },
  "INTE1021": {
    "course": {
      "code": "INTE1021",
      "title": "SYSTEMS INTEGRATION AND ARCHITECTURE",
      "units": "3 Units (2 Hours Lecture, 3 Hours Laboratory per Week)",
      "prerequisite": "NONE",
      "description": "This course focuses on the basic navigation and features of an enterprise system.",
      "lectureHours": 2,
      "labHours": 3
    },
    "courseOutcomes": [
      {
        "id": "CO1",
        "text": "Assess the basic concepts and modules of several SAP structures, data, and processes; (PI1)"
      },
      {
        "id": "CO2",
        "text": "Apply various SAP functionalities to sales processes and financial account reporting; (PI4)"
      },
      {
        "id": "CO3",
        "text": "Interpret SAP systems, processes, and interactions based on different SAP requirements; (PI2)"
      },
      {
        "id": "CO4",
        "text": "Create SAP components such as master records, purchase requisitions, and controlling processes. (PI3)"
      }
    ],
    "weekBlocks": [
      {
        "id": "w01-02",
        "weeksLabel": "Weeks 1-2",
        "weekStart": 1,
        "weekEnd": 2,
        "learningObjectives": [
          {
            "id": "LO1",
            "text": "Create a simple master data using the basic concepts of SAP S/4HANA",
            "co": "CO1, CO4"
          },
          {
            "id": "LO2",
            "text": "Navigate how the SAP Fiori User Interface interacts with the S/4HANA system",
            "co": "CO1, CO3"
          }
        ],
        "topics": [
          "Introduction to SAP S/4HANA",
          "SAP as a Software",
          "SAP S/4HANA"
        ],
        "teachingActivities": ["Interactive Lecture"],
        "assessmentTasks": ["01 Quiz 1", "01 Laboratory Exercise 1"],
        "hours": 6,
        "type": "laboratory"
      },
      {
        "id": "w03-04",
        "weeksLabel": "Weeks 3-4",
        "weekStart": 3,
        "weekEnd": 4,
        "learningObjectives": [
          {
            "id": "LO3",
            "text": "Evaluate how S/4HANA is used based on business strategies",
            "co": "CO1, CO3"
          },
          {
            "id": "LO4",
            "text": "Devise new business strategies using SAP S/4HANA concepts",
            "co": "CO1, CO2"
          }
        ],
        "topics": [
          "SAP S/4HANA Case Study",
          "Business Strategies"
        ],
        "teachingActivities": ["Interactive Lecture", "02 Seatwork 1"],
        "assessmentTasks": ["02 Quiz 1", "02 Laboratory Exercise 1", "02 Performance Task 1"],
        "hours": 6,
        "type": "laboratory"
      },
      {
        "id": "w06-07",
        "weeksLabel": "Weeks 6-7",
        "weekStart": 6,
        "weekEnd": 7,
        "learningObjectives": [
          {
            "id": "LO5",
            "text": "Apply the various functionalities of the sales and distribution module to standard sales processes",
            "co": "CO1, CO2"
          }
        ],
        "topics": [
          "Sales and Distribution (SD)",
          "SD Organizational Structure",
          "SD Master Data",
          "SD Processes"
        ],
        "teachingActivities": ["Interactive Lecture", "03 Group Activity 1"],
        "assessmentTasks": ["03 Quiz 1", "03 Laboratory Exercise 1"],
        "hours": 6,
        "type": "laboratory"
      },
      {
        "id": "w08-09",
        "weeksLabel": "Weeks 8-9",
        "weekStart": 8,
        "weekEnd": 9,
        "learningObjectives": [
          {
            "id": "LO6",
            "text": "Create master records and purchase requisition requirements",
            "co": "CO4"
          }
        ],
        "topics": [
          "Materials Management (MM)",
          "MM Organizational Structure",
          "MM Master Data",
          "MM Processes"
        ],
        "teachingActivities": ["Interactive Lecture", "04 Recitation 1"],
        "assessmentTasks": ["04 Quiz 1", "04 Laboratory Exercise 1", "04 Performance Task 1"],
        "hours": 6,
        "type": "laboratory"
      },
      {
        "id": "w11-12",
        "weeksLabel": "Weeks 11-12",
        "weekStart": 11,
        "weekEnd": 12,
        "learningObjectives": [
          {
            "id": "LO7",
            "text": "Simulate the production plan and the manufacturing process cycle",
            "co": "CO2, CO3"
          }
        ],
        "topics": [
          "Production Planning and Execution (PP)",
          "PP Organizational Structure",
          "PP Master Data",
          "PP Processes",
          "Manufacturing Execution Process"
        ],
        "teachingActivities": ["Interactive Lecture", "05 Seatwork 1"],
        "assessmentTasks": ["05 Quiz 1", "05 Laboratory Exercise 1"],
        "hours": 6,
        "type": "laboratory"
      },
      {
        "id": "w13",
        "weeksLabel": "Week 13",
        "weekStart": 13,
        "weekEnd": 13,
        "learningObjectives": [
          {
            "id": "LO8",
            "text": "Generate financial accounting reports using various master data",
            "co": "CO2, CO3"
          }
        ],
        "topics": [
          "Financial Accounting (FI)",
          "FI Organizational Structure",
          "FI Master Data",
          "FI Reporting"
        ],
        "teachingActivities": ["Interactive Lecture", "06 Seatwork 1"],
        "assessmentTasks": ["06 Quiz 1", "06 Performance Task 1"],
        "hours": 3,
        "type": "laboratory"
      },
      {
        "id": "w15-17",
        "weeksLabel": "Weeks 15-17",
        "weekStart": 15,
        "weekEnd": 17,
        "learningObjectives": [
          {
            "id": "LO9",
            "text": "Analyze the organizational structures of the CO module",
            "co": "CO1, CO3"
          },
          {
            "id": "LO10",
            "text": "Simulate the standard controlling processes",
            "co": "CO3, CO4"
          }
        ],
        "topics": [
          "Controlling (CO)",
          "CO Organizational Structure",
          "CO Master Data",
          "CO Processes",
          "Innovations in S/4HANA"
        ],
        "teachingActivities": ["Interactive Lecture", "07 Seatwork 1"],
        "assessmentTasks": ["07 Quiz 1", "07 Quiz 2", "07 Laboratory Exercise 1", "07 Performance Task 1"],
        "hours": 9,
        "type": "laboratory"
      }
    ],
    "exams": [
      { "name": "PRELIMINARY EXAMINATION", "afterBlockId": "w03-04" },
      { "name": "MIDTERM EXAMINATION", "afterBlockId": "w08-09" },
      { "name": "PRE-FINAL EXAMINATION", "afterBlockId": "w13" },
      { "name": "FINAL EXAMINATION", "afterBlockId": "w15-17" }
    ],
    "references": [
      "Figueiredo, M. (2022). SAP HANA cloud in a nutshell: Design, develop, and deploy data models using SAP HANA cloud. A press.",
      "Goel, H. (2022). Handbook for SAP PP in S/4HANA: Production planning and execution in SAP S/4HANA. A press.",
      "Masukutwa, S. (2022). SAP Enterprise Architecture: A blueprint for executing digital transformation. A press.",
      "Subrahmanyam, R. (2022). SAP S/4HANA conversion: A guide to executing and simplifying your conversion. A press.",
      "Partner (SAP Academic Competency Centre)"
    ],
    "signatories": {
      "preparedBy": "WINNA F. BUCAO",
      "reviewedBy": "ARIEL T. SUMAGAYSAY, MSCS, MAEd",
      "verifiedBy": "DR. MAE B. LODANA",
      "approvedBy": "DR. FREDERICK C. BERROYA"
    },
    "fileName": "INTE1021-Systems-Integration-and-Architecture.pdf",
    "version": 1,
    "confirmedAt": "2026-12-11T11:36:00.000Z"
  },
  "INTE1049": {
    "course": {
      "code": "INTE1049",
      "title": "IT ELECTIVE 3",
      "units": "3 Units (2 Hours Lecture, 3 Hours Laboratory per Week)",
      "prerequisite": "NONE",
      "description": "This course covers the fundamentals of robotics, including robot design, sensors, actuators, programming, embedded systems, automation, and autonomous control. Students will develop practical skills in building and programming robotic systems using modern hardware and software platforms for real-world applications.",
      "lectureHours": 2,
      "labHours": 3
    },
    "courseOutcomes": [
      {
        "id": "CO1",
        "text": "Design and assemble robotic systems using appropriate sensors, actuators, and controllers;"
      },
      {
        "id": "CO2",
        "text": "Program microcontrollers (Arduino) to control robotic movements and implement autonomous behavior;"
      },
      {
        "id": "CO3",
        "text": "Apply wireless communication protocols (Bluetooth, RFID) to create mobile robotic applications; and"
      },
      {
        "id": "CO4",
        "text": "Evaluate and troubleshoot robotic systems for optimal performance in real-world applications."
      }
    ],
    "weekBlocks": [
      {
        "id": "w01-02",
        "weeksLabel": "Weeks 1-2",
        "weekStart": 1,
        "weekEnd": 2,
        "learningObjectives": [
          {
            "id": "LO1",
            "text": "Distinguish the basic concepts involved in robot components",
            "co": "CO1"
          },
          {
            "id": "LO2",
            "text": "Differentiate the functions of a robot depending on its use and situation",
            "co": "CO2"
          }
        ],
        "topics": [
          "Review of Robotics Fundamentals",
          "History and Laws",
          "Classification and Components"
        ],
        "teachingActivities": ["Interactive Lecture", "Group Activity"],
        "assessmentTasks": ["Seatwork"],
        "hours": 6,
        "type": "laboratory"
      },
      {
        "id": "w03-04",
        "weeksLabel": "Weeks 3-4",
        "weekStart": 3,
        "weekEnd": 4,
        "learningObjectives": [
          {
            "id": "LO3",
            "text": "Define robotics and identify the fundamental components of a robot, including sensors, controllers, actuators, and power systems.",
            "co": "CO1"
          },
          {
            "id": "LO4",
            "text": "Construct and operate a basic line follower robot by interfacing an L298N motor driver and IR sensors to demonstrate robot movement and navigation",
            "co": "CO2"
          }
        ],
        "topics": [
          "Line Following Robot",
          "Robotics, Coordinates and Frames",
          "Programming Modes and Applications",
          "Line Follower Robot",
          "Interface with L298N Motor Driver",
          "IR Sensor"
        ],
        "teachingActivities": ["Interactive Lecture", "Demonstration"],
        "assessmentTasks": ["02 Quiz 1", "02 Quiz 2", "02 Quiz 3", "02 Performance Task 1"],
        "hours": 6,
        "type": "laboratory"
      },
      {
        "id": "w06-07",
        "weeksLabel": "Weeks 6-7",
        "weekStart": 6,
        "weekEnd": 7,
        "learningObjectives": [
          {
            "id": "LO5",
            "text": "Differentiate automation and autonomy in implementing robots",
            "co": "CO1"
          },
          {
            "id": "LO6",
            "text": "Explain how closed-loop control systems work",
            "co": "CO2"
          }
        ],
        "topics": [
          "Automation and Autonomy",
          "Feedback and Closed-Loop Control",
          "Levels of Robot Autonomy"
        ],
        "teachingActivities": ["Interactive Lecture", "Demonstration"],
        "assessmentTasks": ["05 Quiz 4", "06 Performance Task 2"],
        "hours": 6,
        "type": "laboratory"
      },
      {
        "id": "w08-09",
        "weeksLabel": "Weeks 8-9",
        "weekStart": 8,
        "weekEnd": 9,
        "learningObjectives": [
          {
            "id": "LO7",
            "text": "Design, assemble, and program an obstacle-avoiding robot capable of detecting and avoiding obstacles using ultrasonic or IR sensors.",
            "co": "CO2"
          },
          {
            "id": "LO8",
            "text": "Evaluate the performance of an obstacle-avoiding robot and troubleshoot common hardware and software issues",
            "co": "CO1"
          }
        ],
        "topics": [
          "Obstacle Avoiding Robot",
          "Obstacle Avoiding Robot Overview",
          "Robot Navigation and Decision-Making",
          "Testing and Calibration of Sensors"
        ],
        "teachingActivities": ["Interactive Lecture", "Demonstration"],
        "assessmentTasks": ["07 Quiz 5", "07 Performance Task 3"],
        "hours": 6,
        "type": "laboratory"
      },
      {
        "id": "w11",
        "weeksLabel": "Week 11",
        "weekStart": 11,
        "weekEnd": 11,
        "learningObjectives": [
          {
            "id": "LO9",
            "text": "Understand the principles of Bluetooth wireless communication in robotic systems.",
            "co": "CO3"
          },
          {
            "id": "LO10",
            "text": "Develop a mobile-controlled car using a Bluetooth module and micro-controller",
            "co": "CO1, CO3"
          }
        ],
        "topics": [
          "Bluetooth Controlled Car Robot",
          "Introduction to Bluetooth Communication",
          "HC-05/HC-06 Bluetooth Module"
        ],
        "teachingActivities": ["Interactive Lecture"],
        "assessmentTasks": ["09 Quiz 6"],
        "hours": 6,
        "type": "laboratory"
      },
      {
        "id": "w12-13",
        "weeksLabel": "Weeks 12-13",
        "weekStart": 12,
        "weekEnd": 13,
        "learningObjectives": [
          {
            "id": "LO11",
            "text": "Design and program a Bluetooth controlled car using Arduino and motor driver.",
            "co": "CO1, CO3"
          },
          {
            "id": "LO12",
            "text": "Operate and control a Robotic vehicle through the Dabble smartphone application using Bluetooth communication",
            "co": "CO1, CO3"
          }
        ],
        "topics": [
          "Reception and Detection",
          "Interfacing Bluetooth Module with Arduino",
          "Connecting Dabble App to Arduino via Bluetooth"
        ],
        "teachingActivities": ["Interactive Lecture", "Demonstration"],
        "assessmentTasks": ["10 Quiz 7", "10 Quiz 8", "12 Performance Task 4"],
        "hours": 6,
        "type": "laboratory"
      },
      {
        "id": "w15-17",
        "weeksLabel": "Weeks 15-17",
        "weekStart": 15,
        "weekEnd": 17,
        "learningObjectives": [
          {
            "id": "LO13",
            "text": "Understand the fundamentals and operation of RFID technology",
            "co": "CO1, CO4"
          },
          {
            "id": "LO14",
            "text": "Interface an RFID reader module with Arduino for identification purposes",
            "co": "CO4"
          },
          {
            "id": "LO15",
            "text": "Develop an RFID-based access control or attendance monitoring system",
            "co": "CO1"
          }
        ],
        "topics": [
          "RFID (Radio Frequency Identification)",
          "Components of an RFID System",
          "RFID Tags and RFID Readers",
          "RFID Communication Principles",
          "Interfacing RFID-RC522 Module with Arduino"
        ],
        "teachingActivities": ["Interactive Lecture", "Demonstration"],
        "assessmentTasks": ["13 Quiz 9", "14 Performance Task 5"],
        "hours": 9,
        "type": "laboratory"
      }
    ],
    "exams": [
      { "name": "PRELIMINARY EXAMINATION", "afterBlockId": "w03-04" },
      { "name": "MIDTERM EXAMINATION", "afterBlockId": "w08-09" },
      { "name": "PRE-FINAL EXAMINATION", "afterBlockId": "w12-13" },
      { "name": "FINAL EXAMINATION", "afterBlockId": "w15-17" }
    ],
    "references": [
      "Murphy, R. (2019). Introduction to AI robotics (2nd ed.). MIT Press.",
      "Niku, S. (2020). Introduction to robotics: Analysis, control, applications (3rd ed.). Wiley.",
      "Thomas Bräunl. (2023). Embedded robotics: From mobile robots to autonomous vehicles with Raspberry Pi and Arduino (4th ed.). Springer.",
      "Herath, D. & St-Onge, D. (2022). Foundations of robotics: A multidisciplinary approach with Python and ROS. Springer."
    ],
    "signatories": {
      "preparedBy": "ANDREW C. BRAZA",
      "reviewedBy": "ARIEL T. SUMAGAYSAY, MSCS, MAEd",
      "verifiedBy": "DR. MAE B. LODANA",
      "approvedBy": "DR. FREDERICK C. BERROYA"
    },
    "fileName": "INTE1049-IT-Elective-3-Robotics.pdf",
    "version": 1,
    "confirmedAt": "2026-12-11T12:04:00.000Z"
  }
};

export function getConfirmedSyllabusByCode(code) {
  if (!code) return null;
  const clean = code.toUpperCase().replace(/[^A-Z0-9]/g, "");
  if (PREPARSED_SYLLABI[clean]) return PREPARSED_SYLLABI[clean];
  for (const [k, v] of Object.entries(PREPARSED_SYLLABI)) {
    if (k.includes(clean) || clean.includes(k)) return v;
    if (v.course?.code && v.course.code.replace(/[^A-Z0-9]/g, "") === clean) return v;
  }
  return null;
}
