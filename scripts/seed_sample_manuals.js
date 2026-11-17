import { initializeApp } from "firebase/app";
import { getAuth, signInWithEmailAndPassword } from "firebase/auth";
import { getFirestore, collection, getDocs, doc, setDoc } from "firebase/firestore";

const firebaseConfig = {
  apiKey: "AIzaSyASBJYSjozbF40JPbmQOroYhVGUtc5F-Pk",
  authDomain: "smartlab-aaea9.firebaseapp.com",
  projectId: "smartlab-aaea9",
  storageBucket: "smartlab-aaea9.firebasestorage.app",
  messagingSenderId: "746109669206",
  appId: "1:746109669206:web:dd30939f2273aa7f4c10f7",
  measurementId: "G-S02G4XQVZC"
};

const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);

async function seedManuals() {
  console.log("Signing in as instructor@smartlab.edu...");
  let instructorUid = "instructor_default";
  try {
    const cred = await signInWithEmailAndPassword(auth, "instructor@smartlab.edu", "Admin@123");
    instructorUid = cred.user.uid;
    console.log("Instructor UID:", instructorUid);
  } catch (e) {
    console.warn("Could not sign in with Firebase auth (might need network):", e.message);
  }

  // Sample Published Manual for IT Elective 1 (IT2312)
  const publishedManual = {
    id: 231201,
    instructorId: instructorUid,
    instructorName: "Instructor",
    subject: "IT Elective 1: IT Service Management (IT2312)",
    subjectCode: "IT Elective 1",
    title: "IT Service Methods: The Virtual Value Chain and ITSM Processes",
    experimentTitle: "Marketspace Value Creation and ITIL Framework Implementation",
    objectives: [
      "Differentiate the marketplace (physical value chain) from the marketspace (virtual value chain).",
      "Apply the five components of the virtual value chain (Gather, Organize, Select, Synthesize, Distribute).",
      "Analyze the five core ITSM lifecycle stages (Service Strategy, Service Design, Service Transition, Service Operation, and Continual Service Improvement).",
      "Evaluate IT Governance and Security KPIs based on COBIT principles."
    ],
    outcomes: [
      "Design an enterprise paperless billing workflow transforming manual records into a computerized system.",
      "Categorize IT security KPIs into preventative measures, implementation duration, and incident severity levels."
    ],
    materials: [
      "Personal Computer / Workstation with Internet Access",
      "Web Browser (Google Chrome / Firefox)",
      "Process Flow Diagramming Tool (Draw.io, Lucidchart, or Visio)",
      "STI IT2312 Handout 02 Reference Guide"
    ],
    prerequisites: [
      "Basic understanding of enterprise IT service operations",
      "Familiarity with web-based customer portals"
    ],
    preLab: {
      background: "Business organizations now compete in two distinct arenas: the marketplace (the physical world of people and physical items) and the marketspace (a virtual world of information). Both can be leveraged by modern IT service providers simultaneously. A virtual value chain comprises information stages (New Processes, New Knowledge, New Services, and New Relationships) to create continuous customer value.",
      preparationInstructions: [
        "Review IT2312 02 Handout 1 on the Virtual Value Chain and ITSM Processes.",
        "Select an enterprise service (e.g. telecommunications installation or internet bill payment) to model."
      ],
      questions: [
        {
          id: 1,
          question: "Which component of the virtual value chain involves collecting raw data from digital interactions?",
          type: "multiple_choice",
          options: { a: "Gather", b: "Organize", c: "Synthesize", d: "Distribute" },
          answer: "a",
          points: 5
        },
        {
          id: 2,
          question: "What is the primary difference between IT Governance and IT Management according to COBIT?",
          type: "short_answer",
          answer: "IT Governance sets standards, objectives, and verifies compliance; IT Management executes operational tasks.",
          points: 5
        }
      ]
    },
    inLab: {
      instructions: "Follow all procedures systematically. Maintain an electronic engineering notebook recording all screenshots and flowcharts.",
      procedures: [
        {
          stepNumber: 1,
          title: "Physical Value Chain Mapping",
          instruction: "Chart the physical value chain of traditional onsite bill payment (Store Arrival -> Paper Form Filling -> Cashier Payment -> Printed Receipt).",
          expectedOutput: "Completed physical process workflow flowchart.",
          notes: "Note all physical bottlenecks and paper dependencies."
        },
        {
          stepNumber: 2,
          title: "Virtual Value Chain Transition",
          instruction: "Formulate the 4-stage marketspace transition: Stage 1 (New Processes / paperless billing), Stage 2 (New Knowledge / customer behavior analytics), Stage 3 (New Services / loyalty rewards), and Stage 4 (New Relationships / brand ambassadors).",
          expectedOutput: "Documented marketspace transition specification.",
          notes: "Apply Gather, Organize, Select, Synthesize, and Distribute to each stage."
        },
        {
          stepNumber: 3,
          title: "ITSM Lifecycle Matrix Formulation",
          instruction: "Assign operational responsibilities for the digital portal across ITIL Service Strategy, Service Design, Service Transition, Service Operation, and CSI.",
          expectedOutput: "Matrix detailing Change Management, Capacity Planning, and Incident Response for the portal.",
          notes: "Ensure supplier management and compliance management are defined."
        }
      ],
      assessmentActivities: [
        {
          activity: "Instructor Milestone Check",
          description: "Demonstrate the virtual value chain flowchart and ITSM matrix to the instructor for rubric assessment.",
          points: 15
        }
      ]
    },
    postLab: {
      analysisQuestions: [
        {
          question: "How does PLDT's Home Rewards program illustrate Stage 3 (New Services) in creating customer value?",
          modelAnswer: "It analyzes customer digital payment habits to offer crystal rewards that can be redeemed for treats and rebates, incentivizing continued online usage.",
          points: 10
        },
        {
          question: "Explain the importance of Security KPI 2 (Implementation Duration) when responding to a server malware infection.",
          modelAnswer: "It measures the response time from threat detection to complete eradication, serving as a baseline for future incident management and disaster recovery.",
          points: 10
        }
      ],
      reflection: "Reflect on how balancing marketspace innovation with data security and privacy limits (e.g. preventing unauthorized cloud data exposure) impacts user trust.",
      conclusion: "Summarize how ITIL processes and virtual value chains enable organizations to scale service delivery effectively.",
      submissionRequirements: "Submit a comprehensive PDF report containing the flowcharts, ITSM matrix, and answers to post-lab questions through the SmartLab portal."
    },
    references: [
      "Bordoloi, S. & Fitzsimmons, J. (2022). Service management: Operations, strategy, information technology. McGraw Hill.",
      "ClydeBank Technology. (2022). ITSM: The simplified beginner's guide to IT service management. ClydeBank Media LLC.",
      "STI College (2023). IT2312 IT Service Methods Handout 02."
    ],
    flags: [],
    status: "published",
    publishedAt: new Date().toISOString(),
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString()
  };

  // Sample Draft Manual for IT Elective 2 (IT2202)
  const draftManual = {
    id: 220201,
    instructorId: instructorUid,
    instructorName: "Instructor",
    subject: "IT Elective 2: Computer Graphics (IT2202)",
    subjectCode: "IT Elective 2",
    title: "Geometric Transformations: 3D Scaling, Rotation & Translation",
    experimentTitle: "3D Matrix Transformations and Frustum Projections",
    objectives: [
      "Compute 4x4 transformation matrices for 3D scaling, translation, and rotation.",
      "Understand perspective projection parameters (near, far, angle of view, aspect ratio).",
      "Implement transformations on 3D vertex coordinates."
    ],
    outcomes: [
      "Calculate new coordinates of 3D objects under composite transformations.",
      "Derive perspective projection window coordinates from frustum parameters."
    ],
    materials: [
      "Computer Workstation with Python / OpenGL or WebGL runtime",
      "Matrix calculator or Python NumPy environment",
      "STI IT2202 Handout 04"
    ],
    prerequisites: ["Vectors and 4x4 matrix multiplication"],
    preLab: {
      background: "A geometric transformation refers to a change applied to an object in terms of size, orientation, or position. Homogeneous 4x4 matrices represent 3D scaling, translation, and rotation around X, Y, and Z axes.",
      preparationInstructions: ["Review matrix multiplication rules and trigonometric values for 90 degrees."],
      questions: [
        {
          id: 1,
          question: "In 4x4 homogeneous coordinates, where are the translation vectors Tx, Ty, Tz placed in the matrix?",
          type: "multiple_choice",
          options: { a: "Main diagonal", b: "First column", c: "Last column", d: "Last row" },
          answer: "c",
          points: 5
        }
      ]
    },
    inLab: {
      instructions: "Perform matrix calculations step by step. Verify using Python / WebGL.",
      procedures: [
        {
          stepNumber: 1,
          title: "Coordinate Setup",
          instruction: "Define 3D coordinates A(3,3,6), B(0,3,3), C(3,0,1), D(0,0,0) in 4x1 vector format.",
          expectedOutput: "Four 4x1 coordinate vectors.",
          notes: "Set fourth component to 1."
        },
        {
          stepNumber: 2,
          title: "Scale Matrix Application",
          instruction: "Apply scaling factors Sx=2, Sy=3, Sz=3 using 4x4 matrix multiplication.",
          expectedOutput: "New coordinates: A(6,9,18), B(0,9,9), C(6,0,3), D(0,0,0).",
          notes: "Multiply matrix by each vertex vector."
        }
      ],
      assessmentActivities: [
        {
          activity: "Code verification",
          description: "Run transformation script in Python NumPy and show matching matrix outputs to instructor.",
          points: 10
        }
      ]
    },
    postLab: {
      analysisQuestions: [
        {
          question: "Explain why 3D rotations are performed around an axis line rather than a single point as in 2D.",
          modelAnswer: "In three-dimensional space, an orientation change occurs by revolving coordinates around an axis vector (X, Y, or Z), preserving distances perpendicular to the axis.",
          points: 10
        }
      ],
      reflection: "Reflect on how frustum truncation creates realistic perspective foreshortening in computer graphics.",
      conclusion: "Summarize the utility of 4x4 transformation matrices in modern 3D graphics pipelines.",
      submissionRequirements: "Submit calculated answers and Python verification script."
    },
    references: [
      "Korites, B. (2018). Python graphics. Apress.",
      "Marschner, S. & Shirley, P. (2021). Fundamentals of computer graphics. CRC Press."
    ],
    flags: ["Verify classroom Python runtime installation before running with students"],
    status: "draft",
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString()
  };

  try {
    await setDoc(doc(db, "manuals", String(publishedManual.id)), publishedManual);
    console.log("✅ Seeded published manual:", publishedManual.title);

    await setDoc(doc(db, "manuals", String(draftManual.id)), draftManual);
    console.log("✅ Seeded draft manual:", draftManual.title);
  } catch (err) {
    console.error("Error seeding manuals:", err);
  }

  process.exit(0);
}

seedManuals();
