/**
 * Fictional demo students. Names, schools and projects are invented; no real
 * people, schools or links. Three are Buildemics Researchers (featured).
 */
export interface SeedProject {
  kind: "RESEARCH" | "PROJECT";
  title: string;
  summary: string;
  role?: string;
  tools: string[];
}

export interface SeedStudent {
  slug: string;
  fullName: string;
  nameDisplay?: "FULL" | "FIRST_LAST_INITIAL";
  school: string;
  grade: number;
  city: string;
  headline: string;
  bio: string;
  skills: string[];
  subjects: string[];
  hiddenFields?: string[];
  featured?: { researchTitle: string; mentorName: string; cohort: string };
  projects: SeedProject[];
  daysAgo: number;
}

export const SEED_STUDENTS: SeedStudent[] = [
  {
    slug: "ananya-iyer",
    fullName: "Ananya Iyer",
    school: "Lakeview Public School",
    grade: 11,
    city: "Pune",
    headline: "Predicting monsoon rainfall with LSTM networks",
    bio: "Ananya is a Class 11 student who works on climate data. She trained an LSTM model on 40 years of Indian Meteorological Department rainfall records as part of the Buildemics research programme.",
    skills: ["Python", "PyTorch", "Pandas", "Data Visualization", "LSTM"],
    subjects: ["Climate Science", "Machine Learning", "Mathematics"],
    featured: {
      researchTitle: "Forecasting Indian Summer Monsoon Onset with Recurrent Neural Networks",
      mentorName: "Dr. Meera Raghavan",
      cohort: "Buildemics Research Cohort, Summer 2026",
    },
    projects: [
      { kind: "RESEARCH", title: "Monsoon onset forecasting with LSTMs", summary: "Compared LSTM and ARIMA models for predicting monsoon onset dates over Kerala; the LSTM cut mean error from 6.1 to 3.8 days.", role: "Lead researcher", tools: ["Python", "PyTorch", "Pandas"] },
      { kind: "PROJECT", title: "Rain gauge dashboard", summary: "A small web dashboard that plots daily rainfall for Pune wards from open government data.", tools: ["Python", "Plotly"] },
    ],
    daysAgo: 3,
  },
  {
    slug: "kabir-malhotra",
    fullName: "Kabir Malhotra",
    school: "Riverside International School",
    grade: 12,
    city: "Delhi",
    headline: "Protein folding and drug discovery with machine learning",
    bio: "Kabir is in Class 12 and studies computational biology. His Buildemics research used graph neural networks to screen small molecules against a tuberculosis protein target.",
    skills: ["Python", "RDKit", "Graph Neural Networks", "Molecular Docking", "Biopython"],
    subjects: ["Biology", "Chemistry", "Computational Biology"],
    featured: {
      researchTitle: "Screening Anti-Tubercular Compounds with Graph Neural Networks",
      mentorName: "Dr. Arjun Sethi",
      cohort: "Buildemics Research Cohort, Winter 2025",
    },
    projects: [
      { kind: "RESEARCH", title: "GNN screening for InhA inhibitors", summary: "Trained a graph neural network on ChEMBL data to rank 12,000 molecules; top hits were checked with docking.", role: "Researcher", tools: ["Python", "RDKit", "PyTorch Geometric"] },
    ],
    daysAgo: 10,
  },
  {
    slug: "diya-nair",
    fullName: "Diya Nair",
    school: "Coastal Heights Senior Secondary",
    grade: 10,
    city: "Kochi",
    headline: "Measuring microplastics in Kerala's backwaters",
    bio: "Diya is a Class 10 student interested in environmental chemistry. With Buildemics she designed a low-cost method to count microplastics in water samples.",
    skills: ["Field Sampling", "Microscopy", "Excel", "Scientific Writing"],
    subjects: ["Environmental Science", "Chemistry"],
    featured: {
      researchTitle: "A Low-Cost Protocol for Counting Microplastics in Backwater Samples",
      mentorName: "Dr. Kavya Menon",
      cohort: "Buildemics Research Cohort, Summer 2026",
    },
    projects: [
      { kind: "RESEARCH", title: "Microplastic density in Vembanad Lake", summary: "Collected 36 samples across 6 sites and found higher fibre density near boat jetties.", role: "Lead researcher", tools: ["Microscopy", "Excel"] },
      { kind: "PROJECT", title: "School water audit", summary: "Ran a TDS and pH audit of all drinking water points in school with a team of four.", tools: ["TDS meter"] },
    ],
    daysAgo: 1,
  },
  {
    slug: "rohan-deshmukh",
    fullName: "Rohan Deshmukh",
    school: "Sahyadri Vidya Mandir",
    grade: 9,
    city: "Nagpur",
    headline: "Building Arduino tools for farmers",
    bio: "Rohan is in Class 9 and likes hardware. He built a soil moisture alarm that sends an SMS when a field needs water.",
    skills: ["Arduino", "C++", "Soldering", "Sensors"],
    subjects: ["Physics", "Electronics"],
    projects: [
      { kind: "PROJECT", title: "SMS soil moisture alarm", summary: "Arduino Uno with a capacitive moisture sensor and a GSM module; tested on his uncle's farm for a month.", tools: ["Arduino", "C++", "GSM module"] },
    ],
    daysAgo: 6,
  },
  {
    slug: "sara-k",
    fullName: "Sara Khan",
    nameDisplay: "FIRST_LAST_INITIAL",
    school: "St. Agnes Convent School",
    grade: 11,
    city: "Lucknow",
    headline: "Behavioural economics of school canteen choices",
    bio: "Sara studies economics and psychology in Class 11. She ran a nudge experiment in her school canteen to see whether menu order changes what students buy.",
    skills: ["Survey Design", "R", "Statistics", "Experiment Design"],
    subjects: ["Economics", "Psychology"],
    hiddenFields: ["contactEmail", "city"],
    projects: [
      { kind: "RESEARCH", title: "Menu order nudges in a school canteen", summary: "Moving fruit to the top of the menu raised fruit purchases by 18% over two weeks (n = 420 purchases).", role: "Researcher", tools: ["R", "Google Forms"] },
    ],
    daysAgo: 8,
  },
  {
    slug: "arjun-reddy",
    fullName: "Arjun Reddy",
    school: "Hillcrest Academy",
    grade: 12,
    city: "Hyderabad",
    headline: "Competitive programmer building a Telugu speech-to-text app",
    bio: "Arjun is in Class 12 and enjoys algorithms. He fine-tuned an open speech model so his grandmother can dictate messages in Telugu.",
    skills: ["Python", "C++", "Algorithms", "Whisper", "Hugging Face"],
    subjects: ["Computer Science", "Mathematics", "Linguistics"],
    projects: [
      { kind: "PROJECT", title: "Telugu voice notes", summary: "Fine-tuned Whisper-small on 9 hours of Telugu audio; word error rate fell from 41% to 23%.", tools: ["Python", "Whisper", "Hugging Face"] },
      { kind: "PROJECT", title: "Codeforces practice tracker", summary: "A script that suggests problems by weak topic from a user's submission history.", tools: ["Python"] },
    ],
    daysAgo: 12,
  },
  {
    slug: "meher-gill",
    fullName: "Meher Gill",
    school: "Doaba Model School",
    grade: 10,
    city: "Jalandhar",
    headline: "Mathematics olympiad student exploring graph theory",
    bio: "Meher is a Class 10 student who writes about combinatorics. She published a short expository note on Ramsey numbers for her school magazine.",
    skills: ["LaTeX", "Proof Writing", "Python", "GeoGebra"],
    subjects: ["Mathematics"],
    hiddenFields: ["contactEmail", "grade"],
    projects: [
      { kind: "RESEARCH", title: "Small Ramsey numbers by computer search", summary: "Verified R(3,4) = 9 with a backtracking search and wrote up the proof for younger students.", tools: ["Python", "LaTeX"] },
    ],
    daysAgo: 15,
  },
  {
    slug: "ishaan-bose",
    fullName: "Ishaan Bose",
    school: "Ganges Valley School",
    grade: 11,
    city: "Kolkata",
    headline: "Astrophotography and exoplanet transit light curves",
    bio: "Ishaan is in Class 11 and runs his school's astronomy club. He measured an exoplanet transit with a backyard telescope and open-source photometry tools.",
    skills: ["Astrophotography", "Python", "Astropy", "Photometry"],
    subjects: ["Physics", "Astronomy"],
    projects: [
      { kind: "RESEARCH", title: "Backyard transit of HAT-P-32b", summary: "Recorded a 1.9% dip in brightness and fitted the light curve with a simple transit model.", tools: ["Astropy", "Python"] },
    ],
    daysAgo: 4,
  },
  {
    slug: "tanvi-joshi",
    fullName: "Tanvi Joshi",
    school: "Narmada Public School",
    grade: 9,
    city: "Ahmedabad",
    headline: "Designing a Gujarati reading app for younger kids",
    bio: "Tanvi is a Class 9 student who builds apps. She designed a picture-based Gujarati reading app and tested it with Class 2 students.",
    skills: ["Figma", "JavaScript", "React", "User Research"],
    subjects: ["Computer Science", "Design"],
    projects: [
      { kind: "PROJECT", title: "Akshar reading app", summary: "A React web app with 120 picture cards; 14 of 18 children improved on a short reading test after two weeks.", tools: ["React", "Figma"] },
    ],
    daysAgo: 2,
  },
  {
    slug: "vikram-singh",
    fullName: "Vikram Singh",
    school: "Aravalli Senior Secondary School",
    grade: 12,
    city: "Jaipur",
    headline: "Solar-powered water purifier for desert villages",
    bio: "Vikram is in Class 12 and studies physics and chemistry. He built and tested a solar still that produces drinking water from brackish groundwater.",
    skills: ["CAD", "Fusion 360", "Prototyping", "Water Testing"],
    subjects: ["Physics", "Chemistry", "Environmental Science"],
    projects: [
      { kind: "PROJECT", title: "Double-slope solar still", summary: "Produced 2.4 litres per square metre per day in May; TDS dropped from 2,100 to 60 ppm.", role: "Designer and builder", tools: ["Fusion 360", "TDS meter"] },
    ],
    daysAgo: 20,
  },
];
